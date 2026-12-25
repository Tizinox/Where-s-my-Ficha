/**
 * @file src/core/db/mediaBlobStore.ts
 * Motor de almacenamiento binario (Blob + ObjectURL) en IndexedDB (Dexie v2)
 * con deduplicación por contenido (content-addressed), hidratación transparente,
 * rehidratación a Base64 para exportaciones portables y recolección segura de huérfanos.
 *
 * Beneficios clave:
 * - Reduce ~25-33 % el espacio en disco frente a Base64 embebido en JSON.
 * - Evita serializar megabytes de imágenes en cada autoguardado y en la pila de Undo/Redo.
 * - Deduplica automáticamente imágenes repetidas entre fichas, plantillas y Tier Lists.
 * - Mantiene 100 % de compatibilidad con exportaciones/importaciones .json y .section.json.
 * - Degradación elegante y sin errores en entornos sin IndexedDB (ej. jsdom / Vitest).
 */

import { db, type MediaBlobRecord } from './dexie.ts';

export const MEDIA_BLOB_REF_PREFIX = 'idb-blob://';
export const MEDIA_BLOB_MIGRATION_META_KEY = 'media_blob_migration_v1';

/**
 * Umbral mínimo en caracteres de Data URL para externalizar como Blob binario.
 * Data URLs diminutas (ej. placeholders SVG/1x1) permanecen inline.
 */
const MIN_DATA_URL_LENGTH = 2048;

/**
 * Tipos MIME elegibles para almacenamiento binario en mediaBlobs.
 * Excluye explícitamente SVG para mantener la regla de seguridad de sanitizeImageUrl.
 */
const EXTRACTABLE_DATA_URL_RE = /^data:((?:image\/(?!svg\+xml)[a-z0-9.+-]+)|(?:audio\/[a-z0-9.+-]+)|(?:video\/[a-z0-9.+-]+));base64,(.+)$/i;

export interface MediaBlobMeta {
  id: string;
  mimeType: string;
  size: number;
}

export interface MediaBlobAdapter {
  get: (id: string) => Promise<MediaBlobRecord | undefined>;
  put: (record: MediaBlobRecord) => Promise<unknown>;
  delete: (id: string) => Promise<unknown>;
  bulkDelete: (ids: string[]) => Promise<unknown>;
  toArray: () => Promise<MediaBlobRecord[]>;
  clear: () => Promise<unknown>;
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
}

// ── Caché bidireccional en memoria ───────────────────────────────────────────
const _idToObjectUrl = new Map<string, string>();
const _objectUrlToId = new Map<string, string>();
const _idToMeta = new Map<string, MediaBlobMeta>();
const _pendingReads = new Map<string, Promise<string | null>>();

let _customAdapter: MediaBlobAdapter | null = null;
let _storageBroken = false;
let _migrationPromise: Promise<{ migratedRecords: number; extractedBlobs: number }> | null = null;

function getDefaultAdapter(): MediaBlobAdapter | null {
  if (_customAdapter) return _customAdapter;
  if (_storageBroken) return null;
  if (typeof indexedDB === 'undefined') return null;
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null;
  if (!db || !db.mediaBlobs) return null;

  return {
    get: (id) => db.mediaBlobs.get(id),
    put: (record) => db.mediaBlobs.put(record),
    delete: (id) => db.mediaBlobs.delete(id),
    bulkDelete: (ids) => db.mediaBlobs.bulkDelete(ids),
    toArray: () => db.mediaBlobs.toArray(),
    clear: () => db.mediaBlobs.clear(),
    createObjectURL: (blob) => URL.createObjectURL(blob),
    revokeObjectURL: (url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignorar
      }
    },
  };
}

/**
 * Permite inyectar un adaptador de almacenamiento en tests unitarios (jsdom sin IndexedDB).
 */
export function _setMediaBlobAdapterForTests(adapter: MediaBlobAdapter | null): void {
  _resetMediaBlobCache();
  _customAdapter = adapter;
  _storageBroken = false;
  _migrationPromise = null;
}

