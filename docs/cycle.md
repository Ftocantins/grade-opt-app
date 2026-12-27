# GradeLeve · Codex and Git cycle

v1.0 · 2026-12-27 · Run from the repository root. Fernando owns product decisions and merge approval.

## Start here

Paste this into Codex after saving the documents. It is the Stage 1 prompt for the foundation batch.

~~~text
Read docs/cycle.md and run Stage 1 only for PRD-01 and PRD-02 on PRD-01_02 from development. Report branch and base SHA, context, gaps and up to five decision questions. Stop for my answers before editing files or coding.
~~~

## Why separate prompts

| Approach | Benefit | Failure mode | Best use |
|---|---|---|---|
| One prompt for the entire branch | Fewer handoffs | Early assumptions can reach code before review. A long transcript obscures which revision passed verification. | Small, reversible tasks with settled scope |
| Independent prompts without written state | Short context | A new session may lose decisions, repeat work or test the wrong commit. | Isolated read-only checks |
| One playbook plus short stage prompts | Each stage has a bounded output, explicit stop and durable evidence | Requires keeping the handoff current | Recommended for GradeLeve |

Keep this file stable. Use one branch per batch and one task per implementation prompt. Continue the same conversation for the audit and answers. A fresh session is useful for independent review or after a large task. Reconstruct state from the checkout and saved evidence. Never treat chat history as proof of test success.

## Cycle map

~~~mermaid
flowchart TD
    A["Check development and working tree"] --> B["Create or resume PRD branch"]
    B --> C["Read sources and audit gaps"]
    C --> D{"Fernando resolves scope?"}
    D -->|Pending| E["Pause for answers"]
    E --> D
    D -->|Yes| F["Log decisions and plan tasks"]
    F --> G{"Fernando approves plan?"}
    G -->|Revise| F
    G -->|Yes| H["Implement one task"]
    H --> I{"Focused checks pass?"}
    I -->|No| H
    I -->|Yes| J["Commit and record evidence"]
    J --> K{"More tasks?"}
    K -->|Yes| H
    K -->|No| L["Review full diff and acceptance"]
    L --> M{"All checks pass?"}
    M -->|No| H
    M -->|Yes| N["Update docs and verify final commit"]
    N --> O{"Fernando approves exact commit?"}
    O -->|Changes| H
    O -->|Yes| P{"Base and candidate unchanged?"}
    P -->|No| L
    P -->|Yes| Q["Merge into development"]
    Q --> R["Smoke test and record integration"]
    R --> S["Prepare next batch"]
~~~

## Rules for every stage

- Read applicable AGENTS.md instructions, this stage, [index](prd/PRD_INDEX.md), the active section of [memory](prd/memory_prd.md), relevant [decisions](architecture/DECISIONS.md), [contracts](architecture/SHARED_CONTRACTS.md) and target PRD sections. Read relevant wireflow, architecture and actual code before deciding behavior. Find renamed sources in the repository. Identify missing evidence explicitly.
- Use later explicit owner decisions over earlier proposals. A prototype shows what exists. PRDs describe expected behavior. Git, migrations and tests establish implementation facts. If they conflict materially, pause the affected work and return to Stage 1's decision gate.
- Run git status --short --branch and git rev-parse HEAD at every handoff. After Stage 1, require the recorded batch branch until Stage 6. Inspect unexpected changes. Never reset, clean, stash, overwrite, change branches with unreviewed work or force push. Stage explicit owned paths and inspect the staged diff. No secrets, real patient data, shared database resets, remote migrations, deployment or external messages.
- Branch names use two-digit IDs in ascending order, e.g. PRD-01 or PRD-01_02. Default to local commits. Check repository rules for required PRs, checks and merge method. Remote publication is separate from local work. The stage prompts do not authorize pushes or deployment.
- End every stage with branch, base SHA, current SHA, changed paths, evidence, blockers and next prompt. On new sessions read the active handoff and git log before acting. An absent approval is pending. A blocked check is never a pass.

