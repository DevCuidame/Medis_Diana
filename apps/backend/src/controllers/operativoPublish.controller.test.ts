// Pruebas SIN base de datos ni red: verifican que los controladores publican/retiran el operativo.
import { test, after, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '@config/database.js';
import { ServiceCatalogRepository, ServiceOfferRepository } from '@repositories/services.repository.js';
import { ServiceCommercialRepository } from '@repositories/serviceCommercial.repository.js';
import { createOffer, deleteOffer } from './services.controller.js';
import { createCommercial, deleteCommercial } from './serviceCommercial.controller.js';

after(async () => { await pool.end(); });

function makeRes() {
  const res: any = { statusCode: 200, body: undefined };
  res.status = (code: number) => { res.statusCode = code; return res; };
  res.json = (payload: unknown) => { res.body = payload; return res; };
  return res;
}

function world(t: TestContext, state: { operativoDoc?: number | null; commercialDoc?: number | null; hasOffer?: boolean }) {
  const docs = { catalog: state.operativoDoc ?? null, commercial: state.commercialDoc ?? null };
  const flags = { commercialExists: state.commercialDoc != null, hasOffer: state.hasOffer ?? true };
  const calls: string[] = [];
  const commercial = () => ({ id: 'com1', name: 'Comercial', description: null, operativoId: 'op1', isActive: true, docProfServiceId: docs.commercial });

  t.mock.method(ServiceCatalogRepository, 'create', async () => ({ id: 'op1' }) as any);
  t.mock.method(ServiceCatalogRepository, 'findWithRepresentativeOffer', async () => ({
    id: 'op1', serviceName: 'Chequeos Generales', description: null, categoryGroup: '01', basePrice: 200000, isActive: true,
    representativeOffer: flags.hasOffer ? { durationMinutes: 30, professionalUserId: null } : null,
  }));
  t.mock.method(ServiceOfferRepository, 'create', async () => ({ id: 'of1', catalogId: 'op1' }) as any);
  t.mock.method(ServiceOfferRepository, 'findById', async () => ({ id: 'of1', catalogId: 'op1' }) as any);
  t.mock.method(ServiceOfferRepository, 'deleteAndCountRemaining', async () => { flags.hasOffer = false; return { deleted: true, remaining: 0 }; });
  t.mock.method(ServiceCommercialRepository, 'create', async () => { flags.commercialExists = true; return commercial() as any; });
  t.mock.method(ServiceCommercialRepository, 'findById', async () => commercial() as any);
  t.mock.method(ServiceCommercialRepository, 'delete', async () => { flags.commercialExists = false; return true; });
  t.mock.method(ServiceCommercialRepository, 'findPublishedByOperativoId', async () =>
    (flags.commercialExists && docs.commercial != null ? [commercial() as any] : []));
  t.mock.method(pool, 'query', (async (sql: string, params: any[] = []) => {
    const table = /service_commercial/.test(sql) ? 'commercial' : 'catalog';
    if (/^\s*SELECT doc_prof_service_id FROM/i.test(sql)) return { rows: [{ doc_prof_service_id: docs[table] }] };
    if (/^\s*UPDATE \w+ SET doc_prof_service_id/i.test(sql)) { docs[table] = params[0]; return { rows: [] }; }
    if (/lower\(trim\(service_name\)\)/i.test(sql)) return { rows: [] };
    if (/doc_professional_id FROM users/i.test(sql)) return { rows: [] };
    throw new Error(`SQL inesperado: ${sql}`);
  }) as any);
  let nextId = 900;
  t.mock.method(globalThis, 'fetch', (async (url: any, init: any = {}) => {
    if (String(url).includes('/auth/')) return new Response(JSON.stringify({ success: true, data: { accessToken: 'tok', token: 'tok' } }), { status: 200 });
    calls.push(init.method);
    if (init.method === 'POST') return new Response(JSON.stringify({ success: true, data: { prof_service_id: nextId++ } }), { status: 201 });
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  }) as any);
  return { docs, calls };
}

test('createOffer publica el operativo nuevo en CuidameDoc', async (t) => {
  const { docs } = world(t, {});
  const res = makeRes();
  await createOffer({ body: { serviceName: 'Chequeos Generales' }, user: { id: 'admin' } } as any, res);
  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body.docSync, { ok: true });
  assert.equal(docs.catalog, 900);
});

test('deleteOffer: al borrar la última sesión retira el operativo', async (t) => {
  const { docs, calls } = world(t, { operativoDoc: 55 });
  const res = makeRes();
  await deleteOffer({ params: { id: 'of1' } } as any, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(calls, ['DELETE']);
  assert.equal(docs.catalog, null);
});

test('createCommercial publicado retira el operativo (no queda duplicado)', async (t) => {
  const { docs, calls } = world(t, { operativoDoc: 55 });
  const res = makeRes();
  await createCommercial({ body: { name: 'Comercial', operativoId: 'op1', isActive: true } } as any, res);
  assert.equal(res.statusCode, 201);
  assert.deepEqual(calls, ['POST', 'DELETE']);
  assert.equal(docs.catalog, null);
  assert.equal(docs.commercial, 900);
});

test('deleteCommercial vuelve a publicar el operativo', async (t) => {
  const { docs, calls } = world(t, { commercialDoc: 77 });
  const res = makeRes();
  await deleteCommercial({ params: { id: 'com1' } } as any, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(calls, ['DELETE', 'POST']);
  assert.equal(docs.catalog, 900);
});
