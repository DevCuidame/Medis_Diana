# Medis Diana (dianamedic.cuidame.tech)

> **Cómo llenar esto:** escribe en bruto, en viñetas, sin cuidar la redacción.
> Yo lo convierto en prosa formal para el informe. Lo importante es que los
> **hechos** sean precisos: nombres de módulos, tecnologías, qué había antes y
> qué hay ahora. Si una sección no aplica a este software, escribe `N/A` y ya.
>
> Prellenado a partir del código, los `.md` del repo (`arquitectura.md`,
> `decisiones.md`, `errores-conocidos.md`, `flujo-de-trabajo.md`) y el
> historial de git. Los campos marcados ⬜ son los que solo tú puedes
> responder (fechas de tu participación, horas, dificultades vividas,
> aprendizajes) — revisa también que lo prellenado sea correcto y ajústalo.

| Campo | Valor |
|---|---|
| Proyecto al que pertenece | ⬜ |
| Tipo de aplicación | Landing pública + portal web (paciente/profesional/admin) para una clínica médica, con backend propio y una integración de agendamiento delegada a un sistema externo (CuidameDoc) |
| Estado cuando llegué | ⬜ (el repo es una **adaptación** de la plataforma "medisdiana", originalmente para un estudio de pole dance, migrada pantalla por pantalla a temática de clínica general — confirma si esa migración ya estaba en curso cuando llegaste o si la iniciaste tú) |
| Mi nivel de participación | ⬜ |
| Horas aproximadas dedicadas | ⬜ |
| Periodo en que lo trabajé | ⬜ (el historial de git del repo cubre 2026-06-10 → 2026-09-09; ajusta al rango real de tu participación) |

---

## 1. ¿Qué es y para qué sirve?

Landing + portal de la **Dra. Diana Cristina Medina Camargo**, en producción en
`https://dianamedic.cuidame.tech`. Es una adaptación a **clínica general** de
la plataforma original "medisdiana" (estudio de pole dance): mismo
esqueleto técnico, pantallas migradas una por una a temática médica
(blanco/azul, textos formales, sin referencias al pole dance).

El agendamiento de citas clínicas **no** lo maneja este sistema: se delega
por completo a la API del backend externo **CuidameDoc**
(`https://doc-api.cuidame.tech/api`), donde Diana existe como
`professional_id = 12`. Este repo se queda con el resto del portal: landing
pública, panel admin (servicios, sedes/espacios, inventario, finanzas,
usuarios) y los portales de paciente/profesional.

- ⬜ Explícalo con tus palabras, como se lo explicarías a alguien que no es de la empresa
- ⬜ ¿Quién lo usa? (a partir del código: hay roles/paneles para **admin** —Diana o quien administre la clínica—, **profesional/médico** y **paciente/usuario**; confirma quién de verdad usa cada panel hoy en producción)
- ⬜ ¿Qué problema del negocio resuelve? ¿Qué pasaría si no existiera?

---

## 2. Stack y arquitectura

**Stack real confirmado en el repo:**

- **Frontend** (`medisdiana-landing/`): Vite + React + TypeScript, Tailwind CSS, Framer Motion (animaciones del flujo de booking).
- **Backend propio** (`apps/backend/`): TypeScript + Express, sin ORM — SQL directo contra PostgreSQL vía el pool `pg` (sin Prisma).
- **Base de datos propia**: PostgreSQL (Cloud SQL en producción, instancia `cuidamedoc1`, base `medisdiana`), 28 migraciones SQL en `apps/backend/migrations/` (de `001_create_users.sql` a `028_service_commercial.sql`).
- **Integración externa**: API de CuidameDoc (`doc-api.cuidame.tech`) para agendamiento de citas, catálogo de servicios de Diana, sincronización de servicios/profesionales, y recepción de cotizaciones generadas al cerrar una historia clínica.
- **Monorepo** pnpm workspace: `apps/backend/`, `medisdiana-landing/` (frontend), `packages/` (tipos compartidos, config, etc. — heredado del esqueleto original "Acaripole").
- **Despliegue**: desde 2026-09-03, **Google Cloud Run** (proyecto `esmart-health`, región `europe-west1`) — dos servicios (`medisdiana-backend` con `tsx`, conectado a Cloud SQL vía Auth Proxy; `medisdiana-frontend`, build estático servido con nginx que proxea `/api/`). Antes del 2026-09-03 el deploy era a una VM (`cuidame-app`) por PM2/SSH. Script `deploy-Dianamedic.ps1`.

