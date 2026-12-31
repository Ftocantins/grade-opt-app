# GradeLeve — Stage 2 implementation plan

**PRD-01 · Authentication and protected workspace entry**  
**PRD-02 · Clinic selection, onboarding and first Gestor**

| Planning reference | Value |
|---|---|
| Branch | `PRD-01_02` |
| Base and current SHA | `6091e43e50ff206b5067fbe5124ffd0a26ef1dc1` |
| Decisions | Q1–Q12 confirmed |
| Proposed specification versions | PRD-01 v2.0 and PRD-02 v2.0 |
| Implementation status | Awaiting plan approval |

## 1. Documentation reconciliation

The planning commit will contain exactly these seven existing documents.

| File | Planned revision |
|---|---|
| `docs/architecture/DECISIONS.md` | Append owner decisions, rationale, supersession references and implementation consequences. |
| `docs/architecture/SHARED_CONTRACTS.md` | Reconcile eligibility, authorization, subscription capacity, onboarding payload, hours, error handling and replay. |
| `docs/architecture/GradeLeve_Ultimate_Architecture_Map.md` | Correct subscription ownership and the purchase-before-registration journey. |
| `docs/prd/PRD-01.md` | Update authentication eligibility, routing, selector behavior, acceptance criteria and tasks. |
| `docs/prd/PRD-02.md` | Update clinic creation authority, professional estimate, availability grid, persistence and acceptance criteria. |
| `docs/prd/PRD_INDEX.md` | Update versions, dependencies, scope boundaries and delivery evidence. |
| `docs/prd/memory_prd.md` | Record the decisions, branch, base SHA, task sequence and pending plan approval. |

The existing specifications will be revised in place. Historical decisions and handoffs will remain available.

The version increase reflects breaking changes to the proposed registration and clinic creation contracts. Neither specification has shipped.

### Decision register

Append the following entries after D27.

| ID | Source | Resolution |
|---|---|---|
| D28 | Q1 | Four shared application tables in PRD-01 and three additional application tables in PRD-02. |
| D29 | Q1 | PRD-01 owns protected entry and minimal selector handoff. PRD-02 completes selection and onboarding. |
| D30 | Q2 | Confirmed email/password authentication, minimum eight characters or stronger provider policy, recovery and local logout. |
| D31 | Q3 | Automatically enter the sole authorized clinic. Multiple memberships require selection when no valid preference exists. |
| D32 | Q4 | Registration requires verified purchase eligibility or a valid invitation. The creator becomes Gestor. |
| D33 | Q4 | Gestor-issued invitations automatically link verified recipients as Gerentes when accepted. PRD-03 owns implementation. |
| D34 | Q6 | Restricted synthetic purchases for local development. Production registration remains blocked until real verification exists. |
| D35 | Q7, Q10 | Four subscription tiers with non-overlapping professional limits and plan-specific clinic limits. |
| D36 | Q11 | Professional capacity applies across all clinics belonging to the subscription. |
| D37 | Q8, Q12 | Optional professional estimate from 0–200 for administration. Actual capacity enforcement belongs to PRD-04. |
| D38 | Q5, Q9 | Independent weekday intervals, hourly selection from 07:00 through 20:00, including lunchtime. |
| D39 | Q5, Q9 | Empty initial availability grid, drag selection, keyboard and touch interaction, and bulk shortcuts. |
| D40 | Q5 | Synchronous atomic creation, account-scoped drafts, idempotency, audit and recovery guarantees. |

D28–D40 will supersede the conflicting portions of D20 and D22–D27 while preserving unrelated requirements.

## 2. Revised product and technical contracts

### Authentication and eligibility

```mermaid
flowchart TD
    A[Registration] --> B{Verified eligibility}
    B -->|Purchase| C[Create account]
    B -->|Invitation in PRD-03| C
    B -->|Neither| D[Registration unavailable]
    C --> E[Confirm email]
    E --> F[GET /me]
    F --> G{Active memberships}
    G -->|Zero| H[Selector and eligible setup]
    G -->|One| I[Authorized clinic home]
    G -->|Multiple| J[Preference or selector]
    H --> K[Create clinic]
    K --> L[Gestor dashboard]
```

**PRD-01/02 implementation boundary**

- Introduce a server-controlled eligibility interface.
- Provide synthetic purchase eligibility only in isolated local development and automated tests.
- Associate eligibility with a verified purchaser identity and configured plan.
- Prevent public registration from bypassing eligibility through direct Supabase signup requests.
- Keep credentials within Supabase Auth.
- Deny production registration when the real purchase verifier is unavailable.
- Preserve confirmed-account login and password recovery independently of the registration gate.
- Reserve invitation eligibility for PRD-03 without implementing invitations prematurely.

