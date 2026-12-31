# PRD-02 · Clinic selection, onboarding and first Gestor

GradeLeve · v2.1 · 31 December 2026 · Verified locally · UI in pt-BR

Depends on PRD-01 identity, GET /me, shared schema, error envelope and protected layout. Source baseline — WIREFLOW.md at e5e7363, Clinic selector, Clinic onboarding and Clinic dropdown. Architecture Map sections Frontend and API, Identity and access, Database and migrations. Addresses UI-06–07 and UI-10–14 for creation. Inspect actual migrations before adding objects.

## 1. Goal and non-goals

A verified account can select an authorized clinic or, with verified purchase capacity, create one in two steps. One successful submission creates one clinic, its recurring operating intervals, the creator’s active Gestor membership and an audit event. The new clinic opens on an empty dashboard even if the creator is a Gerente elsewhere.

Exclude invitations, Gerente seat allocation, permission changes, ownership transfer, clinic editing, specialties, patient and professional records, import, scheduling, billing and dashboard calculations. Do not seed three specialties, an example owner or a fictional v1.0 calendar. PRD-04 owns the catalog and PRD-06 initializes dated weeks. Do not show fabricated clinic figures.

Apply [D32–D40](../architecture/DECISIONS.md) and [shared eligibility](../architecture/SHARED_CONTRACTS.md#registration-and-capacity). Membership alone grants no capacity. Verify synthetic purchases only in isolated development and tests. Production creation stays closed pending PRD-14. PRD-03 handles invitations. PRD-04 enforces actual professional counts across the subscription.

## 2. Screen-to-logic mapping

| UI element / action | Frontend state | API endpoint / worker | Database / RLS impact |
|---|---|---|---|
| /app/clinics | loading → empty or cards | GET /me | Own active clinic summaries and creation allowance |
| Abrir clínica / Agenda | checking → role home or schedule | Refresh GET /me | Recheck selected membership before rendering |
| Clinic dropdown | switching → allowed section, creation → selector | GET /me | Clear old scope and reject stale responses |
| Configurar nova clínica | selector initiates setup after review if required | /app/clinics/new, protected by PRD-01 | No write |
| Name, address, emails, professional estimate, timezone | edit and validate | Local | Tab draft only |
| Continuar para funcionamento | valid → hours | Local | No write |
| Seg–Sex, Seg–Dom, day chips | choose target days | Local | No write |
| Manhã, Tarde, Dia inteiro, Limpar | add hours or clear selection | Local | No write |
| Weekly grid | drag, tap or toggle hourly cells | Local | Group consecutive cells per day |
| Voltar | return to identity | Local | Preserve draft |
| Concluir e abrir dashboard | submitting → committed or recoverable error | POST /clinics | Atomic creation via restricted function |
| Successful response | refreshing access → empty dashboard | GET /me | Confirm new active Gestor membership |
| Reabrir clínica after lost navigation | resume committed result | GET /me | No second creation |

## 3. Required UI states

| State | Behavior and copy |
|---|---|
| Loading | “Verificando acesso…” before showing protected controls. Disable actions until membership resolution. |
| Empty selector | “Você ainda não tem uma clínica.” Offer “Configurar nova clínica” only when /me allows, including for existing users. Otherwise show “Criação de clínica indisponível.” Cards show clinic name and role only. |
| Editing | “Etapa 1 de 2” or “Etapa 2 de 2”. Show required labels, retain values on Back and focus the new heading. |
| Draft unavailable | “O rascunho ficará disponível apenas nesta página.” Continue in memory if storage fails. |
| Validation error | Return to earliest invalid step, focus first invalid control and show field-specific messages in Portuguese. |
| Submitting | “Criando clínica…” Disable submit, edits and wizard navigation until response or 15-second client timeout. |
| Unknown outcome | “Não foi possível confirmar a criação.” Retry the frozen payload with the same key. Do not offer a second creation as retry. |
| 401 | Refresh once, retry only with the same user, payload and key. |
| 403 | No retry. Refresh selector. Show “Assinatura necessária”, “Limite de clínicas atingido” or generic “Acesso indisponível” according to code. |
| 422 | Unlock form, focus earliest error and use a new key after correction. |
| 409 | “Esta solicitação já foi usada com outros dados.” Refresh clinic list, require explicit review before starting a new creation. |
| 429 / unavailable | Respect Retry-After or offer manual retry with the original key. Preserve form where safe. |
| Created, refresh failed | “Clínica criada. Tentar abrir novamente.” Retry GET /me only. If no longer authorized, show denial. |
| Empty dashboard | Show real clinic name and “Sua clínica foi criada. Ainda não há atendimentos.” No fixture counts or inactive fake links. |

Use inline errors plus an accessible summary. Step 1 uses an optional “Número de profissionais” input with typing, arrow keys and accessible increment/decrement controls. Blank maps to null. Provide a searchable IANA zone selector.

Step 2 starts with 91 unselected cells, Monday–Sunday, 07:00–20:00 including 12:00–13:00. Initially target every day. Seg–Sex, Seg–Dom and individual day toggles change shortcut targets without altering hours. Manhã adds 08:00–12:00, Tarde adds 13:00–18:00, Dia inteiro adds 07:00–20:00 on target days. Limpar clears all hours. Press and drag to paint or erase based on the first cell. Hover alone changes nothing. Support touch, Space/Enter, day/time labels, visible focus and pressed states. Adapt frontend/components/workspace/availability-grid.tsx without demo data. Mobile and desktop submit identical payloads.

## 4. Sequence

~~~mermaid
sequenceDiagram
    actor U as Purchaser
    participant F as Next.js
    participant A as FastAPI
    participant D as PostgreSQL
    F->>A: GET /me
    A-->>F: Verified identity, memberships and allowance
    opt Fresh additional setup
        F-->>U: Show selector and require acknowledgment for known loss or conflict
        U->>F: Configurar nova clínica
        F->>F: Remember this user for this visit
    end
    U->>F: Confirm both steps
    F->>F: Validate and freeze payload plus key
    F->>A: POST /clinics with bearer and key
    A->>A: Verify identity and normalize body
    A->>D: Begin, set actor and invoke creation function
    D->>D: Serialize actor and key
    alt Existing receipt with revoked membership
        D-->>A: 403 before payload comparison
    else Same key and same payload
        D->>D: Check current membership
        D-->>A: Existing authorized receipt
    else Same key and changed payload
        D-->>A: Conflict with no writes
    else New key
        D->>D: Lock subscription and recheck capacity
        alt Ineligible or full
            D-->>A: 403 without writes
        else Capacity available
            D->>D: Insert clinic, allocation, hours, Gestor, audit and receipt
            D-->>A: Commit together or roll back together
        end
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

Require all seven fields including nulls. Reject extra keys at any depth and type coercion. Validate in both UI and FastAPI. Do not generate appointments.

| Field | Validation and normalization |
|---|---|
| name | Trim to 1–120 characters. Duplicate names allowed. |
| address | Trim to 1–300 or null. Blank becomes null. |
| contact_email | Required valid email up to 254 characters. Trim and lowercase domain. No DNS lookup. |
| institutional_email | Same rules or null. May equal contact email. |
| professional_count_estimate | Integer 0–200 or null. No coercion, booleans or plan validation. |
| timezone | Supported IANA zone, default America/Sao_Paulo. Reject fixed offsets. |
| operating_hours | 1–91 objects containing exactly weekday (ISO integer 1–7), start and end (local HH:00). Require 07:00 ≤ start < end ≤ 20:00, including noon. |

Reject repeated or overlapping intervals on a day and preserve original input indexes for errors. Sort valid intervals by weekday then start and merge touching intervals within each day before hashing and writing. A closed day has no rows. The grid starts empty.

### HTTP interface

GET /me is exactly PRD-01. No separate list route. POST /clinics is global, with no query parameters. Require Authorization: Bearer ACCESS_TOKEN, Content-Type: application/json and Idempotency-Key as a client-generated UUIDv4. Never accept user_id, role, membership, clinic_id or permissions in the body.

~~~json
{
  "name":"Clínica Horizonte",
  "address":null,
  "contact_email":"contato@example.org",
  "institutional_email":null,
  "professional_count_estimate":12,
  "timezone":"America/Sao_Paulo",
  "operating_hours":[
    {"weekday":1,"start":"08:00","end":"12:00"},
    {"weekday":1,"start":"13:00","end":"18:00"},
    {"weekday":2,"start":"07:00","end":"14:00"}
  ]
}
~~~

201 on first commit and 200 on identical authorized replay. Response body is identical and contains only immutable creation identifiers. Use Cache-Control: private, no-store.

~~~json
{"clinic_id":"22222222-2222-4222-8222-222222222222","creator_user_id":"11111111-1111-4111-8111-111111111111"}
~~~

422 example, using the common error envelope.

~~~json
{"error":{"code":"validation_error","fields":[{"path":"operating_hours.1.start","code":"overlap"}],"request_id":"33333333-3333-4333-8333-333333333333"}}
~~~

Use dotted paths with zero-based input indexes before sorting. Field codes are required, invalid_type, invalid_format, too_long, out_of_range, duplicate, overlap, invalid_order, unsupported_value and unexpected_field. Use header.idempotency_key for a missing or malformed key and body for malformed JSON. Reject invalid requests before acquiring the creation lock. 409 idempotency_conflict for changed valid normalized payload with an existing key. New creation without eligibility returns 403 subscription_required. Exhausted capacity returns 403 clinic_limit_reached. Other errors follow PRD-01. A revoked creator receives 403 before any stored receipt is disclosed.

### Persistence and authorization

App schema uses PRD-01 defaults. All columns below are required except those explicitly nullable. Use one migration history. Apply row security to every new table.

| Table | Write contract and invariants |
|---|---|
| app.clinics | Insert generated id, name, address nullable, contact_email, institutional_email nullable, professional_count_estimate nullable, timezone and created_at. Enforce trimmed lengths and estimate range 0–200. |
| app.clinic_hours | clinic_id uuid FK clinics.id, weekday smallint 1–7, start_local time, end_local time. PK (clinic_id,weekday,start_local). Check full hours within 07:00–20:00 and start < end. Enforce no overlap per clinic/day with half-open minute ranges and GiST exclusion using btree_gist. |
| app.clinic_memberships | Insert (clinic_id, verified user_id, gestor, active, created_at) exactly once. No permission rows or invitation. |
| app.clinic_creation_receipts | actor_id uuid FK auth.users.id, idempotency_key uuid, payload_digest bytea, clinic_id uuid unique FK clinics.id, created_at. PK (actor_id,idempotency_key). Keep for clinic lifetime in this slice. |
| app.audit_events | id uuid PK, clinic_id uuid FK clinics.id, actor_id uuid FK auth.users.id, action text clinic.created, origin text manual, target_id uuid equal to clinic ID, request_id uuid, created_at. Append once. No submitted payload. |

1. Verify account exactly as in PRD-01. No existing membership prerequisite. Begin a transaction, set local app.user_id and call only app.create_clinic(key uuid, payload jsonb, request_id uuid). Return clinic_id, creator_user_id and internal replay boolean. The function derives actor from context and fails closed without it.
2. Use a dedicated NOLOGIN, non-owner, non-BYPASSRLS function role with explicit minimal grants and policies. SECURITY DEFINER function with fixed safe search_path, schema-qualified references and no dynamic SQL. Revoke PUBLIC execute. Grant execute only to FastAPI runtime. Runtime has no direct table writes. No browser database access.
3. Serialize same actor/key attempts with a transaction advisory lock derived from the pair, then re-read receipt under READ COMMITTED. Use a standard library SHA-256 digest of the normalized JSONB text in the database, with sorted arrays. Scope receipt reads to the actor. For replay verify active membership first, compare digest, return original IDs or 409. Do not repeat audit or writes.
4. For a new key lock the subscription allocation scope and re-read verified purchaser capacity under lock, even across distinct keys. Deny missing eligibility or exhausted capacity. Resolve replay before capacity to preserve last-slot recovery. Then generate the clinic UUID inside the function and set transaction-local app.clinic_id. Restrict the function role’s INSERT WITH CHECK policies to that UUID. Membership checks additionally require own actor, gestor and active. Audit and receipt require matching actor and clinic. Function SELECT policies permit own receipts and own active memberships for replay. No UPDATE or DELETE. Insert clinic, membership, one row per normalized interval, audit, receipt and subscription allocation in the same transaction. Verify row count. Any error rolls back all writes. Respond only after commit.
5. PRD-01 membership-filtered reads remain unchanged. No general access to receipts or audit. No clinic_hours read required by this slice. Future scoped reads require active membership plus clinic context. Test with the actual runtime role and a reused connection.

### Draft, retry and navigation

After verified GET /me apply [D41–D43](../architecture/DECISIONS.md) before mounting fresh inputs.

1. With a committed ID, recheck current membership and open by GET only, even without spare capacity. Deny revoked access. For a valid pending intent, retain the exact normalized body and UUIDv4 key across timeout or reload, including after the last slot is consumed. Never reuse a conflicted intent. A definitive 422 releases the key and permits correction with a new key.
2. With known loss or conflict, return to the verified selector. Require “Já conferi minhas clínicas” separately before “Configurar nova clínica” when creation is allowed. A persistent 401 requires login after one refresh. Reevaluate the returning account. Draft saves cannot acknowledge review.
3. Require remaining capacity for fresh creation. With any active membership, only “Configurar nova clínica” on the verified selector starts the visit. The dropdown goes to the selector. Without permission, a direct link, bookmark, new tab or reload shows the list with no setup inputs. When no failure is known, show neutral wording and allow one deliberate start. Zero active links with allowance and no unresolved state retain first setup. GET /me cannot distinguish prior consumed capacity in that case.

Keep start permission in memory for the verified user across renders and focus checks. Clear it on exit, completion, loss of allowance, logout or account change. Never derive it from a URL or storage availability. The tab draft `gradeleve-onboarding-draft-v2:{user_id}` stores step, form, target days and pending request when present. Replace it with only the committed ID on success. A valid editable draft survives reload when storage works, but additional setup still requires selector initiation to reopen it. Fall back to memory with a warning. Keep the account reminder `gradeleve:creation-review` separate from edits. Ignore legacy drafts, store no credentials and clear private state on logout or account switch. Distinct keys can create clinics with identical names.

Refresh /me after success, select the returned clinic only if active, set PRD-01 preference and router.replace to /app/{id}/dashboard for the new Gestor. On a later replay use the current role destination. Keep the selector accessible. Agenda opens the authorized schedule shell. Header Voltar goes to selector, step-two Voltar preserves step-one values.

## 6. Acceptance and implementation

[Local evidence and independent review](02-V.md) at `2a3dda0`. Future [subscription lifecycle decisions](../architecture/DECISIONS.md) D44–D48 are outside this checklist.

- [x] Given an eligible confirmed user with no clinics, when the selector loads, then setup is available without a staff or patient prerequisite.
- [x] Given identical contact and institutional emails, when valid, then submission succeeds. Invalid timezone or unknown fields produce 422 and no writes.
- [x] Given Seg–Sex plus Manhã and Tarde, when submitted, then exactly 10 intervals, one clinic, one active Gestor, one audit and one receipt commit.
- [x] Given Seg–Dom plus Manhã only, when submitted, then exactly seven intervals exist. Unselected hours create no rows.
- [x] Given overlapping intervals, when submitted directly, then 422 identifies the field. Touching intervals pass.
- [x] Given a failure after owner insertion, when the transaction ends, then no partial writes or capacity allocations survive.
- [x] Given simultaneous identical retries, when both finish, then one 201 and one 200 return the same IDs and one audit exists.
- [x] Given the same key with different valid data, when retried, then 409 leaves the original clinic unchanged.
- [x] Given two eligible accounts using the same key, when each creates a clinic, then each sees only its own authorized result.
- [x] Given revoked access, when replayed or opened by URL, then no clinic details leak. Missing SQL context denies creation.
- [x] Given a committed creation and failed /me refresh, when retrying navigation, then no new POST occurs.
- [x] Given a Gerente in clinic A with independent purchase capacity, when creating B, then the account remains Gerente in A and becomes Gestor only in B.

- [x] Given the empty initial grid, submit is blocked. Selecting lunchtime and split hours independently on mobile and desktop yields identical payloads. Selecting all 91 cells yields seven intervals.
- [x] Given estimates null, 0, 200 or above the plan limit within range, accept them. Reject −1, 201, fractions and booleans.
- [x] Given distinct keys racing for one remaining slot, only one succeeds. Replay of its key still returns 200. Verify limits 1, 1, 3 and negotiated capacity, missing configuration and unauthorized direct creation.
- [x] Given equivalent split and merged hours, replay returns the original receipt. After timeout or reload reuse the frozen request. A confirmed 422 permits editing and a fresh key.

See [Stage 2 plan](memory_prd.md#stage-2-plan) for task subdivisions and checks.

| Session | Bounded deliverable | Verification before handoff |
|---|---|---|
| 02-D1 Data | Add intervals, receipt and audit schema, shared constraints | Migration rebuild, invalid interval and duplicate receipt tests |
| 02-D2 Data | Restricted function, capacity and replay locks, grants and RLS | Concurrent replay, no context, rollback and unauthorized direct writes |
| 02-B1 Backend | Strict request schema and normalized errors | Golden JSON, malformed fields and per-day interval boundaries |
| 02-B2 Backend | Bind authenticated POST /clinics to transaction | 201, 200, 403, 409, 422 and lost-response tests |
| 02-W Worker | No implementation | No queue writes or worker dependency |
| 02-F1 Frontend | Selector and dropdown using PRD-01 | Two-clinic switching and stale preference |
| 02-F2 Frontend | Two-step wizard, validation and scoped draft | Keyboard, mobile, Back, reload and account isolation |
| 02-F3 Frontend | Retry lifecycle and empty dashboard | Double-click, timeout, failed refresh and navigation |
| 02-V Verify | Run end-to-end synthetic onboarding, flag wireflow updates for Stage 5 | Record commands, results, migration IDs and open discrepancies |

Stop this slice at the empty authorized dashboard. Do not begin PRD-03 during onboarding verification.