- ⬜ Confirma o corrige el stack real
- ⬜ Librerías o servicios relevantes que no estén listados
- ⬜ ¿Cómo está organizado el repo? (ya prellenado arriba: monorepo pnpm — confirma o corrige)
- Flujo de datos en una línea: *paciente/admin → frontend (React/Vite) → backend propio (Express, `apps/backend/`) → PostgreSQL propia*, y en paralelo, para citas/servicios clínicos: *frontend → API de CuidameDoc (`doc-api.cuidame.tech`) → base de datos de CuidameDoc* (dos sistemas de datos separados que se sincronizan en un solo sentido, Medis → CuidameDoc, para servicios y profesionales).

---

## 3. Lo que había antes de que yo llegara

- ⬜ ¿Qué existía ya? ¿Funcionaba bien?
- El repo parte de una copia de la plataforma **medisdiana** (estudio de pole dance) — el `README.md` raíz todavía documenta el esqueleto original bajo el nombre "Acaripole" (monorepo React+Vite / Express+Postgres genérico), sin relación con el dominio médico.
- ⬜ ¿Qué problemas o limitaciones tenía?
- ⬜ ¿Había documentación, pruebas, código legible?

> Esta sección es la que le da valor a la siguiente: sin un "antes" claro,
> tu aporte no se puede medir.

---

## 4. Actividades realizadas (bitácora)

Extraída del historial de commits del repo (revisa fechas/alcance y quédate
solo con lo que de verdad hiciste tú, si el repo tiene más de un
colaborador):

| # | Fecha aprox. | Requerimiento / problema | Qué hice |
|---|---|---|---|
| 1 | 2026-06-10 a 06-14 | Adaptar la plataforma medisdiana (pole dance) a clínica general | Migración inicial de diseño/funcionalidad, categorías médicas, tipos de atención, ajuste del enum `offer_type` real de Postgres |
| 2 | 2026-07-09 | Extender el formulario de registro | Campos adicionales de registro; añadido paso 0 "Selección de servicio" al `DianaBookingCalendar` |
| 3 | 2026-07-16/17 | Inventario y cotizaciones sin backend real | `AdminSidebar` + `InventarioDashboard`; tablas `inventory_items`/`external_quotes`; CRUD de inventario y endpoint público de búsqueda; endpoints de cotizaciones protegidos con API key; panel "Cotizaciones CuidameDoc" en Finanzas |
| 4 | 2026-07-24/25 | Clasificación CUPS incompleta/manual | Esquema de clasificación CUPS (migración 021), import del catálogo oficial desde Excel, generación de los 5 grupos RIPS, cascada de clasificación con lookup real, `CupsMappingModal` |
| 5 | 2026-08-05 | Servicios creados en Medis no llegaban a CuidameDoc con precio real | Motor `ensureDocSync` (`docServiceSync.service.ts`), columna `doc_prof_service_id`, disparadores en create/update/delete de ofertas, backfill de servicios existentes, corrección de mapeo de categorías |
| 6 | 2026-08-05 | Diana necesita precio distinto para 1er control vs. siguientes | Columna `service_catalog.control_price`, campo en el formulario, cálculo automático en Seguimiento (`countPriorOccurrences`/`computeFollowUpPrice` en CuidameDoc) |
| 7 | 2026-08-05 | Incidente: cotizaciones de CuidameDoc se perdían en silencio | Diagnóstico y fix de `DIANA_INTERNAL_API_KEY` faltante en producción; agregado chequeo `response.ok` en el emisor |
| 8 | 2026-08-06 | Citas reales de CuidameDoc no aparecían en el calendario de Programación | Fix de parseo de `appointment_time` (`Invalid Date`) en `AdminClasses.tsx` |
| 9 | 2026-08-10 | Profesionales creados en Medis no existían en CuidameDoc (rompía el SSO) | Aprovisionamiento automático (`docProfessionalProvision.service.ts`), columna `doc_professional_id`, vínculo cabeza-trabajador (`head_professional_id` en CuidameDoc), endpoint `POST /professionals/team-members` |
| 10 | 2026-08-10 | Catálogo REPS de habilitación no capturado | Tabla `reps_service_catalog` (157 servicios), columna `reps_service_code`, endpoint y campo en el formulario, badge en las tarjetas |
| 11 | 2026-08-10 | "Finanzas" no distinguía gastos, y borrar sede/espacio fallaba | Submenú Pagos/Gastos, tabla `expenses` + CRUD; fix de borrado de sede con historial (409 explícito), `DELETE /rooms/:id` faltante, filtro de espacios por sede |
| 12 | 2026-08-10 | Landing sin contenido real de "Mis Espacios" | Componente `Spaces.tsx`, sección insertada en la landing |
| 13 | 2026-08-20 | Booking solo permitía agendar con Diana; subida de imágenes rota; contenido de stock/pole dance restante | Booking bajo cualquier profesional del equipo de Diana; fix de subida de avatar/imagen de servicio (nginx + `express.json` + columnas `TEXT`); reemplazo de fotos/contactos de stock por reales; retiro de imágenes de stock de pole dance |
| 14 | 2026-09-08 | Un mismo procedimiento clínico necesita venderse bajo distintas fichas comerciales | Tabla `service_commercial` (1:N con `service_catalog`), 5 endpoints CRUD, formulario y tab nuevos en el panel admin (Comerciales/Operativos) |
| 15 | 2026-09-09 | Los comerciales nuevos no se publicaban en CuidameDoc | `commercialDocSync.service.ts`, generalización de `ensureDocSync` a `targetTable`, re-sincronización de comerciales al editar el operativo |

