# GradeLeve · PRD-01 and PRD-02 context

**Handoff · 2026-12-29 · PRD-01_02**

The approved implementation reached 02-V. Independent Stage 4 review found two recovery defects. **HIGH-01 is the only requested repair and remains open.** The owner requested this context file before work resumes. The exact next prompt appears at the end. MEDIUM-01 requires a separate task. Stage 5 and integration remain pending.

## Where to resume

Read [AGENTS.md](../../AGENTS.md), [cycle.md](../cycle.md) and [active project memory](../prd/memory_prd.md). The 02-V handoff in memory points to Stage 4, which has since been performed and is reproduced below. Check the actual branch, base, status and upstream before acting. Preserve unrelated work, including the owner's README and local planning files.

Use [PRD-01](../prd/PRD-01.md), [PRD-02](../prd/PRD-02.md), [D28–D40](../architecture/DECISIONS.md), [shared contracts](../architecture/SHARED_CONTRACTS.md) and [02-V evidence](../prd/02-V.md). Fernando is the product owner and sole reviewer. Use English for code and technical documentation and Brazilian Portuguese for UI text. Work on one authorized task at a time. Use synthetic data locally. No remote database operations, pushes, deployments or merges were authorized.

## Decisions from Q1–Q12

| Topic | Approved behavior |
|---|---|
| Ownership and authentication | PRD-01 owns four application tables and protected entry. PRD-02 adds three tables, completes selection and handles creation. Supabase owns identity, email confirmation, recovery and local logout. Passwords require at least eight characters or the stronger provider minimum. |
| Registration | Gate purchaser signup at Auth, including direct signup, and bind the confirmed subject. Only isolated development and tests use synthetic purchases. Keep production signup and creation closed until live verification. PRD-03 owns Gestor invitations and automatic Gerente linking. PRD-14 owns live billing and subscription management. |
| Plans | Essencial covers 0–8 professionals and one clinic. Professional covers 9–20 and one clinic. Escala covers 21–40 and up to three clinics. Personalizado covers 41+ with negotiated capacity. PRD-04 enforces professional counts across the subscription. The optional 0–200 estimate is administrative only. |
| Entry | Respect authorized deep links and explicit selector visits. Auto-open a sole membership. For multiple memberships use a valid account-specific tab preference or show the selector. Gestor opens Dashboard and Gerente opens Agenda. With no memberships offer setup only when eligible. |
| Onboarding | Use a typed estimate with stepper, searchable IANA zones and America/Sao_Paulo by default. Start with 91 empty Monday–Sunday hourly cells from 07:00 to 20:00 including lunch. Support independent days, drag, touch and keyboard. Manhã adds 08:00–12:00 and Tarde adds 13:00–18:00. Merge touching intervals. Reject overlaps. |
| Creation and retries | FastAPI verifies identity and PostgreSQL enforces RLS. One synchronous transaction creates the clinic, active Gestor, hours, audit, lifetime receipt and allocation. Resolve authorized replay before capacity. Freeze one payload and UUIDv4 key per intent. Retry unchanged after timeout or reload. A definitive 422 permits a new key after editing. After confirmed success recover navigation through GET /me only. |

## Implementation history

- Stage 1 audited the existing PRDs. Stage 2 reconciled version 2.0 and recorded the plan at `8d3df0e`. Fernando approved it on 2026-12-28.
- Stage 3 completed PRD-01 from 01-D1a through 01-V (`7fe16bd`), then PRD-02 from 02-D1 through 02-V (`6001633`). No worker was required.
- The seven-part review below records the state at review time. Its temporary Chrome probes were diagnostic and are absent from the committed suite. The first reauthentication probe timed out after login. A diagnostic rerun confirmed the fresh form, missing review and missing retry. No second clinic was submitted.
- For HIGH-01, reproduce with a synthetic Escala purchaser who has spare capacity. Keep the original account's data inaccessible after logout or account change. If safe replay is unavailable, the user must review existing clinics before another creation. The review did not prescribe a storage design.

## Local verification notes

