# GradeLeve · Architecture decision log

v1.1 · Baseline captured 2026-12-27 · Owner Fernando Tocantins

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
- **Later** — PGMQ is proposed, private Supabase Storage and OpenAI are candidates. Confirm import cap, OCR and retention, email provider, guardian verification, pricing, grace periods, recovery cascade and trash duration. See D44–D48 for subsequent decisions on commercial restrictions and clinic deletion. Record-level trash remains separate.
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

These decisions supersede conflicting baseline text. Fernando subsequently approved the implementation plan on 2026-12-28. Evidence comes from Fernando's Q1–Q12 answers during Stage 1 on PRD-01_02. See [contracts](SHARED_CONTRACTS.md) and [tasks and verification](../prd/memory_prd.md#stage-2-plan).

| ID | Answer and resolution | Rationale, affected tasks and supersession |
|---|---|---|
| D28 | Q1 · 01 owns four application tables and 02 adds three. Supabase owns auth.users. | Avoid duplicate identity ownership. Resolves 01-D1 count and 02-D1 overlap. |
| D29 | Q1 · 01 protects entry and supplies a minimal selector. 02 completes cards, switching and setup. | One route avoids redirect loops. Resolves 01-F3 and 02-F1 ownership. |
| D30 | Q2 · Email/password, mandatory confirmation, at least eight characters or the stronger provider minimum, recovery and local logout. | Confirm D22 for 01-B1 and 01-F1/F2. Keep credentials with Auth. |
| D31 | Q3 · Authorized deep links win. Auto-enter the only clinic. For several, use a valid tab preference or show the selector. Gestor opens dashboard, Gerente schedule. | Reduce single-clinic friction and preserve explicit choice. Supersedes D23 for 01-F3 and 02-F1. See D42 for additional setup. |
| D32 | Q4 · Registration requires verified purchase eligibility or an invitation. The eligible purchaser becomes Gestor on creation. | Prevent open registration and unauthorized clinic creation. Supersedes D24 eligibility for 01-B1/F1 and 02-D2/B2. Duplicate names remain allowed. |
| D33 | Q4 · Gestor invites Gerentes. Acceptance automatically links the verified recipient to the issuing clinic without a personal purchase. | Preserve D13 seat limits. PRD-03 owns issuing, acceptance and invitation eligibility. 01 reserves the boundary only. |
| D34 | Q6 · Verify restricted synthetic purchases locally for 01/02. Block production registration pending real verification. | Exercise eligibility without live payments. PRD-14 owns Stripe and subscription lifecycle. Applies to 01-B1c and 02-D2. |
| D35 | Q7, Q10 · Essencial 0–8 and Professional 9–20 each allow one clinic. Escala 21–40 allows three. Personalizado 41+ has a negotiated clinic limit. | A subscription may cover several clinics. Supersedes D20 single-clinic ownership, retaining Stripe only. 02-D2/B2 enforce clinic capacity. |
| D36 | Q11 · Count professionals across the subscription. | Avoid multiplying capacity across clinics. PRD-04 enforces actual counts. PRD-14 supplies live entitlements. |
| D37 | Q8, Q12 · Optional administrative professional estimate, integer 0–200 via typing or stepper. | Replace D25 size bands. Estimates cannot restrict onboarding. 01-D1, 02-B1/F2. |
| D38 | Q5, Q9 · Independent hourly intervals per weekday Monday–Sunday from 07:00 to 20:00 including noon. | Support split schedules. Supersedes D25 shared template for 02-D1/B1/F2. Retain optional address and institutional email and default America/Sao_Paulo. |
| D39 | Q5, Q9 · Start empty. Allow drag selection, keyboard and touch. Manhã selects 08:00–12:00 and Tarde 13:00–18:00. | Speed up common schedules while keeping exceptions editable. 02-F2b. |
| D40 | Q5 · Confirm D26/D27 synchronous atomic creation, one audit, lifetime receipt, per-user tab drafts and safe retries. | Prevent duplicates and preserve recovery in 02-D2/B2/F3. No worker or seeded operational records. |

## Solution 1 · Fernando · 2026-12-31 · Confirmed and verified in 01/02 v2.1