The local fixture mechanism will be separated from production migrations and production application bundles. No browser-supplied plan, role or purchase status will confer authority.

### Subscription model

| Plan | Professional range | Maximum clinics |
|---|---:|---:|
| Essencial | 0–8 | 1 |
| Professional | 9–20 | 1 |
| Escala | 21–40 | 3 |
| Personalizado | 41+ | Contract-specific |

A subscription can cover multiple clinics. Its purchasing account can create clinics within its authorized capacity.

Membership in another clinic does not consume the purchaser's clinic allowance. A Gerente may independently purchase an eligible subscription and become Gestor of a different clinic.

Personalizado requires an explicitly configured clinic allowance. Missing capacity configuration denies creation.

The implementation will distinguish three quantities.

- **Declared professional estimate** — optional administrative information.
- **Registered professional count** — authoritative capacity measurement introduced in PRD-04.
- **Authorized clinic allowance** — enforced during PRD-02 creation.

Concurrent clinic creation requests must serialize against the same subscription capacity, including requests with different idempotency keys.

### Workspace routing

| Situation | Destination |
|---|---|
| Unauthenticated | `/login` |
| Verified account without memberships | `/app/clinics` |
| Exactly one authorized membership | Role-specific clinic home |
| Multiple memberships with valid tab preference | Preferred clinic home |
| Multiple memberships without preference | `/app/clinics` |
| Authorized explicit deep link | Requested destination |
| Revoked or invalid clinic | Generic denial and selector recovery |
| Gestor | `/app/{clinicId}/dashboard` |
| Gerente | `/app/{clinicId}/schedule` |
| Explicit selector navigation | Remain on selector |

The sole-clinic redirect applies to workspace entry. It must preserve deliberate navigation to the selector and onboarding routes.

### Revised API contracts

Retain the two primary business endpoints.

| Endpoint | Responsibility |
|---|---|
| `GET /me` | Verified identity, active memberships and clinic creation eligibility. |
| `POST /clinics` | Authorized, capacity-checked, atomic clinic creation. |

The extended `/me` response will expose the minimum information necessary to decide whether to offer clinic creation.

```json
{
  "user": {
    "id": "11111111-1111-4111-8111-111111111111",
    "email": "ana@example.org",
    "full_name": "Ana Lima"
  },
  "memberships": [],
  "clinic_creation": {
    "allowed": true,
    "remaining_clinics": 1
  }
}
```

The API must recheck eligibility during creation. The frontend's cached response is informational.

The revised onboarding request replaces `size_band`, shared `weekdays` and shared `shifts`.

```json
{
  "name": "Clínica Horizonte",
  "address": null,
  "contact_email": "contato@example.org",
  "institutional_email": null,
  "professional_count_estimate": 12,
  "timezone": "America/Sao_Paulo",
  "operating_hours": [
    {
      "weekday": 1,
      "start": "08:00",
      "end": "12:00"
    },
    {
      "weekday": 1,
      "start": "13:00",
      "end": "18:00"
    },
    {
      "weekday": 2,
      "start": "07:00",
      "end": "14:00"
    }
  ]
}
```

**Validation and normalization**

- Require all seven top-level keys, including nullable fields.
- Accept professional estimates as integers between 0 and 200 or null.
- Preserve existing name, contact, email and timezone validation.
- Use ISO weekdays 1–7.
- Accept hourly boundaries between 07:00 and 20:00.
- Require at least one selected hour.
- Reject overlapping, duplicate, reversed and overnight intervals.
- Merge touching intervals and sort by weekday and start time before persistence and replay comparison.
- Reject unknown fields, including client-supplied actor, role and subscription authority.
- Preserve original input indexes in validation errors.

Retain `201` creation, `200` authorized replay, `401`, `403`, `409`, `422`, `429`, `500` and `503`.

Add explicit `403` error codes for `subscription_required` and `clinic_limit_reached` on authorized creation attempts. Revoked replay continues to return generic `access_denied`.

An authorized replay of a successful creation must remain recoverable when that creation consumed the final available clinic slot.

### Database ownership