## Stage 1 · Branch, extract context and pause

**Input** — one or more PRDs and development. **Output** — a read-only audit after branch setup. Do not edit files in this stage.

1. Confirm repository root, applicable instructions, working tree, local and remote branch names, upstream and PRD file paths. If the only uncommitted files are newly saved governance documents, list them and stop for the one-time bootstrap below. Do not accidentally carry unrelated work onto the branch.
2. For a new branch switch to development. If it tracks a remote, fetch its configured remote and compare local and upstream. Fast-forward only when strictly behind. If ahead, divergent, remote state unavailable or branch ownership unclear, report the discrepancy and ask which base to use. A local-only repository can use confirmed local development. Record full base SHA.
3. Create the branch from that exact development commit. If the batch branch already exists locally or remotely, inspect its log, merge base, active handoff and whether it already merged. Resume only the matching open cycle. Never reset an existing branch. If uncertain, stop. On resume preserve the original base and report subsequent drift.
4. Read PRD goals, exclusions, mappings, interfaces, prerequisites, tasks and acceptance criteria. Locate corresponding files, tests, manifests, migrations and CI commands. Report a short evidence table with requirement, current path, gap, risk and proposed resolution. Include UI-only behaviors, requirements missing from UI and inconsistencies between PRDs.
5. Present at most five consequential questions with a recommendation, tradeoff and affected tasks. Do not ask settled questions. For 01/02 check four named app tables versus the 01-D1 count, selector ownership, actual SDK/configuration, schema overlap and draft defaults. If no decision is open, report that and still pause for scope confirmation. No coding or decision logging yet.

Typical new-branch commands after a clean local base has been checked and synchronized, shown for orientation only.

~~~bash
git switch development
git rev-parse HEAD
git switch -c PRD-01_02 development
git status --short --branch
~~~

**One-time bootstrap if the four docs are still uncommitted.** If on clean, synchronized development apart from these exact new or edited files, the following optional prompt authorizes including them on the feature branch. Verify that the PRDs and memory are already tracked. If other paths need inclusion, review them separately. No preliminary commit on development is necessary.

~~~text
Read docs/cycle.md. On development, verify that only docs/cycle.md, docs/prd/PRD_INDEX.md, docs/architecture/SHARED_CONTRACTS.md and docs/architecture/DECISIONS.md are pending and nothing is staged. Verify the three source PRD/memory files are tracked, the base is synchronized and PRD-01_02 is new. If any condition fails, stop and report. Otherwise create PRD-01_02 from this development HEAD carrying only those four files, verify the staged diff and commit only those docs on the new branch. Run Stage 1 for PRD-01 and PRD-02 on that branch. Stop after the audit for my answers. No implementation or push.
~~~

**Reusable Stage 1 prompt** — change only the target IDs and branch for later batches.

~~~text
Read docs/cycle.md and run Stage 1 only for PRD-01 and PRD-02 on PRD-01_02 from development. Report branch and base SHA, context, gaps and up to five decision questions. Stop for my answers before editing files or coding.
~~~

## Stage 2 · Record answers and plan

Use the same conversation or paste the answers into the prompt. An answer to one question does not implicitly approve every proposed default.

1. Map each answer to the audit row and affected clauses. Append only actual resolutions in DECISIONS.md, with rationale, owner, date and supersession links. Reconcile approved corrections in the owning PRDs, contracts and index together. If approval is incomplete, list unresolved items and pause.
2. Use the PRDs' existing task IDs. For each task specify dependencies, paths, acceptance checks, exact locally discovered commands, expected evidence, exclusions and rollback. Keep each task reviewable in one session. Split oversized tasks into suffixes like 01-D1a.
3. Record the base SHA, branch, approved decisions, task order and pending plan review in memory. Commit only the reviewed planning documents on the batch branch. Do not write implementation files. Present the plan for Fernando's approval.