Run repository-root commands using the project Python 3.11 virtual environment and pnpm. The review used Node 24.14.1, pnpm 10.33.0 and Supabase CLI 2.90.0. Confirm the disposable unlinked `gradeleve-local` project, empty fixtures and Mailpit before testing. API, database and Mailpit use loopback ports 55321, 55322 and 55324. Playwright starts FastAPI and Next.js on 8000 and 3000. Use purchase-gated signup only for isolated tests, then restore closed signup and verify cleanup. Run browser and production build checks sequentially because both use `frontend/.next`.

---

## Stage 4 — Independent review

**Changes required before Stage 5. Do not merge this candidate.**

All 28 acceptance checklist scenarios passed their existing tests. However, additional independent browser testing reproduced two recovery defects that the current acceptance suite misses.

| Review scope | Result |
|---|---|
| Branch | `PRD-01_02` |
| Candidate | `60016334e73b9ce004639b45be33b95a7e857dcc` |
| Development base | `6091e43e50ff206b5067fbe5124ffd0a26ef1dc1` |
| Base drift | None |
| Branch diff | 278 files, 30,642 insertions, 2,499 deletions |
| Critical findings | 0 |
| High findings | 1 |
| Medium findings | 1 |
| Low findings | 2 |

### 1. Findings by severity

#### HIGH-01 — Reauthentication can cause duplicate clinic creation

**Confirmed through an independent Chrome reproduction.**

An uncertain clinic creation loses its recovery information when the session expires. After authentication, the purchaser can unintentionally submit a second creation with a new idempotency key.

**Reproduction**

1. Sign in with an eligible Escala subscription.
2. Submit a clinic creation.
3. Allow the real database transaction to commit with HTTP 201.
4. Interrupt delivery of the successful response.
5. Retry and simulate persistent HTTP 401 responses.
6. Authenticate again.

The application opened `/app/clinics/new` with a fresh form.

| Observed state | Result |
|---|---|
| Original creation committed | Yes |
| Fresh creation form available | Yes |
| Original request retry available | No |
| Existing-clinic review required | No |

A second submission could consume another subscription allowance. The database correctly prevents duplicates under the same key, but the frontend has discarded that key.

**Affected files**

