# GradeLeve · PRD project memory

Checkpoint 2026-12-31 · Dev scheduling · Product owner Fernando Tocantins

## Active handoff

2026-12-31 · Stage 5 · `PRD-01_02` · **Verified locally, awaiting explicit merge approval.** Development base `6091e43e50ff206b5067fbe5124ffd0a26ef1dc1`. Independently reviewed implementation `2a3dda097759486402c2097f45bd558d996ff005`. The Stage 5 report identifies the subsequent documentation commit for approval. Earlier plans and prompts below are historical.

| Completed slice | Task commits in execution order |
|---|---|
| 01 entry | D1a `d35d238`, D1b `dbefe20`, D2 `9aba6fb`, B1a `4de1cac`, B1b `4656189`, B1c `397147b`, B2 `a0cd06b`, F1a `9958d7d`, F1b `3ad284b`, F2 `7ab527a`, F3a `1cd6e3f`, F3b `6611c75`, V `7fe16bd` |
| 02 creation | D1 `06f66e3`, D2a `cea51f2`, D2b `cf5a1ab`, B1 `62931d1`, B2 `a670932`, F1 `d631dc0`, F2a `b306825`, F2b `8dc0b44`, F3a `7085901`, F3b `69b6c13`, V `6001633` |
| Recovery | HIGH-01 `28464a2`, `6d252b0` and MEDIUM-01 `71dacb9`, `439b405`. Both resolved across storage transitions by Solution 1 in `2a3dda0`. |

