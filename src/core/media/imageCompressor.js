/**
 * utils/imageCompressor.js
 * Motor de compresión de imágenes con pool de Web Workers (OffscreenCanvas + createImageBitmap)
 * para procesar lotes masivos sin bloquear la interfaz, con fallback transparente a Canvas 2D.
 */

const MAX_SIZE = 1080;
const WEBP_QUALITY = 0.88;
const MAX_WORKERS = 2;

let _workerPool = [];
let _workerDisabled = false;
let _nextWorkerIdx = 0;
let _jobSeq = 0;

function canUseImageWorker() {
  if (_workerDisabled) return false;
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return false;
  if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function') return false;
  return true;
}

function getWorkerSlot() {
  if (!canUseImageWorker()) return null;
  try {
    if (_workerPool.length < MAX_WORKERS) {
      const worker = new Worker(new URL('./imageCompressor.worker.ts', import.meta.url), { type: 'module' });
      const slot = { worker, pending: new Map() };
      worker.onmessage = (event) => {
        const msg = event.data;
        const job = slot.pending.get(msg?.id);
        if (!job) return;
        slot.pending.delete(msg.id);
        if (msg.ok && msg.dataUrl) {
          job.resolve(msg.dataUrl);
        } else {
          job.reject(new Error(msg?.error || 'Worker compression failed'));
        }
      };
      worker.onerror = (err) => {
        // Si el worker falla al arrancar (CSP/entorno), deshabilitar y resolver vía fallback Canvas
        _workerDisabled = true;
        for (const job of slot.pending.values()) {
          job.reject(err);
        }
        slot.pending.clear();
        try { worker.terminate(); } catch { /* ignorar */ }
        _workerPool = _workerPool.filter((s) => s !== slot);
      };
      _workerPool.push(slot);
      return slot;
    }
    const slot = _workerPool[_nextWorkerIdx % _workerPool.length];
    _nextWorkerIdx = (_nextWorkerIdx + 1) % _workerPool.length;
    return slot;
  } catch {
    _workerDisabled = true;
    return null;
  }
}

function compressInWorker(file, maxWidth, maxHeight, quality) {
  const slot = getWorkerSlot();
  if (!slot) return null;
  const id = ++_jobSeq;
  return new Promise((resolve, reject) => {
    slot.pending.set(id, { resolve, reject });
    try {
      slot.worker.postMessage({ id, blob: file, maxWidth, maxHeight, quality });
    } catch (err) {
      slot.pending.delete(id);
      reject(err);
    }
  });
}

function compressOnMainThread(file, maxWidth, maxHeight, quality) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      let { width, height } = img;
      const scaleW = maxWidth > 0 && width > maxWidth ? maxWidth / width : 1;
      const scaleH = maxHeight > 0 && height > maxHeight ? maxHeight / height : 1;
      const scale = Math.min(scaleW, scaleH, 1);
      if (scale < 1) {
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      // WebP preserva el canal alfa (transparencia); si el navegador no soporta WebP, caer a PNG (jamás JPEG)
      let dataUrl = canvas.toDataURL('image/webp', quality);
      if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/png');
      }

      // Cleanup for Garbage Collection
      URL.revokeObjectURL(objectUrl);
      canvas.width = 0;
      canvas.height = 0;
      img.src = '';

      resolve(dataUrl);
    };

    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };

    img.src = objectUrl;
  });
}

/**
 * Comprime una imagen a WebP fuera del hilo principal (Web Worker) con fallback automático a Canvas 2D.
 * Para GIFs animados, captura el primer frame como imagen estática WebP.
 * @param {File|Blob} file
 * @param {{ maxSize?: number, maxWidth?: number, maxHeight?: number, quality?: number }} [options]
 * @returns {Promise<string>} DataURL en formato WebP
 */
export async function compressImage(file, options = {}) {
  const defaultMax = Number(options?.maxSize) > 0 ? Number(options.maxSize) : MAX_SIZE;
  const maxWidth = Number(options?.maxWidth) > 0 ? Number(options.maxWidth) : defaultMax;
  const maxHeight = Number(options?.maxHeight) > 0 ? Number(options.maxHeight) : defaultMax;
  const quality = Number(options?.quality) > 0 && Number(options?.quality) <= 1
    ? Number(options.quality)
    : WEBP_QUALITY;

  const workerPromise = compressInWorker(file, maxWidth, maxHeight, quality);
  if (workerPromise) {
    try {
      return await workerPromise;
    } catch {
      // Fallback silencioso a Canvas en el hilo principal si un formato concreto falla en createImageBitmap
    }
  }

  return await compressOnMainThread(file, maxWidth, maxHeight, quality);
}

