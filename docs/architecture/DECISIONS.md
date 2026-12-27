# GradeLeve · Architecture decision log

v1.0 · Baseline captured 2026-12-27 · Owner Fernando Tocantins

Read with [contracts](SHARED_CONTRACTS.md), [index](../prd/PRD_INDEX.md) and [memory](../prd/memory_prd.md). Sources are PRD-01 and PRD-02 v1.0, memory Q1–Q5, the 26 December architecture map and Fernando's Git workflow. Dates describe capture, not original adoption. Consequences below explain the engineering rationale. No deployment or individual approval of draft defaults is implied.

**Confirmed** records explicit owner choices. **Target** records the architecture baseline. **Draft** is a PRD implementation proposal awaiting reconciliation. **Open** and **Proposed** entries grant no authority to ship. New explicit decisions supersede older recommendations. Preserve the old record and link its successor.

## Confirmed choices

| ID | Scope and resolution | Why | Consequence |
|---|---|---|---|
| D01 | Q1 · Start with 01 and 02 and keep project memory | Identity and clinic scope precede clinical data | Start the next specification audit at 03, keep implementation status separate |
| D02 | Q2 A · Save confirmed patient and demand before placement | A failed computation must preserve intake | Visible pending patient survives failure, closure and no placement |
| D03 | Q3 A · 60-minute MVP sessions, separate frequency and duration | Keep hourly scheduling simple while retaining demand semantics | Validate windows and store duration independently of session count |
| D04 | Q4 C · Allow policy-authorized automatic low-impact publication | Minimize review of safe insertions | Full coverage, free slots, no displacement, unchanged links and explicit authority required. Otherwise require authorized confirmation. Never auto-apply partial offers. Supersedes blanket default confirmation for eligible cases |
| D05 | Q4 C · Medium requires delegated confirmation or Gestor. High requires Gestor or explicit high-impact delegation | Authority depends on clinic and impact | Recheck at commit. Preserve the architecture's medium-impact Gestor notice. Only Gestor may remove fixed appointments. Therapist changes require modeled exception plus explicit high-impact approval |
| D06 | Q4 C · Staffing stays human-controlled | A recommendation creates no real capacity | Record decision then rerun only after genuine input change |
| D07 | Q5 A · Poll FastAPI for active jobs | Low job frequency and straightforward recovery | Read immediately then every three seconds while active and visible. Avoid overlap, back off, refresh on focus and reconnect, stop at terminal states. Private Broadcast remains a future alternative |
| D08 | Git · Branch from development as PRD-NN or PRD-NN_MM, implement, verify and document there, merge to development | Keep each batch auditable | No direct feature work on development. Review the exact candidate before integration |

## Architecture baseline · Target