The [independent review](../prd/02-V.md#independent-review) of `2a3dda0` covers both storage transitions. These refinements to D31 and D40 affect the frontend only. HTTP and SQL contracts remain unchanged.

| ID | Approved recommendation | Reason and boundary |
|---|---|---|
| D41 | A · Use at least one active membership as the observable trigger for additional setup. | GET /me supplies remaining capacity only. With zero links, capacity and no recovery evidence, a previous allocation is indistinguishable from first use. Accept that limitation and retain first setup. Membership never proves purchase. |
| D42 | B · Require deliberate initiation from the verified selector for fresh additional setup. Preserve authorized existing-clinic links. | Across documents every failure marker can disappear. Direct entry and the dropdown lead back to the list without exposing the form. Known loss or conflict requires separate acknowledgment. A storage probe or URL cannot grant permission. |
| D43 | C · Preserve editable drafts separately from the account-bound, in-memory permission for this visit. | After reload start again from the list to reopen additional-clinic edits. Saving cannot acknowledge review. Committed IDs and valid frozen requests keep their distinct recovery paths under [PRD-02](../prd/PRD-02.md#draft-retry-and-navigation). |

## Subscription lifecycle · Fernando · 2026-12-31 · Approved future requirements

These five answers extend D11, D21 and D32–D36. They govern future specifications. The local purchase fixture verifies only registration and clinic capacity. No lifecycle enforcement, retention jobs or billing screens shipped in 01/02.

| ID | Owner answer | Rationale and consequence |
|---|---|---|
| D44 | Q1 A · Allow seven calendar days of full operational access following payment failure. Restrict covered clinics if still unresolved. A normal nonrenewal restricts at the end of paid access. | Preserve continuity during payment recovery. Measure 365 days of commercial recovery from effective restriction. Verified regularization or renewal within that window automatically restores eligible clinics in place. |
| D45 | Q2 A · Existing users can sign in. Restricted Gerentes see a restriction notice and lose operational access in affected clinics. | Preserve membership without granting continuing use. Gestores retain limited self-service below. Unaffected clinics remain independently accessible. |
| D46 | Q3 A · On downgrade the customer chooses which clinics operate within the new allowance. Retain the excess under restriction during the recovery window. | Preserve data and respect capacity. Never select by list order, delete automatically or reactivate beyond the plan. |
| D47 | Q4 A · Confirmed clinic deletion immediately blocks clinic access and releases its commercial slot. Allow recovery for 30 days subject to available capacity and mandatory retention obligations. | Starting over requires explicit deletion of the chosen clinics. Never silently replace a new occupant of a released slot. Renewal cannot undo deletion. |
| D48 | Q5 A · Establish the policy here. PRD-03/04 must centralize operational authorization before operational writes. | Keep identity, membership and permissions, subscription entitlement, clinic lifecycle and independent holds separate. Apply the same decision to reads, writes and future background actions. See the [roadmap](../prd/PRD_INDEX.md#lifecycle-dependencies). |

**Restoration.** Preserve clinic IDs, ownership, allocations during suspension, links, settings, patients, schedules and history. Recheck current permissions when restoring access for Gestores and still-authorized Gerentes. Never revive revoked links. Administrative freezes require authorized release and reevaluation. Payment cannot lift administrative, security or legal holds. Specify permitted viewing, export and deletion separately for each hold before enabling those actions.

**Restricted Gestor experience.** Limit affected clinics to selection, a read-only dashboard, renewal, authorized CSV download and safeguarded deletion. Highlight renewal using clinic aggregates with a stated period. Distinguish attendance from bookings and proven optimal outcomes from feasible schedules. Label estimated savings. Show patient, professional or Gerente satisfaction only from actual responses. Omit unsupported claims. Scope CSVs to authorized clinics and include professionals, patients and scheduling for the previous four and next four weeks. Define current-week treatment and field minimization in the export specification.

**Deletion and retention.** Require recent authentication, conspicuous warnings, explicit confirmation of one or all selected clinics and disclosure of linked data, loss of Gerente access, slot reuse and recovery limits. Preserve unrelated memberships and shared login identities. Audit deletion and restoration. The 30-day deletion recovery and 365-day commercial recovery windows serve different purposes. Neither authorizes automatic erasure of every record. Legal and clinical retention, audit integrity, backup expiry and restoration safeguards require separate rules. **Open legal validation before real data** includes LGPD roles and lawful bases, record classification, applicable retention periods, holds, export scope, erasure exceptions and disposal across providers and backups.