| Table | Owner | Change |
|---|---|---|
| `app.profiles` | 01 | Optional profile linked to provider identity. |
| `app.clinics` | 01 | Replace size band with nullable integer estimate and retain clinic identity fields. |
| `app.clinic_memberships` | 01 | Preserve active/revoked membership and role constraints. |
| `app.membership_permissions` | 01 | Preserve composite membership references and explicit grants. |
| `app.clinic_hours` | 02 | Support multiple intervals per weekday without morning/afternoon classification. |
| `app.clinic_creation_receipts` | 02 | Preserve actor-scoped idempotent creation. |
| `app.audit_events` | 02 | Append exactly one creation event. |

`app.clinic_hours` will use `(clinic_id, weekday, start_local)` as its primary key and enforce non-overlapping half-open intervals with `btree_gist`.

The seven production application tables remain the approved foundation. Local purchase fixtures will provide a separate isolated eligibility source and subscription-to-clinic allocation mapping for tests. PRD-14 owns the durable production subscription model.

The creation transaction will lock the actor/key pair, resolve any existing receipt, verify current membership for replay, then check and serialize subscription capacity for new creation. Clinic, membership, intervals, audit, receipt and local capacity allocation must commit or roll back together.

### Onboarding interface

**Step 1 — Dados da clínica**

- Nome da clínica.
- Endereço, optional.
- E-mail de contato.
- E-mail institucional, optional.
- Número de profissionais, optional numeric input with increment and decrement controls.
- Fuso horário, searchable IANA selector defaulting to `America/Sao_Paulo`.

**Step 2 — Funcionamento**

Adapt `frontend/components/workspace/availability-grid.tsx` into a reusable selection component with an independent operating-hours configuration.

The grid contains 91 selectable hourly cells, comprising seven days and thirteen hourly intervals.

| Shortcut | Effect |
|---|---|
| Seg–Sex | Target Monday through Friday |
| Seg–Dom | Target all seven days |
| Manhã | Select 08:00–12:00 for targeted days |
| Tarde | Select 13:00–18:00 for targeted days |
| Dia inteiro | Select 07:00–20:00 for targeted days |
| Limpar | Clear selected hours |

The initial grid is empty. Day targeting initially covers all seven days. Shortcuts add selections without removing unrelated hours. Users can toggle individual cells or drag to add and erase.

Retain the existing light-green design, accessible cell labels, keyboard controls, responsive navigation and pt-BR feedback.

## 3. Bounded implementation tasks

Each task below represents one future Stage 3 request. Its exit check must pass before committing. Tasks inherit the preceding dependency within their group unless otherwise specified.

### PRD-01 — Identity and protected entry

| Task | Deliverable and principal paths | Exit evidence |
|---|---|---|
| `01-D1a` | Initialize local Supabase configuration in `supabase/config.toml`, establish migration discovery and isolated synthetic testing. | Local services start and clean migration history is reproducible. |
| `01-D1b` | Create four shared tables, keys and indexes under `supabase/migrations/`. | Valid synthetic identities and memberships persist. Invalid roles and estimates fail. |
| `01-D2` | Add restricted SQL roles, grants, RLS and transaction-local context. Tests in `supabase/tests/database/`. | Own, foreign, revoked, missing-context and pooled-connection checks pass. |
| `01-B1a` | Establish FastAPI application, dependency management and settings in `backend/app/main.py`, `backend/app/core/` and root `requirements.txt`. | Application loads, configuration validation passes and tests execute. |
| `01-B1b` | Implement verified identity dependency and common error handling in `backend/app/auth/` and `backend/app/core/`. | Invalid signature, issuer, audience, expiry, anonymous and unconfirmed identity tests pass. |
| `01-B1c` | Implement local purchase eligibility, registration enforcement and production denial in `backend/app/eligibility/` and local Supabase Auth configuration. | Eligible synthetic purchaser succeeds. Ineligible and direct signup bypass tests fail safely. |
| `01-B2` | Implement scoped `GET /me` in `backend/app/api/` and `backend/app/services/`. | Exact JSON, deterministic ordering, zero memberships, eligibility and account isolation pass. |
| `01-W` | Intentionally inapplicable. | Authentication has no job, queue or worker dependency. |
| `01-F1a` | Add compatible Supabase dependencies, client adapters and session middleware in `frontend/lib/auth/`, `frontend/middleware.ts` and frontend manifests. | Cookie refresh, supported callback origins and configuration checks pass. |
| `01-F1b` | Connect login, signup, check-email and confirmation routes under `frontend/app/(auth)/` and `frontend/app/auth/confirm/`. | Eligible signup, confirmation, resend, generic feedback and duplicate-submit tests pass. |
| `01-F2` | Implement recovery, reset, local logout and cross-tab cleanup. | Recovery lifecycle, consumed links, one refresh attempt and two-tab logout pass. |
| `01-F3a` | Establish protected layouts, authenticated API client and account-scoped session state. | Protected content remains unmounted until access resolves. |
| `01-F3b` | Implement role routing, minimal selector, empty workspace screens and production fixture exclusion. | Zero, one and multiple membership routing, deep links and revoked access pass. |
| `01-V` | Add browser regression coverage and verify the complete identity slice. | All nine original acceptance cases plus revised eligibility and routing cases have recorded evidence. |

