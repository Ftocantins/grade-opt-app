# GradeLeve · Shared contracts

v2.1 · 2026-12-31 · Implementation baseline extracted from [PRD-01](../prd/PRD-01.md) and [PRD-02](../prd/PRD-02.md), both v2.1. This document defines common interfaces. The PRDs own screen behavior and acceptance tests. Resolve conflicts through [the decision log](DECISIONS.md) before changing a public interface. No deployed schema has been verified.

## 1. Names and transport

| Boundary | Convention |
|---|---|
| HTTP and JSON | Global GET /me and POST /clinics. Neither takes query parameters. Future tenant routes use /clinics/{clinic_id}/… and must authorize the supplied ID. JSON keys and error codes use snake_case. Preserve provider SDK names verbatim. |
| Frontend | Keep Next.js /app/[clinicId]/* and convert clinicId to clinic_id at the API boundary. Use English code identifiers and pt-BR UI strings. Never localize stored enum values. |
| PostgreSQL | Private app schema, plural snake_case tables, id or named composite PKs, *_id references. User identity is auth.users.id. UUIDs are strings over HTTP. Server issues business IDs and request IDs. |
| Time | created_at is timestamptz default now() where listed. Clinic opening times are local time with an IANA zone. ISO weekdays 1 Monday through 7 Sunday. Intervals are half-open. |
| Requests | HTTPS, configured origins, Authorization: Bearer ACCESS_TOKEN, Accept: application/json. POST adds Content-Type: application/json and Idempotency-Key: UUIDv4. Never send refresh tokens or passwords to FastAPI. |
| Responses | JSON with Cache-Control: private, no-store. Preserve null versus missing. No credentials, tokens, SQL, clinical data or raw exceptions in diagnostics. |

## 2. Authentication and entry · 01

### Registration and capacity

Enforce eligibility at the Auth account-creation boundary, including direct SDK calls. Use a server-owned before-user-created check against a verified purchaser email. Reject missing, inactive or mismatched purchases without exposing eligibility details. Bind the purchase to the confirmed subject UUID before first use through a trusted confirmation path. Never transfer an existing binding by changing email. Keep GET /me read-only. Existing login and recovery do not require a new purchase.

For 01/02 use an isolated local-only fixture source outside production migrations. Seed one synthetic subscription per test purchaser with stable subscription ID, email, active state, plan and explicit custom allowance where needed. Track allocations by subscription and clinic in the same local database transaction as creation. No client writes, public fixture endpoint or production fallback. Require explicit test/development mode and a verified local target. Production registration and new creation stay disabled pending live verification in 14. PRD-03 adds recipient-bound invitations with automatic membership on acceptance and no purchase requirement for invitees.

Essencial (0–8 professionals) and Professional (9–20) allow one clinic each. Escala (21–40) allows three. Personalizado (41+) requires a configured positive clinic limit. Count allocations across the subscription, independent of memberships. PRD-04 enforces actual subscription-wide professional capacity. Estimates have no effect.

Supabase owns signup, email confirmation, resend, password login, recovery, password update, session refresh and local logout. PRD-01 §5 owns SDK arguments. Use request-scoped SSR clients, forward refreshed cookies in both directions and restrict callback origins. /auth/confirm accepts nonempty token_hash and type email or recovery. Verify on deliberate click. Strip sensitive query data. No logging or analytics on token URLs.

Adapter output alternatives follow. Only the error variant includes code and retry_after_seconds.

~~~json
[
  {"state":"email_sent"},
  {"state":"authenticated"},
  {"state":"recovery_verified"},
  {"state":"password_updated"},
  {"state":"signed_out"},
  {"state":"error","code":"invalid_credentials","retry_after_seconds":null}
]
~~~

Adapter codes are invalid_credentials, confirmation_required, invalid_link, invalid_input, rate_limited and unavailable. Cooldown is null except for rate_limited, which uses a positive integer. Normalize existing-account signup and unknown-address recovery to email_sent.

### GET /me

No body. Return 200 for a verified account including zero active memberships.

~~~json
{
  "user":{"id":"11111111-1111-4111-8111-111111111111","email":"ana@example.org","full_name":"Ana Lima"},
  "memberships":[
    {"clinic_id":"22222222-2222-4222-8222-222222222222","clinic_name":"Clínica Horizonte","role":"gestor","permissions":[]}
  ],
  "clinic_creation":{"allowed":false,"remaining_clinics":0}
}
~~~

- user.id is verified UUID sub. email is verified identity data. full_name is profile text, validated display metadata or null. No profile creation on GET.
- memberships is sorted by clinic_name then clinic_id. Return only own active links. role is gestor or gerente. permissions is a sorted array of enabled strings, empty until 03. No invented permission keys. Gestor authority is membership-derived. An ungranted Gerente has entry and schedule shell only.
- Recheck on entry, new session, clinic switch and focus. Respect explicit authorized destinations including the selector. On /app auto-enter a sole membership. For multiple use a valid tab preference or show /app/clinics. For zero show the selector. Gestor home is dashboard, Gerente home is schedule. Deny revoked links without revealing existence. Clear prior scope, cancel stale requests and partition caches by account and clinic.
- clinic_creation is required. remaining_clinics is a nonnegative integer, zero without eligible capacity. allowed is true exactly when positive. A failed eligibility lookup returns 503. Recheck capacity on every new creation.
- Store only selected UUID under gradeleve:active:{user_id}. The account draft and review reminder follow [PRD-02](../prd/PRD-02.md#draft-retry-and-navigation). Clear account-bound state on logout or switch of account. Keep no credentials in either key.

**Setup routing · D41–D43.** GET /me exposes neither consumed allocation nor total plan capacity. A fresh setup with any active membership requires a deliberate start on the verified selector in this document, even for saved edits. Without it, show the list before mounting inputs. Keep first-clinic access with allowance and no unresolved state. Preserve committed GET-only recovery and valid frozen retries at exhausted capacity. Never retry a conflicted request. Review known loss or conflict separately before starting again. These rules change no response fields.

## 3. Clinic creation · 02

### POST /clinics

Exactly seven required keys. No actor, role, permissions or clinic ID supplied. Reject extra keys at any depth and invalid types before locking.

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

First committed response 201. Authorized identical replay 200 with the same body.

~~~json
{"clinic_id":"22222222-2222-4222-8222-222222222222","creator_user_id":"11111111-1111-4111-8111-111111111111"}
~~~

Freeze normalized payload and key for one intent. After 15 seconds without confirmation or lost response retry unchanged, including after reload if the draft survives. If local state was lost check the selector before another creation. After 422 correct input and generate a fresh key. After confirmed success clear form values, keep only committed ID until navigation, refresh /me and activate current authorized role. Retry failed navigation with GET only.

## 4. FastAPI error contract

~~~json
{"error":{"code":"unauthenticated","fields":[],"request_id":"33333333-3333-4333-8333-333333333333"}}
~~~

~~~json
{"error":{"code":"validation_error","fields":[{"path":"operating_hours.1.start","code":"overlap"}],"request_id":"33333333-3333-4333-8333-333333333333"}}
~~~

| HTTP | error.code | Required handling |
|---|---|---|
| 401 | unauthenticated | Refresh once, then login on persistent failure. Only retry a write for the same identity, key and payload. |
| 403 | subscription_required / clinic_limit_reached | New creation lacks an eligible subscription or has exhausted capacity. Refresh selector, no automatic retry. |
| 403 | access_denied | No scope or revoked access. No automatic retry or disclosure of receipt. |
| 409 | idempotency_conflict | Same actor/key with changed valid content. Refresh selector and review before a new intent. |
| 422 | validation_error | Preserve values, return to first invalid step. |
| 429 | rate_limited | Honor Retry-After seconds, fallback 60. |
| 500 | internal_error | Keep safe request ID and offer retry according to method. |
| 503 | unavailable | Preserve authorized session. Do not infer empty memberships. |

request_id is a server UUID. fields is empty except for validation. Each item contains path and code. Use zero-based dotted original input paths before sorting, header.idempotency_key for invalid keys, body for malformed JSON. Field codes are required, invalid_type, invalid_format, too_long, out_of_range, duplicate, overlap, invalid_order, unsupported_value and unexpected_field. Do not leak default framework validation payloads. Scheduling may later use 409 with a distinct code.

## 5. Database registry

All app columns are NOT NULL except those marked ?. IDs and *_id are UUIDs. References to users point to auth.users.id and clinic_id references app.clinics.id directly or through the membership composite FK. created_at follows §1. Use one Supabase CLI migration history. Reconcile existing equivalent objects before adding migrations.

| Owner | Entity | Columns, keys and constraints |
|---|---|---|
| Provider | auth.users | Provider-managed identity, email, confirmation and metadata. No application DDL or password writes. |
| 01 | app.profiles | user_id PK, full_name text?, created_at. Row optional. |
| 01 | app.clinics | id PK, name text, address text?, contact_email text, institutional_email text?, professional_count_estimate smallint?, timezone text, created_at. Apply §3 length and estimate checks. |
| 01 | app.clinic_memberships | PK (clinic_id,user_id), role text gestor/gerente, status text active/revoked, created_at. Index (user_id,status,clinic_id). |
| 01 | app.membership_permissions | PK (clinic_id,user_id,permission), permission text, enabled boolean default false. Composite FK (clinic_id,user_id) to membership. |
| 02 | app.clinic_hours | PK (clinic_id,weekday,start_local), weekday smallint 1–7, start_local and end_local time. Check full hours within 07:00–20:00 and positive interval. GiST exclusion with btree_gist on clinic, day and overlapping half-open minute ranges. |
| 02 | app.clinic_creation_receipts | PK (actor_id,idempotency_key), idempotency_key uuid, payload_digest bytea, clinic_id unique, created_at. Keep for clinic lifetime in this slice. |
| 02 | app.audit_events | id PK, clinic_id, actor_id, action text clinic.created, origin text manual, target_id equals clinic_id for creation, request_id, created_at. Append once, no raw payload. |

The named schema has **four app tables in 01 and three new ones in 02**. D28 resolves the former count discrepancy. The role and status literals are text constraints. Do not introduce native SQL enums or future tables solely from this glossary.

## 6. Access and transaction invariants

1. FastAPI verifies configured issuer, authenticated audience and role, allowed asymmetric signature, cached rotating JWKS, expiry, UUID sub and confirmed non-anonymous identity. Resolve confirmation with provider if necessary. Fail closed.
2. Use non-owner runtime roles without BYPASSRLS. Enable RLS on all app tables. Revoke direct PUBLIC, anon and authenticated access. Set app.user_id transaction-locally from verified identity, never from body data. Absent scope denies access. Do not assume auth.uid() is populated for direct SQL.
3. GET /me may read own optional profile, own active membership rows, authorized clinic id/name and own enabled grants. Membership policies use user context without recursively consulting themselves. Future scoped operations require local app.clinic_id, active membership and action permission or a separately specified patient grant.
4. POST /clinics is the bootstrap exception. Runtime may execute app.create_clinic(key uuid, payload jsonb, request_id uuid) only for creation. No general write grants. Use SECURITY DEFINER owned by a dedicated NOLOGIN non-table-owner without BYPASSRLS, fixed safe search_path, qualified names, static SQL and revoked PUBLIC execution.
5. Derive actor from local context. Under READ COMMITTED take a transaction advisory lock on actor and key. Re-read own receipt. Recheck active membership before comparing the database SHA-256 digest of normalized JSONB text with sorted arrays. Replay returns original IDs and internal replay=true or raises conflict. Never expose the internal flag.
6. Only after resolving replay, lock the verified purchaser’s subscription allocation scope for a fresh key. Re-read active capacity under lock, reject exhausted or missing eligibility, then generate clinic UUID, set local app.clinic_id and enforce WITH CHECK for that clinic. Require actor-matched active gestor membership, audit and receipt. Insert clinic, membership, intervals, audit, receipt and capacity allocation in one transaction. A failed allocation rolls back everything. An authorized replay remains valid even at capacity. Confirm expected count. Roll back together. No update/delete, seed rows or additional GET writes. Respond after commit.
7. Test with actual restricted roles, absent context, pooled connection reuse, cross-account keys, concurrent duplicate requests, revoked replay and failure after owner insertion.

## 7. Future authorization boundary

[D44–D48](DECISIONS.md) require a shared server decision in PRD-03/04 combining current authority, commercial access and clinic restrictions per action. Suspension preserves memberships. The creation allowance cannot establish operational access or a retention deadline. PRD-14 supplies live commercial decisions and PRD-15 handles deletion and recovery. No new fields, status values, routes or database objects are defined here.

## 8. Future vocabulary only

Job execution queued, running, completed, failed. Solver outcomes full_admission, counter_offer, manager_action, insufficient_patient_time, no_permitted_repair, undetermined. Proposal state is separate. Neither current endpoint schedules work. PRDs 07–08 own the eventual schemas. For a contract change update the owning PRD, this file, decisions, client types and tests in the same branch.