[Independent review and command record](02-V.md#independent-review) covers 28/28, SQL 116, backend 130 per mode, frontend 135 plus local SDK, browser 32 and bundle 3. No worker. LOW-01 closed. LOW-02 remains non-blocking. [Shared contracts](../architecture/SHARED_CONTRACTS.md) v2.1 clarifies selector initiation and draft recovery. HTTP and schema unchanged by Stage 5. D41–D43 accept the zero-membership ambiguity because GET /me omits consumed allocation.

**Release boundary.** Five ordered [migrations](../../supabase/migrations/) from 20261228131900 through 20261229084000 verified locally. Use forward corrections for applied migrations. Keep signup and creation closed without verified live eligibility. Exclude synthetic seeds, provision restricted runtime credentials and validate hosted Auth redirects, templates, SMTP, JWT configuration, HTTPS origins, backup recovery and privacy before real use.

**Future requirements.** Fernando approved [D44–D48](../architecture/DECISIONS.md). Seven calendar days of full use after failed payment, restricted Gerente notice, customer-selected clinics on downgrade, 365-day commercial recovery with automatic eligible restoration, and explicit deletion with immediate slot release and conditional 30-day recovery. Independent holds remain effective. Legal, clinical, audit and backup retention need validation. [Roadmap](PRD_INDEX.md#lifecycle-dependencies) assigns centralized operational checks to 03/04 before operational writes and separates dashboard, export, billing and recovery delivery. No later feature is implemented by this record.

**Next gate.** After explicit authorization only, run Stage 6 against the two exact report SHAs with a clean integration tree and repository rules checked. Reverify any drift before renewed approval. Preserve unrelated work. PRD-03/04 remain the next specification audit after integration.

## Stage 2 plan

2026-12-27 · PRD-01/02 v2.0 · Branch `PRD-01_02` from `development` at `6091e43e50ff206b5067fbe5124ffd0a26ef1dc1`. Bootstrap already committed on the base. Stage 1 complete. Fernando resolved Q1–Q12 in [D28–D40](../architecture/DECISIONS.md). **Fernando approved the Stage 2 plan at `8d3df0e` on 2026-12-28.** Stage 3 proceeds one explicitly requested task at a time. See [01](PRD-01.md), [02](PRD-02.md) and [contracts](../architecture/SHARED_CONTRACTS.md). Earlier checkpoints below are historical.

Only verified purchases authorize initial registration in this batch. Test isolated synthetic purchases, block production registration and creation until genuine verification exists. PRD-03 adds invitation acceptance. PRD-04 counts real professionals across the subscription. PRD-14 owns live Stripe and subscription management. Keep clinical modules, production demo data, deployment, remote migrations and future PRDs outside this plan.

### Execution and verification key

Each row depends on the preceding executable row. Begin only after approval, one row per Stage 3 request. Use repository-root commands. Paths include proposed files to create during that task. Record exact command, outcome, applicable checklist items, migration IDs and omissions in each task commit or handoff. Never count an unavailable check as passed.

| Key | Command and evidence |
|---|---|
| Local | Confirm Docker and disposable local project, then `supabase start` and `supabase status`. Record readiness without credentials. |
| SQL | Only on confirmed disposable local data run `supabase db reset --local`, `supabase db lint --local --schema app --fail-on error` and `supabase test db --local`. Keep pgTAP cases under `supabase/tests/database/`. |
| API | In an isolated Python 3.11 environment run `python3 -m pytest backend/tests -q`. Focus with `python3 -m pytest backend/tests -k auth -q`, `python3 -m pytest backend/tests -k eligibility -q` or `python3 -m pytest backend/tests -k clinics -q` as indicated. |
| UI | `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test`. Add Vitest cases under `frontend/tests/` for each UI row. |
| Build | `pnpm --dir frontend build`. Inspect protected route output for demo imports and controls. |
| Browser | `pnpm --dir frontend exec playwright test` using isolated local API, Auth mail capture, desktop and mobile projects. Browser tests belong under `frontend/e2e/`. |
| Git | Every task runs `git status --short --branch`, `git rev-parse HEAD`, `git diff --check`, then `git diff --cached --check` and `git diff --cached` after staging explicit owned paths. |

Observed Python 3.11.5, Node 24.14.1, pnpm 10.33.0 and Supabase CLI 2.90.0. Docker and pytest executables exist. Runtime readiness is unverified. Root requirements list FastAPI, Uvicorn and OR-Tools. Backend manifests and CI are empty. Use root requirements, no uv workflow. API and Browser suites must be established in the indicated tasks. Existing Vitest coverage uses prototype data.

### PRD-01 · Entry

| Task | Paths and deliverable | Exit check |
|---|---|---|
| 01-D1a | `supabase/config.toml`, `supabase/migrations/`, `supabase/seed.sql` · initialize isolated CLI history with signup denied until gated | Local and disposable local reset reproduce clean baseline |
| 01-D1b | `supabase/migrations/` · four app tables with estimate check, composite references and membership index | SQL · two synthetic accounts, valid links, invalid roles and out-of-range estimates |
| 01-D2 | Same migration history · runtime grants, RLS and transaction-local scope | SQL · own, foreign, revoked and missing contexts, reused connection and denied writes |
| 01-B1a | `requirements.txt`, `backend/app/main.py`, `backend/app/core/`, `backend/.env.example`, `backend/tests/` · configure FastAPI, SQL pool, settings, origin restrictions and test harness | Install with `python3 -m pip install -r requirements.txt` in isolated environment. API · startup and invalid settings |
| 01-B1b | `backend/app/auth/`, `backend/app/core/` · verify bearer identity and normalize errors | API auth · signature, issuer, audience, expiry, rotation, anonymous and unconfirmed subjects, safe errors |
| 01-B1c | `backend/app/eligibility/`, `supabase/config.toml`, `supabase/seed.sql`, `supabase/tests/` · local eligibility and allocation fixtures, Auth creation gate, confirmation binding, production denial | Local, SQL and API eligibility · test direct Auth signup, valid and mismatched purchases, immutable binding and production fixture rejection |
| 01-B2 | `backend/app/api/`, `backend/app/services/` · scoped GET /me with remaining allowance | API · exact shape/order, zero memberships, no profile writes, eligibility outage and pooled isolation |
| 01-W | Inapplicable · no workers, jobs or polling | Inspect API dependencies during 01-V |
| 01-F1a | `frontend/lib/auth/`, `frontend/middleware.ts`, `frontend/.env.example`, `frontend/package.json`, `frontend/pnpm-lock.yaml` · compatible Supabase SSR and browser clients | UI and Build · request/response cookie refresh, callback allowlist and production configuration |
| 01-F1b | `frontend/app/(auth)/`, `frontend/app/auth/confirm/` · signup, login, check-email, resend and deliberate verification | UI and Local · eligible signup and local mail round trip, generic feedback, consumed links and repeat submits |
| 01-F2 | Same auth routes and `frontend/lib/auth/` · recovery, reset, logout, tab cleanup and bounded refresh | UI and Local · old/new password, lost recovery state, one refresh, retryable outage and two-tab logout |
| 01-F3a | `frontend/app/(workspace)/layout.tsx`, `frontend/lib/api/`, `frontend/lib/auth/` · protected entry and scoped client | UI · no protected mount during checks, cache isolation, focus revocation and stale response cancellation |
| 01-F3b | `frontend/app/(workspace)/app/`, `frontend/components/workspace/app-shell.tsx`, `frontend/lib/workspace/store.tsx` · route by membership, minimal selector, empty or unavailable pages throughout route tree | UI and Build · zero/one/many, explicit selector, forged links, skip link, no fixture imports or authority controls |
| 01-V | `frontend/playwright.config.ts`, frontend manifest and lockfile, `frontend/e2e/` · establish browser coverage and record evidence | Local, SQL, API, UI, Build, Browser · all 12 checks in 01 §6, including real two-tab logout, browser Back and direct signup denial |

### PRD-02 · Creation

| Task | Paths and deliverable | Exit check |
|---|---|---|
| 02-D1 | `supabase/migrations/` · hours, btree_gist exclusion, receipt, audit and RLS | SQL · valid split days and noon, invalid hours, overlaps and duplicate receipts |
| 02-D2a | Same migration history · restricted creation function and policies, no runtime execution grant until D2b | SQL · authorized test invocation commits required rows, absent scope and direct writes denied |
| 02-D2b | Same history, local allocation fixture and `backend/tests/` · actor/key replay lock, subscription capacity lock, rollback and restricted execution | SQL and API clinics · race real connections on same key and distinct final-slot keys, changed payload, revoked replay, post-owner failure and full-capacity replay |
| 02-B1 | `backend/app/schemas/` · strict request, normalization and field errors | API clinics · golden JSON, null/0/200, bad types, original indexes, touching intervals, duplicates and invalid zones |
| 02-B2 | `backend/app/api/`, `backend/app/services/` · POST /clinics with commit before response | API clinics · 201/200/401/403/409/422/429/503, all plans, missing custom allowance, lost response and cross-account keys |
| 02-W | Inapplicable · no worker or queue | Inspect creation dependencies during 02-V |
| 02-F1 | `frontend/app/(workspace)/app/clinics/`, `frontend/components/workspace/app-shell.tsx` · cards and dropdown | UI · role-specific routing, allowance CTA, switching with stale preference and no clinical figures |
| 02-F2a | `frontend/components/workspace/onboarding-wizard.tsx`, `frontend/lib/workspace/` · identity, estimate stepper, searchable zones and scoped draft | UI · typing, arrows, validation, Back, reload, account change and storage failure |
| 02-F2b | `frontend/components/workspace/availability-grid.tsx`, wizard and `frontend/lib/workspace/` · adapt interaction and normalize intervals | UI and Browser · 91 cells, drag, touch, keyboard, shortcuts, noon, gaps, 10/7 interval examples and identical mobile payloads |
| 02-F3a | Wizard and `frontend/lib/api/` · freeze submission and handle retries | UI and API clinics · double-click, 15-second timeout, reload, 401, 409, 422 and lost draft |
| 02-F3b | `frontend/app/(workspace)/app/[clinicId]/dashboard/page.tsx`, `frontend/components/workspace/dashboard-view.tsx` and wizard · committed navigation recovery | UI and Browser · GET-only retry, revoked result, current role on replay and empty dashboard |
| 02-V | `backend/tests/`, `supabase/tests/database/`, `frontend/e2e/` · combined acceptance evidence | Local, SQL, API, UI, Build, Browser · all 16 checks in 02 §6 plus all 12 in 01. Preserve the original 9 + 12 scenarios with revised expectations. |

### Rollback and handoff

- Documentation and code tasks can be reverted individually in reverse dependency order after review. Restore manifests with lockfiles. Never re-enable prototype access or unrestricted signup as fallback.
- Data tasks rebuild only disposable local databases. Preserve applied migrations and use corrective forward migrations for any shared history. Check actual remote history before future authorized integration.
- For eligibility failures disable registration and new creation. Preserve confirmed account recovery. For creation failures roll back allocations and writes together. Keep committed receipts and recover through authorized replay or GET after confirmation.
- During verification record wireflow discrepancies. Reconcile WIREFLOW.md in Stage 5. No production rollout until live verification, provider settings and required review are complete.

### Stage 3 handoff · 2026-12-28

01-D1a passed on PRD-01_02. Docker Desktop and Supabase CLI 2.90.0 started a fresh `gradeleve-local` project. Local API 55321, PostgreSQL 55322, shadow 55320 and mail capture 55324. No remote link, application migration or seed data. The CLI skips the empty migration directory marker. Signup stays disabled until 01-B1c.

Reproduction for this empty baseline only — check the local Docker context, project ID and disposable database before reset. Run `supabase start` and `supabase status` without recording keys. Before and after `supabase db reset --local`, verify `supabase migration list --local` is empty and query local PostgreSQL for zero auth users, zero public tables and no app schema. Check Auth settings for disabled signup and no email auto-confirmation. A direct local POST to /auth/v1/signup with a synthetic address and generated password returned HTTP 422 `signup_disabled` both times. All checks passed. Schema and RLS tests belong to subsequent tasks.

01-D1b passed on PRD-01_02. Migration `20261228131900_shared_clinic_schema.sql` creates the four shared app tables, keys, constraints and membership lookup index. Verified the empty disposable gradeleve-local baseline before running `supabase db reset --local`. Both `supabase db lint --local --schema app --fail-on error` and `supabase test db --local` passed. All 21 pgTAP checks passed in `supabase/tests/database/shared_clinic_schema.test.sql`. Confirmed zero auth users and application rows after rollback. Grants, RLS and transaction-local scope remain pending.

01-D2 passed on PRD-01_02. Migration `20261228132300_restrict_workspace_reads.sql` enables RLS on all four tables and limits `gradeleve_api` to scoped reads. This NOLOGIN role requires a separately provisioned restricted login with SET permission. After identity verification the API must use `SET LOCAL ROLE gradeleve_api` and parameterized `SELECT set_config('app.user_id', $1, true)` inside the read transaction. Only bind the verified subject. No login credentials or backend integration added here.

Verified empty gradeleve-local before `supabase db reset --local`. Both `supabase db lint --local --schema app --fail-on error` and `supabase test db --local` passed. 44 checks across two files include 23 access checks in `supabase/tests/database/workspace_access.test.sql`. Verified fixture and test grant rollback. Tested connection reuse after commit in pgTAP and after rollback in a separate same-backend psql check. No application pool exists yet.

01-B1a passed on PRD-01_02. From the root use Python 3.11 in an isolated environment with `python3 -m pip install -r requirements.txt`. Configure the variables in `backend/.env.example` and run `python3 -m uvicorn backend.app.main:create_app --factory`. Provision the restricted NOINHERIT login separately. The pool checks each connection, limits connections per process and applies the API role and verified UUID inside each user transaction. No permanent login was created. JWT verification and API error normalization remain in 01-B1b.

Local evidence — `python3 -m pip check` passed. With gradeleve-local running, `GRADELEVE_TEST_LOCAL_DB=1 python3 -m pytest backend/tests -q` passed 21 tests including two opt-in database tests. The test harness uses local CLI credentials only to check owner rejection and provision a temporary restricted login. Verified same-connection cleanup after commit and rollback and confirmed login removal. The disposable local reset, app schema lint and complete SQL suite above passed (44 pgTAP checks). No migrations changed.

01-B1b passed on PRD-01_02. Configure the exact Auth issuer, asymmetric algorithm (local ES256) and publishable key per `backend/.env.example`. Use the `CurrentUser` dependency in `backend/app/auth/identity.py` on future protected routes. It checks signed claims and confirms the same non-anonymous account and email through Auth /user per request. JWKS cache lifetime is five minutes per process with refresh on unknown key ID and a five-second repeated miss cooldown. Provider outages fail closed. Safe errors use a server-generated request UUID. Only test routes exercised the dependency. No /me or registration gate yet.

Local evidence — `python3 -m pip check`, disposable `supabase db reset --local`, `supabase db lint --local --schema app --fail-on error`, `supabase test db --local` (44 checks) and `GRADELEVE_TEST_LOCAL_DB=1 python3 -m pytest backend/tests -q` (44 tests) passed. Password login returned email_provider_disabled on the closed local baseline. The integration test verified a real ES256 token using a locally generated one-time link for an existing synthetic account without sending mail. Key rotation used simulated JWKS. Verified fixture and temporary login cleanup. Keep registration closed until eligibility enforcement is ready.

01-B1c passed on PRD-01_02. Local CLI seed defines private empty purchase and allocation tables, a before-user-created hook and confirmation trigger outside production migrations. The hook checks active, unbound purchases with configured capacity. Confirmation binds the original email and pending UUID once. The API reads remaining capacity via `backend/app/eligibility/purchases.py` inside the existing restricted transaction. No invitation processing, live billing, allocation writes or /me endpoint. Production defaults to no capacity. Keep hosted signup disabled until live verification. No hosted settings were changed or verified.

For isolated development only, verify the unlinked gradeleve-local target and restart with `supabase stop --project-id gradeleve-local` then `SUPABASE_AUTH_ENABLE_SIGNUP=true supabase start`. Use `GRADELEVE_ENVIRONMENT=development python3 -m backend.tests.local_purchases` to load one synthetic address per tier (lowercase tier name at example.org). The Personalizado example uses five clinics for testing only. Set GRADELEVE_ENVIRONMENT to development and GRADELEVE_LOCAL_PURCHASES to true for the local API. To restore closed signup, stop the same project and start without the override.

Evidence — disposable `supabase db reset --local`, `supabase db lint --local --schema app,local_purchases --fail-on error`, `supabase db advisors --local --level error --fail-on error`, unchanged local migration list and `supabase test db --local` (54 passed). With the override active, `SUPABASE_AUTH_ENABLE_SIGNUP=true GRADELEVE_TEST_LOCAL_DB=1 python3 -m pytest backend/tests -q` passed all 48 tests, including direct signup, provider confirmation using a local one-time link, forged metadata denial and immutable binding. Restored closed signup and reran without the override (48 passed, including signup_disabled for an eligible purchaser). Verified repeatable development seeding, cleanup and pip check. UI verification remains for the frontend tasks.

01-B2 passed on PRD-01_02. GET /me verifies the bearer identity, rejects query and body input and reads the optional profile, active memberships, enabled permissions and remaining capacity in one read-only repeatable-read transaction. Profile names take precedence over trimmed display metadata (1–120 characters). Metadata supplies no authority. Tests cover zero, one and multiple links, ordering ties, revocation, account isolation on a single reused connection, no profile writes and a simulated eligibility query failure (503) followed by recovery.

Evidence — verified the empty unlinked gradeleve-local instance, ran `supabase db reset --local` with unchanged migrations 20261228131900 and 20261228132300, `supabase db lint --local --schema app,local_purchases --fail-on error` (clean) and `supabase test db --local` (54 passed). `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests -q --tb=short` passed all 51 tests with signup closed. Verified fixture and login cleanup. `.venv/bin/python -m pip check` passed. No frontend or hosted changes.

01-F1a passed on PRD-01_02. Supabase SSR 0.12.7 and supabase-js 2.121.0 are pinned. Middleware refreshes request and response cookies and forwards cache headers. The browser leaves link verification to a deliberate action. Configure the three public Auth values in frontend/.env.example before building. Invalid configuration fails closed when Auth runs. Production requires HTTPS and the configured /auth/confirm endpoint. Hosted settings remain unchanged.

Evidence — `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test` (43 passed including SDK refresh against simulated Auth) and `NEXT_PUBLIC_SITE_URL=https://site.example.org NEXT_PUBLIC_SUPABASE_URL=https://project.supabase.co NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_test pnpm --dir frontend build` passed. Build inspection found prototype fixtures and role/reset controls still bundled. Protected entry and prototype removal remain in 01-F3a/b. No live Auth or mail round trip in this task.

01-F1b passed on PRD-01_02. Signup, login, check-email, resend and deliberate email verification use the browser SDK. Production signup remains closed. The local confirmation template sends the token hash to /auth/confirm. The page clears the query and waits for a click. Next development request logging excludes this route. Hosted templates, SMTP and infrastructure log redaction remain unverified. Password recovery is pending 01-F2. Successful login and confirmation hand off to /app, with protected entry and prototype removal pending 01-F3a/b.

Evidence — `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test` (49 passed including duplicate submissions and expired links, one opt-in test run separately) and the 01-F1a production build command passed. Inspected all four generated pages. With isolated signup enabled as in 01-B1c, `.venv/bin/python -m frontend.tests.local_entry` passed the additional jsdom test using real local Auth and Mailpit. Checked eligible and denied form submissions, no denied account, unconfirmed login rejection, fresh mail on resend, confirmed binding, consumed link denial and login. Restored closed signup and verified empty database and mailbox. No migrations.

01-F2 passed on PRD-01_02. Recovery uses an isolated memory-only SDK client after deliberate verification. Reloading requires a fresh link. Successful password changes trigger local logout. The shared session listener clears account state across tabs. The selector and workspace shell expose Sair. Use `sessionRead` in 01-F3a for bearer reads with one refresh on 401. Retryable outages preserve the session. No FastAPI or migration changes.

Evidence — `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test` (61 passed, one opt-in case run separately) and the 01-F1a production build command passed. Vitest simulated expired links, refresh failures, logout failures and outages. With gated local signup, `.venv/bin/python -m frontend.tests.local_entry` passed real Mailpit recovery, consumed link denial, old/new password checks and a provider-verified refresh after a simulated 401. Temporary Python Playwright checks in headless Chrome verified two-tab logout, cookie and draft cleanup, reset denial in an unverified tab and return to login after reset. Restored closed signup and verified empty local database and mailbox. Hosted recovery templates remain unverified. Build inspection confirmed reset starts without a form and prototype controls remain for 01-F3b. Browser Back and the committed browser suite remain for 01-V.

01-F3a passed on PRD-01_02. Set NEXT_PUBLIC_API_URL to the exact FastAPI origin (local http://127.0.0.1:8000). WorkspaceAccess checks GET /me on entry, clinic changes, sign-in, focus and page restoration. It rejects mismatched accounts and stale responses and clears revoked selections. The account and clinic summary in VerifiedEntry is temporary. The layout deliberately leaves the synthetic route children unmounted. In 01-F3b replace the summary with the cleaned route children inside WorkspaceAccess and consume useWorkspaceAccess for the selector and role routing. No backend changes or migrations.

Evidence — `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test` (80 passed including 19 workspace cases) and `NEXT_PUBLIC_API_URL=https://api.example.org NEXT_PUBLIC_SITE_URL=https://site.example.org NEXT_PUBLIC_SUPABASE_URL=https://project.supabase.co NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_test pnpm --dir frontend build` passed. Static workspace HTML showed only the verification state. A clinic route chunk still includes prototype controls for removal in 01-F3b. `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests/test_me.py -q --tb=short` passed both tests. The separate opt-in `.venv/bin/python -m frontend.tests.local_entry` passed with gated signup. Temporary headless Chrome checks against loopback Next.js, restricted FastAPI and local Supabase verified anonymous redirect, authenticated account and clinic entry, simulated 503 with manual retry, membership revocation on tab focus and selection cleanup. Vitest covered session expiry and stale reads. Restored closed signup and verified empty database and mailbox.

01-F3b passed on PRD-01_02. WorkspaceAccess now mounts the selector or clinic shell after verification. Explicit links take priority over account-scoped tab preferences. Switching clinics keeps only a permitted top-level section. Gestor opens Dashboard and Gerente opens Agenda. The production route tree no longer imports the prototype store or its fixtures. Existing prototype tests retain their sources. The creation link checks capacity and leads to a placeholder until PRD-02. No backend changes or migrations.

Evidence — `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test` (94 passed, opt-in signup skipped), the 01-F3a production build command and `node --test frontend/tests/workspace-build.mjs` (2 passed) verified routing, static access checks and bundle isolation. `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests/test_me.py -q --tb=short` passed both cases. Temporary headless Chrome checks against loopback Next.js, restricted FastAPI and local Supabase covered zero, one and multiple memberships, separate tabs, explicit selector, role homes, forged links, switching, mobile layout and keyboard skip navigation. Headless tabs initially stayed focused. Controlling Chrome focus emulation produced a focus event, a fresh /me read and denial with preference cleanup after revocation. Verified closed signup and an empty local database afterward.

### Stage 3 handoff · 2026-12-29 · 01-V

All 12 local [PRD-01 §6](PRD-01.md#6-acceptance-and-implementation) checks passed on PRD-01_02. Playwright uses installed Chrome with Desktop Chrome and Pixel 7 emulation, one worker and no retries. The suite starts its own loopback FastAPI and Next.js servers on ports 8000 and 3000. Keep those ports free. Run browser and production builds sequentially because they share `frontend/.next`. Tests share restricted login provisioning and per-address mail cleanup. No application or migration changes. 01-W is inapplicable. Inspection of `backend/app/` and `requirements.txt` found no worker or queue dependency for entry.

| §6 | Passing local evidence |
|---|---|
| 1 | `frontend/e2e/entry.spec.ts` blocked login and workspace access before confirmation, accepted a deliberate Mailpit confirmation and rejected replay. |
| 2 | The recovery form returned the same feedback for known and unknown addresses. |
| 3 | The Mailpit reset invalidated the old password and allowed the new one. |
| 4 | The empty selector exposed setup only for an eligible purchaser. |
| 5 | `frontend/e2e/workspace.spec.ts` verified Gestor Dashboard, Gerente Agenda, section switching and removal of the previous clinic. |
| 6 | Forged IDs, query roles and prototype storage gave no access. `frontend/tests/workspace-build.mjs` checked production fixture isolation. |
| 7 | Playwright simulated a 401 and failed refresh, counted one attempt before login and verified manual retry after a simulated 503. `frontend/tests/session.test.tsx` also covered persistent rejection. |
| 8 | `backend/tests/test_me.py`, `test_local_pool.py` and `supabase/tests/database/workspace_access.test.sql` verified isolation on connection reuse, missing context and permission filtering. |
| 9 | Two real tabs cleared selections and drafts after local logout. Browser Back to the protected selector returned to login. |
| 10 | `backend/tests/test_eligibility.py` verified direct signup denial, production fixture rejection and immutable binding after email changes. UI signup with a mismatched address returned 403 and left no account. Production signup rendered no form. |
| 11 | One clinic opened automatically. Explicit selection remained accessible. A fresh tab with two clinics required selection. Chrome focus emulation triggered a fresh read and cleared a revoked selection. |
| 12 | `test_me.py` injected an eligibility query failure and verified 503 then recovery. Playwright verified retry without an empty selector or logout. |

Verification from the repository root with the isolated Python 3.11 environment and unlinked `gradeleve-local` project

- Checked `supabase status -o json` without recording keys, the empty disposable database and mailbox, then ran `supabase db reset --local` with unchanged migrations 20261228131900 and 20261228132300. `supabase db lint --local --schema app,local_purchases --fail-on error` was clean. `supabase test db --local` passed 54 checks. `.venv/bin/python -m pip check` passed.
- Used the 01-B1c local stop/start procedure with signup gated. `SUPABASE_AUTH_ENABLE_SIGNUP=true GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests -q --tb=short` passed 51. `.venv/bin/python -m frontend.tests.local_entry` passed the opt-in SDK test. `pnpm --dir frontend exec playwright test` passed 10. Fixed one leftover backend confirmation email and verified clean reruns. Restored closed signup and ran `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests -q --tb=short` (51 passed). Verified empty fixture tables, no test logins and an empty mailbox.
- `pnpm --dir frontend lint`, `pnpm --dir frontend exec eslint e2e playwright.config.ts`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test` (94 passed, opt-in run separately), the 01-F3a production build command and `node --test frontend/tests/workspace-build.mjs` (3 passed) succeeded.

Stage 5 follow-up — WIREFLOW still describes disabled forms, a prototype bypass, synthetic clinic cards and role controls. Record verified entry, confirmation and recovery, the minimal selector and empty shells. Setup remains a PRD-02 handoff. Hosted Auth settings, redirects, SMTP, templates and real purchase verification remain unverified. Keep production signup closed.

### Stage 3 handoff · 2026-12-29 · 02-D1

02-D1 passed on PRD-01_02. Migration `20261229070700_clinic_creation_schema.sql` adds app.clinic_hours with half-open GiST exclusion per clinic and ISO weekday, app.clinic_creation_receipts with actor/key uniqueness, one receipt per clinic and 32-byte SHA-256 digests, and app.audit_events with one manual creation event per clinic. All three tables have default-deny RLS. The creation function and dedicated policies remain for 02-D2a. No runtime grants or application changes.

Verified the empty unlinked gradeleve-local stack and 54 baseline checks. Ran `supabase db reset --local`, `supabase db lint --local --schema app,local_purchases --fail-on error` (clean) and `supabase test db --local` (85 passed across four files). The 31 new checks include split days, noon, touching intervals, invalid boundaries, overlap, duplicate receipts, audit integrity and RLS under temporary read grants. Verified rollback left the tables empty and `supabase migration list --local` showed all three migrations.

### Stage 3 handoff · 2026-12-29 · 02-D2a

02-D2a passed on PRD-01_02. Migration `20261229083500_restricted_clinic_creation.sql` adds `app.create_clinic(key uuid, payload jsonb, request_id uuid)` and scoped policies for its dedicated NOLOGIN owner `gradeleve_clinic_creator`. The function takes normalized input, derives the actor from local scope, generates the clinic ID and restores prior clinic scope. It returns clinic_id, creator_user_id and replay=false. Runtime and browser execution remain denied. Keep execution private until 02-D2b implements replay, locking and capacity allocation. Strict API validation and normalization belong to 02-B1.

Verified the empty unlinked gradeleve-local instance and 85 baseline tests. Passed `supabase db reset --local`, `supabase db lint --local --schema app,local_purchases --fail-on error` and `supabase test db --local` (107 tests in five files). The 22 new checks cover privileges, actor and clinic scope, successful writes and failure rollback. A separate local Python/psycopg transaction using the pgTAP payload and a temporary execution grant verified one clinic, one active Gestor, ten intervals, one audit and one receipt after commit. Verified cleared context and runtime denial, removed synthetic rows and confirmed empty tables.

### Stage 3 handoff · 2026-12-29 · 02-D2b

02-D2b passed on PRD-01_02. Migration `20261229084000_clinic_replay_and_capacity.sql` serializes actor/key requests under READ COMMITTED. Authorized replay checks active membership before digest comparison and returns the original IDs with replay=true before any capacity check. Only `supabase/seed.sql` enables execution by gradeleve_api and supplies the local subscription lock, fresh eligibility check and transactional allocation. The migration alone denies execution and provides no live capacity. Keep production closed until PRD-14.

For 02-B2, pass normalized JSONB with sorted, merged intervals from 02-B1. Use the verified actor transaction and commit before responding. Map only known SQLSTATE/message pairs (42501 with access_denied, subscription_required or clinic_limit_reached and P0001 with idempotency_conflict). Never disclose raw SQL diagnostics. HTTP handling remains pending.

Verified the empty, unlinked gradeleve-local stack and 107 baseline tests. `supabase db reset --local --no-seed` verified migration-only denial. `supabase db reset --local` and `supabase db lint --local --schema app,local_purchases --fail-on error` passed. `supabase test db --local` passed 116 checks including suppressed allocation rollback and restricted access. `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests -q --tb=short -k clinics` passed 11 focused cases and the same command without `-k clinics` passed 62. Separate connections demonstrated blocking for identical keys, final-slot contention and subscription deactivation. Also verified full-capacity replay, changed payload, revoked membership, cross-account keys, all tiers and rollback after allocation. Confirmed empty tables, mailbox and test login cleanup.

### Stage 3 handoff · 2026-12-29 · 02-B1

02-B1 passed on PRD-01_02. Use `ClinicCreate` and `idempotency_key: Annotated[IdempotencyKey, Header()]` from the schema and FastAPI in 02-B2. Pass `payload.model_dump(mode="json")` to the database as JSONB. All seven keys are required, including nullable fields. The schema checks an installed regional IANA name or named UTC, rejects numeric offsets, and expects the caller to supply the default America/Sao_Paulo. Email syntax uses pinned email-validator without DNS checks. Duplicate and overlap errors point to the later submitted interval before sorting and merging. Unknown keys use the nearest known parent path to avoid reflecting arbitrary text. Only the test app registered a validation route. No production endpoint or migration changes.

Evidence — `.venv/bin/python -m pip check` passed. `.venv/bin/python -m pytest backend/tests/test_clinics_schema.py -q --tb=short` passed 56 tests including the golden request, all 91 cells, type boundaries, original indexes, UUIDv4 header and safe 422 fields. With verified unlinked gradeleve-local, `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests -q --tb=short -k clinics` passed 67 and the same command without `-k clinics` passed 118. Verified empty tables, mailbox and test login cleanup.

### Stage 3 handoff · 2026-12-29 · 02-B2

02-B2 passed on PRD-01_02. Authenticated POST /clinics uses the normalized seven-field request, UUIDv4 Idempotency-Key and server request ID. The restricted READ COMMITTED transaction calls app.create_clinic and exits before returning 201 for creation or 200 for authorized replay. Both responses contain only clinic_id and creator_user_id. Only approved database error pairs reach the public contract. Creation remains disabled outside explicitly enabled isolated local purchases. No frontend changes or migrations.

Evidence — `.venv/bin/python -m pip check` passed. On verified unlinked gradeleve-local, `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests -q --tb=short -k clinics` passed 79 checks and the same command without `-k clinics` passed 130. `supabase test db --local` passed 116. Verified empty tables, mailbox and temporary login cleanup. The 12 tests in `backend/tests/test_clinics_api.py` covered all four tiers, absent custom terms, concurrent creation, cross-account keys, independent roles, revocation, validation and safe failures. A separate connection saw the committed receipt, audit and allocation before the test dropped the HTTP response. Equivalent retry returned the original IDs. Provider 429/503 and a pre-commit outage were simulated. Hosted eligibility remains pending PRD-14.

### Stage 3 handoff · 2026-12-29 · 02-F1

02-F1 passed on PRD-01_02. Selector cards show only clinic name and role, with links to the role home and Agenda. The dropdown marks the current clinic, preserves permitted sections on switch and links to all clinics. Both surfaces offer setup only with verified capacity. The access guard shows a selector skeleton and clears stale tab choices after verification. Tests cover late switch responses and keyboard dismissal.

UI passed with `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck` and `pnpm --dir frontend test` (101 passed including 38 routing and access cases, one opt-in local email test skipped). No build, browser or database checks planned for this row. The setup page remains a handoff.

### Stage 3 handoff · 2026-12-29 · 02-F2a

02-F2a passed on PRD-01_02. Eligible accounts can enter clinic identity, an optional 0–200 estimate and a searchable IANA zone. The wizard stores raw strings per verified user in sessionStorage v2, retains edits in memory if unavailable and clears on discard or session cleanup. Use validateIdentity after checking errors for normalized values. Step two currently provides a heading and Back. Extend the form and draft parser for the grid in 02-F2b. Pending and committed identifiers remain null until the later submission and recovery tasks. No creation request.

UI passed with `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck` and `pnpm --dir frontend test` (106 passed, one opt-in local email test skipped). Coverage includes typing, arrows, range limits, validation focus, reload, Back, account changes and blocked storage. No browser, build or database suite planned for this row. The unrelated docs/README.md edit with trailing whitespace at line 14 remains unstaged.

### Stage 3 handoff · 2026-12-29 · 02-F2b

02-F2b passed on PRD-01_02. Step two shares the weekly matrix with availability. All 91 cells start empty and all days initially receive additive shortcuts. The draft stores zero-based targetDays separately from form.operating_hours, which contains sorted ISO weekday intervals with touching hours merged and gaps preserved. For 02-F3a require nonempty operating_hours alongside the validated identity. No POST or submission control in this task.

Passed `pnpm --dir frontend lint`, `pnpm --dir frontend exec eslint e2e/operating-hours.spec.ts`, `pnpm --dir frontend typecheck`, `pnpm --dir frontend test` (110 passed, one opt-in email test skipped) and `pnpm --dir frontend exec playwright test` (12 passed). After fixing test query cost and scroll timing, the final suites ran sequentially. Desktop and Pixel 7 emulation verified identical draft intervals for noon, split hours, painting, erasing, keyboard input, Back, reload and shortcuts. Restored closed signup on gradeleve-local and verified empty fixtures, test roles and mailbox. Unrelated docs/README.md edits excluded.

### Stage 3 handoff · 2026-12-29 · 02-F3a

02-F3a passed on PRD-01_02. Submission stores the normalized seven-field JSON string and UUIDv4 before the first POST. The wizard locks for up to 15 seconds. Unconfirmed attempts retain the same body and key across retry and reload, including after capacity is exhausted. A URL fragment marks an unresolved attempt without storing credentials or form data in the URL. Missing local state on reload and conflicts send users to the refreshed selector for explicit review. A 422 releases the key for correction. A confirmed 201 or replayed 200 leaves only committedClinicId in storage and a success message. Implement GET-only opening, membership verification and clearing that marker after navigation in 02-F3b.

Passed `pnpm --dir frontend lint`, `pnpm --dir frontend typecheck` and `pnpm --dir frontend test` (125 passed including 15 submission cases, one opt-in email test skipped). Frontend tests simulated HTTP responses. `GRADELEVE_TEST_LOCAL_DB=1 .venv/bin/python -m pytest backend/tests -k clinics -q --tb=short` passed 79 on unlinked gradeleve-local, with empty fixture tables, test roles and mailbox verified before and after. No browser suite or migration in this row. Excluded unrelated docs/README.md changes.

### Stage 3 handoff · 2026-12-29 · 02-F3b

02-F3b passed on PRD-01_02. Creation and replay refresh GET /me through the protected workspace guard. Only current membership selects the clinic and role home. Outages and stalled transitions offer GET-only recovery. The selector can reopen a committed clinic without spare capacity. Authorized arrival consumes the matching marker, and definitive revocation shows a generic denial. The dashboard uses the verified shell name and an empty state. The old synthetic dashboard moved unchanged to frontend/tests/prototype-dashboard.tsx.

Passed `pnpm --dir frontend lint`, `pnpm --dir frontend exec eslint e2e/fixtures.ts e2e/clinic-navigation.spec.ts`, `pnpm --dir frontend typecheck` and `pnpm --dir frontend test` (128 passed, one opt-in email test skipped). Initial browser run exposed ambiguous alert assertions and two navigation timeouts. Scoped the denial assertion and guarded route replacement with a 15-second stalled transition recovery. Final `pnpm --dir frontend exec playwright test` passed all 18 on desktop and Pixel 7 emulation, including real local creation with simulated GET failure, revocation and lost response followed by replay as Gerente. Restored closed signup and verified empty fixtures, roles and mailbox on unlinked gradeleve-local. No migrations or build for this row. Unrelated docs/README.md edits remain unstaged.

### Stage 3 handoff · 2026-12-29 · 02-V

All 16 PRD-02 and 12 PRD-01 acceptance checks passed locally. The [evidence map](02-V.md) records each result, commands, migrations, the transient frontend timeout and its passing rerun. Strengthened tests for persisted intervals, identical requests across browser profiles, conflict preservation and replay after a capacity race. No application or migration changes. Restored closed signup and verified empty fixtures on gradeleve-local. Unrelated docs/README.md edits remain unstaged.

Next prompt — “Run Stage 4 of docs/cycle.md as an independent reviewer on PRD-01_02. Audit the full branch diff against development, run applicable isolated checks and map all 28 acceptance items to evidence. Report findings and stop without tracked edits, commits or merge.”

## Historical checkpoint · Before Stage 1

Step 1 audit completed for the whole prototype. Fernando answered Q1–Q5. Step 2 produced PRD-01.md and PRD-02.md version 1.0 as specifications. No implementation, migrations, deployment or runtime testing has occurred in this task. Next recommended specification is **PRD-03 · Users, invitations and permissions**. Do not assume PRD-01 or PRD-02 have shipped. Verify repository state before coding.

Read this record, the latest WIREFLOW.md, GradeLeve_Ultimate_Architecture_Map(1).md and dependent PRDs. The audit baseline was frontend e5e7363 on 27 December 2026 (23 pages, five dialogs) and architecture dated 26 December 2026. Wireflow describes synthetic local behavior. Architecture describes the target. Neither establishes deployment. Later explicit user decisions take precedence. Flag conflicts with existing migrations instead of silently rewriting them.

### Decisions confirmed by Fernando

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

### Architecture to preserve

Next.js and TypeScript on Vercel, pt-BR UI. Supabase Auth and PostgreSQL with CLI migrations. Railway hosts FastAPI and a private worker. Business requests go through FastAPI. Verified identity, action permission, transaction-local scope, restricted SQL roles and RLS protect each tenant. Up to three active Gerentes per clinic. Stripe only for billing. Durable queue required for slow work, Supabase Queues/PGMQ proposed, no Redis dependency. CP-SAT computes independently validated proposals. One dated week initially. AI can prepare drafts and explain authorized information. No autonomous SQL or publication.

### Current contracts and proposed defaults

PRD-01 owns GET /me, identity, error envelope, protected routes and app.profiles, clinics, clinic_memberships and membership_permissions. PRD-02 adds POST /clinics, clinic_hours, clinic_creation_receipts and audit_events. No worker in either. Clinic creator becomes Gestor atomically. Existing users can create another clinic. PRD-03 must extend the permission vocabulary and define invitation acceptance without replacing these contracts.

Defaults proposed by the author, subject to revision — email/password and confirmation, eight-character minimum or stronger provider policy, fresh-session selector, per-tab preferences, no seeded clinical records or artificial version, optional address/size/institutional email, shared shift template, default America/Sao_Paulo, duplicate names allowed and actor-scoped idempotency. Review exact limits and defaults in the PRDs. These are separate from Fernando’s five answers.

### Audit findings and remaining sequence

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

### Working agreement for future chats

1. For new unresolved features compare wireflow and architecture, report UI gaps, missing rules and up to five decision questions. Pause before drafting if answers are needed. Never reopen confirmed answers without new evidence.
2. Deliver Markdown with goal and non-goals, screen-to-logic table, required states, Mermaid sequence, exact JSON and database/RLS contracts, Given/When/Then checklist and single-session tasks ordered Data → Backend → Worker → Frontend → Verify. Explicitly mark unused layers.
3. Keep implementation lean enough for one developer to audit. Preserve English technical documentation and pt-BR UI. Use synthetic data only in tests. Distinguish proposed contracts from verified implementation.
4. After each approved change, append date, decision, affected PRDs, verification and next slice. Update relevant wireflow mapping when implementation changes.

Suggested next prompt — “Read memory_prd.md, PRD-01.md, PRD-02.md and the latest wireflow and architecture. Start the PRD-03 gap audit. Preserve Q4 C, distinguish owner authority from Gerente grants and stop after the remaining questions.”
