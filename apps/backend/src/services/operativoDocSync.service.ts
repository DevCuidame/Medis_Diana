// ============================================================
// apps/backend/src/services/operativoDocSync.service.ts
// Un servicio OPERATIVO activo y con sesión se publica solo en CuidameDoc.
// Excepciones, para que nunca salga duplicado:
//   - si ya tiene un comercial publicado, lo representa el comercial;
//   - si otra fila del catálogo con el mismo nombre ya está publicada (la web
//     crea un operativo por cada sesión repetida).
// ============================================================

import { pool } from '@config/database.js';
import { ServiceCatalogRepository } from '@repositories/services.repository.js';
import { ServiceCommercialRepository } from '@repositories/serviceCommercial.repository.js';
import { ensureDocSync, type EnsureDocSyncResult } from './docServiceSync.service.js';

export interface SyncOperativoOptions {
  /** true: si ya está publicado, actualizarlo (CuidameDoc no edita: borra y crea). */
  refresh: boolean;
  /** Nombre antes de la edición: al renombrar un grupo evita que una sesión hermana publique otra copia. */
  previousName?: string | null;
}

const normalize = (name: string): string => name.trim().toLowerCase();

// Las sincronizaciones van en fila: "actualizar" es borrar + crear, y dos a la vez sobre
// sesiones hermanas podrían publicar dos copias en ese intervalo.
let queue: Promise<unknown> = Promise.resolve();

export function syncOperativoToDoc(operativoId: string, options: SyncOperativoOptions): Promise<EnsureDocSyncResult> {
  const run = queue.then(() => sync(operativoId, options));
  queue = run;
  return run;
}

async function currentDocId(operativoId: string): Promise<number | null> {
  const { rows } = await pool.query('SELECT doc_prof_service_id FROM service_catalog WHERE id = $1', [operativoId]);
  return rows[0]?.doc_prof_service_id ?? null;
}

async function siblingIsPublished(operativoId: string, names: string[]): Promise<boolean> {
  const { rows } = await pool.query(
    `SELECT 1 AS found FROM service_catalog
      WHERE id <> $1 AND doc_prof_service_id IS NOT NULL AND lower(trim(service_name)) = ANY($2) LIMIT 1`,
    [operativoId, names]
  );
  return rows.length > 0;
}

/** Nunca lanza: el guardado local ya ocurrió y un fallo de CuidameDoc no debe tumbarlo. */
async function sync(operativoId: string, { refresh, previousName }: SyncOperativoOptions): Promise<EnsureDocSyncResult> {
  try {
    const operativo = await ServiceCatalogRepository.findWithRepresentativeOffer(operativoId);
    if (!operativo) return { ok: true };

    const commercials = await ServiceCommercialRepository.findPublishedByOperativoId(operativoId);
    const offer = operativo.representativeOffer;
    const shouldPublish = operativo.isActive && offer !== null && commercials.length === 0;
    const publishedId = await currentDocId(operativoId);

    const params = {
      targetTable: 'service_catalog' as const,
      targetId: operativoId,
      serviceName: operativo.serviceName,
      description: operativo.description ?? null,
      durationMinutes: offer?.durationMinutes ?? 0,
      categoryGroup: operativo.categoryGroup ?? '01 Consulta externa',
      price: operativo.basePrice,
      professionalUserId: offer?.professionalUserId ?? null,
    };

    if (!shouldPublish) {
      return publishedId === null ? { ok: true } : await ensureDocSync({ ...params, active: false });
    }
    if (publishedId !== null) {
      return refresh ? await ensureDocSync({ ...params, active: true }) : { ok: true };
    }
    const names = [operativo.serviceName, previousName].filter((n): n is string => !!n).map(normalize);
    if (await siblingIsPublished(operativoId, names)) return { ok: true };
    return await ensureDocSync({ ...params, active: true });
  } catch (err: unknown) {
    return { ok: false, error: (err as Error).message };
  }
}
