/**
 * @file src/features/export/backupZipCore.ts
 * Lógica pura (isomórfica: Web Worker + main thread + Vitest) para empaquetar,
 * sellar criptográficamente (SHA-256 + HMAC-SHA256) y verificar copias de seguridad .wimsf.zip.
 *
 * Estructura interna del archivo .zip:
 * - manifest.json  -> metadatos, lista de hashes SHA-256 y sello HMAC-SHA256 (`integritySeal`)
 * - backup.json    -> payload estructurado (personajes, carpetas, ajustes, Tier Lists, emojis, plantillas)
 * - media/<id>.ext -> binarios reales deduplicados (WebP, GIF, PNG, JPG, audio, etc.) sin inflado Base64
 *
 * Política de seguridad anti-manipulación:
 * - Cualquier edición de 1 solo byte en backup.json, manifest.json o cualquier archivo de media/
 *   provoca el RECHAZO inmediato del backup.
 * - Cualquier archivo agregado, eliminado o con ruta insegura (`../`) provoca el RECHAZO inmediato.
 */

import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import {
  sha256Hex,
  hmacSha256Hex,
  timingSafeEqualHex,
  getBackupIntegrityKeyBytes,
} from './backupZipCrypto.ts';

export const BACKUP_ZIP_FORMAT = 'wimsf-backup-zip' as const;
export const BACKUP_ZIP_VERSION = 1 as const;
export const ZIP_MEDIA_REF_PREFIX = 'zip-media://';
export const BACKUP_FILE_ACCEPT = '.zip,.wimsf,.wimsf.zip,application/zip,application/x-zip-compressed';

const MAX_UNCOMPRESSED_ZIP_BYTES = 512 * 1024 * 1024; // 512 MB límite anti-zip-bomb
const MAX_ZIP_ENTRIES = 10000;
const EXTRACTABLE_DATA_URL_RE = /^data:((?:image\/(?!svg\+xml)[a-z0-9.+-]+)|(?:audio\/[a-z0-9.+-]+)|(?:video\/[a-z0-9.+-]+));base64,(.+)$/i;

export interface BackupZipMediaEntryMeta {
  sha256: string;
  mimeType: string;
  size: number;
}

export interface BackupZipManifest {
  format: typeof BACKUP_ZIP_FORMAT;
  version: typeof BACKUP_ZIP_VERSION;
  app: string;
  exportedAt: string;
  totalCharacters: number;
  mediaCount: number;
  backupSha256: string;
  mediaFiles: Record<string, BackupZipMediaEntryMeta>;
  integritySeal: string;
}

export class BackupIntegrityError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'BackupIntegrityError';
    this.code = code;
  }
}

export function isAllowedBackupArchiveName(fileName: string): boolean {
  const lower = String(fileName || '').trim().toLowerCase();
  return lower.endsWith('.zip') || lower.endsWith('.wimsf') || lower.endsWith('.wimsf.zip');
}

export function hasZipMagicBytes(bytes: Uint8Array): boolean {
  if (!bytes || bytes.length < 4) return false;
  // PK\x03\x04 (local file header) o PK\x05\x06 (empty archive)
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) || (bytes[2] === 0x05 && bytes[3] === 0x06))
  );
}

