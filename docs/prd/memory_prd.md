# GradeLeve · PRD project memory

Checkpoint 2026-12-27 · Dev scheduling · Product owner Fernando Tocantins

## Resume here

Step 1 audit completed for the whole prototype. Fernando answered Q1–Q5. Step 2 produced PRD-01.md and PRD-02.md version 1.0 as specifications. No implementation, migrations, deployment or runtime testing has occurred in this task. Next recommended specification is **PRD-03 · Users, invitations and permissions**. Do not assume PRD-01 or PRD-02 have shipped. Verify repository state before coding.

Read this record, the latest WIREFLOW.md, GradeLeve_Ultimate_Architecture_Map(1).md and dependent PRDs. The audit baseline was frontend e5e7363 on 27 December 2026 (23 pages, five dialogs) and architecture dated 26 December 2026. Wireflow describes synthetic local behavior. Architecture describes the target. Neither establishes deployment. Later explicit user decisions take precedence. Flag conflicts with existing migrations instead of silently rewriting them.

## Decisions confirmed by Fernando

| Question | Decision | Where it matters |
|---|---|---|
| Q1 | Produce PRD-01 and PRD-02 now and maintain this memory. | Continue one bounded feature at a time. |
| Q2 A | Save confirmed patient and demand before optimization. Pending patients survive failure, abandonment or no placement. | PRD-05/07 |
| Q3 A | MVP sessions are 60 minutes. Store frequency and duration separately. | PRD-04/05/06/07 |
| Q4 C | More automated publication policy below. | PRD-03/06/07/08 |
| Q5 A | FastAPI polling for active asynchronous jobs. | PRD-07/10 |

### Q4 C overrides the earlier default confirmation recommendation

- Low impact may auto-publish only with explicit policy authorization, full coverage, free slots, no displacement and unchanged care links. Otherwise require authorized confirmation. No automatic publication of partial offers.
- Medium impact requires delegated confirmation or Gestor action. Retain the architecture’s Gestor notice unless explicitly changed.
- High impact requires a Gestor or an explicitly delegated Gerente. Delegation belongs to the clinic membership. Never trust a role toggle.
- Only a Gestor may remove a fixed appointment. Therapist replacement requires explicit high-impact approval and a modeled continuity exception. Until the exception exists, block replacement.
- Staffing recommendations require a human decision and actual capacity changes before rerunning. A recommendation never edits staffing by itself.
- Every publication, including automatic publication, rechecks authority, exact diff, hard constraints, clinic-week and input revisions atomically. Stale work returns 409. Approval and publication remain distinct business decisions even if one authorized action performs both. Worker completion alone grants no publication authority.

### Q5 A and future Realtime evaluation

Read status immediately, then every three seconds while visible and active. Avoid overlapping calls, back off on failures, refresh on focus/reconnect, stop at terminal states and recover via persisted jobs. Do not poll login or onboarding. Keep transport independent from worker execution. Private Broadcast is a future option for simultaneous operators. It adds trigger, private topic authorization, subscriptions and reconciliation. A notification signals a fresh authorized GET, never carries patient data. The question about option B did not change the choice.

At review, [Supabase messages](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages) included 2M Free and 5M Pro per billing cycle. [Peak connections](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-peak-connections) included 200 Free and 500 Pro. Recheck current pricing before budgeting. [Broadcast setup](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes).

## Architecture to preserve

Next.js and TypeScript on Vercel, pt-BR UI. Supabase Auth and PostgreSQL with CLI migrations. Railway hosts FastAPI and a private worker. Business requests go through FastAPI. Verified identity, action permission, transaction-local scope, restricted SQL roles and RLS protect each tenant. Up to three active Gerentes per clinic. Stripe only for billing. Durable queue required for slow work, Supabase Queues/PGMQ proposed, no Redis dependency. CP-SAT computes independently validated proposals. One dated week initially. AI can prepare drafts and explain authorized information. No autonomous SQL or publication.

## Current contracts and proposed defaults

PRD-01 owns GET /me, identity, error envelope, protected routes and app.profiles, clinics, clinic_memberships and membership_permissions. PRD-02 adds POST /clinics, clinic_hours, clinic_creation_receipts and audit_events. No worker in either. Clinic creator becomes Gestor atomically. Existing users can create another clinic. PRD-03 must extend the permission vocabulary and define invitation acceptance without replacing these contracts.

