# PRD-02 · Clinic selection, onboarding and first Gestor

GradeLeve · v1.0 · 27 December 2026 · Implementation specification · UI in pt-BR

Depends on PRD-01 identity, GET /me, shared schema, error envelope and protected layout. Source baseline — WIREFLOW.md at e5e7363, Clinic selector, Clinic onboarding and Clinic dropdown. Architecture Map sections Frontend and API, Identity and access, Database and migrations. Addresses UI-06–07 and UI-10–14 for creation. Inspect actual migrations before adding objects.

## 1. Goal and non-goals

A verified account can select an authorized clinic or create one in two steps. One successful submission creates one clinic, its recurring operating intervals, the creator’s active Gestor membership and an audit event. The new clinic opens on an empty dashboard even if the creator is a Gerente elsewhere.

Exclude invitations, Gerente seat allocation, permission changes, ownership transfer, clinic editing, specialties, patient and professional records, import, scheduling, billing and dashboard calculations. Do not seed three specialties, an example owner or a fictional v1.0 calendar. PRD-04 owns the catalog and PRD-06 initializes dated weeks. Do not show fabricated clinic figures.

Proposed defaults for this slice — any verified account can create a clinic, no subscription prerequisite, optional address, size and institutional email, one shared shift template copied to all selected days, hourly boundaries, tab-only drafts. The architecture does not settle these details. The wizard can later expand without changing the per-day storage model.

## 2. Screen-to-logic mapping

| UI element / action | Frontend state | API endpoint / worker | Database / RLS impact |
|---|---|---|---|
| /app/clinics | loading → empty or cards | GET /me | Own active clinic summaries only |
| Abrir clínica / Agenda | checking → role home or schedule | Refresh GET /me | Recheck selected membership before rendering |
| Clinic dropdown | switching → allowed section | GET /me | Clear old scope and reject stale responses |
| Configurar nova clínica | identity draft | /app/clinics/new, protected by PRD-01 | No write |
| Name, address, emails, size, timezone | edit and validate | Local | Tab draft only |
| Continuar para funcionamento | valid → hours | Local | No write |
| Seg–Sex, Seg–Dom, day chips | replace or toggle days | Local | Generate ISO weekday set |
| Morning and afternoon controls | enable and edit intervals | Local | Omit disabled intervals |
| Voltar | return to identity | Local | Preserve draft |
| Concluir e abrir dashboard | submitting → committed or recoverable error | POST /clinics | Atomic creation via restricted function |
| Successful response | refreshing access → empty dashboard | GET /me | Confirm new active Gestor membership |
| Reabrir clínica after lost navigation | resume committed result | GET /me | No second creation |

## 3. Required UI states

| State | Behavior and copy |
|---|---|
| Loading | “Carregando clínicas…” with skeleton and accessible status. Disable actions until membership resolution. |
| Empty selector | “Você ainda não tem uma clínica.” Primary CTA “Configurar nova clínica”. Existing users also retain the create CTA. |
| Editing | “Etapa 1 de 2” or “Etapa 2 de 2”. Show required labels, retain values on Back and focus the new heading. |
| Draft unavailable | “O rascunho ficará disponível apenas nesta página.” Continue in memory if storage fails. |
| Validation error | Return to earliest invalid step, focus first invalid control and show field-specific messages in Portuguese. |
| Submitting | “Criando clínica…” Disable submit, edits and wizard navigation until response or 15-second client timeout. |
| Unknown outcome | “Não foi possível confirmar a criação.” Retry the frozen payload with the same key. Do not offer a second creation as retry. |
| 401 / 403 | Apply PRD-01 refresh once, retry only with the same user, payload and key. On denial show “Acesso indisponível” and return to selector. |
| 409 | “Esta solicitação já foi usada com outros dados.” Refresh clinic list, require explicit review before starting a new creation. |
| 429 / unavailable | Respect Retry-After or offer manual retry with the original key. Preserve form where safe. |
| Created, refresh failed | “Clínica criada. Tentar abrir novamente.” Retry GET /me only. If no longer authorized, show denial. |
| Empty dashboard | Show real clinic name and “Sua clínica foi criada. Ainda não há atendimentos.” No fixture counts or inactive fake links. |