| ID | Direction | Rationale and consequence |
|---|---|---|
| D09 | Next.js and TypeScript on Vercel, pt-BR interface | Keep UI accessible to Brazilian clinics. Maintain English technical specs and localized user messages |
| D10 | Supabase Auth and PostgreSQL, Supabase CLI migration history | Central identity and versioned schema. Separate runtime, migration and worker authority. Railway runs compute |
| D11 | FastAPI on Railway mediates business operations | Verify identity and active membership or explicit grant on each action. Reject browser role claims. Apply restricted SQL roles, transaction-local scope, RLS and same-clinic references |
| D12 | First Gestor and operating hours committed with clinic | No orphaned tenant. Account bootstrap permits self-read and setup without prior membership. No patient or staff prerequisite |
| D13 | Up to three active Gerentes per clinic | Serialize invitation acceptance, validate recipient and expiry, consume once, prevent self-escalation and losing the last Gestor |
| D14 | Private Railway worker and durable queue for slow work | Jobs must survive disconnects and restarts. Commit snapshot, job and enqueue atomically. Lease work, reject stale attempts, bound retries and deduplicate results. No Redis dependency required |
| D15 | Python OR-Tools CP-SAT, one dated week initially | Preserve continuity, qualifications, occupancy, availability, duration, capacity and locks. Derive slots from operating hours. Independently validate results and manual edits. Manual changes bypass optimization |
| D16 | Distinct execution, outcome, proposal and publication states | Completion grants no authority. Preserve residual demand and distinguish timeout from infeasibility. Review the exact diff. Recheck both week and input revisions under lock, return 409 if stale, commit version, history and notices once. Undo creates a compensating revision |
| D17 | Private staged imports and constrained AI | Preserve provenance, deduplicate and resolve blockers before batch-specific consolidation. Guided and manual review share one draft. No unrestricted data access or autonomous publication. Human assistance sends minimal metadata |
| D18 | Explicit patient grants and published-only portal | Membership alone cannot distinguish families. Keep requests separate from active appointments until an authorized valid decision |
| D19 | Recipient notices and transactional email | Read state differs from issue resolution. External delivery failure must not repeat publication. WhatsApp is optional |
| D20 | Stripe only, clinic-level entitlements | Reconcile verified deduplicated events. Redirects never grant access. Billing rights remain independent of clinical authorization |
| D21 | Data minimization and early audit | Use synthetic tests, exclude secrets and clinical payloads from logs. Verify recovery, retention and provider handling before real data. Keep audit, backups and trash policies distinct |

## PRD defaults · Historical drafts superseded below

| ID | Proposed resolution | Reason and consequence |
|---|---|---|
| D22 | 01 · Email/password, mandatory confirmation, minimum eight or stronger provider minimum, local logout | Matches preview and keeps provider responsible for credentials. Verify callback templates, session refresh and recovery behavior against installed SDK |
| D23 | 01 · GET /me, tab-specific active clinic, fresh selector, role-based homes | Avoid stale cross-account state. No role toggles, fixture access or protected rendering before authorization |
| D24 | 02 · Any verified account can create another clinic without billing, duplicate names allowed | Separate clinic identity from naming and other memberships. Confirm commercial policy before introducing restrictions |
| D25 | 02 · Optional address, size and institutional email, default America/Sao_Paulo, shared hourly shift template | Short setup. Persist per-day intervals for later editing. No seeded staff, specialties, example clinics or calendar versions |
| D26 | 02 · Actor-scoped idempotent POST, restricted database function, one receipt and one audit | Lost responses must not duplicate clinics. Revalidate current access on replay, keep receipt for clinic lifetime in this slice |
| D27 | 01–02 · Synchronous requests and per-user tab draft | No queue or live stream on entry. Disclose in-memory fallback. Clear drafts on account change and sign-out |

## Original reconciliation notes · See D28–D40 for 01–02

- **01-D1** says five app tables. The schema lists four app tables and provider-managed auth.users. Use the four named app tables as the proposed correction. Check actual migrations and reconcile the task text before coding. Never create a fifth placeholder or take ownership of auth.users.
- **01 → 02** shares one selector. 01 owns the protected boundary and minimal empty handoff. 02 completes the cards and wizard. Verify the zero-membership path across both. Confirm any remaining draft choices that affect UX, access or persistent data in the Stage 1 audit.
- **03–08** need permission keys, precise impact thresholds, transfer rules, solver support for multiple qualifications and calendar library selection. No professional login decision. Resolve the six-hour selector versus ten-hour extraction inconsistency.
- **Later** — PGMQ is proposed, private Supabase Storage and OpenAI are candidates. Confirm import cap, OCR and retention, email provider, guardian verification, pricing, grace periods, recovery cascade and trash duration. A 30-day prototype label is not approval.
- **Workflow proposal** — modular stages, local merge commit where permitted, and the index version convention are recommended operating defaults. Repository policy and owner instructions govern merge method and remote actions.

## Append-only decision template

Copy for each new resolution. Use the next free ID. Record a proposal as open until answered. If no decision changed, record the audit outcome in memory only.