export function _resetMediaBlobCache(): void {
  const adapter = _customAdapter || (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function' ? { revokeObjectURL: URL.revokeObjectURL } : null);
  if (adapter) {
    for (const url of _idToObjectUrl.values()) {
      try {
        adapter.revokeObjectURL(url);
      } catch {
        // Ignorar
      }
    }
  }
  _idToObjectUrl.clear();
  _objectUrlToId.clear();
  _idToMeta.clear();
  _pendingReads.clear();
}

export function isMediaBlobStorageAvailable(): boolean {
  return getDefaultAdapter() !== null;
}

// ── Helpers de identificación síncronos ──────────────────────────────────────

export function isMediaBlobRef(val: unknown): boolean {
  return typeof val === 'string' && val.startsWith(MEDIA_BLOB_REF_PREFIX) && val.length > MEDIA_BLOB_REF_PREFIX.length;
}

export function extractMediaBlobId(val: unknown): string | null {
  if (typeof val !== 'string' || !val) return null;
  if (val.startsWith(MEDIA_BLOB_REF_PREFIX)) {
    const id = val.slice(MEDIA_BLOB_REF_PREFIX.length).trim();
    return id || null;
  }
  return _objectUrlToId.get(val) || null;
}

export function isTrackedMediaBlobUrl(val: unknown): val is string {
  return typeof val === 'string' && _objectUrlToId.has(val);
}

export function getMediaBlobMeta(val: unknown): MediaBlobMeta | null {
  const id = extractMediaBlobId(val);
  if (!id) return null;
  return _idToMeta.get(id) || null;
}

/**
 * Detecta si una URL de imagen corresponde a un GIF animado, soportando
 * Data URLs, URLs HTTP(S) y ObjectURLs / referencias de MediaBlobStore.
 */
export function isMediaGifUrl(val: unknown): boolean {
  if (typeof val !== 'string' || !val) return false;
  const trimmed = val.trim();
  if (/^data:image\/gif/i.test(trimmed)) return true;
  if (/\.gif(\?|$|#)/i.test(trimmed)) return true;
  const meta = getMediaBlobMeta(trimmed);
  return Boolean(meta && meta.mimeType.toLowerCase() === 'image/gif');
}

export function isMediaWebpUrl(val: unknown): boolean {
  if (typeof val !== 'string' || !val) return false;
  const trimmed = val.trim();
  if (/^data:image\/webp/i.test(trimmed)) return true;
  if (/\.webp(\?|$|#)/i.test(trimmed)) return true;
  const meta = getMediaBlobMeta(trimmed);
  return Boolean(meta && meta.mimeType.toLowerCase() === 'image/webp');
}

/**
 * Detecta si una URL o referencia de MediaBlobStore corresponde a un video (MP4/WebM).
 */
export function isMediaVideoUrl(val: unknown): boolean {
  if (typeof val !== 'string' || !val) return false;
  const trimmed = val.trim();
  if (/^data:video\/(mp4|webm)/i.test(trimmed)) return true;
  if (/\.(mp4|webm)(\?|$|#)/i.test(trimmed)) return true;
  const meta = getMediaBlobMeta(trimmed);
  return Boolean(meta && meta.mimeType.toLowerCase().startsWith('video/'));
}

export function isMediaJpegUrl(val: unknown): boolean {
  if (typeof val !== 'string' || !val) return false;
  const trimmed = val.trim();
  if (/^data:image\/jpe?g/i.test(trimmed)) return true;
  if (/\.jpe?g(\?|$|#)/i.test(trimmed)) return true;
  const meta = getMediaBlobMeta(trimmed);
  return Boolean(meta && /^image\/jpe?g$/i.test(meta.mimeType));
}

export function isEmbeddedMediaImageUrl(val: unknown): boolean {
  if (typeof val !== 'string' || !val) return false;
  const trimmed = val.trim();
  if (/^data:image\/(?!svg\+xml)[a-z0-9.+-]+;base64,/i.test(trimmed)) return true;
  const meta = getMediaBlobMeta(trimmed);
  if (meta) return meta.mimeType.toLowerCase().startsWith('image/');
  return isMediaBlobRef(trimmed);
}

/**
 * Estima el peso en bytes de una URL de imagen (Data URL, ObjectURL o idb-blob://).
 */
export function estimateMediaBytes(val: unknown): number {
  if (typeof val !== 'string' || !val) return 0;
  const meta = getMediaBlobMeta(val);
  if (meta && meta.size > 0) return meta.size;
  if (val.startsWith('data:')) {
    const commaIdx = val.indexOf(',');
    if (commaIdx > 0) {
      return Math.floor(((val.length - commaIdx - 1) * 3) / 4);
    }
    return val.length;
  }
  return 0;
}

// ── Conversión binaria y hashing determinista (content-addressed) ────────────

/**
 * Calcula una huella determinista rápida (doble FNV-1a de 32 bits + longitud exacta)
 * sobre los bytes binarios del Blob. No depende de crypto.subtle (funciona en HTTP local).
 */
function computeBytesFingerprint(bytes: Uint8Array, mimeType: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  const len = bytes.length;

  // Incluir el tipo MIME en el hash para evitar colisiones entre contenedores distintos
  for (let i = 0; i < mimeType.length; i++) {
    const c = mimeType.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
  }

  // Muestreo completo para archivos <= 256 KB; muestreo denso en bloques (inicio, medio, fin + paso) para archivos enormes
  if (len <= 262144) {
    for (let i = 0; i < len; i++) {
      const b = bytes[i];
      h1 = Math.imul(h1 ^ b, 0x01000193);
      h2 = Math.imul(h2 ^ ((b + (i & 255)) & 255), 0x85ebca6b);
    }
  } else {
    const edge = 32768;
    for (let i = 0; i < edge; i++) {
      const b = bytes[i];
      h1 = Math.imul(h1 ^ b, 0x01000193);
      h2 = Math.imul(h2 ^ b, 0x85ebca6b);
    }
    const step = Math.max(1, Math.floor((len - edge * 2) / 65536));
    for (let i = edge; i < len - edge; i += step) {
      const b = bytes[i];
      h1 = Math.imul(h1 ^ b, 0x01000193);
      h2 = Math.imul(h2 ^ ((b ^ (i & 255)) & 255), 0x85ebca6b);
    }
    for (let i = len - edge; i < len; i++) {
      const b = bytes[i];
      h1 = Math.imul(h1 ^ b, 0x01000193);
      h2 = Math.imul(h2 ^ b, 0x85ebca6b);
    }
  }

  const p1 = (h1 >>> 0).toString(36);
  const p2 = (h2 >>> 0).toString(36);
  return `mb_${p1}_${p2}_${len.toString(36)}`;
}

export function dataUrlToBytesAndMime(dataUrl: string): { bytes: Uint8Array; mimeType: string } | null {
  const match = EXTRACTABLE_DATA_URL_RE.exec(dataUrl);
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  const base64 = match[2];
  try {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { bytes, mimeType };
  } catch {
    return null;
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader !== 'undefined') {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('No se pudo convertir Blob a Data URL'));
        }
      };
      reader.onerror = () => reject(reader.error || new Error('FileReader error'));
      reader.readAsDataURL(blob);
      return;
    }
    // Fallback para entornos sin FileReader
    blob
      .arrayBuffer()
      .then((buf) => {
        const bytes = new Uint8Array(buf);
        let binary = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
        }
        resolve(`data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`);
      })
      .catch(reject);
  });
}

function registerCachedObjectUrl(id: string, blob: Blob, adapter: MediaBlobAdapter): string {
  const existing = _idToObjectUrl.get(id);
  if (existing) {
    if (!_idToMeta.has(id)) {
      _idToMeta.set(id, { id, mimeType: blob.type || 'application/octet-stream', size: blob.size || 0 });
    }
    return existing;
  }
  const objectUrl = adapter.createObjectURL(blob);
  _idToObjectUrl.set(id, objectUrl);
  _objectUrlToId.set(objectUrl, id);
  _idToMeta.set(id, { id, mimeType: blob.type || 'application/octet-stream', size: blob.size || 0 });
  return objectUrl;
}

// ── API Principal: Almacenar / Resolver Blobs ────────────────────────────────

export interface StoredMediaBlobResult {
  id: string;
  ref: string;
  objectUrl: string;
  mimeType: string;
  size: number;
}

/**
 * Convierte una Data URL (Base64) a un Blob binario en IndexedDB (con deduplicación)
 * y devuelve su referencia persistente (`idb-blob://...`) y ObjectURL en memoria.
 */
export async function storeDataUrlAsBlob(dataUrl: string): Promise<StoredMediaBlobResult | null> {
  if (typeof dataUrl !== 'string' || dataUrl.length < MIN_DATA_URL_LENGTH) return null;
  const adapter = getDefaultAdapter();
  if (!adapter) return null;

  const decoded = dataUrlToBytesAndMime(dataUrl);
  if (!decoded) return null;

  const { bytes, mimeType } = decoded;
  const id = computeBytesFingerprint(bytes, mimeType);
  const ref = `${MEDIA_BLOB_REF_PREFIX}${id}`;

  // Fast path: ya está en caché en esta sesión
  const cachedUrl = _idToObjectUrl.get(id);
  if (cachedUrl) {
    const meta = _idToMeta.get(id);
    return {
      id,
      ref,
      objectUrl: cachedUrl,
      mimeType: meta?.mimeType || mimeType,
      size: meta?.size || bytes.byteLength,
    };
  }

  try {
    const existing = await adapter.get(id);
    if (existing && existing.blob) {
      const objectUrl = registerCachedObjectUrl(id, existing.blob, adapter);
      return {
        id,
        ref,
        objectUrl,
        mimeType: existing.mimeType || mimeType,
        size: existing.size || existing.blob.size || bytes.byteLength,
      };
    }

    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
    const record: MediaBlobRecord = {
      id,
      blob,
      mimeType,
      size: blob.size,
      createdAt: Date.now(),
    };
    await adapter.put(record);
    const objectUrl = registerCachedObjectUrl(id, blob, adapter);
    return {
      id,
      ref,
      objectUrl,
      mimeType,
      size: blob.size,
    };
  } catch (err) {
    console.warn('[mediaBlobStore] Fallo guardando Blob en IndexedDB, manteniendo Data URL inline:', err);
    return null;
  }
}

/**
 * Almacena directamente un File o Blob binario (ej. video MP4/WebM) en IndexedDB
 * sin pasarlo nunca por Base64 en RAM, devolviendo su ref y ObjectURL cacheado.
 */
export async function storeFileAsBlob(
  file: Blob,
  explicitMime?: string
): Promise<StoredMediaBlobResult | null> {
  if (!file || typeof file.arrayBuffer !== 'function') return null;
  const adapter = getDefaultAdapter();
  if (!adapter) return null;

  const mimeType = (explicitMime || file.type || 'application/octet-stream').toLowerCase();
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const id = computeBytesFingerprint(bytes, mimeType);
  const ref = `${MEDIA_BLOB_REF_PREFIX}${id}`;

  const cachedUrl = _idToObjectUrl.get(id);
  if (cachedUrl) {
    const meta = _idToMeta.get(id);
    return {
      id,
      ref,
      objectUrl: cachedUrl,
      mimeType: meta?.mimeType || mimeType,
      size: meta?.size || bytes.byteLength,
    };
  }

  try {
    const existing = await adapter.get(id);
    if (existing && existing.blob) {
      const objectUrl = registerCachedObjectUrl(id, existing.blob, adapter);
      return {
        id,
        ref,
        objectUrl,
        mimeType: existing.mimeType || mimeType,
        size: existing.size || existing.blob.size || bytes.byteLength,
      };
    }

    const blob = new Blob([buffer], { type: mimeType });
    const record: MediaBlobRecord = {
      id,
      blob,
      mimeType,
      size: blob.size,
      createdAt: Date.now(),
    };
    await adapter.put(record);
    const objectUrl = registerCachedObjectUrl(id, blob, adapter);
    return {
      id,
      ref,
      objectUrl,
      mimeType,
      size: blob.size,
    };
  } catch (err) {
    console.warn('[mediaBlobStore] Fallo guardando File/Blob en IndexedDB:', err);
    return null;
  }
}

/**
 * Resuelve una referencia `idb-blob://<id>` a un ObjectURL en memoria (cacheado O(1)).
 */
export async function resolveRefToObjectUrl(ref: string): Promise<string | null> {
  if (!isMediaBlobRef(ref)) return null;
  const id = ref.slice(MEDIA_BLOB_REF_PREFIX.length).trim();
  if (!id) return null;

  const cached = _idToObjectUrl.get(id);
  if (cached) return cached;

  const inflight = _pendingReads.get(id);
  if (inflight) return inflight;

  const adapter = getDefaultAdapter();
  if (!adapter) return null;

  const promise = (async () => {
    try {
      const rec = await adapter.get(id);
      if (!rec || !rec.blob) return null;
      return registerCachedObjectUrl(id, rec.blob, adapter);
    } catch (err) {
      console.warn('[mediaBlobStore] Error leyendo Blob desde IndexedDB:', id, err);
      return null;
    } finally {
      _pendingReads.delete(id);
    }
  })();

  _pendingReads.set(id, promise);
  return promise;
}

/**
 * Convierte una referencia `idb-blob://` o ObjectURL rastreado de vuelta a Data URL Base64
 * para exportaciones portables (.json / .section.json / backups).
 */
export async function resolveMediaToDataUrl(urlOrRef: string): Promise<string> {
  if (typeof urlOrRef !== 'string' || !urlOrRef) return urlOrRef;
  if (urlOrRef.startsWith('data:')) return urlOrRef;

  const id = extractMediaBlobId(urlOrRef);
  const adapter = getDefaultAdapter();

  if (id && adapter) {
    try {
      const rec = await adapter.get(id);
      if (rec && rec.blob) {
        return await blobToDataUrl(rec.blob);
      }
    } catch (err) {
      console.warn('[mediaBlobStore] Error leyendo Blob para exportación:', id, err);
    }
  }

  // Fallback para cualquier blob: URL válida en el navegador
  if (urlOrRef.startsWith('blob:') && typeof fetch === 'function') {
    try {
      const res = await fetch(urlOrRef);
      if (res.ok) {
        const blob = await res.blob();
        return await blobToDataUrl(blob);
      }
    } catch {
      // Devolver original si falla
    }
  }

  return urlOrRef;
}

// ── Transformadores recursivos de grafos de objetos ──────────────────────────

function isPlainWalkable(val: unknown): val is Record<string, any> {
  if (!val || typeof val !== 'object') return false;
  if (Array.isArray(val)) return true;
  if (val instanceof Blob || val instanceof Date || val instanceof RegExp || val instanceof ArrayBuffer) return false;
  return true;
}

/**
 * Deshidrata un objeto plano clonado ANTES de guardarlo en IndexedDB:
 * - Convierte ObjectURLs rastreados (`blob:...`) → `"idb-blob://<id>"` (O(1)).
 * - Convierte Data URLs pesadas (`data:image/...`, `data:audio/...`, `data:video/...`) → Blob en `db.mediaBlobs` + `"idb-blob://<id>"`.
 *
 * Opcionalmente devuelve `dataUrlSwaps` (Map<dataUrl, objectUrl>) para que el objeto vivo
 * en RAM pueda liberar las cadenas Base64 inmediatamente.
 */
export async function dehydrateMediaBlobs<T>(
  plainData: T,
  options?: { collectSwaps?: Map<string, string> }
): Promise<T> {
  if (!isMediaBlobStorageAvailable() || plainData === null || plainData === undefined) {
    return plainData;
  }

  const swaps = options?.collectSwaps;
  const localMemo = new Map<string, string>();

  const walk = async (node: any): Promise<any> => {
    if (typeof node === 'string') {
      // 1. Ya es una referencia persistente
      if (node.startsWith(MEDIA_BLOB_REF_PREFIX)) return node;

      // 2. ObjectURL conocido en caché -> referencia instantánea
      const trackedId = _objectUrlToId.get(node);
      if (trackedId) {
        return `${MEDIA_BLOB_REF_PREFIX}${trackedId}`;
      }

      // 3. Data URL grande -> almacenar como Blob binario en IndexedDB
      if (node.length >= MIN_DATA_URL_LENGTH && node.startsWith('data:')) {
        if (localMemo.has(node)) {
          return localMemo.get(node)!;
        }
        const stored = await storeDataUrlAsBlob(node);
        if (stored) {
          localMemo.set(node, stored.ref);
          if (swaps) swaps.set(node, stored.objectUrl);
          return stored.ref;
        }
      }
      return node;
    }

    if (!isPlainWalkable(node)) return node;

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const cur = node[i];
        if (typeof cur === 'string') {
          node[i] = await walk(cur);
        } else if (isPlainWalkable(cur)) {
          await walk(cur);
        }
      }
      return node;
    }

    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = node[k];
      if (typeof v === 'string') {
        const next = await walk(v);
        if (next !== v) node[k] = next;
      } else if (isPlainWalkable(v)) {
        await walk(v);
      }
    }
    return node;
  };

  return (await walk(plainData)) as T;
}