---

## 5. Funcionalidades desarrolladas

### 5.1 ⬜ Sincronización de Servicios Medis → CuidameDoc (2026-08-05)

- **Necesidad que la originó:** el formulario "Nuevo Servicio" del panel admin guardaba el servicio solo en la BD local de Medis; nunca llegaba a CuidameDoc, así que ni el catálogo público de citas de Diana ni la cotización de sus historias clínicas veían el precio real.
- **Qué hace:** crea/borra automáticamente el servicio correspondiente en CuidameDoc cuando se crea, edita o elimina una oferta de servicio en Medis.
- **Cómo la implementé (técnico):** motor `ensureDocSync` (`apps/backend/src/services/docServiceSync.service.ts`), columna `service_catalog.doc_prof_service_id` (migración `022`), disparadores en `createOffer`/`updateOffer`/`deleteOffer` (`services.controller.ts`), mapeo de categoría RIPS → categoría CuidameDoc, script de backfill de una sola corrida.
- **Dificultad principal:** CuidameDoc no tiene endpoint de edición de servicios — toda "actualización" es borrar + crear, lo que deja huérfanos en su catálogo global (limitación aceptada, no resuelta).
- **Estado:** en producción.
- **Evidencia:** ⬜ (ruta de archivo ya referenciada arriba; agrega captura o PR si aplica)

### 5.2 ⬜ Precios escalonados de control (2026-08-05)

- **Necesidad que la originó:** Diana quería que el 1er control/seguimiento de un tratamiento fuera gratis y del 2do en adelante se cobrara un precio fijo, sin depender de que el profesional lo recordara.
- **Qué hace:** calcula automáticamente el precio de cada control según la posición dentro del historial de seguimientos de esa historia clínica.
- **Cómo la implementé (técnico):** columna `service_catalog.control_price` (migración `023`), campo en `FormularioServicio.tsx`, funciones puras `countPriorOccurrences`/`computeFollowUpPrice` en el `CloseRecordModal` de CuidameDoc.
- **Dificultad principal:** dos bugs de guardado encontrados en revisión final (payload reconstruido campo por campo perdía `controlPrice`; `NaN` de un input vacío rechazado por `zod`).
- **Estado:** en producción (el campo se retiró luego del formulario el 2026-08-10 por confuso, pero la lógica y la columna siguen activas).
- **Evidencia:** ⬜

### 5.3 ⬜ Inventario con precio + Cotizaciones externas (2026-07-17)

- **Necesidad que la originó:** el inventario vivía 100% en `localStorage` del navegador, sin backend ni campo de precio; y no existía forma de recibir en Medis las cotizaciones que arma CuidameDoc al cerrar una historia clínica.
- **Qué hace:** inventario real con precio (`inventory_items`), consumible también desde CuidameDoc vía un endpoint público de solo lectura; registro de cotizaciones pendientes (`external_quotes`) con flujo confirmar/rechazar, visible en Finanzas y en Planes y Membresías.
- **Cómo la implementé (técnico):** tablas `inventory_items`/`external_quotes` (migraciones `019`/`020`), CRUD + endpoint público `GET /inventory/search`, endpoint protegido con API key compartida (`x-internal-api-key`, comparación `crypto.timingSafeEqual`) para `POST /external-quotes`.
- **Dificultad principal:** decidir el modelo de autorización correcto para un endpoint server-to-server sin usuario logueado de por medio.
- **Estado:** en producción.
- **Evidencia:** ⬜

