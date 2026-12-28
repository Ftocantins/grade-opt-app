You identified a genuine gap in my previous workflow. I included a prompt to **audit future PRDs**, but omitted the explicit step instructing Codex to **write those PRDs after receiving your answers**.

I also presented the PRD-03 and PRD-04 implementation prompt prematurely.

## 1. Should you paste the first prompt and then the second one?

**No. You should execute one prompt at a time and wait for its result.** Your next prompt depends on what Codex returns and which decisions you approve.

There are two distinct workflows that need to coexist.

| Workflow | Purpose | When to use |
|---|---|---|
| **Specification** | Create and approve PRDs | When the target PRDs do not exist |
| **Implementation** | Implement, verify and merge features | When the target PRDs already exist |

Your current situation is:

| PRD | Specification | Implementation |
|---|---|---|
| PRD-01 | ✅ Drafted | Pending |
| PRD-02 | ✅ Drafted | Pending |
| PRD-03 | ❌ Missing | Pending |
| PRD-04 | ❌ Missing | Pending |
| PRD-05–15 | ❌ Missing | Pending |

Therefore, you can begin the implementation audit for PRD-01 and PRD-02 immediately.

## 2. The corrected development cycle

I have introduced two additional specification stages, called **Specification A** and **Specification B**, preceding the existing six implementation stages whenever PRDs are missing.

```mermaid
flowchart TD
    A["Select next PRD batch"] --> B{"Do the PRDs exist?"}

    B -->|No| C["Specification A · Gap audit"]
    C --> D["Fernando answers questions"]
    D --> E["Specification B · Write PRDs"]
    E --> F{"Fernando approves?"}
    F -->|Revise| E
    F -->|Yes| G["Stage 1 · Implementation audit"]

    B -->|Yes| G

    G --> H["Fernando resolves open decisions"]
    H --> I["Stage 2 · Implementation plan"]
    I --> J["Fernando approves plan"]
    J --> K["Stage 3 · Implement tasks"]
    K --> L["Stage 4 · Verification"]
    L --> M["Stage 5 · Documentation"]
    M --> N["Fernando approves merge"]
    N --> O["Stage 6 · Merge into development"]
    O --> A

    style C fill:#dbeafe,stroke:#2563eb
    style E fill:#dbeafe,stroke:#2563eb
    style G fill:#bbf7d0,stroke:#15803d
    style D fill:#fef3c7,stroke:#d97706
    style F fill:#fef3c7,stroke:#d97706
    style H fill:#fef3c7,stroke:#d97706
    style J fill:#fef3c7,stroke:#d97706
    style N fill:#fef3c7,stroke:#d97706
```

The blue stages are the missing specification workflow. The yellow stages are your human review checkpoints.

**You are currently at Stage 1 of PRD-01 and PRD-02.**

---

## 3. Your AGENTS.md

I prepared a project-specific file incorporating your architectural decisions, development preferences and the corrected specification workflow.

**[Download AGENTS.md](sandbox:/mnt/data/GradeLeve/AGENTS.md)**

Place it at the **root of your repository**, alongside the `frontend`, `backend` and `docs` directories.

```text
GradeLeve/
├── AGENTS.md
├── frontend/
├── backend/
├── docs/
│   ├── cycle.md
│   ├── architecture/
│   │   ├── DECISIONS.md
│   │   └── SHARED_CONTRACTS.md
│   ├── product/
│   │   └── WIREFLOW.md
│   └── prd/
│       ├── PRD_INDEX.md
│       ├── memory_prd.md
│       ├── PRD-01.md
│       └── PRD-02.md
└── ...
```

### What the file instructs Codex to do

