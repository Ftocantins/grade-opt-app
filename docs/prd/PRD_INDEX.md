# GradeLeve · PRD index

Governance v1.1 · 2026-12-31 · Owner Fernando Tocantins

**Active implementation cycle** — 01/02 Stage 5 on PRD-01_02, awaiting merge approval. Fernando approved the [plan](memory_prd.md#stage-2-plan) on 2026-12-28. Next specification batch remains 03 and 04.

[Memory](memory_prd.md) · [Shared contracts](../architecture/SHARED_CONTRACTS.md) · [Decisions](../architecture/DECISIONS.md) · [Cycle](../cycle.md)

## Register

Dependencies are the minimum recorded in memory. A batch groups work for review. Its order does not grant permissions or authorize implementation of downstream features. A dash means no version or evidence recorded. Links are reserved for existing specifications.

| Batch | PRD | Scope | Requires | Spec | Delivery | Evidence |
|---|---|---|---|---|---|---|
| 1 | [01](PRD-01.md) | Purchase-gated registration and protected entry | Supabase Auth | 2.1 | Verified | [Local review](02-V.md#independent-review) |
| 1 | [02](PRD-02.md) | Capacity-checked onboarding, weekly grid and first Gestor | 01 | 2.1 | Verified | [Local review](02-V.md#independent-review) |
| 2 | 03 | Invitation eligibility, automatic Gerente linking, permissions and operational access checks | 02 | — | Planned | — |
| 2 | 04 | Specialties, subscription-wide professional limits, availability, hours and operational checks | 02, 03 | — | Planned | — |
| 3 | 05 | Patients, demand and care links | 04 | — | Planned | — |
| 3 | 06 | Dated weekly schedule and manual changes | 05 | — | Planned | — |
| 4 | 07 | Admission and optimization worker | 06 | — | Planned | — |
| 4 | 08 | Proposal review and publication | 07 | — | Planned | — |
| 5 | 09 | Dashboard and pending issues | 06 | — | Planned | — |
| 5 | 10 | Import, staging and support | 05 | — | Planned | — |
| 6 | 11 | Global search and assistant | 05 | — | Planned | — |
| 6 | 12 | Internal notifications | 03 | — | Planned | — |
| 6 | 13 | Patient and guardian portal, requests | 06, 12 | — | Planned | — |
| 7 | 14 | Live purchase verification, Stripe lifecycle and restricted exports | 02, 03, 06 | — | Planned | — |
| 7 | 15 | Audit UI, clinic deletion and recovery | 06, 14 | — | Planned | — |

## Dependency map

~~~mermaid
flowchart TD
    A["01 Auth"] --> B["02 Clinics"]
    B --> C["03 Permissions"]
    B --> D["04 Professionals"]
    C --> D
    D --> E["05 Patients"]
    E --> F["06 Schedule"]
    F --> G["07 Optimizer"]
    G --> H["08 Publication"]
    F --> I["09 Dashboard"]
    E --> J["10 Import"]
    E --> K["11 Assistant"]
    C --> L["12 Notices"]
    F --> M["13 Portal"]
    L --> M
    B --> N["14 Billing"]
    C --> N
    F --> N
    F --> O["15 Recovery"]
    N --> O
~~~

**Cross-cutting rules.** Include authorization and audit from the first applicable write. Check PRD-03 before enabling delegated operations in 04–08. The notification UI in 12 does not defer required publication events. PRD-15 does not defer event capture. Split batch 6 into PRD-11 and PRD-12_13 if separate reviews are easier. Otherwise use PRD-11_12_13.

## Lifecycle dependencies

Approved future work under [D44–D48](../architecture/DECISIONS.md). The graph shows delivery prerequisites. Live billing remains a production prerequisite for 01/02 even though local verification used synthetic purchases.

| PRDs | Responsibility and dependency |
|---|---|
| 03 → 04 | Centralize operational checks in 03 before delegated writes. Gate invitations and permissions, preserve links and block restricted Gerentes with notice. Reuse in 04 before staff writes and enforce subscription-wide actual professional limits. |
| 05 → 06 | Identify patient retention and export fields, then dated schedule and attendance data. Combine with 04 for scoped CSVs. |
| 07 → 08 → 09 | Supply solver outcomes and publication evidence for renewal metrics. Dashboard work can begin with 06. Add only supported measures and connect the restricted Gestor renewal action to 14. |
| 10–13 | Apply restrictions to imports, search, assistant and portal access. Coordinate notices in 12 without delaying the immediate restriction screen in 03. |
| 14 → 15 | Reconcile live purchases, grace, suspension, downgrade selection, automatic reactivation and restricted exports in 14. Coordinate slot release, deletion, recovery, audit and retention automation in 15 after legal validation. |

## Maintenance

- Spec version tracks requirements independently from Git commits. Use draft until Fernando approves scope. For a clarification bump minor, for a breaking contract change bump major and document migration impact. Keep header and register aligned. This is a proposed version convention.
- Delivery moves from Planned or Unverified to In progress, then Verified, then Merged. Use Blocked with a reason when progress depends on an unresolved decision or failing check. Verified requires traceable acceptance results on the branch. Merged requires evidence on development. Deployment is separate.
- Record branch, implementation commit, relevant test report or memory section and review evidence. Record integration evidence after merge in the next branch's first documentation commit, or a dedicated docs branch. Never predict a merge SHA.
- Preserve earlier entries in memory. Record superseding decisions in the decision log. Keep one concise active handoff below. Avoid copying task histories into the register.

## Active handoff

Local acceptance passed 28/28 on `PRD-01_02` at `2a3dda0` against `6091e43e50ff206b5067fbe5124ffd0a26ef1dc1`. See [active memory](memory_prd.md#active-handoff) for deployment limits and integration gates. No merge or next batch authorized.