### 5.4 ⬜ Aprovisionamiento automático de doctores en CuidameDoc + vínculo cabeza-trabajador (2026-08-10)

- **Necesidad que la originó:** un profesional creado en Medis no tenía cuenta en CuidameDoc, lo que rompía el SSO agregado ese mismo día para el login de profesionales.
- **Qué hace:** al crear un profesional en Medis, crea automáticamente su cuenta en CuidameDoc (ya activa) y la enlaza como "trabajador" de la cabeza del sitio (Diana).
- **Cómo la implementé (técnico):** `docProfessionalProvision.service.ts`, columna `users.doc_professional_id`, endpoint nuevo en CuidameDoc `POST /professionals/team-members`, self-FK `professionals.head_professional_id`.
- **Dificultad principal:** un fallo de CuidameDoc nunca debe bloquear la creación local ya exitosa (patrón best-effort); revisión final encontró un bug real que habría dejado el endpoint no funcional (`gender` por defecto excedía el ancho de columna).
- **Estado:** en producción, con una limitación abierta a propósito (no hay forma real de reintentar un aprovisionamiento fallido).
- **Evidencia:** ⬜

### 5.5 ⬜ Servicios Comerciales vs. Operativos (2026-09-08/09)

- **Necesidad que la originó:** separar la ficha clínica/RIPS completa ("operativo") de la ficha pública de venta que ve el paciente ("comercial"), para poder vender un mismo procedimiento bajo varios nombres/enfoques.
- **Qué hace:** CRUD de "comerciales" (nombre, descripción, imagen, operativo asociado, activo/inactivo), cada uno publicable de forma independiente en CuidameDoc.
- **Cómo la implementé (técnico):** tabla `service_commercial` (migración `028`), `ServiceCommercialRepository`, 5 endpoints, `FormularioServicioComercial.tsx`/`ServiciosComercialesTab.tsx`, generalización de `ensureDocSync` con `targetTable`, `commercialDocSync.service.ts` (hereda duración/categoría/precio de la oferta más reciente del operativo vinculado).
- **Dificultad principal:** decidir qué dispara la re-sincronización cuando se edita el operativo del que cuelgan comerciales ya publicados.
- **Estado:** en producción (con una migración —`028`— pendiente de aplicar a mano en producción según `flujo-de-trabajo.md`, confirma si ya se corrió).
- **Evidencia:** ⬜

> ⬜ Repite el bloque 5.x para cualquier otra funcionalidad tuya no listada aquí (ej. clasificación CUPS, catálogo REPS, gastos del consultorio, sección "Mis Espacios", booking multi-profesional) siguiendo el mismo formato.

---

## 6. Mantenimiento y corrección de errores

| Error / mejora | Causa | Solución aplicada | Tipo |
|---|---|---|---|
| Cotizaciones de CuidameDoc se perdían en silencio | `DIANA_INTERNAL_API_KEY` nunca configurada en el `.env` de producción; el emisor no revisaba `response.ok` | Se configuró la variable, se agregó chequeo de `response.ok` con log en el emisor | correctivo |
| Citas reales invisibles en el calendario de Programación | `Invalid Date` por concatenar `:00` a un `appointment_time` que ya traía segundos | Se toman solo los primeros 5 caracteres (`HH:MM`) antes de concatenar | correctivo |
| Borrar una sede con historial fallaba en silencio (500 crudo) | Error de FK de Postgres sin traducir + frontend no revisaba `res.ok` | Controller detecta el código `23503` y devuelve 409 con mensaje claro; frontend lo muestra | correctivo |
| `DELETE /rooms/:id` no existía — "Eliminar Espacio" no hacía nada | Ruta nunca registrada en `services.routes.ts` | Se agregó `RoomRepository.delete()`, controller y ruta, con el mismo manejo de FK 409 | correctivo |
| Selector "Espacio" mostraba consultorios de todas las sedes mezclados | El formulario llamaba a un endpoint que ignoraba el filtro por sede | Se cambió a `GET /locations/:locationId/rooms`, que sí filtra | correctivo |
| Subida de avatar/imagen de servicio fallaba con error de JSON crudo | Tres límites apilados: `client_max_body_size` de nginx (1MB), límite de `express.json()` (100kb), columnas `VARCHAR(500)` | Límite de Express a 8mb, `client_max_body_size 8m` en nginx, migración `027` (columnas a `TEXT`), validación de 5MB en frontend | correctivo |
| Deploy reportaba fallo aunque el backend sí quedara bien desplegado | Segunda conexión SSH del script de deploy no revisaba `$LASTEXITCODE` y podía leer `rc` vacío por un blip transitorio | Reintento de lectura del exit code hasta 3 veces antes de dar el paso por fallido | correctivo |
| Servicio nuevo nace "Inactivo" pese a decir "estará visible" | `ServiceOfferRepository.create()` nunca guarda `status` en el INSERT (cae al default `draft`) | **Sin corregir a propósito** — la sincronización con CuidameDoc se diseñó para depender solo de `catalog.isActive`, que sí se guarda bien | preventivo (workaround de diseño, no fix directo) |
| Dos/cuatro demonios PM2 distintos en la VM podían servir código desactualizado tras un deploy | Cuentas de sistema (`julie`/`julia`/`jabril`/`root`) con copias PM2 independientes compitiendo por el mismo puerto | Mitigado manualmente reiniciando el proceso correcto; causa raíz sin limpiar (documentado); superado de fondo al migrar el deploy a Cloud Run (2026-09-03) | correctivo / evolutivo |