Defaults proposed by the author, subject to revision — email/password and confirmation, eight-character minimum or stronger provider policy, fresh-session selector, per-tab preferences, no seeded clinical records or artificial version, optional address/size/institutional email, shared shift template, default America/Sao_Paulo, duplicate names allowed and actor-scoped idempotency. Review exact limits and defaults in the PRDs. These are separate from Fernando’s five answers.

## Audit findings and remaining sequence

| PRD | Feature and unresolved work | Depends on |
|---|---|---|
| 01 | Auth and protected entry. Replace disabled forms, bypass links, local roles and synthetic clinic access. Spec drafted. | Supabase Auth |
| 02 | Clinic selection, registration and first owner. Spec drafted. | 01 |
| 03 | Users and permissions. Replace immediate membership creation with verified expiring single-use invitations. Serialize acceptance for the third seat. Prevent self-escalation and last-owner removal. Define permission keys, defaults, delegation, revocation, ownership transfer and invitation states. | 02 |
| 04 | Specialties, professional capacity, recurring availability, unknown versus blocked time, clinical hours and settings edits. Verify multiple qualifications before enabling. | 02 |
| 05 | Patients, care links, weekly frequency and duration. Resolve 0–6 selector versus extraction up to 10. Revalidate affected sessions. | 04 |
| 06 | Dated schedule and manual batches. Fix reused weeks, desktop/mobile openings, permission escalation, fixed commitments, stale writes and compensating undo. | 05 |
| 07 | Admissions and durable optimizer. Invalidate staged slots after edits. Handle all solver outcomes, retry and resume. | 06 |
| 08 | Exact diffs, partial acceptance with residual demand, escalation and revision-safe publication under Q4 C. | 07 |
| 09 | Dashboard, weekly metric definitions and issues linked to actual resolution. Never dismiss a blocking import flag through dashboard review. | 06 |
| 10 | Private import staging, source traces, deduplication, guided/manual review, batch-specific consolidation and support delivery. Decide file cap, limits, OCR and retention. | 05 |
| 11 | Permission-filtered search and assistant. Never substitute the first patient for an unmatched query. | 05 |
| 12 | Recipient notices and read state separate from unresolved issues. | 03 |
| 13 | Guardian verification, patient grants, published-only appointments and change/cancel requests. Keep active session until valid approval. | 06, 12 |
| 14 | Stripe checkout, portal, verified webhooks, entitlements and grace periods. | 02 |
| 15 | Audit UI, deletion and recovery. Decide cascade, expiry and purge. Thirty days remains unapproved. | 06 |

Enforce authorization and emit audit events from the first relevant write. Later UI work cannot postpone those guarantees. Public marketing content may stay static. No professional sign-in decision yet.

Keep queued/running/completed/failed separate from solver outcomes full_admission, counter_offer, manager_action, insufficient_patient_time, no_permitted_repair and undetermined. Proposal state is independent. Never label a timeout infeasible. Recheck schedule and input revisions even when the calendar appears unchanged.

## Working agreement for future chats

1. For new unresolved features compare wireflow and architecture, report UI gaps, missing rules and up to five decision questions. Pause before drafting if answers are needed. Never reopen confirmed answers without new evidence.
2. Deliver Markdown with goal and non-goals, screen-to-logic table, required states, Mermaid sequence, exact JSON and database/RLS contracts, Given/When/Then checklist and single-session tasks ordered Data → Backend → Worker → Frontend → Verify. Explicitly mark unused layers.
3. Keep implementation lean enough for one developer to audit. Preserve English technical documentation and pt-BR UI. Use synthetic data only in tests. Distinguish proposed contracts from verified implementation.
4. After each approved change, append date, decision, affected PRDs, verification and next slice. Update relevant wireflow mapping when implementation changes.

Suggested next prompt — “Read memory_prd.md, PRD-01.md, PRD-02.md and the latest wireflow and architecture. Start the PRD-03 gap audit. Preserve Q4 C, distinguish owner authority from Gerente grants and stop after the remaining questions.”