Foundation order, subject to repository audit.

| Slice | Order | Exit evidence |
|---|---|---|
| 01 | 01-D1 → D2 → B1 → B2 → F1 → F2 → F3 → V | Restricted SQL reads, GET /me, auth flows and the minimal protected selector |
| 02 | 02-D1 → D2 → B1 → B2 → F1 → F2 → F3 → V | Atomic creation, replay, selector, wizard and empty dashboard |

Prefixes carry through each row. Mark 01-W and 02-W as intentionally inapplicable and verify no job dependency. Test the combined handoff again after 02. For later modules use Data → Backend → Worker when needed → Frontend → Verify.

~~~text
Run Stage 2 of docs/cycle.md for the current PRD branch. Use my explicit answers in this conversation. If unavailable or incomplete, stop with the missing decisions. Log resolutions, reconcile only approved documentation changes, prepare the bounded task plan with commands and acceptance coverage, and commit the planning docs only. Show me the plan and wait for my approval. No application changes.
~~~

## Stage 3 · Implement one approved task and repeat

Confirm the approved plan, scope, prerequisites and working tree. For the first task record plan approval in the handoff. Establish baseline behavior. Add or adjust focused tests, make the smallest coherent change, then run relevant checks. Use isolated local Supabase and synthetic data. Verify target environment before any migration. Never edit a migration already applied to a shared environment.

Inspect git diff --check, staged files and staged diff. Commit a passing task as e.g. PRD-01 01-D1: establish shared clinic schema. Include task ID and actual verification in the commit body. Keep a compact progress entry in memory or the branch commit log. If a test fails, diagnose and repair in scope. If blocked, leave work identifiable and report the exact failing command and evidence. Do not move to the next task automatically.

~~~text
I approve the current plan. Read docs/cycle.md and run Stage 3 for exactly the first unfinished, dependency-ready task in that plan. Confirm the branch and task ID, implement only its scope, run focused checks, inspect the staged diff and commit only passing task changes with evidence. Report the commit, results and next task, then stop. If a new product decision is needed, pause before making it.
~~~

For subsequent tasks use this shorter prompt.

~~~text
Resume the approved batch using docs/cycle.md, memory and git log. Run Stage 3 once for the next unfinished dependency-ready task. Verify and commit only that task, report evidence and stop. If no task remains, report readiness for Stage 4.
~~~

## Stage 4 · Independent verification

Use a fresh Codex session if helpful. Compare the complete branch against the recorded base and current development. Check the full diff, including generated files, migrations, policies, tests and UI. Build a matrix with PRD, checklist item, test path, command, outcome and evidence. Distinguish passed, failed, blocked and deliberately inapplicable. Run applicable project CI commands locally. Discover them from checked-in scripts and workflows. Do not invent package managers or claim unrun tests.

For 01/02 cover all nine plus twelve checklist items. Specifically exercise an empty /me, revoked access, pooled SQL reuse, one refresh attempt, logout across tabs, concurrent identical creates, changed payload, rollback and the lost-response path. Verify ten default intervals and one audit. Compare SDK configuration and permission checks to the contracts. Review migration rollback and deployment prerequisites separately.

~~~text
Read docs/cycle.md and run Stage 4 as an independent reviewer on the current branch. Use the full diff, target PRDs, decisions and shared contracts. Run applicable checks in an isolated environment. Map every acceptance item to evidence. Report findings by severity with file locations and distinguish failures, missing coverage and unavailable checks. Make no tracked edits, commits or merge. Stop with a verdict.
~~~

If findings require a fix, use this prompt, then repeat Stage 4.

~~~text
Return to Stage 3 of docs/cycle.md for the highest-priority confirmed review finding only. Reproduce it, add a regression test, repair the cause within the approved scope, verify and commit the fix. Report any remaining findings. Do not merge.
~~~

## Stage 5 · Documentation and candidate review