> El informe distingue los tres tipos de mantenimiento — revisa que la
> columna "Tipo" quede bien asignada según cómo lo viviste tú (algunos de
> estos, si tú no los tocaste, bórralos de la tabla).

---

## 7. APIs e integraciones

- **Endpoints propios creados/modificados** (backend propio, `apps/backend/`):
  - Servicios: `services.controller.ts` (CRUD de ofertas/catálogo, `GET /services/cups-catalog`, `GET /services/reps-service-codes`, `GET /services/operativos`, `GET/POST/PATCH/DELETE /services/commercial[/:id]`)
  - Inventario: `GET /inventory/search` (público), `GET/POST/PATCH/DELETE /inventory[/:id]` (admin)
  - Cotizaciones externas: `POST /external-quotes` (API key), `GET /external-quotes`, `PATCH /:id/confirm`, `PATCH /:id/reject` (admin)
  - Gastos: CRUD completo en `/expenses` (todas las rutas con `authenticate + authorize('ADMIN')`)
  - Rooms/Locations: `DELETE /rooms/:id`, `GET /locations/:locationId/rooms`
  - Profesionales: `POST /api/professionals` (ahora devuelve `docSync` opcional)
- **APIs externas consumidas:** backend de **CuidameDoc** (`https://doc-api.cuidame.tech/api`) — agendamiento (`/booking/professionals/12/services`, `/booking/professionals/12/slots/:date`, `/booking/request`, `/booking/register-and-book`), catálogo de servicios (`/booking/my-services`), y (del lado de CuidameDoc) el endpoint nuevo `POST /professionals/team-members`.
- **Integraciones entre sistemas propios:** sincronización unidireccional Medis → CuidameDoc para servicios (`ensureDocSync`/`commercialDocSync`) y profesionales (`docProfessionalProvision`); recepción de cotizaciones en sentido contrario, CuidameDoc → Medis (`POST /external-quotes`).
- **Autenticación/permisos:** JWT propio (`authenticate`/`authorize('ADMIN')`) en el backend propio; API key compartida (`x-internal-api-key`, comparación `crypto.timingSafeEqual`) para la llamada server-to-server de CuidameDoc; SSO hacia `doc.cuidame.tech` para profesionales que hacen login en Medis.

---

## 8. Base de datos

- **Migraciones propias creadas** (SQL directo, sin ORM, `apps/backend/migrations/`): `019_create_inventory_items.sql`, `020_create_external_quotes.sql`, `021_cups_classification_system.sql`, `022_service_catalog_doc_sync.sql`, `023_service_catalog_control_price.sql`, `024_professional_doc_link.sql`, `025_reps_service_codes.sql`, `026_expenses.sql`, `027_widen_image_columns.sql`, `028_service_commercial.sql` — ⬜ confirma cuáles de estas son tuyas si hubo más de un desarrollador.
- **Tablas nuevas relevantes:** `inventory_items`, `external_quotes`, `expenses`, `reps_service_catalog`, `service_commercial`; columnas nuevas sobre tablas existentes: `service_catalog.doc_prof_service_id`, `service_catalog.control_price`, `service_catalog.reps_service_code`, `users.doc_professional_id`.
- **Consultas/optimizaciones destacables:** `ServiceCatalogRepository.findWithRepresentativeOffer` (resuelve la oferta más reciente de un operativo para heredar duración/categoría/precio hacia un comercial); lock `FOR UPDATE` en `service_catalog` para serializar `deleteOffer` concurrentes; `TO_CHAR(expense_date, 'YYYY-MM-DD')` para evitar desfase de zona horaria; manejo explícito de `NUMERIC` de Postgres llegando como string vía `pg` (`Number(...)` con guard `Number.isFinite`).
- ⬜ ¿Hubo migración de datos desde otra fuente? (no encontrado en el historial — confirma si aplica)