/**
 * Comprime una imagen y retorna el DataURL junto con estadísticas de tamaño.
 * Admite tanto `(file)` como `(file, maxWidth, maxHeight)` o `(file, options)`.
 * @param {File|Blob} file
 * @param {number|{ maxSize?: number, maxWidth?: number, maxHeight?: number, quality?: number }} [maxWidthOrOptions]
 * @param {number} [maxHeight]
 * @returns {Promise<{dataUrl: string, originalKB: number, compressedKB: number}>}
 */
export async function compressImageWithStats(file, maxWidthOrOptions, maxHeight) {
  let options = {};
  if (typeof maxWidthOrOptions === 'object' && maxWidthOrOptions !== null) {
    options = maxWidthOrOptions;
  } else if (Number(maxWidthOrOptions) > 0) {
    options = {
      maxWidth: Number(maxWidthOrOptions),
      maxHeight: Number(maxHeight) > 0 ? Number(maxHeight) : Number(maxWidthOrOptions),
    };
  }
  const dataUrl = await compressImage(file, options);
  const originalKB = Math.round((file?.size || 0) / 1024);
  const base64Data = dataUrl.split(',')[1] || '';
  const compressedKB = Math.round((base64Data.length * 3 / 4) / 1024);
  return { dataUrl, originalKB, compressedKB };
}

/**
 * Lee un archivo como DataURL sin modificar sus bytes (ideal para GIFs animados, WebP animados o SVGs)
 * @param {File|Blob} file
 * @returns {Promise<string>}
 */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

const IMAGE_EXT_REGEX = /\.(png|jpe?g|gif|webp|avif|bmp|svg|ico|apng)$/i;

/**
 * Infiere el MIME de imagen a partir del tipo declarado o de la extensión del archivo
 * (en Windows, archivos .webp/.gif pueden llegar con file.type vacío).
 * @param {File|Blob} file
 * @returns {string}
 */
export function inferImageMime(file) {
  if (!file) return '';
  if (file.type && file.type.startsWith('image/')) return file.type;
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.gif')) return 'image/gif';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.png') || name.endsWith('.apng')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.avif')) return 'image/avif';
  if (name.endsWith('.svg')) return 'image/svg+xml';
  if (name.endsWith('.bmp')) return 'image/bmp';
  if (name.endsWith('.ico')) return 'image/x-icon';
  return '';
}

/**
 * Valida si un File/Blob es una imagen admitida (incluyendo fallback por extensión para .webp/.gif).
 * @param {File|Blob} file
 * @returns {boolean}
 */
export function isValidImageFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('image/')) return true;
  return IMAGE_EXT_REGEX.test(String(file.name || ''));
}

/**
 * Detecta si un archivo WebP es animado leyendo su cabecera binaria RIFF/WEBP (flag VP8X 0x02 o chunk ANIM).
 * @param {File|Blob} file
 * @returns {Promise<boolean>}
 */
export async function isAnimatedWebpFile(file) {
  if (!file) return false;
  const mime = inferImageMime(file);
  const name = String(file.name || '').toLowerCase();
  if (mime !== 'image/webp' && !name.endsWith('.webp')) return false;
  if (typeof file.slice !== 'function') return false;
  try {
    const headerBlob = file.slice(0, 64);
    let buf;
    if (typeof headerBlob.arrayBuffer === 'function') {
      buf = await headerBlob.arrayBuffer();
    } else {
      buf = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsArrayBuffer(headerBlob);
      });
    }
    const bytes = new Uint8Array(buf);
    if (bytes.length < 21) return false;
    // RIFF....WEBP
    if (
      bytes[0] !== 0x52 || bytes[1] !== 0x49 || bytes[2] !== 0x46 || bytes[3] !== 0x46 ||
      bytes[8] !== 0x57 || bytes[9] !== 0x45 || bytes[10] !== 0x42 || bytes[11] !== 0x50
    ) {
      return false;
    }
    // Chunk VP8X con bit de animación (0x02 en byte 20)
    if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x58) {
      if ((bytes[20] & 0x02) !== 0) return true;
    }
    // Fallback: buscar chunk 'ANIM' en los primeros bytes
    for (let i = 12; i <= bytes.length - 4; i++) {
      if (bytes[i] === 0x41 && bytes[i + 1] === 0x4e && bytes[i + 2] === 0x49 && bytes[i + 3] === 0x4d) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Determina si un archivo es una imagen animada (GIF o WebP animado) que debe preservar sus fotogramas sin pasar por canvas.
 * @param {File|Blob} file
 * @returns {Promise<boolean>}
 */
export async function isAnimatedImageFile(file) {
  if (!file) return false;
  const mime = inferImageMime(file);
  const name = String(file.name || '').toLowerCase();
  if (mime === 'image/gif' || name.endsWith('.gif')) return true;
  return await isAnimatedWebpFile(file);
}