Use inline errors plus an accessible summary. Keyboard operation is required for chips and shift controls. Use pressed state for selected days. Mobile and desktop must submit identical payloads.

## 4. Sequence

~~~mermaid
sequenceDiagram
    actor U as Gestor
    participant F as Next.js
    participant A as FastAPI
    participant D as PostgreSQL
    U->>F: Confirm both steps
    F->>F: Validate and freeze payload plus key
    F->>A: POST /clinics with bearer and key
    A->>A: Verify identity and normalize body
    A->>D: Begin, set actor and invoke creation function
    D->>D: Serialize actor and key
    alt Same key and same payload
        D->>D: Check current membership
        D-->>A: Existing authorized receipt
    else Same key and changed payload
        D-->>A: Conflict with no writes
    else New key
        D->>D: Insert clinic, hours, Gestor, audit and receipt
        D-->>A: Commit together or roll back together
    end
    A-->>F: 201 created, 200 replay or typed error
    opt Creation confirmed
        F->>A: GET /me
        A->>D: Read own active contexts
        D-->>A: Memberships
        A-->>F: 200
        F->>F: Activate authorized clinic and replace route
    end
~~~

A synchronous transaction is sufficient. No worker, queue, polling, Realtime listener or invitation email participates.

## 5. Hard contracts

### Form and normalization

| Field | Accepted value and validation |
|---|---|
| name | Required trimmed string, 1–120 characters. Duplicate clinic names are allowed. |
| address | Trimmed string 1–300 characters or null. Blank becomes null. |
| contact_email | Required email up to 254 characters, validate syntax without DNS lookup. Trim and lowercase domain. |
| institutional_email | Same validation or null. May equal contact email. |
| size_band | null or one of 1-10, 11-20, 21-30, 31-50, 51-100, 101+ as strings. Estimate only. |
| timezone | Required valid IANA zone from server-supported tzdata. Default America/Sao_Paulo. Render a searchable zone selector. Reject fixed offsets. |
| weekdays | Array of 1–7 distinct integers. Monday 1 through Sunday 7. Sort ascending. Default Monday–Friday. |
| shifts | One or two objects with distinct kind morning or afternoon. Each requires start and end as local HH:00. Sort by start. |

Preserve wireframe selector ranges for this release. Morning start 07–10 and end 11–13 inclusive. Afternoon start 12–15 and end 16–20 inclusive. Default both enabled at 08:00–12:00 and 13:00–18:00. Require start before end, allow touching endpoints, reject overlap or overnight hours. No automatic lunch subtraction. A closed day has no rows. A 60-minute therapy must later fit wholly inside an allowed interval. Do not generate appointments here.

Reject extra properties at every level, coerced booleans or numeric strings for days, repeated weekdays, unknown shift kinds and non-hour times. All seven top-level fields plus shifts must be present, including nullable fields. Validate on frontend for guidance and again in FastAPI. Use the server’s normalized values for persistence and replay comparison.

### HTTP interface

GET /me is exactly PRD-01. No separate list route. POST /clinics is global, with no query parameters. Require Authorization: Bearer ACCESS_TOKEN, Content-Type: application/json and Idempotency-Key as a client-generated UUIDv4. Never accept user_id, role, membership, clinic_id or permissions in the body.

~~~json
{
  "name":"Clínica Horizonte",
  "address":null,
  "contact_email":"contato@example.org",
  "institutional_email":null,
  "size_band":"21-30",
  "timezone":"America/Sao_Paulo",
  "weekdays":[1,2,3,4,5],
  "shifts":[
    {"kind":"morning","start":"08:00","end":"12:00"},
    {"kind":"afternoon","start":"13:00","end":"18:00"}
  ]
}
~~~