---

## 9. Pruebas

- Hay **14 archivos de test** en `apps/backend/src` (framework a confirmar — revisa si es `vitest`/`node:test`/otro); no se encontraron tests de frontend (`*.test.tsx`) ni configuración de Playwright en el repo al momento de este informe.
- Ejemplos de pruebas mencionadas en commits/documentación: `InventoryRepository`/`ExternalQuoteRepository` con tests, tests de `docSync` (incluido un "4to test" y ajustes de limpieza en `t.after`), test de `listOperativos` fortalecido, "docSync shape test" para el aprovisionamiento de profesionales.
- ⬜ ¿Cómo probaste lo que hiciste? (manual, Postman, casos de prueba, pruebas automatizadas) — varias entradas de `errores-conocidos.md` mencionan verificación manual contra la BD/API reales de producción (ej. precio de cotización, borrado de sede, subida de imágenes) — confirma cuáles hiciste tú.
- ⬜ ¿Alguien más revisó tu trabajo? ¿Quién y cómo? — el historial menciona "revisión final de rama" en varias features (p. ej. precios de control, aprovisionamiento de doctores, comerciales/operativos) que encontró bugs antes de mergear — confirma si esa revisión la hizo otra persona o fue autorevisión.

---

## 10. Dificultades específicas de este software

- ⬜ ¿Qué te bloqueó y cuánto tiempo?
- ⬜ ¿Cómo lo resolviste? ¿Pediste ayuda, investigaste, cambiaste de enfoque?
- Deuda técnica visible y documentada a propósito en el repo (útil como punto de partida para esta sección):
  - `ServiceOfferRepository.create()` nunca guarda `status` (todo servicio nace `draft`) — no corregido a propósito.
  - CuidameDoc no tiene endpoint de edición de servicios — cada "actualización" deja un huérfano en su catálogo global.
  - No hay forma real de reintentar un aprovisionamiento de doctor fallido en CuidameDoc.
  - Cuatro demonios PM2 independientes convivían en la VM antes de migrar a Cloud Run — causa raíz nunca limpiada del todo.
  - El frontend compila con `vite build` a secas (sin `tsc -b`) por errores de tipos preexistentes nunca resueltos.
  - Migración `028` pendiente de aplicar a mano en producción (según `flujo-de-trabajo.md` al momento de este informe).

---

## 11. Aprendizajes

- ⬜ ¿Qué aprendiste aquí que no sabías?
- ⬜ ¿Qué conocimiento de la carrera aplicaste? (bases de datos, ingeniería de software, redes, arquitectura)

---

## 12. Evidencias para anexos

| Evidencia | Descripción | ¿Contiene datos sensibles? | ¿Autorizada por el jefe? |
|---|---|---|---|
| ⬜ | ⬜ | Sí / No | Sí / No / Pendiente |

> ⚠️ Si contiene datos de pacientes, prescripciones o diagnósticos reales:
> anonimiza o usa datos de prueba antes de tomar la captura.

---

## 13. Pendiente para la segunda mitad

- ⬜ Aplicar la migración `028_service_commercial.sql` en producción si aún no se hizo.
- ⬜ Decidir el remedio de producto para el reintento de aprovisionamiento de doctores fallido.
- ⬜ Comprimir las fotos de "Mis Espacios" (3.7–6.6 MB cada una, sin optimizar).
- ⬜ Consolidar los demonios PM2 de la VM bajo un solo usuario, o confirmar que ya no aplica tras la migración a Cloud Run.
- ⬜ Resolver los errores de TypeScript preexistentes que impiden correr `tsc -b` en el frontend.
- ⬜ Agrega aquí cualquier otro pendiente propio que no esté en `errores-conocidos.md`/`decisiones.md`.

> Esto no va en el informe parcial, pero me sirve para dejarlo listo
> y que el informe final sea solo complementar el mismo documento.
