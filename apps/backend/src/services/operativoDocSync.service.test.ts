// Pruebas SIN base de datos ni red: repositorios, pool y fetch simulados.
import { test, after, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '@config/database.js';
import { ServiceCatalogRepository } from '@repositories/services.repository.js';
import { ServiceCommercialRepository } from '@repositories/serviceCommercial.repository.js';
import { syncOperativoToDoc } from './operativoDocSync.service.js';

after(async () => { await pool.end(); });

interface World {
  isActive?: boolean;
  hasOffer?: boolean;
  publishedCommercials?: number;
  docIds?: Record<string, number | null>;
  /** nombres (en minúscula) que ya publica OTRA fila del catálogo */
  siblingNames?: string[];
}

function world(t: TestContext, w: World = {}) {
  const docIds: Record<string, number | null> = { op1: null, ...(w.docIds ?? {}) };
  const calls: Array<{ method: string; url: string; body?: any }> = [];
  let nextId = 500;

  t.mock.method(ServiceCatalogRepository, 'findWithRepresentativeOffer', async (id: string) => ({
    id, serviceName: 'Salud de la mujer', description: 'Control integral', categoryGroup: '01', basePrice: 200000,
    isActive: w.isActive ?? true,
    representativeOffer: (w.hasOffer ?? true) ? { durationMinutes: 30, professionalUserId: null } : null,
  }));
  t.mock.method(ServiceCommercialRepository, 'findPublishedByOperativoId', async () =>
    Array.from({ length: w.publishedCommercials ?? 0 }, (_, i) => ({ id: `c${i}`, isActive: true }) as any));
  t.mock.method(pool, 'query', (async (sql: string, params: any[] = []) => {
    if (/^\s*SELECT doc_prof_service_id FROM service_catalog/i.test(sql)) return { rows: [{ doc_prof_service_id: docIds[params[0]] ?? null }] };
    if (/^\s*UPDATE service_catalog SET doc_prof_service_id/i.test(sql)) { docIds[params[1]] = params[0]; return { rows: [] }; }
    if (/lower\(trim\(service_name\)\)/i.test(sql)) {
      const names: string[] = params[1];
      const published = new Set(w.siblingNames ?? []);
      // otra fila publicada en esta misma corrida también cuenta como hermana
      for (const [id, doc] of Object.entries(docIds)) if (id !== params[0] && doc != null) published.add('salud de la mujer');
      return { rows: names.some((n) => published.has(n)) ? [{ found: 1 }] : [] };
    }
    throw new Error(`SQL inesperado: ${sql}`);
  }) as any);
  t.mock.method(globalThis, 'fetch', (async (url: any, init: any = {}) => {
    const u = String(url);
    if (u.includes('/auth/')) return new Response(JSON.stringify({ success: true, data: { accessToken: 'tok', token: 'tok' } }), { status: 200 });
    calls.push({ method: init.method, url: u, body: init.body ? JSON.parse(init.body) : undefined });
    if (init.method === 'POST') return new Response(JSON.stringify({ success: true, data: { prof_service_id: nextId++ } }), { status: 201 });
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  }) as any);

  return { docIds, calls };
}

test('un operativo activo con sesión y sin comercial se publica en CuidameDoc', async (t) => {
  const { docIds, calls } = world(t);
  const result = await syncOperativoToDoc('op1', { refresh: false });
  assert.deepEqual(result, { ok: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].body.service_name, 'Salud de la mujer');
  assert.equal(calls[0].body.description, 'Control integral');
  assert.equal(calls[0].body.price, 200000);
  assert.equal(docIds.op1, 500);
});

test('un operativo sin sesión o inactivo no se publica', async (t) => {
  const a = world(t, { hasOffer: false });
  await syncOperativoToDoc('op1', { refresh: false });
  assert.equal(a.calls.length, 0);
});

test('inactivar un operativo publicado lo retira de CuidameDoc', async (t) => {
  const { docIds, calls } = world(t, { isActive: false, docIds: { op1: 77 } });
  await syncOperativoToDoc('op1', { refresh: true });
  assert.deepEqual(calls.map((c) => c.method), ['DELETE']);
  assert.equal(docIds.op1, null);
});

test('con un comercial publicado, el operativo se retira para no salir duplicado', async (t) => {
  const { docIds, calls } = world(t, { publishedCommercials: 1, docIds: { op1: 77 } });
  await syncOperativoToDoc('op1', { refresh: false });
  assert.deepEqual(calls.map((c) => c.method), ['DELETE']);
  assert.equal(docIds.op1, null);
});

test('ya publicado y sin refresh: no se toca (no cambia su id en CuidameDoc)', async (t) => {
  const { calls } = world(t, { docIds: { op1: 77 } });
  await syncOperativoToDoc('op1', { refresh: false });
  assert.equal(calls.length, 0);
});

test('ya publicado y con refresh: se actualiza (borrar + crear)', async (t) => {
  const { docIds, calls } = world(t, { docIds: { op1: 77 } });
  await syncOperativoToDoc('op1', { refresh: true });
  assert.deepEqual(calls.map((c) => c.method), ['DELETE', 'POST']);
  assert.equal(docIds.op1, 500);
});

test('sesiones repetidas (mismo nombre, varias filas) publican un solo servicio', async (t) => {
  const { calls } = world(t, { docIds: { op2: null, op3: null } });
  await Promise.all(['op1', 'op2', 'op3'].map((id) => syncOperativoToDoc(id, { refresh: false })));
  assert.equal(calls.filter((c) => c.method === 'POST').length, 1);
});

test('al renombrar un grupo, una sesión hermana no publica un duplicado (compara también el nombre anterior)', async (t) => {
  const { calls } = world(t, { siblingNames: ['nombre anterior'] });
  await syncOperativoToDoc('op1', { refresh: true, previousName: 'Nombre anterior ' });
  assert.equal(calls.length, 0);
});

test('nunca lanza: un fallo inesperado vuelve como { ok:false }', async (t) => {
  t.mock.method(ServiceCatalogRepository, 'findWithRepresentativeOffer', async () => { throw new Error('BD caída'); });
  assert.deepEqual(await syncOperativoToDoc('op1', { refresh: false }), { ok: false, error: 'BD caída' });
});