function mimeToExtension(mimeType: string): string {
  const m = mimeType.toLowerCase();
  if (m === 'image/webp') return 'webp';
  if (m === 'image/png') return 'png';
  if (m === 'image/jpeg' || m === 'image/jpg') return 'jpg';
  if (m === 'image/gif') return 'gif';
  if (m === 'image/avif') return 'avif';
  if (m === 'image/bmp') return 'bmp';
  if (m === 'image/x-icon' || m === 'image/vnd.microsoft.icon') return 'ico';
  if (m === 'audio/mpeg') return 'mp3';
  if (m === 'audio/ogg') return 'ogg';
  if (m === 'audio/wav') return 'wav';
  if (m === 'video/mp4') return 'mp4';
  if (m === 'video/webm') return 'webm';
  return 'bin';
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function isPlainWalkable(val: unknown): val is Record<string, any> {
  if (!val || typeof val !== 'object') return false;
  if (Array.isArray(val)) return true;
  if (val instanceof Uint8Array || val instanceof ArrayBuffer || val instanceof Date || val instanceof RegExp) return false;
  return true;
}

function isSafeArchiveEntryPath(entryPath: string): boolean {
  if (!entryPath || typeof entryPath !== 'string') return false;
  if (entryPath.startsWith('/') || entryPath.startsWith('\\')) return false;
  if (entryPath.includes('..') || entryPath.includes('\\') || entryPath.includes('\0')) return false;
  return true;
}

function buildCanonicalSealInput(manifestWithoutSeal: Omit<BackupZipManifest, 'integritySeal'>): Uint8Array {
  const sortedMedia = Object.keys(manifestWithoutSeal.mediaFiles)
    .sort()
    .map((path) => {
      const m = manifestWithoutSeal.mediaFiles[path];
      return [path, m.sha256, m.mimeType, m.size];
    });

  const canonical = JSON.stringify({
    format: manifestWithoutSeal.format,
    version: manifestWithoutSeal.version,
    app: manifestWithoutSeal.app,
    exportedAt: manifestWithoutSeal.exportedAt,
    totalCharacters: manifestWithoutSeal.totalCharacters,
    mediaCount: manifestWithoutSeal.mediaCount,
    backupSha256: manifestWithoutSeal.backupSha256,
    media: sortedMedia,
  });

  return strToU8(canonical);
}

/**
 * Empaqueta un payload de copia de seguridad completa en un .zip real sellado con SHA-256 + HMAC-SHA256.
 * Extrae las imágenes/medios Base64 a archivos binarios reales deduplicados en `media/`.
 */
export async function packBackupZipCore(payload: Record<string, any>): Promise<{
  zipBytes: Uint8Array;
  manifest: BackupZipManifest;
}> {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Payload de copia de seguridad inválido.');
  }

  const clonedPayload = JSON.parse(JSON.stringify(payload));
  const mediaFilesMeta: Record<string, BackupZipMediaEntryMeta> = {};
  const mediaBinaryMap = new Map<string, Uint8Array>();
  const dataUrlMemo = new Map<string, string>();

  const extractString = async (val: string): Promise<string> => {
    if (val.length < 2048 || !val.startsWith('data:')) return val;
    if (dataUrlMemo.has(val)) return dataUrlMemo.get(val)!;

    const match = EXTRACTABLE_DATA_URL_RE.exec(val);
    if (!match) return val;

    const mimeType = match[1].toLowerCase();
    let bytes: Uint8Array;
    try {
      bytes = base64ToUint8Array(match[2]);
    } catch {
      return val;
    }

    const digest = await sha256Hex(bytes);
    const ext = mimeToExtension(mimeType);
    const relPath = `media/${digest.slice(0, 24)}.${ext}`;
    const ref = `${ZIP_MEDIA_REF_PREFIX}${relPath}`;

    if (!mediaBinaryMap.has(relPath)) {
      mediaBinaryMap.set(relPath, bytes);
      mediaFilesMeta[relPath] = {
        sha256: digest,
        mimeType,
        size: bytes.byteLength,
      };
    }

    dataUrlMemo.set(val, ref);
    return ref;
  };

  const walk = async (node: any): Promise<void> => {
    if (!isPlainWalkable(node)) return;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const cur = node[i];
        if (typeof cur === 'string') {
          if (cur.length >= 2048 && cur.startsWith('data:')) {
            node[i] = await extractString(cur);
          }
        } else if (isPlainWalkable(cur)) {
          await walk(cur);
        }
      }
      return;
    }

    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = node[k];
      if (typeof v === 'string') {
        if (v.length >= 2048 && v.startsWith('data:')) {
          node[k] = await extractString(v);
        }
      } else if (isPlainWalkable(v)) {
        await walk(v);
      }
    }
  };

  await walk(clonedPayload);

  const backupJsonBytes = strToU8(JSON.stringify(clonedPayload));
  const backupSha256 = await sha256Hex(backupJsonBytes);

  const exportedAt =
    typeof clonedPayload.exportedAt === 'string' && clonedPayload.exportedAt
      ? clonedPayload.exportedAt
      : new Date().toISOString();

  const totalCharacters = Array.isArray(clonedPayload.characters)
    ? clonedPayload.characters.length
    : Number(clonedPayload.totalCharacters || 0);

  const manifestCore: Omit<BackupZipManifest, 'integritySeal'> = {
    format: BACKUP_ZIP_FORMAT,
    version: BACKUP_ZIP_VERSION,
    app: 'Where is my ficha',
    exportedAt,
    totalCharacters,
    mediaCount: mediaBinaryMap.size,
    backupSha256,
    mediaFiles: mediaFilesMeta,
  };

  const integritySeal = await hmacSha256Hex(
    getBackupIntegrityKeyBytes(),
    buildCanonicalSealInput(manifestCore)
  );

  const manifest: BackupZipManifest = {
    ...manifestCore,
    integritySeal,
  };

  const manifestBytes = strToU8(JSON.stringify(manifest, null, 2));

  // Construir mapa para fflate.zipSync:
  // - JSON comprimido con DEFLATE nivel 6
  // - Imágenes/medios ya comprimidos almacenados en modo Store (nivel 0) para velocidad instantánea
  const zipEntries: Record<string, [Uint8Array, { level: 0 | 6 }]> = {
    'manifest.json': [manifestBytes, { level: 6 }],
    'backup.json': [backupJsonBytes, { level: 6 }],
  };

  for (const [relPath, bytes] of mediaBinaryMap.entries()) {
    zipEntries[relPath] = [bytes, { level: 0 }];
  }

  const zipBytes = zipSync(zipEntries);
  return { zipBytes, manifest };
}

