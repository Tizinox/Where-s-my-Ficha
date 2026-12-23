/**
 * @file src/features/export/backupZip.worker.ts
 * Web Worker dedicado para comprimir, sellar (HMAC-SHA256) y verificar copias de seguridad .wimsf.zip
 * sin bloquear el hilo principal de la interfaz.
 */

import { packBackupZipCore, unpackAndVerifyBackupZipCore, BackupIntegrityError } from './backupZipCore.ts';

type WorkerRequest =
  | { id: number; action: 'pack'; payload: Record<string, any> }
  | { id: number; action: 'unpack'; zipBuffer: ArrayBuffer };

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;

  try {
    if (req.action === 'pack') {
      const { zipBytes, manifest } = await packBackupZipCore(req.payload);
      const copy = new Uint8Array(zipBytes.byteLength);
      copy.set(zipBytes);
      (self as any).postMessage(
        {
          id: req.id,
          ok: true,
          zipBuffer: copy.buffer,
          manifest,
        },
        [copy.buffer]
      );
      return;
    }

    if (req.action === 'unpack') {
      const bytes = new Uint8Array(req.zipBuffer);
      const result = await unpackAndVerifyBackupZipCore(bytes);
      (self as any).postMessage({
        id: req.id,
        ok: true,
        payload: result.payload,
        manifest: result.manifest,
        verified: true,
      });
      return;
    }

    (self as any).postMessage({
      id: (req as any)?.id,
      ok: false,
      code: 'UNKNOWN_ACTION',
      error: 'Acción no reconocida en Backup ZIP Worker.',
    });
  } catch (err: any) {
    (self as any).postMessage({
      id: req?.id,
      ok: false,
      code: err instanceof BackupIntegrityError ? err.code : 'WORKER_ERROR',
      error: err?.message || 'Error procesando el archivo de copia de seguridad .zip.',
    });
  }
};