201 on first commit and 200 on identical authorized replay. Response body is identical and contains only immutable creation identifiers. Use Cache-Control: private, no-store.

~~~json
{"clinic_id":"22222222-2222-4222-8222-222222222222","creator_user_id":"11111111-1111-4111-8111-111111111111"}
~~~

422 example, using the common error envelope.

~~~json
{"error":{"code":"validation_error","fields":[{"path":"shifts.1.start","code":"overlap"}],"request_id":"33333333-3333-4333-8333-333333333333"}}
~~~

Use dotted paths with zero-based input indexes before sorting. Field codes are required, invalid_type, invalid_format, too_long, out_of_range, duplicate, overlap, invalid_order, unsupported_value and unexpected_field. Use header.idempotency_key for a missing or malformed key and body for malformed JSON. Reject invalid requests before acquiring the creation lock. 409 idempotency_conflict for changed valid normalized payload with an existing key. Other errors follow PRD-01. A revoked creator receives 403 before any stored receipt is disclosed.

### Persistence and authorization

App schema uses PRD-01 defaults. All columns below are required except those explicitly nullable. Use one migration history. Apply row security to every new table.

| Table | Write contract and invariants |
|---|---|
| app.clinics | Insert generated id, name, address nullable, contact_email, institutional_email nullable, size_band nullable, timezone and created_at. Enforce trimmed lengths and allowed size bands. |
| app.clinic_hours | clinic_id uuid FK clinics.id, weekday smallint 1–7, kind text morning/afternoon, start_local time, end_local time. PK (clinic_id,weekday,kind). Check hour boundaries and start < end. Enforce no overlap per clinic/day with half-open minute ranges and GiST exclusion using btree_gist. |
| app.clinic_memberships | Insert (clinic_id, verified user_id, gestor, active, created_at) exactly once. No permission rows or invitation. |
| app.clinic_creation_receipts | actor_id uuid FK auth.users.id, idempotency_key uuid, payload_digest bytea, clinic_id uuid unique FK clinics.id, created_at. PK (actor_id,idempotency_key). Keep for clinic lifetime in this slice. |
| app.audit_events | id uuid PK, clinic_id uuid FK clinics.id, actor_id uuid FK auth.users.id, action text clinic.created, origin text manual, target_id uuid equal to clinic ID, request_id uuid, created_at. Append once. No submitted payload. |

1. Verify account exactly as in PRD-01. No existing membership prerequisite. Begin a transaction, set local app.user_id and call only app.create_clinic(key uuid, payload jsonb, request_id uuid). Return clinic_id, creator_user_id and internal replay boolean. The function derives actor from context and fails closed without it.
2. Use a dedicated NOLOGIN, non-owner, non-BYPASSRLS function role with explicit minimal grants and policies. SECURITY DEFINER function with fixed safe search_path, schema-qualified references and no dynamic SQL. Revoke PUBLIC execute. Grant execute only to FastAPI runtime. Runtime has no direct table writes. No browser database access.
3. Serialize same actor/key attempts with a transaction advisory lock derived from the pair, then re-read receipt under READ COMMITTED. Use a standard library SHA-256 digest of the normalized JSONB text in the database, with sorted arrays. Scope receipt reads to the actor. For replay verify active membership first, compare digest, return original IDs or 409. Do not repeat audit or writes.
4. For a new key generate the clinic UUID inside the function and set transaction-local app.clinic_id. Restrict the function role’s INSERT WITH CHECK policies to that UUID. Membership checks additionally require own actor, gestor and active. Audit and receipt require matching actor and clinic. Function SELECT policies permit own receipts and own active memberships for replay. No UPDATE or DELETE. Insert clinic, membership, one row per day × shift, audit and receipt. Verify row count. Any error rolls back all writes. Respond only after commit.
5. PRD-01 membership-filtered reads remain unchanged. No general access to receipts or audit. No clinic_hours read required by this slice. Future scoped reads require active membership plus clinic context. Test with the actual runtime role and a reused connection.