/**
 * Reemplaza en un objeto vivo en memoria (ej. Proxy de Alpine) las Data URLs que acaban de
 * ser guardadas como Blobs por sus ObjectURLs ligeros para liberar RAM inmediatamente.
 */
export function applyObjectUrlSwapsInPlace(liveObj: any, swaps: Map<string, string>): number {
  if (!liveObj || typeof liveObj !== 'object' || !swaps || swaps.size === 0) return 0;
  let replaced = 0;
  const visited = new WeakSet<object>();

  const walk = (node: any) => {
    if (!isPlainWalkable(node) || visited.has(node)) return;
    visited.add(node);

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const v = node[i];
        if (typeof v === 'string') {
          const objUrl = swaps.get(v);
          if (objUrl) {
            node[i] = objUrl;
            replaced++;
          }
        } else if (isPlainWalkable(v)) {
          walk(v);
        }
      }
      return;
    }

    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = node[k];
      if (typeof v === 'string') {
        const objUrl = swaps.get(v);
        if (objUrl) {
          node[k] = objUrl;
          replaced++;
        }
      } else if (isPlainWalkable(v)) {
        walk(v);
      }
    }
  };

  walk(liveObj);
  return replaced;
}

/**
 * Hidrata un objeto cargado desde IndexedDB convirtiendo cada `"idb-blob://<id>"`
 * en un ObjectURL vivo listo para `<img :src="...">`.
 */
