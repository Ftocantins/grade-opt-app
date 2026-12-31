# PRD-01 / PRD-02 — Recovery across changing storage availability

**Owner audit brief · 2026-12-31 · HIGH-01 and MEDIUM-01 remain open**

| Review checkpoint | Value |
|---|---|
| Branch | `PRD-01_02` |
| Reviewed candidate | `439b40569490ee38a5e4ec4f25c1599d2e56e49a` |
| Development base | `6091e43e50ff206b5067fbe5124ffd0a26ef1dc1` |
| Last completed stage | Independent Stage 4 review. Stage 5 is on hold. |
| Purpose | Help Fernando choose the recovery behavior before authorizing another Stage 3 change. The options below have no implementation approval. |

## 1. The decision in one minute

A customer sees a warning asking them to review their clinics. They have not clicked **Já conferi minhas clínicas**. Browser storage starts working again. Opening `/app/clinics/new` directly now presents a blank form.

**A successful storage write today cannot prove that an earlier submission was saved or reviewed.** Both failed journeys reach the same decision point. A new document has no remembered warning, no recoverable request and a working storage API. It looks like an ordinary visit to setup.

The immediate product question is whether a customer with existing clinics may open a fresh creation form directly when the application has no evidence of a deliberate start. A conservative alternative is to route such visits through the selector. That adds a step for some legitimate direct visits. It avoids relying on a missing warning as permission to start over.

| Finding | What the customer knows | What the system knows | Risk |
|---|---|---|---|
| **HIGH-01** | The creation appeared to fail and login was required. | The first request committed. The browser lost its response and cannot safely reconstruct the original submission. | A second submission with a fresh key could create a duplicate and use another subscription slot. |
| **MEDIUM-01** | A conflict message appeared after submission. | A prior request under that key committed with different data. HTTP 409 ends the changed intent. | The customer can skip review of the existing clinic and begin a different creation unintentionally. |

**Observed boundary.** Each independent test found one receipt and one visible clinic-name input before acknowledgment. Both stopped before another submission. No duplicate, billing charge, cross-account disclosure or incorrect database replay was observed. Frequency in real use is unknown.

## 2. Contract and scope

