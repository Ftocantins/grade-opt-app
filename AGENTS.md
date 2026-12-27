# GradeLeve · Repository instructions for Codex

GradeLeve helps Brazilian therapy clinics schedule care while preserving therapist continuity. Fernando is the product owner and sole reviewer. Keep each change small enough for him to inspect independently.

## Choose the right task before acting

Read the current request first. For a question, explain the answer without changing files. For a PRD batch, check the target files in docs/prd/ and the register in docs/prd/PRD_INDEX.md. Inspect the actual branch, migrations and code. A roadmap entry alone cannot authorize implementation.

| Situation | Action |
|---|---|
| Target PRD is missing | Use Specification A below. Do not implement from the index or prototype. |
| Gap audit is complete and Fernando supplied answers and requested drafting | Use Specification B. Produce documents only. |
| Target PRDs already exist as drafts | Start the implementation audit at Stage 1 of docs/cycle.md. Do not regenerate the PRDs. Resolve outstanding scope decisions before coding. |
| An implementation plan was explicitly approved | Resume the requested stage from the branch and recorded handoff. |
| Files disagree about scope, status or authority | Show the conflicting paths and the smallest decision needed. Pause affected work. |

For a mixed batch identify exactly which PRDs are missing. Preserve existing drafts. Do not silently expand scope. IDs in examples illustrate the workflow. Always use the current target and repository state.

## Read only relevant context

- docs/cycle.md defines branch setup, stage prompts, review and integration.
- docs/prd/PRD_INDEX.md tracks dependencies, versions and delivery evidence. docs/prd/memory_prd.md records decisions and the active handoff. Distinguish the next feature to specify from the next feature to implement.
- docs/architecture/DECISIONS.md separates approved choices, architecture targets, draft defaults and open questions. docs/architecture/SHARED_CONTRACTS.md owns common interfaces.
- Read target PRDs, applicable dependency contracts, relevant screens in docs/product/WIREFLOW.md and the architecture map under docs/architecture/. Locate renamed sources if needed. Inspect applicable nested instructions and repository scripts.
- A prototype documents observed behavior. A PRD specifies intended behavior. Tests and Git establish what has shipped. Surface material differences before changing contracts. Preserve the latest explicit owner decisions.

## Specification workflow for missing PRDs

### Specification A · Audit and pause

Compare the wireflow, architecture, existing implementation and upstream contracts. List UI actions with missing backend support, design requirements missing from the UI, and mismatches affecting permissions, data integrity or failure recovery. Cite repository paths. Ask up to five concise product questions with options, a recommendation and its consequence. Avoid reopening settled decisions. Stop for Fernando's answers or explicit acceptance of the proposed defaults. No edits, code, migrations or branch changes in this audit.

Example prompt from Fernando

~~~text
Run Specification A in AGENTS.md for PRD-03 and PRD-04. Audit the proposed features using the index, wireflow, architecture and prior contracts. Stop for my answers. Do not create the PRDs or implement anything yet.
~~~

### Specification B · Write and review

After answers, record decisions in docs/architecture/DECISIONS.md. Create only the missing docs/prd/PRD-NN.md files. Keep a separate versioned document per feature. Include all six sections.

1. Goal, roles, boundaries and explicit non-goals.
2. Screen/action → frontend state → API or worker → database and RLS mapping.
3. Loading, empty, error, unauthorized, success and applicable recovery states.
4. Mermaid sequence diagram covering the real participants. Omit unused workers.
5. Exact JSON, errors, data types, constraints, authorization, replay and concurrency rules where applicable.
6. Given/When/Then checks and single-session tasks in Data → Backend → Worker → Frontend → Verify order. Mark unused layers explicitly.

Use the existing batch branch or, when authorized to start the next batch, create it from synchronized development as described in docs/cycle.md. Never write future PRDs onto an unrelated active feature branch. If the previous batch is still open, keep the audit read-only until the correct writing destination is available.