export async function hydrateMediaBlobs<T>(data: T): Promise<T> {
  if (!isMediaBlobStorageAvailable() || data === null || data === undefined) {
    return data;
  }

  const walk = async (node: any): Promise<any> => {
    if (typeof node === 'string') {
      if (isMediaBlobRef(node)) {
        const url = await resolveRefToObjectUrl(node);
        return url || '';
      }
      return node;
    }

    if (!isPlainWalkable(node)) return node;

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const cur = node[i];
        if (typeof cur === 'string') {
          if (isMediaBlobRef(cur)) {
            node[i] = (await resolveRefToObjectUrl(cur)) || '';
          }
        } else if (isPlainWalkable(cur)) {
          await walk(cur);
        }
      }
      return node;
    }

    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = node[k];
      if (typeof v === 'string') {
        if (isMediaBlobRef(v)) {
          node[k] = (await resolveRefToObjectUrl(v)) || '';
        }
      } else if (isPlainWalkable(v)) {
        await walk(v);
      }
    }
    return node;
  };

  return (await walk(data)) as T;
}

/**
 * Rehidrata un objeto clonado ANTES de exportarlo a archivo portable (.json, .section.json, backup):
 * convierte todos los ObjectURLs rastreados y referencias `idb-blob://` de vuelta a Data URLs Base64
 * para que el archivo exportado sea 100 % autocontenido y funcione en cualquier otro dispositivo.
 */
