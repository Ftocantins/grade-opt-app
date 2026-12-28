# GradeLeve · PRD index

Governance v1.0 · 2026-12-27 · Owner Fernando Tocantins

**Active implementation cycle** — 01/02 Stage 3 on PRD-01_02. Fernando approved the [plan](memory_prd.md#stage-2-plan) on 2026-12-28. Next specification batch remains 03 and 04.

[Memory](memory_prd.md) · [Shared contracts](../architecture/SHARED_CONTRACTS.md) · [Decisions](../architecture/DECISIONS.md) · [Cycle](../cycle.md)

## Register

Dependencies are the minimum recorded in memory. A batch groups work for review. Its order does not grant permissions or authorize implementation of downstream features. A dash means no version or evidence recorded. Links are reserved for existing specifications.

| Batch | PRD | Scope | Requires | Spec | Delivery | Evidence |
|---|---|---|---|---|---|---|
| 1 | [01](PRD-01.md) | Purchase-gated registration and protected entry | Supabase Auth | 2.0 draft | In progress | [01-D1a](memory_prd.md#stage-3-handoff--2026-12-28) |
| 1 | [02](PRD-02.md) | Capacity-checked onboarding, weekly grid and first Gestor | 01 | 2.0 draft | Unverified | [Stage 2](memory_prd.md#stage-2-plan) |
| 2 | 03 | Invitation eligibility, automatic Gerente linking, users and permissions | 02 | — | Planned | — |
| 2 | 04 | Specialties, subscription-wide professional limits, availability and hours | 02 | — | Planned | — |
| 3 | 05 | Patients, demand and care links | 04 | — | Planned | — |
| 3 | 06 | Dated weekly schedule and manual changes | 05 | — | Planned | — |
| 4 | 07 | Admission and optimization worker | 06 | — | Planned | — |
| 4 | 08 | Proposal review and publication | 07 | — | Planned | — |
| 5 | 09 | Dashboard and pending issues | 06 | — | Planned | — |
| 5 | 10 | Import, staging and support | 05 | — | Planned | — |
| 6 | 11 | Global search and assistant | 05 | — | Planned | — |
| 6 | 12 | Internal notifications | 03 | — | Planned | — |
| 6 | 13 | Patient and guardian portal, requests | 06, 12 | — | Planned | — |
| 7 | 14 | Live purchase verification, Stripe subscriptions and lifecycle | 02 | — | Planned | — |
| 7 | 15 | Audit UI, deletion and recovery | 06 | — | Planned | — |

## Dependency map

~~~mermaid
flowchart TD
    A["01 Auth"] --> B["02 Clinics"]
    B --> C["03 Permissions"]
    B --> D["04 Professionals"]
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
    F --> O["15 Recovery"]
~~~

**Cross-cutting rules.** Include authorization and audit from the first applicable write. Check PRD-03 before enabling delegated operations in 04–08. The notification UI in 12 does not defer required publication events. PRD-15 does not defer event capture. Split batch 6 into PRD-11 and PRD-12_13 if separate reviews are easier. Otherwise use PRD-11_12_13.

## Maintenance

- Spec version tracks requirements independently from Git commits. Use draft until Fernando approves scope. For a clarification bump minor, for a breaking contract change bump major and document migration impact. Keep header and register aligned. This is a proposed version convention.
- Delivery moves from Planned or Unverified to In progress, then Verified, then Merged. Use Blocked with a reason when progress depends on an unresolved decision or failing check. Verified requires traceable acceptance results on the branch. Merged requires evidence on development. Deployment is separate.
- Record branch, implementation commit, relevant test report or memory section and review evidence. Record integration evidence after merge in the next branch's first documentation commit, or a dedicated docs branch. Never predict a merge SHA.
- Preserve earlier entries in memory. Record superseding decisions in the decision log. Keep one concise active handoff below. Avoid copying task histories into the register.

## Active handoff

Stage 2 baseline at `6091e43e50ff206b5067fbe5124ffd0a26ef1dc1` on `PRD-01_02`. 01-D1a local baseline passed on 2026-12-28. Feature acceptance remains pending. 01/02 use local synthetic purchases only. PRD-14 is a production registration prerequisite, outside the local implementation dependency graph. PRD-03 adds invitation acceptance. PRD-04 measures actual professionals. No later batch is authorized by this plan.