| Category | Instructions |
|---|---|
| Development philosophy | Lean implementation, modular changes and individual auditability |
| Context management | Read relevant governance documents and inspect actual repository state |
| PRD creation | Audit missing specifications, ask questions, wait for answers and generate complete PRDs |
| Implementation | Complete one bounded task at a time |
| Architecture | Preserve your Vercel, Supabase, Railway, FastAPI and CP-SAT decisions |
| Security | Enforce authorization, tenant isolation, RLS and sensitive-data protection |
| Git | Respect your `development` and `PRD-01_02` branching convention |
| Testing | Verify actual behavior and distinguish passed, failed and unavailable tests |
| Documentation | Maintain decision logs, shared contracts, index and project memory |
| Human oversight | Pause for consequential decisions, plan approval and merge authorization |
| Communication | Provide concise evidence and one next prompt at each handoff |

I deliberately kept this document focused on persistent instructions. Your detailed API contracts and feature specifications remain in their respective documents.

The new file also accommodates the existing cycle.md without requiring you to replace it immediately. I have not modified the previously delivered cycle document.

---

## 4. Exactly what you should do now

### Step 1 — Save 

Place the downloaded file in your repository root.

### Step 2 — Open Codex and paste this prompt

This replaces the previous initial bootstrap prompt.

```text
Read AGENTS.md and docs/cycle.md.

We are starting the implementation cycle for PRD-01
and PRD-02.

Base branch: development
Target branch: PRD-01_02

Follow the one-time bootstrap instructions in AGENTS.md,
including the four governance documents and the new
root AGENTS.md file.

If these files are already committed, skip the
bootstrap commit.

Inspect the actual repository and execute Stage 1
of the implementation workflow only.

Read the existing PRDs, architecture, wireflow,
shared contracts, decisions and project memory.

Perform the implementation gap audit.

Identify existing reusable code, missing functionality,
contract inconsistencies, migration conflicts and
decisions requiring my input.

Present your findings with file references and
up to five clarifying questions.

Do not regenerate PRD-01 or PRD-02.

Stop after the audit and wait for my answers.
Do not implement application code.
```

### Step 3 — Answer Codex's questions

After Codex presents its findings, answer them in the same conversation.

### Step 4 — Request the implementation plan

```text
Use my answers to the implementation audit.

Follow AGENTS.md and execute Stage 2 of docs/cycle.md.

Record my decisions, reconcile the documentation
and prepare the bounded implementation plan for
PRD-01 and PRD-02.

Stop for my approval before implementing anything.
```

### Step 5 — Approve the plan and begin coding

Once you have reviewed the plan:

```text
I approve the implementation plan.

Follow AGENTS.md and execute Stage 3 of docs/cycle.md.

Complete exactly one dependency-ready task,
verify it, review the changes and commit the
verified work.

Report the results and provide the next prompt.
```

From this point onward, Codex should provide you with the appropriate next prompt after each completed task.

---

## 5. When do we create PRD-03 and PRD-04?

Once PRD-01 and PRD-02 have been implemented, verified and merged into `development`, you can initiate the next specification batch.

### Specification A — Audit

```text
Read AGENTS.md and execute Specification A
for PRD-03 and PRD-04.

These PRDs have not been created yet.

Review the existing implementation, architecture,
wireflow, shared contracts, decisions and memory.

Perform the gap and mismatch audit for:

PRD-03 — Users, invitations and permissions.
PRD-04 — Professionals, specialties and availability.

Ask me up to five decision questions.

Stop before creating the PRDs or implementing code.
```

### Specification B — Create the PRDs

After answering the questions:

```text
Use my answers to Specification A.

Follow AGENTS.md and execute Specification B.

Create the PRD-03_04 branch from development
or resume it if it already exists.

Generate:
- docs/prd/PRD-03.md
- docs/prd/PRD-04.md

Follow the established six-section Micro-PRD format.

Perform a cross-PRD consistency review and update
the governance documents and project memory.

Stop for my review before implementing code.
```

Only after reviewing these new specifications should you proceed to Stage 1 of their implementation cycle.

---

**My recommendation:** Keep  as the persistent entry point for Codex,  as the operational development manual, and the individual PRDs as the feature specifications. This separation will allow your project to grow without requiring increasingly long prompts or dependence on previous conversations.