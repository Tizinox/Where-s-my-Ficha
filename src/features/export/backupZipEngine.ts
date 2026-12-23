/**
 * @file src/features/export/backupZipEngine.ts
 * API asíncrona de copias de seguridad .wimsf.zip respaldada por Web Worker dedicado
 * con fallback transparente en entornos sin Worker (ej. Vitest/jsdom).
 */

import {
  packBackupZipCore,
  unpackAndVerifyBackupZipCore,
  BackupIntegrityError,
  isAllowedBackupArchiveName,
  hasZipMagicBytes,
  BACKUP_FILE_ACCEPT,
  BACKUP_ZIP_FORMAT,
  ZIP_MEDIA_REF_PREFIX,
  type BackupZipManifest,
} from './backupZipCore.ts';

export {
  BackupIntegrityError,
  isAllowedBackupArchiveName,
  hasZipMagicBytes,
  BACKUP_FILE_ACCEPT,
  BACKUP_ZIP_FORMAT,
  ZIP_MEDIA_REF_PREFIX,
  type BackupZipManifest,
};

let _backupWorker: Worker | null = null;
let _backupWorkerDisabled = false;
let _workerJobId = 0;
const _pendingJobs = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();

function getBackupWorker(): Worker | null {
  if (_backupWorkerDisabled) return null;
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;

  if (_backupWorker) return _backupWorker;
  try {
    const worker = new Worker(new URL('./backupZip.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<any>) => {
      const msg = event.data;
      const job = _pendingJobs.get(msg?.id);
      if (!job) return;
      _pendingJobs.delete(msg.id);
      if (msg.ok) {
        job.resolve(msg);
      } else {
        job.reject(new BackupIntegrityError(msg?.code || 'INTEGRITY_ERROR', msg?.error || 'Copia de seguridad rechazada.'));
      }
    };
    worker.onerror = () => {
      _backupWorkerDisabled = true;
      for (const job of _pendingJobs.values()) {
        job.reject(new Error('WORKER_UNAVAILABLE'));
      }
      _pendingJobs.clear();
      try {
        worker.terminate();
      } catch {
        // Ignorar
      }
      _backupWorker = null;
    };
    _backupWorker = worker;
    return worker;
  } catch {
    _backupWorkerDisabled = true;
    return null;
  }
}

async function runPackInWorker(payload: Record<string, any>): Promise<{ zipBytes: Uint8Array; manifest: BackupZipManifest } | null> {
  const worker = getBackupWorker();
  if (!worker) return null;

  const id = ++_workerJobId;
  return new Promise((resolve, reject) => {
    _pendingJobs.set(id, {
      resolve: (msg) => resolve({ zipBytes: new Uint8Array(msg.zipBuffer), manifest: msg.manifest }),
      reject,
    });
    try {
      worker.postMessage({ id, action: 'pack', payload });
    } catch (err) {
      _pendingJobs.delete(id);
      reject(err);
    }
  });
}

async function runUnpackInWorker(zipBytes: Uint8Array): Promise<{ payload: Record<string, any>; manifest: BackupZipManifest; verified: true } | null> {
  const worker = getBackupWorker();
  if (!worker) return null;

  const id = ++_workerJobId;
  const copy = new Uint8Array(zipBytes.byteLength);
  copy.set(zipBytes);

  return new Promise((resolve, reject) => {
    _pendingJobs.set(id, {
      resolve: (msg) => resolve({ payload: msg.payload, manifest: msg.manifest, verified: true }),
      reject,
    });
    try {
      worker.postMessage({ id, action: 'unpack', zipBuffer: copy.buffer }, [copy.buffer]);
    } catch (err) {
      _pendingJobs.delete(id);
      reject(err);
    }
  });
}

async function toUint8Array(input: File | Blob | ArrayBuffer | Uint8Array): Promise<Uint8Array> {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (typeof (input as Blob).arrayBuffer === 'function') {
    const buf = await (input as Blob).arrayBuffer();
    return new Uint8Array(buf);
  }
  return await new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo binario.'));
    reader.readAsArrayBuffer(input as Blob);
  });
}

/**
 * Empaqueta la copia de seguridad completa en un archivo `.wimsf.zip` sellado criptográficamente.
 */
export async function packFullBackupZip(payload: Record<string, any>): Promise<{
  blob: Blob;
  filename: string;
  manifest: BackupZipManifest;
  zipBytes: number;
  mediaCount: number;
}> {
  let packed: { zipBytes: Uint8Array; manifest: BackupZipManifest } | null = null;
  try {
    packed = await runPackInWorker(payload);
  } catch (err: any) {
    if (err?.message !== 'WORKER_UNAVAILABLE') {
      // Fallback seguro si el worker falló al inicializarse
      console.warn('[backupZipEngine] Fallback al hilo principal para empaquetado ZIP:', err);
    }
  }

  if (!packed) {
    packed = await packBackupZipCore(payload);
  }

  const blob = new Blob([packed.zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `superficha_backup_completo_${timestamp}.wimsf.zip`;

  return {
    blob,
    filename,
    manifest: packed.manifest,
    zipBytes: packed.zipBytes.byteLength,
    mediaCount: packed.manifest.mediaCount,
  };
}

/**
 * Valida estrictamente que el archivo sea un .zip / .wimsf.zip sellado y sin alteraciones,
 * lo desempaqueta en un Web Worker y devuelve el payload verificado.
 */
export async function unpackAndVerifyBackupZip(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array
): Promise<{
  payload: Record<string, any>;
  manifest: BackupZipManifest;
  verified: true;
}> {
  // Validación estricta de extensión cuando proviene de un File del sistema (rechaza archivos sueltos)
  if (typeof File !== 'undefined' && fileOrBuffer instanceof File) {
    if (!isAllowedBackupArchiveName(fileOrBuffer.name)) {
      throw new BackupIntegrityError(
        'LOOSE_FILE_REJECTED',
        'Archivo rechazado: solo se aceptan copias de seguridad empaquetadas (.zip / .wimsf.zip). No se admiten archivos sueltos.'
      );
    }
  }

  const bytes = await toUint8Array(fileOrBuffer);

  if (!hasZipMagicBytes(bytes)) {
    throw new BackupIntegrityError(
      'LOOSE_FILE_REJECTED',
      'Archivo rechazado: el archivo no es un contenedor .zip válido. No se aceptan archivos sueltos ni renombrados.'
    );
  }

  try {
    const workerRes = await runUnpackInWorker(bytes);
    if (workerRes) return workerRes;
  } catch (err: any) {
    if (err instanceof BackupIntegrityError) {
      throw err;
    }
    if (err?.message !== 'WORKER_UNAVAILABLE') {
      console.warn('[backupZipEngine] Fallback al hilo principal para verificación ZIP:', err);
    }
  }

  return await unpackAndVerifyBackupZipCore(bytes);
}