- [session.ts:74–77](../../frontend/lib/auth/session.ts#L74) clears account state on expiration.
- [session-boundary.tsx:38–45](../../frontend/lib/auth/session-boundary.tsx#L38) retains the setup pathname without its recovery marker.
- [onboarding-wizard.tsx:65–86](../../frontend/components/workspace/onboarding-wizard.tsx#L65) depends on the pending draft or URL marker to identify uncertain creation.
- [PRD-02 §5](../../docs/prd/PRD-02.md#draft-retry-and-navigation) requires verification of existing clinics when recovery state is lost.

**Required correction**

Preserve a safe indication that creation remains unresolved across reauthentication. If the original account-bound intent cannot be recovered safely, require selector review before permitting another creation. Preserve logout and cross-account isolation.

Add an end-to-end regression covering committed creation, lost response, persistent 401, reauthentication and remaining subscription capacity.

---

#### MEDIUM-01 — Conflict acknowledgment can be bypassed through clinic navigation

**Confirmed through an independent Chrome reproduction.**

After HTTP 409, the selector correctly requires the purchaser to acknowledge that existing clinics have been reviewed. That requirement disappears when the purchaser opens another clinic and uses its dropdown to start creation.

The independent browser probe confirmed a fresh form was accessible without acknowledgment.

**Affected files**

- [Clinic selector:14–18](../../frontend/app/%28workspace%29/app/clinics/page.tsx#L14)
- [Clinic selector:57–64](../../frontend/app/%28workspace%29/app/clinics/page.tsx#L57)
- [app-shell.tsx:76–77](../../frontend/components/workspace/app-shell.tsx#L76)
- [Clinic setup:45–59](../../frontend/app/%28workspace%29/app/clinics/new/page.tsx#L45)
- [PRD-02 §3](../../docs/prd/PRD-02.md#3-required-ui-states)

The acknowledgment currently depends on a URL fragment and component-local state. Other entry points check only subscription allowance.

**Required correction**

Store the unresolved review requirement in account-scoped tab state and enforce it consistently at setup entry, including dropdown navigation and direct links. Clear it after explicit acknowledgment or account cleanup.

---

#### LOW-01 — Frontend regression tests are sensitive to concurrent workloads

The initial frontend run failed at [onboarding.test.tsx:30](../../frontend/tests/onboarding.test.tsx#L30) after exceeding its five-second timeout while backend verification was running.

The standalone rerun passed all 128 tests with unchanged timeout settings.

The previous verification handoff also recorded a different frontend timeout under concurrent load. This indicates a recurring test reliability concern.

**Recommendation:** Run resource-intensive suites sequentially in future CI and investigate expensive rendering tests before increasing timeouts.

---

#### LOW-02 — Branch-wide whitespace verification fails

`git diff --check development...HEAD` reported trailing whitespace in two committed files.

- [Stage 2 implementation plan:3](../../docs/my_docs/Stage%202%20implementation%20plan%20PRD-01_02.md#L3)
- [Supabase skill contribution guide:30](../../skills/supabase/supabase-postgres-best-practices/references/_contributing.md#L30)

The application, migration, PRD and architecture paths passed the scoped whitespace check.

The branch also includes 153 additional skill files from commit `e46019d`, accounting for 21,709 inserted lines. These are separate tooling additions outside the application implementation plan.

### 2. Independent verification results

| Suite | Result |
|---|---:|
| Disposable Supabase reset | Passed |
| Migration history | 5/5 applied |
| Database lint | Passed |
| SQL regression | 116 passed |
| Python dependency consistency | Passed |
| Backend with signup closed | 130 passed |
| Backend with purchase-gated signup | 130 passed |
| Focused authentication | 25 passed |
| Focused eligibility | 5 passed |
| Focused clinic API | 79 passed |
| Frontend lint | Passed |
| Playwright source lint | Passed |
| TypeScript | Passed |
| Frontend Vitest | 128 passed on rerun |
| Opt-in local Auth SDK | 1 passed |
| Production build | Passed |
| Production bundle isolation | 3 passed |
| Playwright desktop | 9 passed |
| Playwright mobile emulation | 9 passed |
| Independent expired-session navigation | Passed |
| Independent uncertain creation recovery | **Defect confirmed** |
| Independent 409 acknowledgment | **Defect confirmed** |
| Branch-wide whitespace check | **Failed** |

The focused backend results overlap the complete backend suite.

#### Commands executed

The following command identifiers apply to the acceptance matrices below.

| ID | Command |
|---|---|
| SQL | `supabase test db --local` |
| API | `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests -q --tb=short` |
| SDK | `.venv/bin/python -m frontend.tests.local_entry` |
| UI | `pnpm --dir frontend test` |
| E2E | `pnpm --dir frontend exec playwright test` |
| Build | `pnpm --dir frontend build` with placeholder production configuration |
| Bundle | `node --test frontend/tests/workspace-build.mjs` |
| Review | Temporary independent Playwright probes using the isolated local fixtures |

The checked-in `.github/workflows/ci.yml` is empty. No additional CI commands were available.

### 3. PRD-01 acceptance matrix

**12/12 checklist scenarios passed.**

| # | Acceptance requirement | Evidence | Result |
|---|---|---|---|
| 01.01 | Confirmation required and consumed link rejected | [entry.spec.ts:4](../../frontend/e2e/entry.spec.ts#L4) · E2E, SDK | Pass |
| 01.02 | Generic recovery for known and unknown addresses | [entry.spec.ts:33](../../frontend/e2e/entry.spec.ts#L33) · E2E | Pass |
| 01.03 | New password accepted and old password rejected | [entry-local.test.tsx](../../frontend/tests/entry-local.test.tsx) · SDK, E2E | Pass |
| 01.04 | Empty selector with allowance-based setup | [entry.spec.ts](../../frontend/e2e/entry.spec.ts) · E2E | Pass |
| 01.05 | Correct role destinations and previous clinic removal | [workspace.spec.ts:4](../../frontend/e2e/workspace.spec.ts#L4) · E2E | Pass |
| 01.06 | Forged URLs and simulated roles grant no access | [workspace.spec.ts](../../frontend/e2e/workspace.spec.ts), [workspace-build.mjs](../../frontend/tests/workspace-build.mjs) · E2E, Bundle | Pass |
| 01.07 | One refresh attempt and retryable 503 | [workspace.spec.ts:92](../../frontend/e2e/workspace.spec.ts#L92), [session.test.tsx](../../frontend/tests/session.test.tsx) · E2E, UI, Review | Pass |
| 01.08 | Pooled connection and missing-context isolation | [test_local_pool.py:19](../../backend/tests/test_local_pool.py#L19), [workspace_access.test.sql](../../supabase/tests/database/workspace_access.test.sql) · API, SQL | Pass |
| 01.09 | Two-tab logout and browser Back protection | [workspace.spec.ts:62](../../frontend/e2e/workspace.spec.ts#L62) · E2E | Pass |
| 01.10 | Purchase enforcement, production denial and immutable binding | [test_eligibility.py:38](../../backend/tests/test_eligibility.py#L38) · API, SDK, Bundle | Pass |
| 01.11 | Sole membership, explicit selector and multiple memberships | [workspace.spec.ts:4](../../frontend/e2e/workspace.spec.ts#L4) · E2E | Pass |
| 01.12 | Eligibility infrastructure outage returns retryable failure | [test_me.py:56](../../backend/tests/test_me.py#L56) · API, E2E | Pass |

The additional expiration probe also confirmed that the login screen displayed the expiration notice and retained the authorized destination.

### 4. PRD-02 acceptance matrix

**16/16 original checklist scenarios passed. Two related recovery requirements failed expanded verification.**

| # | Acceptance requirement | Evidence | Result |
|---|---|---|---|
| 02.01 | Eligible purchaser can start setup without prerequisites | [entry.spec.ts:4](../../frontend/e2e/entry.spec.ts#L4) · E2E | Pass |
| 02.02 | Identical emails accepted, invalid zone and extra fields rejected | [test_clinics_api.py:36](../../backend/tests/test_clinics_api.py#L36), [clinic-navigation.spec.ts](../../frontend/e2e/clinic-navigation.spec.ts) · API, E2E | Pass |
| 02.03 | Ten weekday intervals, one clinic, Gestor, audit and receipt | [test_clinics_api.py:176](../../backend/tests/test_clinics_api.py#L176) · API, E2E | Pass |
| 02.04 | Seven morning intervals with no additional rows | [clinic-navigation.spec.ts](../../frontend/e2e/clinic-navigation.spec.ts) · E2E | Pass |
| 02.05 | Overlap rejected and touching intervals accepted | [test_clinics_schema.py](../../backend/tests/test_clinics_schema.py) · API | Pass |
| 02.06 | Complete rollback after owner insertion | [test_clinics.py:120](../../backend/tests/test_clinics.py#L120), [create_clinic.test.sql](../../supabase/tests/database/create_clinic.test.sql) · API, SQL | Pass |
| 02.07 | Concurrent identical requests return 201 and 200 with one audit | [test_clinics_api.py:176](../../backend/tests/test_clinics_api.py#L176) · API | Pass |
| 02.08 | Changed payload returns 409 and preserves original clinic | [test_clinics_api.py:90](../../backend/tests/test_clinics_api.py#L90) · API | Pass¹ |
| 02.09 | Same key isolated across purchasers | [test_clinics_api.py:149](../../backend/tests/test_clinics_api.py#L149) · API | Pass |
| 02.10 | Revoked replay and URL access denied, missing SQL context rejected | [test_clinics.py:132](../../backend/tests/test_clinics.py#L132), [create_clinic.test.sql](../../supabase/tests/database/create_clinic.test.sql) · API, SQL, E2E | Pass |
| 02.11 | Committed creation recovered through GET only | [workspace-access.test.tsx:241](../../frontend/tests/workspace-access.test.tsx#L241) · UI, E2E | Pass |
| 02.12 | Independent Gerente and Gestor memberships preserved | [test_clinics_api.py:149](../../backend/tests/test_clinics_api.py#L149) · API | Pass |
| 02.13 | Empty grid, independent lunch, split hours and all 91 cells | [operating-hours.spec.ts:26](../../frontend/e2e/operating-hours.spec.ts#L26), [clinic-navigation.spec.ts](../../frontend/e2e/clinic-navigation.spec.ts) · E2E | Pass |
| 02.14 | Estimate boundaries, nullability and strict numeric types | [test_clinics_schema.py](../../backend/tests/test_clinics_schema.py) · API | Pass |
| 02.15 | Capacity races, winning replay, four plans and missing configuration | [test_clinics.py:74](../../backend/tests/test_clinics.py#L74), [test_clinics_api.py:133](../../backend/tests/test_clinics_api.py#L133) · API | Pass |
| 02.16 | Equivalent replay, frozen request after timeout/reload and fresh key after 422 | [clinic-submission.test.tsx:80](../../frontend/tests/clinic-submission.test.tsx#L80), [test_clinics_api.py:90](../../backend/tests/test_clinics_api.py#L90) · UI, API, E2E | Pass² |

¹ The API conflict behavior passed. The additional frontend acknowledgment requirement failed under MEDIUM-01.

² Ordinary timeout and reload recovery passed. Recovery interrupted by reauthentication failed under HIGH-01.

### 5. Architecture and database review

| Area | Assessment |
|---|---|
| JWT signature, issuer, audience, role and expiry | Passed isolated verification |
| JWKS caching and rotation | Covered by backend tests |
| Confirmed provider identity | Verified against local Supabase |
| Restricted database login | Passed |
| Transaction-local identity | Passed |
| RLS and cross-account isolation | Passed |
| Atomic clinic creation | Passed |
| Idempotency and concurrent allocation | Passed |
| Production fixture exclusion | Passed bundle checks |
| Invitation boundaries | Preserved for PRD-03 |
| Worker and queue | Inapplicable under D40 |

#### Migration and rollback assessment

All five ordered migrations reproduced successfully from an empty local database.

- Shared schema and restricted workspace access.
- Operating hours, receipts and audit tables.
- Restricted creation function.
- Replay locking and subscription capacity enforcement.

Rollback testing confirmed that failed creation does not leave partial clinic records or allocations.

For future shared environments, preserve applied migration history and use corrective forward migrations. Keep the synthetic purchase provider in the local seed. Existing committed receipts must survive application rollback.

#### Deployment prerequisites and exclusions

The following remain outside this isolated review.

- Hosted Supabase configuration and remote migration history.
- Production SMTP and canonical callback configuration.
- Live subscription verification and Stripe integration.
- Railway and Vercel deployment verification.
- Physical mobile-device testing.

Production registration and clinic creation remain intentionally closed pending live eligibility verification. Mobile coverage used Pixel 7 emulation.

The local Supabase CLI also reported that its services bind to all interfaces. Verification used loopback addresses exclusively.

### 6. Repository and environment state

- Candidate SHA unchanged.
- Development SHA unchanged.
- No tracked edits or staged files.
- Existing unrelated `docs/README.md` modifications preserved unchanged.
- Local signup restored to closed.
- Synthetic accounts, clinic records, temporary roles and mailbox verified empty.
- No remote database modifications, pushes, deployments, commits or merges.

### 7. Recommended next step

Return to Stage 3 for the highest-priority recovery defect, then address the remaining conflict acknowledgment finding and repeat Stage 4.

No new product decision is required. The existing PRD-02 recovery requirements already establish the expected behavior.

**Next prompt**

```text
Return to Stage 3 on PRD-01_02 for HIGH-01 only.

Fix uncertain clinic creation recovery across
session expiration and reauthentication.

Preserve account isolation and logout cleanup.
Require selector review when the original frozen
intent cannot be safely recovered.

Add a regression test covering a committed creation,
lost response, persistent 401, reauthentication
and remaining subscription capacity.

Run the relevant frontend and isolated browser
checks. Commit only passing task changes.

Do not proceed to MEDIUM-01 or Stage 5.
Report the results and stop.
```