export async function rehydrateBlobsToDataUrls<T>(plainData: T): Promise<T> {
  if (plainData === null || plainData === undefined) return plainData;

  const localMemo = new Map<string, string>();

  const convertString = async (val: string): Promise<string> => {
    if (!isMediaBlobRef(val) && !val.startsWith('blob:')) return val;
    if (localMemo.has(val)) return localMemo.get(val)!;
    const dataUrl = await resolveMediaToDataUrl(val);
    localMemo.set(val, dataUrl);
    return dataUrl;
  };

  const walk = async (node: any): Promise<any> => {
    if (typeof node === 'string') {
      return await convertString(node);
    }
    if (!isPlainWalkable(node)) return node;

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const cur = node[i];
        if (typeof cur === 'string') {
          if (isMediaBlobRef(cur) || cur.startsWith('blob:')) {
            node[i] = await convertString(cur);
          }
        } else if (isPlainWalkable(cur)) {
          await walk(cur);
        }
      }
      return node;
    }

    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = node[k];
      if (typeof v === 'string') {
        if (isMediaBlobRef(v) || v.startsWith('blob:')) {
          node[k] = await convertString(v);
        }
      } else if (isPlainWalkable(v)) {
        await walk(v);
      }
    }
    return node;
  };

  return (await walk(plainData)) as T;
}

