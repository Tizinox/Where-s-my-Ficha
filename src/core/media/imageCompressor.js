/**
 * utils/imageCompressor.js
 * Helper reutilizable para comprimir imagenes usando la Canvas API.
 * Redimensiona a max 1080px, convierte a WebP.
 */

const MAX_SIZE = 1080;
const WEBP_QUALITY = 0.88;

/**
 * Comprime una imagen a WebP con maximo maxSize px en cualquier dimension.
 * Para GIFs animados, captura el primer frame como imagen estatica WebP.
 * @param {File} file
 * @param {{ maxSize?: number, quality?: number }} [options]
 * @returns {Promise<string>} DataURL en formato WebP
 */
export async function compressImage(file, options = {}) {
  const maxSize = Number(options?.maxSize) > 0 ? Number(options.maxSize) : MAX_SIZE;
  const quality = Number(options?.quality) > 0 && Number(options?.quality) <= 1
    ? Number(options.quality)
    : WEBP_QUALITY;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        if (width >= height) {
          height = Math.round((height / width) * maxSize);
          width = maxSize;
        } else {
          width = Math.round((width / height) * maxSize);
          height = maxSize;
        }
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
 * Comprime una imagen y retorna el DataURL junto con estadisticas de tamanio.
 * @param {File} file
 * @returns {Promise<{dataUrl: string, originalKB: number, compressedKB: number}>}
 */
export async function compressImageWithStats(file) {
  const dataUrl = await compressImage(file);
  const originalKB = Math.round(file.size / 1024);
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