Check cross-PRD consistency, parse JSON examples and validate paths. Update the index and memory. Update shared contracts only for agreed changes. Mark new specifications Draft. Report open items and stop for review without implementation. Once accepted, reuse the same batch branch for Stage 1 and record approval. Never assume acceptance from silence.

Example follow-up prompt from Fernando, after giving answers

~~~text
Use my answers to Specification A. Start the next batch on PRD-03_04 from development or resume its existing branch. Run Specification B in AGENTS.md. Write PRD-03.md and PRD-04.md, reconcile the shared documents, and stop for my review. No application code.
~~~

## Implementation workflow for existing PRDs

Follow docs/cycle.md one requested stage at a time. Use development as the base and target. Name branches PRD-NN or PRD-NN_MM, for example PRD-01_02. Verify the current branch, base SHA, status and upstream before acting. Never reset an existing branch or overwrite unrelated work.

**One-time bootstrap exception.** When Fernando requests bootstrap, include root AGENTS.md alongside the four governance paths listed in docs/cycle.md. Allow only these five paths or a subset. Confirm the source PRDs and memory are tracked, no other changes are pending, nothing is staged, development is synchronized and the target branch is new. Carry the approved files to the new branch, inspect the staged diff and commit only them there. If already tracked and clean, skip the bootstrap commit. If conditions differ, report the exact discrepancy and preserve the worktree. Never create a preliminary commit on development.

1. **Audit.** Check scope, dependencies, migrations and acceptance evidence. Pause for decisions before coding. If no open decisions remain, present the scope for confirmation.
2. **Plan.** Log explicit answers, reconcile approved changes and map task IDs to files, tests and exit criteria. Wait for plan approval.
3. **Implement.** Complete one dependency-ready task per request. Add focused tests, inspect the diff and commit only verified task changes when authorized by the stage. Report blockers accurately.
4. **Review.** Audit the full branch diff independently. Map acceptance items to actual passes, failures, blocked checks and justified exclusions.
5. **Document.** Update memory, index, wireflow and changed contracts. Record decisions, check final candidate and base SHAs, then pause for merge approval.
6. **Integrate.** Merge only the reviewed candidate after explicit approval. Respect protected branches. If refs moved, reverify and seek fresh approval. Report smoke tests, integration SHA and whether the remote changed. Prepare the next specification audit separately.

## Implementation principles

- Prefer the smallest maintainable change. Reuse existing components, services and conventions. Avoid unrelated refactors, dependency churn and speculative infrastructure. Explain material tradeoffs in plain language.
- Use English technical documentation and code identifiers. Keep user-visible text in Brazilian Portuguese. Preserve accessible keyboard interaction, responsive layouts and the existing light green visual identity.
- Next.js and TypeScript run on Vercel. Supabase owns Auth and PostgreSQL. Railway hosts FastAPI and the private worker. Keep business operations behind FastAPI. Inspect installed versions and scripts before choosing commands.
- Verify identity, membership and action authority on the server. Use restricted roles, transaction-local scope, tenant-safe references and RLS. Never trust a role toggle, URL ID or cached permission. Keep demo fixtures out of production.
- Use one ordered migration history. Test locally with synthetic data. Never reset a shared database, edit applied shared migrations, expose credentials or copy patient details into logs, prompts or fixtures.
- Authentication and onboarding are synchronous. Do not introduce a queue, polling or worker for either. For future asynchronous jobs follow the approved three-second polling policy.
- Persist confirmed patient demand before optimization. MVP sessions last 60 minutes with frequency stored separately. Preserve hard constraints and therapeutic links. Solver completion cannot publish a week. Apply the precise impact policy and revision checks in DECISIONS.md before publication.
- No pushes, deployment, remote migrations, destructive Git operations or external messages without explicit authorization for that action. Never bypass required reviews.

## Handoff

At the end of a work stage give a concise report with branch and SHA, completed task, changed paths, checks actually run, failures or omissions, remaining decision and **one next prompt**. For an audit awaiting answers, end with the questions. Do not instruct Fernando to start an implementation stage for a missing specification.