- [PRD-02 §3](../prd/PRD-02.md#L41) allows in-memory drafts when storage fails and requires explicit review after a [409](../prd/PRD-02.md#L49).
- [PRD-02 submission rules](../prd/PRD-02.md#L172) define the account-scoped draft, exact replay, lost-state review, 422 edits and independent keys. [Acceptance items 02.08 and 02.16](../prd/PRD-02.md#L189) cover the closest specified cases.
- [Shared contracts](../architecture/SHARED_CONTRACTS.md#L103) cover the 15-second timeout, bounded authentication retry, committed navigation and conflict behavior. [PRD-01 acceptance](../prd/PRD-01.md#L177) covers identity, session lifecycle, account isolation and routing.
- The selector must use the current verified `GET /me` result. Account identity, membership, role and remaining allowance stay server-controlled. Review never grants creation authority.
- Keep authorized existing-clinic links available. The decision here concerns starting a **new** clinic. A valid pending request can still replay unchanged. A known committed clinic requires GET-only recovery.

## 3. What the previous attempts accomplished

| Commit | Change | Boundary that remains |
|---|---|---|
| `28464a2` · HIGH-01 | Kept an account reminder through expiration and routed missing state to the selector. | A fragment alone does not follow navigation away from that selector. |
| `71dacb9` · MEDIUM-01 | Checked conflict review on setup entry and retained a temporary conflict in memory when writes failed. | A full reload discards module memory. |
| `6d252b0` · HIGH-01 | Remembered review in the current document and checked storage writability when opening additional setup. | A later successful probe says nothing about the earlier failed write. |
| `439b405` · MEDIUM-01 | Restored a temporary conflict from the verified account's initial selector history entry. Acknowledgment also satisfies the in-memory setup guard. | Direct navigation to a new entry does not carry the old selector's history state. |

The original reproductions now pass. The last review added a change in storage availability **between** the warning and a fresh document. Keeping storage continuously writable or continuously blocked misses this transition.

## 4. File and state map

Paths and line references below refer to the reviewed candidate. Links are relative to this document. Follow the numbered branches through the shared setup decision.

~~~mermaid
flowchart TD
    A["1. onboarding-wizard.tsx freezes body and key"] --> B["onboarding.ts saveDraft"]
    B --> C["api/clinics.ts via auth/session.ts"]
    C --> D["FastAPI POST /clinics and SQL receipt"]
    D --> E["HIGH-01: 201 lost, retry and refresh end in 401"]
    D --> F["MEDIUM-01: different body under same key returns 409"]
    E --> G["session-boundary.tsx and routing.ts → login → use-entry.ts"]
    G --> H["Selector #lost"]
    F --> I["recordCreationConflict → selector #idempotency_conflict"]
    H --> J["workspace-access.tsx verifies GET /me"]
    I --> J
    J --> K["Selector shows review and existing clinics"]
    K --> L["No acknowledgment. Storage writes resume."]
    L --> M["Direct /app/clinics/new loads a new document"]
    M --> N["No marker or frozen draft. Storage probe succeeds."]
    N --> O["Observed: blank form"]
    M -. "Required while unresolved" .-> K
~~~

### Implementation files in execution order

| Area | Files and responsibility |
|---|---|
| Setup entry | [clinics/new/page.tsx](../../frontend/app/%28workspace%29/app/clinics/new/page.tsx#L45) chooses committed navigation or wizard. [onboarding-wizard.tsx](../../frontend/components/workspace/onboarding-wizard.tsx#L66) derives required review, freezes the intent, sets the URL fragment and handles outcomes. |
| Draft and reminders | [onboarding.ts](../../frontend/lib/workspace/onboarding.ts#L78) owns `checkLostCreation`, `syncConflictReview`, `recordCreationConflict`, `creationReviewReason`, acknowledgment and cleanup. [Draft parsing and saving](../../frontend/lib/workspace/onboarding.ts#L187) validate the frozen body and handle failed writes. |
| Request and session | [api/clinics.ts](../../frontend/lib/api/clinics.ts#L25) maps HTTP results. [session.ts](../../frontend/lib/auth/session.ts#L75) binds writes to the same actor, key and body across one refresh. [Account cleanup](../../frontend/lib/auth/session.ts#L6) distinguishes logout from expiration. |
| HIGH-01 return journey | [session-boundary.tsx](../../frontend/lib/auth/session-boundary.tsx#L38) leaves the protected workspace. [routing.ts](../../frontend/lib/workspace/routing.ts#L48) selects an allowed return path. [use-entry.ts](../../frontend/app/%28auth%29/use-entry.ts#L39) resumes after login. |
| Verified entry | [api/me.ts](../../frontend/lib/api/me.ts) obtains current identity, memberships and allowance. [workspace-access.tsx](../../frontend/lib/auth/workspace-access.tsx#L83) synchronizes conflict state and checks lost creation before rendering protected content. |
| Review and alternate entry | [clinics/page.tsx](../../frontend/app/%28workspace%29/app/clinics/page.tsx#L13) shows the warning, clinic cards and acknowledgment. [app-shell.tsx](../../frontend/components/workspace/app-shell.tsx#L76) exposes the dropdown setup link. Both reach the same setup page. |
| Server boundary | [API route](../../backend/app/api/clinics.py), [creation service](../../backend/app/services/clinics.py) and [workspace service](../../backend/app/services/me.py) validate, commit before response and return current access. [Replay migration](../../supabase/migrations/20261229084000_clinic_replay_and_capacity.sql#L61) resolves replay and conflicts before new allocation. |

### What survives each transition

| State | Contents and lifetime | Consequence |
|---|---|---|
| `sessionStorage["gradeleve-onboarding-draft-v2:" + userId]` | Draft fields, hours, step, pending key and frozen body, or only committed clinic ID. Scoped to account and tab. | Valid pending state supports exact replay. Expiration clears private draft data. A rejected write may leave no saved intent. |
| `sessionStorage["gradeleve:creation-review"]` | User ID for uncertainty or `conflict:<userId>` for 409. | Survives ordinary reload if written. Logout clears it. A failed write cannot be inferred later from its absence. |
| Module variables | `fallback`, `lostReview`, `temporaryConflict`, `initialEntry`. | Can survive component remounts within a document. A fresh document initializes them again. |
| URL fragment | `#confirmar-criacao`, `#lost` or `#idempotency_conflict`. | Helps route a specific transition. A direct setup URL has no fragment. A stale conflict fragment alone must not re-arm review. |
| `history.state[creationReviewKey]` | Account reminder on the selector entry when conflict storage fails. | Restores the same selector on reload. A new setup entry has different history state. |
| Server receipt | Actor and key identify a committed creation. The digest distinguishes equivalent and changed requests. | Same-key replay protects the original operation. A new key represents a separate clinic. Membership count alone cannot identify the intended creation. |

## 5. Independent reproduction

### Test environment and evidence

Stage 4 used the unlinked `gradeleve-local` stack, loopback Next.js, FastAPI, Supabase Auth and PostgreSQL. Each journey used a separate synthetic Escala purchaser with capacity for three clinics. The standard suite ran desktop Chrome and Pixel 7 emulation. The two additional checks ran in desktop Chrome using a temporary Playwright configuration outside the repository. Those files were removed. The reconstruction below is a test recipe, not a committed test.

| Candidate verification | Result |
|---|---|
| SQL and backend | 116 SQL checks passed. 130 backend tests passed in each signup configuration. |
| Frontend | 134 tests passed twice. The separate local SDK test, lint, type checking, production build and three bundle checks passed. |
| Committed browser coverage | 26/26 passed. All 28 literal PRD scenarios mapped to passing evidence. See [02-V](../prd/02-V.md) for the original evidence map. |
| Additional transition coverage | **2/2 failed** at the same assertion. Expected zero visible setup inputs before acknowledgment. The visible form contained one matching input. |
| Cleanup | Closed signup restored. No synthetic accounts, clinics, subscriptions, test roles or mail remained. |

### HIGH-01 — Lost result and reauthentication

1. Start from the blocked-storage variant of [clinic-navigation.spec.ts](../../frontend/e2e/clinic-navigation.spec.ts#L123). Confirm the purchaser has no clinics. Open setup, fill the clinic details and select morning hours.
2. Let the first POST reach the real local API. Verify 201, capture the clinic ID and drop the response before the browser receives it.
3. Click retry. Simulate 401 on the retry and its single refreshed attempt. Verify all three sends used the same key. Sign in again as the same purchaser.
4. Confirm `/me` lists the committed clinic and two remaining slots. Verify review is visible and the selector hides fresh creation.
5. Open the clinic card and choose **Configurar nova clínica** in the dropdown. Verify the selector requires review again. Do **not** acknowledge.
6. Restore writes and navigate directly in the same tab to `/app/clinics/new` using `page.goto`. The original direct-link check kept storage blocked.
7. Expected review before a fresh form. Observed **Nome da clínica**. The fixture found one receipt. Stop here.

### MEDIUM-01 — Changed payload and reload

1. Reuse [submitConflict and the blocked-storage test](../../frontend/e2e/clinic-navigation.spec.ts#L180). The fixture first commits **Clínica Original** under the browser's key, then forwards **Clínica Alterada** under that key. Verify 201 and 409 respectively.
2. Confirm the conflict notice and review action. Reload the selector with writes still blocked. Verify the original clinic, warning and review action survive.
3. Open the original clinic and choose setup from its dropdown. Verify review remains required. Stop immediately before the existing test clicks acknowledgment.
4. Restore writes and use the same direct navigation as HIGH-01. Expected review. Observed a blank form with one matching input. Exactly one receipt existed.

### Reconstructing the temporary checks

Use [the existing fixture](../../frontend/e2e/fixtures.ts) and [local fixture actions](../../frontend/e2e/local.py). The standard helper always rejects application writes. For a transition test, replace that helper's behavior with the following conditional version **before login**. Do not install both wrappers. The test-only flag is outside the application key prefix and persists through navigation.

~~~ts
await page.addInitScript(() => {
  const write = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (!sessionStorage.getItem("quota-restored") &&
        this === sessionStorage && key.startsWith("gradeleve")) {
      throw new DOMException("Storage full", "QuotaExceededError");
    }
    write.call(this, key, value);
  };
});
~~~

After the last pre-acknowledgment selector check in each journey, substitute this ending. The setup input and review button are waited on together to avoid treating the loading screen as a pass.

~~~ts
await page.evaluate(() => sessionStorage.setItem("quota-restored", "1"));
await page.goto("/app/clinics/new");
const name = page.getByLabel("Nome da clínica");
await expect(review.or(name)).toBeVisible();
local.run("created-hours"); // Requires exactly one receipt for this account.
expect(await name.count(), "fresh setup before acknowledging after quota recovered").toBe(0);
await expect(review).toBeVisible();
~~~

The simulation changes the ability to write GradeLeve session keys. Reads, removals, cookies and Auth remain operational. It does not reproduce a specific browser's physical quota behavior. The independent checks used a full direct navigation, not a selector reload or a React remount.

## 6. Diagnosis and design choices for Fernando

Both journeys lose the information needed to distinguish an ordinary fresh visit from an unresolved one. The [verified setup check](../../frontend/lib/auth/workspace-access.tsx#L83) calls [checkLostCreation](../../frontend/lib/workspace/onboarding.ts#L87). With an empty draft and no marker, lines 93–96 successfully write and remove a probe, then return without requiring review. [syncConflictReview](../../frontend/lib/workspace/onboarding.ts#L120) can recover the conflict only on the initial matching selector entry. No other evidence reaches the wizard in the two failing cases.

**Audit question:** If these visits look identical to the application, which behavior should they share? An approach must either obtain independent evidence or choose a safe default for both. Retrying a failed marker write when storage recovers helps only if the previous document is still alive and observes that change.

| Possible direction | Benefit | Cost or open decision |
|---|---|---|
| **A. Require a deliberate start from the verified selector for a fresh additional clinic.** | Works even if no browser reminder survives. A narrow frontend change could cover both journeys. | Legitimate direct setup visits with existing clinics may require an extra step. Decide whether the dropdown should open the selector and what wording counts as explicit review. |
| **B. Record an account-scoped pending review in a durable service.** | Can recover across documents or devices if the service observes the intent and tracks acknowledgment. | Requires a lifecycle for successful delivery, unacknowledged commits, conflicts, expiry and simultaneous tabs. Changes the API or data design and needs separate approval. |
| **C. Retry persisting temporary reminders on verified navigation.** | Improves behavior when storage resumes before another client-side transition. | Insufficient alone. The last failing navigation can destroy the document before it has a chance to persist anything. |

### Suggested starting point for discussion

Consider **A** if an extra selector step for ambiguous additional-clinic visits is acceptable. Keep this a UX safeguard. The server continues to enforce all identity, membership and subscription checks.

1. Separate **resume a known operation** from **start a new one**. Resolve verified committed IDs and valid frozen requests before applying a fresh-start rule. Never replay a 409 intent.
2. If the intent is unresolved, show the current clinic list and require explicit review. If the reason is unknown, use neutral wording that avoids claiming a failure the app cannot prove.
3. Define the one deliberate action that permits a fresh start for this verified account. A same-document handoff could be consumed on setup entry. Decide how to preserve normal editing through focus changes and how to handle a navigation that starts a new document.
4. Keep the selector, dropdown and direct setup route consistent. Do not infer consent from an editable URL, a successful storage probe or the number of memberships. Preserve authorized links to existing clinics.
5. Separate user acknowledgment from draft maintenance. [saveDraft](../../frontend/lib/workspace/onboarding.ts#L218) currently calls `acknowledgeCreationReview` for every non-pending save. Audit these callers before changing acknowledgment semantics. This coupling is a design concern, not a separately reproduced defect.

### Decisions to record before implementation

- [ ] Should direct fresh setup for an account with existing clinics always pass through the selector when there is no reliable start action?
- [ ] Is **Configurar nova clínica** on a visible list sufficient for an ordinary start? When uncertainty is known, should **Já conferi minhas clínicas** remain a separate required click?
- [ ] What should happen after a reload between acknowledgment and opening the wizard? Is repeating review preferable to storing approval across documents?
- [ ] Should the zero-membership first-clinic path remain unchanged? How should the UI behave if the customer has lost access to the previously created clinic?
- [ ] Is the intended guarantee tab-local, account-wide or cross-device? The last two may require a separately approved durable design.

## 7. Verification and resume point

Once a direction is approved, commit regression tests for both transitions. Retain the existing continuously writable and continuously blocked cases. Verify the following independently.

- No fresh form or new POST before required review. After review, exactly one deliberate start works without a redirect loop. Existing receipts remain unchanged.
- Valid frozen replay retains the same key and body. A confirmed 422 permits correction. A committed ID recovers with GET only. A conflict never resends its rejected body.
- Logout, account change, Back, focus revalidation, reauthentication, dropdown navigation and direct entry preserve account boundaries. Recheck zero and exhausted allowance, ordinary first-time onboarding and legitimate additional creation.
- Run the new tests on desktop and mobile emulation. Include at least one direct navigation with storage restored immediately before the old document is discarded.

Relevant commands from the repository root, after following [isolated environment prerequisites](../prd/02-V.md#L63) and verifying the unlinked synthetic stack, are below. The existing commands alone do not recreate the two temporary tests until equivalent cases are added.

~~~sh
pnpm --dir frontend lint
pnpm --dir frontend exec eslint e2e playwright.config.ts
pnpm --dir frontend typecheck
pnpm --dir frontend test
.venv/bin/python -m frontend.tests.local_entry
pnpm --dir frontend exec playwright test
~~~

Use the placeholder production build and bundle checks in [02-V](../prd/02-V.md#L68). Restore closed signup and verify fixture cleanup. Follow [docs/cycle.md](../cycle.md#L114) for the Stage 3 commit and repeat Stage 4 independently afterward.

**Handoff.** The latest work is a review, with no application edits awaiting commit. Preserve unrelated local documentation. The next action is Fernando's design decision. This note does not change the approved PRDs or authorize implementation, remote operations, deployment, merge or Stage 5.

### Suggested next prompt after the owner audit

~~~text
Resume PRD-01_02 from the independent Stage 4 review of 439b405.
Read AGENTS.md, docs/cycle.md, active project memory and
docs/my_docs/PRD_01_02_conflict_unresolved.md.

My decision on fresh setup, acknowledgment and reload behavior is
[insert the chosen behavior and constraints].

Check my approach against both failed journeys, the working recovery
paths and the approved contracts. Identify any remaining ambiguity
or required contract changes. Present one bounded Stage 3 task with
the proposed state transitions and tests. Wait for my approval
before editing application code. Do not start Stage 5.
~~~