/**
 * Reemplaza síncronamente ObjectURLs rastreados por sus referencias `"idb-blob://<id>"`.
 * Ideal para backups síncronos en `beforeunload` (`localStorage`) sin perder imágenes.
 */
export function replaceObjectUrlsWithRefsSync<T>(plainData: T): T {
  if (plainData === null || plainData === undefined) return plainData;

  const walk = (node: any): any => {
    if (typeof node === 'string') {
      const trackedId = _objectUrlToId.get(node);
      return trackedId ? `${MEDIA_BLOB_REF_PREFIX}${trackedId}` : node;
    }
    if (!isPlainWalkable(node)) return node;

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const cur = node[i];
        if (typeof cur === 'string') {
          const trackedId = _objectUrlToId.get(cur);
          if (trackedId) node[i] = `${MEDIA_BLOB_REF_PREFIX}${trackedId}`;
        } else if (isPlainWalkable(cur)) {
          walk(cur);
        }
      }
      return node;
    }

    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = node[k];
      if (typeof v === 'string') {
        const trackedId = _objectUrlToId.get(v);
        if (trackedId) node[k] = `${MEDIA_BLOB_REF_PREFIX}${trackedId}`;
      } else if (isPlainWalkable(v)) {
        walk(v);
      }
    }
    return node;
  };

  return walk(plainData) as T;
}