1. Update memory with scope, completed tasks and commit references, actual commands and outcomes, open risks, migrations and next batch. Update the index with versions and evidence. Record Verified only after required checks pass.
2. Compare contract definitions with code and tests. Update SHARED_CONTRACTS.md only for approved changes. Record “reviewed, unchanged” in memory when appropriate. Log new decisions, update affected PRDs and the relevant wireflow screen, diagram, integration row and change log. Preserve previous history.
3. Commit documentation on the batch branch. Re-run affected tests, documentation checks, git diff --check against the recorded base and the required final suite. Ensure working tree is clean. If the final check fails, withhold approval and correct any inaccurate status.
4. Fetch the configured development upstream where applicable. If the base advanced, reconcile on the PRD branch using the repository's permitted method, resolve conflicts with review and repeat Stages 4–5. Never silently rewrite history. Give Fernando both full SHAs, diff summary, risks, evidence and proposed merge method. Stop for explicit approval. Do not mark Merged yet.

~~~text
Run Stage 5 in docs/cycle.md on the verified branch. Reconcile memory, index, shared contracts, decisions, PRDs and wireflow with actual evidence. Commit only required documentation, verify the final candidate and base, then show me the exact branch SHA, development SHA, checks, diff summary, risks and proposed merge method. If any check is blocked or either ref drifts, explain the required re-review. Stop before merging or pushing.
~~~

## Stage 6 · Integrate and prepare the next batch

Use only after Fernando reviews the candidate. If starting a new session paste the two reviewed SHAs into the authorization. Never infer approval from a clean build.

1. Recheck branch, clean tree, local and tracked development state, candidate SHA, ancestry, required reviews and CI. Any unexpected change voids the old approval. If a hosted PR is mandatory, follow that path and respect branch protections. Report pending remote actions separately. Do not bypass them with a local merge.
2. For an approved local merge, use the repository method. If unrestricted, prefer a merge commit for the batch boundary. Example below assumes verified refs and authorization. Stop on errors or conflict. Never deploy or push implicitly.

~~~bash
git switch development
git merge --no-ff PRD-01_02 -m "Merge PRD-01_02 into development"
git merge-base --is-ancestor PRD-01_02 development
git status --short --branch
git rev-parse HEAD
~~~

3. Verify the integrated tree and run the approved smoke tests. For a hosted squash merge verify PR metadata and content rather than requiring ancestry. If smoke fails, stop the next cycle and report recovery options. Never automatically reset development. Keep the feature branch.
4. Return integration SHA, local versus remote status, smoke evidence and next batch. All implementation and completion docs were committed before merging. Record actual merge evidence in the next branch's first documentation update, or an authorized docs-only branch. Avoid a direct tracking commit on development. Do not start unspecced work.

~~~text
I authorize Stage 6 of docs/cycle.md for the exact candidate and development SHAs in the immediately preceding Stage 5 report only. If those SHAs or the approval are unavailable, refs changed, checks are incomplete or a hosted PR is required, stop and report. Otherwise merge locally into development using the approved method, verify integration and run the smoke tests. Report integration SHA, remote status and the next batch handoff. No push, deployment, branch deletion or next implementation.
~~~

## Next specification prompt

~~~text
Read docs/cycle.md, docs/prd/PRD_INDEX.md, memory, decisions, shared contracts and relevant wireflow and architecture sections. Prepare the gap audit for PRD-03 and PRD-04. Preserve the established approval policy and membership boundaries. Identify missing UI, missing contracts and up to five decisions. Stop for my answers before drafting specifications or coding.
~~~

## Handoff format

~~~text
Batch / branch / base SHA / current SHA / date
Approved scope and decision IDs
Completed task IDs and commits
Checks run and results, including skipped or blocked checks
Changed contracts or migrations and rollback implications
Outstanding risks and decisions
Next task or stage, approval needed, exact resume prompt
~~~