/**
 * Desempaqueta y verifica estrictamente la integridad criptográfica de un archivo .wimsf.zip.
 * RECHAZA el archivo si falta algún elemento, si sobra algún archivo inyectado o si se alteró
 * un solo byte de manifest.json, backup.json o cualquier archivo de media/.
 */
export async function unpackAndVerifyBackupZipCore(zipInput: Uint8Array): Promise<{
  payload: Record<string, any>;
  manifest: BackupZipManifest;
  verified: true;
}> {
  if (!zipInput || zipInput.byteLength < 22 || !hasZipMagicBytes(zipInput)) {
    throw new BackupIntegrityError(
      'INVALID_ARCHIVE',
      'Archivo rechazado: solo se admiten copias de seguridad empaquetadas en formato .zip válido (no archivos sueltos).'
    );
  }

  let unzipped: Record<string, Uint8Array>;
  try {
    let totalBytes = 0;
    let entryCount = 0;
    unzipped = unzipSync(zipInput, {
      filter: (file) => {
        entryCount++;
        if (entryCount > MAX_ZIP_ENTRIES) {
          throw new BackupIntegrityError('ZIP_LIMIT', 'El archivo .zip supera el límite permitido de entradas.');
        }
        totalBytes += file.originalSize || 0;
        if (totalBytes > MAX_UNCOMPRESSED_ZIP_BYTES) {
          throw new BackupIntegrityError('ZIP_LIMIT', 'El archivo .zip supera el tamaño máximo seguro permitido.');
        }
        return true;
      },
    });
  } catch (err) {
    if (err instanceof BackupIntegrityError) throw err;
    throw new BackupIntegrityError(
      'CORRUPT_ZIP',
      'Copia de seguridad rechazada: el archivo .zip está dañado o no es un paquete válido.'
    );
  }

  const entryPaths = Object.keys(unzipped);
  for (const p of entryPaths) {
    if (!isSafeArchiveEntryPath(p)) {
      throw new BackupIntegrityError(
        'UNSAFE_PATH',
        'Copia de seguridad rechazada: el paquete contiene rutas de archivo inseguras o manipuladas.'
      );
    }
  }

  const manifestBytes = unzipped['manifest.json'];
  const backupBytes = unzipped['backup.json'];

  if (!manifestBytes || !backupBytes) {
    throw new BackupIntegrityError(
      'MISSING_CORE_FILES',
      'Copia de seguridad rechazada: el archivo .zip no corresponde a un respaldo oficial de Where is my Ficha.'
    );
  }

  let manifest: BackupZipManifest;
  try {
    manifest = JSON.parse(strFromU8(manifestBytes));
  } catch {
    throw new BackupIntegrityError(
      'CORRUPT_MANIFEST',
      'Copia de seguridad rechazada: manifest.json está corrupto o fue alterado.'
    );
  }

  if (
    !manifest ||
    manifest.format !== BACKUP_ZIP_FORMAT ||
    manifest.version !== BACKUP_ZIP_VERSION ||
    typeof manifest.backupSha256 !== 'string' ||
    typeof manifest.integritySeal !== 'string' ||
    !manifest.mediaFiles ||
    typeof manifest.mediaFiles !== 'object'
  ) {
    throw new BackupIntegrityError(
      'INVALID_MANIFEST',
      'Copia de seguridad rechazada: estructura de manifiesto inválida o adulterada.'
    );
  }

  // 1. Verificar sello criptográfico HMAC-SHA256 del manifiesto ANTES de confiar en los hashes
  const expectedSeal = await hmacSha256Hex(
    getBackupIntegrityKeyBytes(),
    buildCanonicalSealInput({
      format: manifest.format,
      version: manifest.version,
      app: manifest.app,
      exportedAt: manifest.exportedAt,
      totalCharacters: manifest.totalCharacters,
      mediaCount: manifest.mediaCount,
      backupSha256: manifest.backupSha256,
      mediaFiles: manifest.mediaFiles,
    })
  );

  if (!timingSafeEqualHex(manifest.integritySeal, expectedSeal)) {
    throw new BackupIntegrityError(
      'TAMPERED_SEAL',
      'Copia de seguridad rechazada: el archivo fue modificado manualmente o está corrupto (sello de integridad inválido).'
    );
  }

  // 2. Verificar que no haya archivos extra inyectados ni archivos faltantes
  const expectedMediaPaths = Object.keys(manifest.mediaFiles);
  if (expectedMediaPaths.length !== manifest.mediaCount) {
    throw new BackupIntegrityError(
      'TAMPERED_COUNT',
      'Copia de seguridad rechazada: el número de archivos multimedia no coincide con el manifiesto sellado.'
    );
  }

  const expectedEntrySet = new Set<string>(['manifest.json', 'backup.json', ...expectedMediaPaths]);
  // Ignorar únicamente entradas de directorio vacías "media/" si algún compresor las creara; cualquier archivo extra se rechaza
  const nonDirEntries = entryPaths.filter((p) => !p.endsWith('/'));
  if (nonDirEntries.length !== expectedEntrySet.size) {
    throw new BackupIntegrityError(
      'TAMPERED_ENTRIES',
      'Copia de seguridad rechazada: se detectaron archivos añadidos o eliminados dentro del .zip.'
    );
  }
  for (const p of nonDirEntries) {
    if (!expectedEntrySet.has(p)) {
      throw new BackupIntegrityError(
        'UNEXPECTED_FILE',
        `Copia de seguridad rechazada: archivo no autorizado detectado dentro del paquete (${p}).`
      );
    }
  }

  // 3. Verificar SHA-256 exacto de backup.json
  const actualBackupSha = await sha256Hex(backupBytes);
  if (!timingSafeEqualHex(actualBackupSha, manifest.backupSha256)) {
    throw new BackupIntegrityError(
      'TAMPERED_BACKUP_JSON',
      'Copia de seguridad rechazada: los datos internos fueron modificados o alterados (hash SHA-256 no coincide).'
    );
  }

  // 4. Verificar SHA-256 y tamaño exacto de CADA archivo binario en media/
  const mediaDataUrlCache = new Map<string, string>();
  for (const relPath of expectedMediaPaths) {
    const fileBytes = unzipped[relPath];
    const meta = manifest.mediaFiles[relPath];
    if (!fileBytes || !meta) {
      throw new BackupIntegrityError(
        'MISSING_MEDIA',
        `Copia de seguridad rechazada: falta un recurso multimedia requerido (${relPath}).`
      );
    }
    if (fileBytes.byteLength !== meta.size) {
      throw new BackupIntegrityError(
        'TAMPERED_MEDIA_SIZE',
        'Copia de seguridad rechazada: un archivo multimedia interno fue alterado.'
      );
    }
    const actualMediaSha = await sha256Hex(fileBytes);
    if (!timingSafeEqualHex(actualMediaSha, meta.sha256)) {
      throw new BackupIntegrityError(
        'TAMPERED_MEDIA_HASH',
        'Copia de seguridad rechazada: un archivo multimedia interno fue modificado o reemplazado.'
      );
    }
    const refKey = `${ZIP_MEDIA_REF_PREFIX}${relPath}`;
    mediaDataUrlCache.set(refKey, `data:${meta.mimeType};base64,${uint8ArrayToBase64(fileBytes)}`);
  }

  // 5. Parsear backup.json y rehidratar referencias `zip-media://` a Data URLs listas para restaurar
  let payload: Record<string, any>;
  try {
    payload = JSON.parse(strFromU8(backupBytes));
  } catch {
    throw new BackupIntegrityError(
      'CORRUPT_BACKUP_JSON',
      'Copia de seguridad rechazada: backup.json no es un JSON válido.'
    );
  }

  const restoreRefs = (node: any): void => {
    if (!isPlainWalkable(node)) return;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const cur = node[i];
        if (typeof cur === 'string' && cur.startsWith(ZIP_MEDIA_REF_PREFIX)) {
          const restored = mediaDataUrlCache.get(cur);
          if (!restored) {
            throw new BackupIntegrityError(
              'DANGLING_MEDIA_REF',
              'Copia de seguridad rechazada: referencia multimedia faltante o alterada.'
            );
          }
          node[i] = restored;
        } else if (isPlainWalkable(cur)) {
          restoreRefs(cur);
        }
      }
      return;
    }

    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = node[k];
      if (typeof v === 'string' && v.startsWith(ZIP_MEDIA_REF_PREFIX)) {
        const restored = mediaDataUrlCache.get(v);
        if (!restored) {
          throw new BackupIntegrityError(
            'DANGLING_MEDIA_REF',
            'Copia de seguridad rechazada: referencia multimedia faltante o alterada.'
          );
        }
        node[k] = restored;
      } else if (isPlainWalkable(v)) {
        restoreRefs(v);
      }
    }
  };

  restoreRefs(payload);

  return {
    payload,
    manifest,
    verified: true,
  };
}