### Draft, retry and navigation

Use sessionStorage key gradeleve-onboarding-draft-v1:{user_id}. Draft contains step (1 or 2), form values, pending key or null, and committed clinic ID or null. Ignore unscoped legacy data. Clear on explicit discard, logout, account change or confirmed creation. On success replace draft with just a temporary committed clinic ID until navigation succeeds. Persist no access token in this draft. If storage fails, preserve in memory and disclose loss on reload.

Generate a fresh key once per valid submission intent. Freeze normalized values and key before send. After timeout or reload retry that exact request. After confirmed 422 unlock editing and use a fresh key on the next valid submit. After an uncertain response with lost local state, refresh selector first and ask the user to check existing clinics before creating again. Distinct keys represent independent clinics, even with identical names.

Refresh /me after success, select the returned clinic only if active, set PRD-01 preference and router.replace to /app/{id}/dashboard for the new Gestor. On a later replay use the current role destination. Keep the selector accessible. Agenda opens the authorized schedule shell. Header Voltar goes to selector, step-two Voltar preserves step-one values.

## 6. Acceptance and implementation

- [ ] Given a confirmed user with no clinics, when the selector loads, then setup is available without a staff or patient prerequisite.
- [ ] Given identical contact and institutional emails, when valid, then submission succeeds. Invalid timezone or unknown fields produce 422 and no writes.
- [ ] Given Seg–Sex and both default shifts, when submitted, then exactly 10 intervals, one clinic, one active Gestor, one audit and one receipt commit.
- [ ] Given Seg–Dom and morning only, when submitted, then exactly seven intervals exist. Disabled shifts create no rows.
- [ ] Given overlapping shifts, when submitted directly, then 422 identifies the field. Touching intervals pass.
- [ ] Given a failure after owner insertion, when the transaction ends, then none of the five tables retain partial writes.
- [ ] Given simultaneous identical retries, when both finish, then one 201 and one 200 return the same IDs and one audit exists.
- [ ] Given the same key with different valid data, when retried, then 409 leaves the original clinic unchanged.
- [ ] Given two accounts using the same key, when each creates a clinic, then each sees only its own authorized result.
- [ ] Given revoked access, when replayed or opened by URL, then no clinic details leak. Missing SQL context denies creation.
- [ ] Given a committed creation and failed /me refresh, when retrying navigation, then no new POST occurs.
- [ ] Given a Gerente in clinic A, when creating B, then the account remains Gerente in A and becomes Gestor only in B.

| Session | Bounded deliverable | Verification before handoff |
|---|---|---|
| 02-D1 Data | Add intervals, receipt and audit schema, shared constraints | Migration rebuild, invalid interval and duplicate receipt tests |
| 02-D2 Data | Restricted function, lock, grants and RLS | Concurrent replay, no context, rollback and unauthorized direct writes |
| 02-B1 Backend | Strict request schema and normalized errors | Golden JSON, malformed fields and weekday/shift boundaries |
| 02-B2 Backend | Bind authenticated POST /clinics to transaction | 201, 200, 403, 409, 422 and lost-response tests |
| 02-W Worker | No implementation | No queue writes or worker dependency |
| 02-F1 Frontend | Selector and dropdown using PRD-01 | Two-clinic switching and stale preference |
| 02-F2 Frontend | Two-step wizard, validation and scoped draft | Keyboard, mobile, Back, reload and account isolation |
| 02-F3 Frontend | Retry lifecycle and empty dashboard | Double-click, timeout, failed refresh and navigation |
| 02-V Verify | Run end-to-end synthetic onboarding, update wireflow | Record commands, results, migration IDs and open discrepancies |

Stop this slice at the empty authorized dashboard. Do not begin PRD-03 during onboarding verification.