`01-F3b` must cover the complete workspace route tree, including existing clinical prototype pages that could otherwise continue importing fixture-backed components.

### PRD-02 — Clinic onboarding

PRD-02 begins after `01-V` succeeds.

| Task | Deliverable and principal paths | Exit evidence |
|---|---|---|
| `02-D1` | Add hours, receipts and audit migrations in `supabase/migrations/`. | Multiple daily intervals, lunchtime, valid estimates and database exclusions pass. |
| `02-D2a` | Implement restricted creation function, role ownership, grants and RLS. | Unauthorized direct writes fail. Authorized creation commits all required records. |
| `02-D2b` | Implement replay locking, subscription capacity serialization, local allocation and transactional rollback. | Duplicate requests, changed payloads, last-slot races and injected failure tests pass. |
| `02-B1` | Implement strict request and response schemas in `backend/app/schemas/`. | Golden JSON, invalid input paths, estimate boundaries and interval normalization pass. |
| `02-B2` | Bind authenticated `POST /clinics` in `backend/app/api/` and `backend/app/services/`. | Correct HTTP statuses, capacity enforcement, replay and lost-response recovery pass. |
| `02-W` | Intentionally inapplicable. | No worker or polling dependency. |
| `02-F1` | Complete clinic selector and dropdown in `frontend/app/(workspace)/app/clinics/` and `frontend/components/workspace/app-shell.tsx`. | Membership-specific routing, switching, creation limits and stale response cancellation pass. |
| `02-F2a` | Implement clinic identity form and per-user drafts in `frontend/components/workspace/onboarding-wizard.tsx`. | Validation, numeric control, account isolation, Back and reload pass. |
| `02-F2b` | Adapt the availability grid and add interval normalization utilities. | All 91 cells, shortcuts, lunchtime, drag, keyboard and mobile interaction pass. |
| `02-F3a` | Implement frozen submissions, UUIDv4 keys, timeout, conflict and retry behavior. | Double-click, timeout, reload and rejected payload recovery pass. |
| `02-F3b` | Implement authorized empty dashboard and committed-result navigation recovery. | A failed `/me` refresh causes no second POST. No synthetic clinic information appears. |
| `02-V` | Run combined synthetic onboarding and authentication regression tests. | All twelve original acceptance cases, revised hours cases and subscription cases have evidence. |

No task introduces invitation administration, real billing operations, professional registration, patient data, scheduling, optimization or dashboard calculations.

### Dependency sequence

```mermaid
flowchart TD
    A[01-D1a to 01-D2] --> B[01-B1a to 01-B2]
    B --> C[01-F1a to 01-F3b]
    C --> D[01-V]
    D --> E[02-D1 to 02-D2b]
    E --> F[02-B1 and 02-B2]
    F --> G[02-F1 to 02-F3b]
    G --> H[02-V]
    H --> I[Stage 4 independent review]
```

## 4. Verification and acceptance plan

### Discovered environment

| Tool | Observed state |
|---|---|
| Python | 3.11.5 |
| Node.js | 24.14.1 |
| pnpm | 10.33.0 |
| Supabase CLI | 2.90.0 |
| Docker | Executable available |
| pytest | Executable available |
| uv | Unavailable |
| Frontend tests | Vitest and Testing Library |
| Backend tests | No existing implemented suite |
| CI | Empty workflow |

Use the existing root Python requirements as the initial dependency source. Avoid introducing a second Python dependency workflow during this batch.

### Verification commands

The following commands are proposed for Stage 3 and Stage 4. They have not been executed as acceptance tests.

**Database — isolated local environment only**

```bash
supabase start
supabase status
supabase db reset --local
supabase db lint --local --schema app --fail-on error
supabase test db --local
```

Before any reset, verify that the target is the disposable local environment and contains only synthetic data.

**Backend**

```bash
python3 -m pytest backend/tests -q
python3 -m pytest backend/tests -k auth -q
python3 -m pytest backend/tests -k eligibility -q
python3 -m pytest backend/tests -k clinics -q
```

`01-B1a` establishes the environment and test dependencies required by these commands.

**Frontend**