~~~text
D28 · YYYY-MM-DD · status · owner · affected PRD versions
Question and evidence (file or test)
Resolution in the owner's terms
Alternatives, rationale and consequences
Supersedes / superseded by
Affected contracts, migrations, tests and commit or review reference
~~~

## Fernando's resolutions · 2026-12-27 · Confirmed · PRD-01/02 v2.0

These decisions supersede conflicting baseline text. The implementation plan remains pending review. Evidence comes from Fernando's Q1–Q12 answers during Stage 1 on PRD-01_02. See [contracts](SHARED_CONTRACTS.md) and [tasks and verification](../prd/memory_prd.md#stage-2-plan).

| ID | Answer and resolution | Rationale, affected tasks and supersession |
|---|---|---|
| D28 | Q1 · 01 owns four application tables and 02 adds three. Supabase owns auth.users. | Avoid duplicate identity ownership. Resolves 01-D1 count and 02-D1 overlap. |
| D29 | Q1 · 01 protects entry and supplies a minimal selector. 02 completes cards, switching and setup. | One route avoids redirect loops. Resolves 01-F3 and 02-F1 ownership. |
| D30 | Q2 · Email/password, mandatory confirmation, at least eight characters or the stronger provider minimum, recovery and local logout. | Confirm D22 for 01-B1 and 01-F1/F2. Keep credentials with Auth. |
| D31 | Q3 · Authorized deep links win. Auto-enter the only clinic. For several, use a valid tab preference or show the selector. Gestor opens dashboard, Gerente schedule. | Reduce single-clinic friction and preserve explicit choice. Supersedes D23 for 01-F3 and 02-F1. |
| D32 | Q4 · Registration requires verified purchase eligibility or an invitation. The eligible purchaser becomes Gestor on creation. | Prevent open registration and unauthorized clinic creation. Supersedes D24 eligibility for 01-B1/F1 and 02-D2/B2. Duplicate names remain allowed. |
| D33 | Q4 · Gestor invites Gerentes. Acceptance automatically links the verified recipient to the issuing clinic without a personal purchase. | Preserve D13 seat limits. PRD-03 owns issuing, acceptance and invitation eligibility. 01 reserves the boundary only. |
| D34 | Q6 · Verify restricted synthetic purchases locally for 01/02. Block production registration pending real verification. | Exercise eligibility without live payments. PRD-14 owns Stripe and subscription lifecycle. Applies to 01-B1c and 02-D2. |
| D35 | Q7, Q10 · Essencial 0–8 and Professional 9–20 each allow one clinic. Escala 21–40 allows three. Personalizado 41+ has a negotiated clinic limit. | A subscription may cover several clinics. Supersedes D20 single-clinic ownership, retaining Stripe only. 02-D2/B2 enforce clinic capacity. |
| D36 | Q11 · Count professionals across the subscription. | Avoid multiplying capacity across clinics. PRD-04 enforces actual counts. PRD-14 supplies live entitlements. |
| D37 | Q8, Q12 · Optional administrative professional estimate, integer 0–200 via typing or stepper. | Replace D25 size bands. Estimates cannot restrict onboarding. 01-D1, 02-B1/F2. |
| D38 | Q5, Q9 · Independent hourly intervals per weekday Monday–Sunday from 07:00 to 20:00 including noon. | Support split schedules. Supersedes D25 shared template for 02-D1/B1/F2. Retain optional address and institutional email and default America/Sao_Paulo. |
| D39 | Q5, Q9 · Start empty. Allow drag selection, keyboard and touch. Manhã selects 08:00–12:00 and Tarde 13:00–18:00. | Speed up common schedules while keeping exceptions editable. 02-F2b. |
| D40 | Q5 · Confirm D26/D27 synchronous atomic creation, one audit, lifetime receipt, per-user tab drafts and safe retries. | Prevent duplicates and preserve recovery in 02-D2/B2/F3. No worker or seeded operational records. |
