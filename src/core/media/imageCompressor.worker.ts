/**
 * @file src/core/media/imageCompressor.worker.ts
 * Web Worker dedicado para redimensionar y comprimir imágenes a WebP (con fallback PNG)
 * usando createImageBitmap + OffscreenCanvas fuera del hilo principal.
 */

interface CompressRequest {
  id: number;
  blob: Blob;
  maxWidth: number;
  maxHeight: number;
  quality: number;
}

interface CompressResponse {
  id: number;
  ok: boolean;
  dataUrl?: string;
  compressedBytes?: number;
  width?: number;
  height?: number;
  error?: string;
}

function blobToDataUrlSyncFallback(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('FileReader no devolvió un Data URL válido'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Error leyendo Blob en worker'));
    reader.readAsDataURL(blob);
  });
}

self.onmessage = async (event: MessageEvent<CompressRequest>) => {
  const { id, blob, maxWidth, maxHeight, quality } = event.data;

  try {
    if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas === 'undefined') {
      throw new Error('OffscreenCanvas o createImageBitmap no disponible en este Worker');
    }

    const bitmap = await createImageBitmap(blob);
    try {
      let width = bitmap.width;
      let height = bitmap.height;

      const scaleW = maxWidth > 0 && width > maxWidth ? maxWidth / width : 1;
      const scaleH = maxHeight > 0 && height > maxHeight ? maxHeight / height : 1;
      const scale = Math.min(scaleW, scaleH, 1);
      if (scale < 1) {
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }

      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('No se pudo obtener contexto 2D de OffscreenCanvas');
      }
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);

      let outBlob: Blob;
      try {
        outBlob = await canvas.convertToBlob({ type: 'image/webp', quality });
        if (!outBlob || outBlob.type !== 'image/webp') {
          outBlob = await canvas.convertToBlob({ type: 'image/png' });
        }
      } catch {
        outBlob = await canvas.convertToBlob({ type: 'image/png' });
      }

      const dataUrl = await blobToDataUrlSyncFallback(outBlob);
      const response: CompressResponse = {
        id,
        ok: true,
        dataUrl,
        compressedBytes: outBlob.size,
        width,
        height,
      };
      self.postMessage(response);
    } finally {
      bitmap.close();
    }
  } catch (err: any) {
    const response: CompressResponse = {
      id,
      ok: false,
      error: err?.message || 'Error comprimiendo imagen en Worker',
    };
    self.postMessage(response);
  }
};