/**
 * Comprueba si un objeto contiene alguna referencia `idb-blob://` todavía sin hidratar.
 */
export function containsMediaBlobRefs(data: unknown): boolean {
  if (typeof data === 'string') return isMediaBlobRef(data);
  if (!isPlainWalkable(data)) return false;
  if (Array.isArray(data)) {
    for (let i = 0; i < data.length; i++) {
      if (containsMediaBlobRefs(data[i])) return true;
    }
    return false;
  }
  const values = Object.values(data);
  for (let i = 0; i < values.length; i++) {
    if (containsMediaBlobRefs(values[i])) return true;
  }
  return false;
}

/**
 * Recolecta todos los IDs de `idb-blob://<id>` referenciados dentro de un árbol de datos.
 */
export function collectReferencedBlobIds(data: unknown, out = new Set<string>()): Set<string> {
  if (typeof data === 'string') {
    const id = extractMediaBlobId(data);
    if (id) out.add(id);
    return out;
  }
  if (!isPlainWalkable(data)) return out;
  if (Array.isArray(data)) {
    for (let i = 0; i < data.length; i++) {
      collectReferencedBlobIds(data[i], out);
    }
    return out;
  }
  const values = Object.values(data);
  for (let i = 0; i < values.length; i++) {
    collectReferencedBlobIds(values[i], out);
  }
  return out;
}

// ── Migración automática única desde Base64 legacy → Blobs binarios ──────────

const META_KEYS_WITH_MEDIA = [
  'wimsf_tierlist_state_v1',
  'custom_emojis',
  'superficha_dashboard_bg_settings',
  'superficha_dashboard_header_media',
  'superficha_tierlist_bg_settings',
  'wimsf_custom_section_templates_v1',
];

/**
 * Migra de forma segura e idempotente todos los registros existentes en IndexedDB
 * (personajes + Tier Lists + emojis + fondos + plantillas) de Base64 embebido a Blobs binarios.
 * Garantiza que cada Blob se persista en `db.mediaBlobs` ANTES de actualizar el registro padre.
 */
export async function migrateInlineMediaToBlobs(): Promise<{ migratedRecords: number; extractedBlobs: number }> {
  if (!isMediaBlobStorageAvailable()) {
    return { migratedRecords: 0, extractedBlobs: 0 };
  }
  if (_migrationPromise) return _migrationPromise;

  _migrationPromise = (async () => {
    let migratedRecords = 0;
    let extractedBlobs = 0;

    try {
      const doneFlag = await db.meta.get(MEDIA_BLOB_MIGRATION_META_KEY).catch(() => null);
      if (doneFlag?.value === true) {
        return { migratedRecords: 0, extractedBlobs: 0 };
      }

      // 1. Migrar personajes en db.characters
      const chars = await db.characters.toArray();
      for (const ch of chars) {
        if (!ch || typeof ch !== 'object') continue;
        const swaps = new Map<string, string>();
        const cloned = JSON.parse(JSON.stringify(ch));
        await dehydrateMediaBlobs(cloned, { collectSwaps: swaps });
        if (swaps.size > 0) {
          await db.characters.put(cloned);
          migratedRecords++;
          extractedBlobs += swaps.size;
        }
      }

      // 2. Migrar registros multimedia en db.meta
      for (const key of META_KEYS_WITH_MEDIA) {
        const entry = await db.meta.get(key).catch(() => null);
        if (!entry || typeof entry !== 'object') continue;
        const swaps = new Map<string, string>();
        const cloned = JSON.parse(JSON.stringify(entry));
        await dehydrateMediaBlobs(cloned, { collectSwaps: swaps });
        if (swaps.size > 0) {
          await db.meta.put(cloned);
          migratedRecords++;
          extractedBlobs += swaps.size;
        }
      }

      await db.meta.put({
        key: MEDIA_BLOB_MIGRATION_META_KEY,
        value: true,
        updatedAt: Date.now(),
      });

      if (extractedBlobs > 0) {
        console.info(
          `[mediaBlobStore] Migración binaria completada: ${extractedBlobs} imagen(es) externalizadas en ${migratedRecords} registro(s).`
        );
      }
    } catch (err) {
      console.warn('[mediaBlobStore] Error durante migración a Blobs binarios:', err);
      _migrationPromise = null;
    }

    return { migratedRecords, extractedBlobs };
  })();

  return _migrationPromise;
}