```bash
pnpm --dir frontend lint
pnpm --dir frontend typecheck
pnpm --dir frontend test
pnpm --dir frontend build
```

**Browser integration**

Introduce Playwright during frontend verification with a dedicated `frontend/e2e/` suite outside the existing Vitest test pattern.

```bash
pnpm --dir frontend exec playwright test
```

Use synthetic accounts, local email delivery and the local API. Cover desktop and mobile layouts, multiple browser tabs and network failure simulation.

**Git and documentation**

```bash
git status --short --branch
git rev-parse HEAD
git diff --check
git diff --cached --check
git diff --cached --stat
git diff --cached
```

Validate JSON examples, document links, decision references, dependency consistency and task identifiers before the planning commit.

### Acceptance matrix

Preserve the intent of all 21 existing acceptance items and revise expectations that Q1–Q12 supersede.

| Area | Required acceptance evidence |
|---|---|
| Registration | Eligible purchase accepted, invalid eligibility denied, direct signup bypass prevented, production synthetic mode rejected. |
| Confirmation | Confirmation required, consumed links rejected, generic recovery response preserved. |
| Authorization | Invalid tokens rejected, revoked memberships denied, no cross-tenant or cross-account disclosure. |
| Routing | Zero, one and multiple memberships, explicit selector access, deep links and role-specific homes. |
| Sessions | One refresh attempt, cross-tab logout, browser Back protection and retryable infrastructure failures. |
| Subscription | Essencial and Professional limited to one clinic, Escala limited to three, Personalizado respects configured allowance. |
| Concurrency | Two independent submissions competing for the final clinic slot create at most one clinic. |
| Professional estimate | Null, 0 and 200 accepted. Negative, fractional and over-200 values rejected. Declared count never consumes subscription capacity. |
| Availability | Empty grid rejected, lunchtime accepted, independent weekday selections preserved, closed days create no rows. |
| Normalization | Equivalent adjacent selections normalize identically. Overlap and invalid boundaries produce field-specific errors. |
| Persistence | One clinic, one active Gestor, expected intervals, one audit and one receipt commit together. |
| Replay | Concurrent identical requests return one 201 and one 200. Changed valid content returns 409. |
| Recovery | Lost response reuses the original key. Confirmed creation followed by failed navigation retries GET only. |
| Production isolation | No fixture imports, simulated authority controls, sample clinics, fabricated figures or prepopulated calendar versions. |

The original ten-interval acceptance case remains reproducible by selecting Monday–Friday plus Manhã and Tarde. Selecting every hour of the week produces 91 hourly cells normalized into seven continuous daily intervals.

## 5. Rollback, documentation commit and handoff

### Rollback strategy

| Layer | Recovery policy |
|---|---|
| Planning documents | Revert the isolated documentation commit if a decision is superseded. |
| Local migrations | Rebuild only disposable local databases from the reviewed migration history. |
| Applied shared migrations | Use corrective forward migrations. Preserve applied history. |
| Eligibility | Disable registration and creation when eligibility cannot be verified. Never fall back to unrestricted signup. |
| Backend | Revert the affected task commit while preserving compatible schema. |
| Frontend | Restore the previous verified protected state without restoring production demo access. |
| Clinic creation | Preserve receipts and committed records. Recover through authorized replay. |
| Dependencies | Review manifest and lockfile changes together and revert them together when necessary. |

### Planning commit

The intended commit message is:

```text
PRD-01_02 Stage 2: reconcile owner decisions and implementation plan
```

Only the seven planning documents listed in Section 1 will be staged. The staged diff must be inspected before committing.

No application files, migrations, generated files, credentials or local CLI artifacts belong in that commit.

### Stage 2 status

**The proposed implementation plan is ready for review. The documentation edits and commit remain pending because this session is in Plan Mode.**

The branch remains at `6091e43e50ff206b5067fbe5124ffd0a26ef1dc1`. No tracked files were modified. Supabase CLI inspection generated an empty, untracked `supabase/.temp/cli-latest` cache file, which must remain excluded from the planning commit.

No application tests, database resets, remote operations or deployments were performed.

**Next prompt, after leaving Plan Mode**

```text
Execute the Stage 2 documentation plan presented above
for PRD-01 and PRD-02 on PRD-01_02.

Apply the Q1–Q12 decisions, reconcile the seven
planning documents, validate their consistency and
commit only those documents.

Preserve the implementation task breakdown and
acceptance coverage.

Report the planning commit and present the finalized
plan for my approval.

Do not begin Stage 3, implement application code,
create migrations, push or deploy.
```