// ── Recolección de basura (GC) y estadísticas de almacenamiento ──────────────

export interface MediaBlobStats {
  count: number;
  totalBytes: number;
  byId: Map<string, { mimeType: string; size: number }>;
}

export async function getMediaBlobStats(): Promise<MediaBlobStats> {
  const byId = new Map<string, { mimeType: string; size: number }>();
  const adapter = getDefaultAdapter();
  if (!adapter) return { count: 0, totalBytes: 0, byId };

  try {
    const all = await adapter.toArray();
    let totalBytes = 0;
    for (const rec of all) {
      if (!rec || !rec.id) continue;
      const size = rec.size || rec.blob?.size || 0;
      const mimeType = rec.mimeType || rec.blob?.type || 'application/octet-stream';
      totalBytes += size;
      byId.set(rec.id, { mimeType, size });
      if (!_idToMeta.has(rec.id)) {
        _idToMeta.set(rec.id, { id: rec.id, mimeType, size });
      }
    }
    return { count: all.length, totalBytes, byId };
  } catch (err) {
    console.warn('[mediaBlobStore] Error calculando estadísticas de Blobs:', err);
    return { count: 0, totalBytes: 0, byId };
  }
}

/**
 * Elimina de `db.mediaBlobs` cualquier archivo binario que ya no esté referenciado
 * por ningún personaje ni metadato guardado en IndexedDB (ni en memoria activa).
 */
export async function gcOrphanedMediaBlobs(extraActiveData: unknown[] = []): Promise<{ removedCount: number; freedBytes: number }> {
  const adapter = getDefaultAdapter();
  if (!adapter) return { removedCount: 0, freedBytes: 0 };

  try {
    const referenced = new Set<string>();

    // Escanear toda la base de datos persistida (solo cuando IndexedDB real está disponible)
    if (!_customAdapter && typeof indexedDB !== 'undefined') {
      if (db?.characters) {
        try {
          const chars = await db.characters.toArray();
          collectReferencedBlobIds(chars, referenced);
        } catch {
          // Ignorar si la tabla aún no existe
        }
      }
      if (db?.meta) {
        try {
          const metas = await db.meta.toArray();
          collectReferencedBlobIds(metas, referenced);
        } catch {
          // Ignorar si la tabla aún no existe
        }
      }
    }

    // Incluir cualquier objeto en memoria aún sin guardar (ej. cambios pendientes o backups en localStorage)
    for (const item of extraActiveData) {
      collectReferencedBlobIds(item, referenced);
    }

    const all = await adapter.toArray();
    const toDelete: string[] = [];
    let freedBytes = 0;

    for (const rec of all) {
      if (!rec || !rec.id) continue;
      if (!referenced.has(rec.id)) {
        toDelete.push(rec.id);
        freedBytes += rec.size || rec.blob?.size || 0;
      }
    }

    if (toDelete.length > 0) {
      await adapter.bulkDelete(toDelete);
      for (const id of toDelete) {
        const objUrl = _idToObjectUrl.get(id);
        if (objUrl) {
          adapter.revokeObjectURL(objUrl);
          _idToObjectUrl.delete(id);
          _objectUrlToId.delete(objUrl);
        }
        _idToMeta.delete(id);
      }
    }

    return { removedCount: toDelete.length, freedBytes };
  } catch (err) {
    console.warn('[mediaBlobStore] Error durante limpieza de Blobs huérfanos:', err);
    return { removedCount: 0, freedBytes: 0 };
  }
}

/**
 * Elimina todos los Blobs binarios y revoca todos los ObjectURLs (Factory Reset).
 */
export async function clearAllMediaBlobs(): Promise<void> {
  const adapter = getDefaultAdapter();
  _resetMediaBlobCache();
  _migrationPromise = null;
  if (!adapter) return;
  try {
    await adapter.clear();
  } catch (err) {
    console.warn('[mediaBlobStore] Error limpiando tabla mediaBlobs:', err);
  }
}
