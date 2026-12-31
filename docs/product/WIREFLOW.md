# GradeLeve wireflow

## 1. High-Level App Architecture & Navigation Flow

### Verified entry and onboarding

PRD-01/02 v2.1 · Local candidate `2a3dda0` · [Acceptance evidence](../prd/02-V.md). This journey supersedes the prototype entry, selector, shell, dropdown and dashboard maps below. Other prototype screens remain design references.

```mermaid
flowchart TD
  Login["/login"] --> Auth["Supabase Auth"]
  Signup["Eligible local signup or recovery"] --> Confirm["Email and deliberate confirmation"]
  Confirm --> Auth
  Auth --> Check["Protected GET /me"]
  URL["Direct /app route"] --> Check
  Check -->|Persistent 401| Login
  Check -->|Outage| Retry["Manual retry"] --> Check
  Check -->|Verified /app| Choose{"Sole or valid preferred clinic?"}
  Choose -->|Yes| Home["Gestor Dashboard or Gerente Agenda"]
  Choose -->|No| List["/app/clinics"]
  Check -->|Authorized existing link| Shell["Permitted section"]
  Check -->|Explicit list| List
  Home -->|Dropdown setup| List
  Check -->|Setup| Gate{"Recovery or fresh setup?"}
  Gate -->|Committed| Get["GET only and check current membership"]
  Get -->|Active| Home
  Gate -->|Valid pending| Replay["Retry unchanged key and body"]
  Gate -->|Known loss or conflict| Review["Review list and acknowledge"] --> List
  Gate -->|Additional without permission| List
  List -->|Eligible deliberate start| Wizard["Identity then weekly hours"]
  Gate -->|Eligible first or initiated visit| Wizard
  Wizard --> Create["POST /clinics"]
  Replay --> Create
  Create -->|201 or 200| Get
  Create -->|409| Review
  Create -->|422| Wizard
```

| Screen and action | Verified behavior | Source under `frontend/` |
|---|---|---|
| Login, signup, resend | Confirm email before entry. Production registration is closed. | `app/(auth)/entry-form.tsx` |
| Forgot password and confirmation | Generic feedback, deliberate verification, reset then local logout. Lost recovery state requires another link. | `app/auth/confirm/page.tsx`, `app/(auth)/reset-password/page.tsx` |
| Protected workspace | Hide content during verification. Check again on focus and switch. Deny revoked links, retry outages, clear state across tabs on logout. | `lib/auth/workspace-access.tsx` |
| Selector | Show name, role, Abrir clínica and Agenda for each active link. Offer fresh creation only with capacity. Known loss or conflict requires “Já conferi minhas clínicas” before starting. | `app/(workspace)/app/clinics/page.tsx` |
| Clinic dropdown | Preserve permitted sections on switch. “Configurar nova clínica” returns to the list. No role simulation. | `components/workspace/app-shell.tsx` |
| Setup entry | With active links require a selector start for each fresh visit. Reload returns to the list before restoring edits. Unknown history gets a neutral list. Preserve first setup and valid recovery. | `app/(workspace)/app/clinics/new/page.tsx` |
| Setup form | Name, address, emails, optional 0–200 professional estimate and searchable zone. Start with an empty Monday–Sunday hourly grid from 07:00 to 20:00 including lunch. Drag, tap or use keyboard. Manhã 08:00–12:00 and Tarde 13:00–18:00 apply to selected days. | `components/workspace/onboarding-wizard.tsx` |
| Completion | Verify current role. Gestor sees the real clinic name and empty dashboard. Gerente opens the schedule shell. No seeded operational content. | `lib/workspace/routing.ts`, `components/workspace/app-shell.tsx` |

### Restricted clinics · Approved future journey

[D44–D48](../architecture/DECISIONS.md) apply in later PRDs. This screen is absent from the verified build.

| Situation | Intended experience |
|---|---|
| Commercial restriction | Preserve login and unaffected clinics. Show affected Gerentes a restriction notice. Give the Gestor a clinic selector and read-only dashboard. |
| Renewal | Lead with “Reativar assinatura” and accurate, dated clinic aggregates. Show only measured outcomes or labeled estimates. Verified renewal restores eligible clinics and current access within 365 days. |
| Download or start over | Keep “Baixar dados em CSV” accessible. Separate “Excluir clínica” from renewal. Show affected clinics, linked records, loss of access, immediate slot release and conditional 30-day recovery before reauthentication and confirmation. |
| Downgrade or independent hold | Let the customer choose operational clinics within capacity. Keep excess clinics restricted. Show hold-specific instructions where payment alone cannot restore access. |

### Historical prototype navigation

Source review at `e5e7363` · 23 Next.js App Router pages · 5 native dialogs. **No frontend business action calls an API, database or worker.** The public site links directly into a synthetic workspace through the login preview. Anyone can also enter a workspace URL directly.

In the diagram, **C** expands to `/app/[clinicId]`. The clinic layout wraps its child routes. There is no page at C alone. Edges from the shell indicate available destinations. Only the entry page uses `router.replace`.

```mermaid
flowchart TD
  Public["Public header and footer"]
  Home["/"]
  Public --> Menu["Mobile menu dialog"]
  Public & Menu --> Home & Calc["/calculator"] & Price["/pricing"] & FAQ["/faq"] & Login["/login"]
  Public --> Signup["/sign-up"]
  Home --> Calc & Price & FAQ
  Price --> FAQ & Calc
  FAQ --> Calc
  Login <--> Signup
  Login -->|Explore prototype| Entry["/app"]
  Direct["Direct URL, no session gate"] --> Entry & Clinics["/app/clinics"] & New["/app/clinics/new"] & Gate{"Hydrated clinic exists?"}
  Entry -->|After hydration| Active{"Active clinic ID?"}
  Active -->|No| Clinics
  Clinics --> New
  Active -->|Yes| Role{"Simulated role"}
  Clinics -->|Open| Role
  Role -->|Gestor| Dash["C/dashboard"]
  Role -->|Gerente| Grid["C/schedule"]
  Clinics -->|Agenda| Grid
  New -->|Create| Dash
  Gate -->|No, recovery link| Clinics
  Gate -->|Yes| Shell["Shared clinic shell"]
  Shell --> Drawer["Mobile navigation dialog"]
  Shell --> Switch["Clinic menu"]
  Switch --> Clinics & New
  Switch -->|Same top section| Gate
  Shell & Drawer --> Dash & Grid & P["C/patients"] & R["C/professionals"] & Opt["C/optimization"] & Imp["C/import"] & Set["C/settings"]
  Shell --> Search["Global search dialog"] & AI["Assistant panel"]
  Search --> Clinics & Dash & Grid & PN["C/patients/new"] & Opt & Imp & Users["C/settings/users"] & Trash["C/settings/trash"]
  AI --> Dash & Grid
  Dash --> PN & Imp & R & P & Grid
  Shell & Drawer & P & Opt --> PN
  Search & P --> PD["C/patients/[id]"]
  R --> RN["C/professionals/new"] --> RD["C/professionals/[id]"]
  Search & R --> RD
  P & R & PD & RD --> Grid
  Dash -->|Pending admission| PD
  PD & RD -->|Missing record| Trash
  PN -->|Shortfall| Alt["Alternatives dialog"]
  Alt -->|Record pending| Opt
  PN -->|Manual save or full proposal| Grid
  Alt -->|Partial proposal| Grid
  Opt --> Grid
  Grid --> Panel["Summary, manual allocation, edit or review"]
  Panel -->|Change or decide| Grid
  Imp --> Support["Support dialog"] --> Imp
  Set <--> Users & Audit["C/settings/audit"] & Trash
```

**Reading the maps.** Paths are repository-relative. Brackets in URLs denote dynamic segments. A bare section name in a destination stays in the current clinic. Brackets in sketches identify controls or grouped fields. English descriptions accompany Portuguese labels. Shared controls apply to each child screen and are listed once. Repeated controls with identical behavior share a row.

- **Nav** means a route or fragment change. **UI** means component state or native browser behavior. **Store** means a browser-local workspace mutation. **Mock** means simulated logic or synthetic data. **Disabled** means no usable action.
- `frontend/app/layout.tsx` supplies the root and skip link. `frontend/app/globals.css` styles the responsive layouts and dialogs. `frontend/components/brand/gradeleve-logo.tsx` and `frontend/components/ui/button.tsx` supply shared visuals and button/link primitives.
- `frontend/app/(workspace)/layout.tsx` mounts `frontend/lib/workspace/store.tsx`. The provider initializes from `frontend/lib/workspace/synthetic-fixtures.ts`, then attempts to hydrate `gradeleve-workspace-v1` from localStorage. It persists clinics, active clinic ID, role, delegation simulation, sidebar and preferred schedule view. Undo is memory-only. The fresh default is Gestor at `/app/clinica-horizonte/dashboard`. The other fixture is `clinica-nova`.

## 2. Screen-by-Screen Wireframes & Action Maps

Historical observations at `e5e7363`. For current screen behavior use [verified entry and onboarding](#verified-entry-and-onboarding).

**Jump to a journey**  [Public site](#public-layout) · [Login](#login-preview) · [Clinic setup](#clinic-onboarding) · [Workspace](#clinic-layout-and-workspace-shell) · [Dashboard](#dashboard) · [Patients](#patients-list) · [Professionals](#professionals-list) · [Schedule](#schedule-week-and-mobile-day) · [Optimization](#optimization-hub) · [Import](#assisted-import) · [Settings](#clinic-settings) · [Integration inventory](#data-inventory-and-ownership) · [Gaps](#controls-and-missing-states)

### Public layout

**Route & file path**

`/`, `/pricing`, `/calculator`, `/faq`

- `frontend/app/(marketing)/layout.tsx`
- `frontend/components/marketing/marketing-header.tsx`
- `frontend/components/marketing/marketing-footer.tsx`

**Purpose** — Navigate the site and reach the preview. The skip link belongs to the root layout on all routes.

```text
+--------------------------------------------------------------------+
| [Logo]  Produto  Como funciona  Preços  Dúvidas  Entrar  [Calcule] |
|                          page content                              |
| [Logo]  product links     company links     account links          |
+--------------------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Skip link | Anchor | Activate | Nav to #conteudo-principal | Main where present |
| Header and footer logos | Links | Select | Nav home | / |
| Produto / O desafio da grade, Como funciona | Links | Select | Nav to landing sections | /#produto, /#como-funciona |
| Preços / Planos e preços, Dúvidas / Perguntas frequentes | Links | Select | Nav | /pricing, /faq |
| Entrar, Calcule sua economia | Links | Select | Nav | /login, /#economia |
| Footer calculator, Quem somos, Criar conta | Links | Select | Nav | /calculator, /#quem-somos, /sign-up |
| Mobile menu icon | Button | Open | UI showModal | Public drawer |

### Public mobile drawer

**Route & file path**

`/`, `/pricing`, `/calculator`, `/faq`

- `frontend/components/marketing/marketing-header.tsx`

**Purpose** — Reach navigation on narrow screens.

```text
+----------------------------------+
| [Logo]                       [X] |
| Produto / Como funciona          |
| Preços / Dúvidas                 |
| Calculadora completa             |
| [Calcule sua economia] [Entrar]  |
+----------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| X, backdrop, Escape | Dialog controls | Dismiss | UI close | Underlying page |
| Logo, Produto, Como funciona | Links | Select | UI close and Nav | /, /#produto, /#como-funciona |
| Preços, Dúvidas, Calculadora completa | Links | Select | UI close and Nav | /pricing, /faq, /calculator |
| Calcule sua economia, Entrar | Links | Select | UI close and Nav | /#economia, /login |

```mermaid
flowchart LR
  Page -->|Menu| Drawer -->|Dismiss| Page
  Drawer -->|Link| Destination
```

### Landing and schedule preview

**Route & file path**

`/`

- `frontend/app/(marketing)/page.tsx`
- `frontend/components/marketing/product-preview.tsx`
- `frontend/components/marketing/process-overview.tsx`
- `frontend/components/marketing/admission-preview.tsx`
- `frontend/components/marketing/operations-grid.tsx`
- `frontend/components/marketing/faq-accordion.tsx`
- `frontend/lib/content/landing.ts`

**Purpose** — Explore the product story and switch between illustrative schedules. The hero grid, process, admission and operations illustrations are static.

```text
+------------------------------------------------------+
| Hero copy + [economy] [process]     | sample week    |
| #produto     scheduling challenges                   |
| #como-funciona     process and examples              |
| [Clínica] [Profissional] [Paciente]  sample calendar |
| Admission example  /  operations cards               |
| #economia      embedded form + results               |
| #quem-somos    team                                  |
| #faq           [questions] [more]                    |
| [Economy] [Pricing]                                  |
+------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Hero and closing economy links | Anchors | Select | Nav scroll | #economia |
| Hero process link | Anchor | Select | Nav scroll | #como-funciona |
| Clínica, Profissional, Paciente | Tabs | Click or Left/Right/Home/End | UI change illustrated view and keyboard focus | Selected sample |
| Embedded calculator | Form | Edit, example, submit, reset or expand | UI see calculator map | Inline or /calculator |
| Question summaries | Disclosure | Toggle each | UI native independent details | Answer open or closed |
| Full FAQ, closing pricing link | Links | Select | Nav | /faq, /pricing |

```mermaid
flowchart LR
  Hero -->|Process| Example -->|Tab| Example
  Hero -->|Economy| Embedded --> FullCalculator
```

### Calculator and embedded variant

**Route & file path**

`/calculator`

- `frontend/app/(marketing)/calculator/page.tsx`
- `frontend/components/marketing/savings-calculator.tsx`
- `frontend/lib/savings.ts`

**Purpose** — Estimate monthly administrative savings. The same component at /#economia omits monthly costs and links to this full view.

```text
+-----------------------------------------------------+
| [Back]   Calculator                     (full only) |
| [Example]                        | hours released   |
| [current hours] [scenario hours] | gross estimate   |
| [hour cost] [monthly costs?]     | optional net     |
| [Calcular cenário] [Limpar]      | comparison bars  |
| Methodology (full) or [Open full] (embedded)        |
+-----------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Voltar | Link | Select on full page | Nav | / |
| Current and alternative hours | Inputs | Enter monthly hours | UI live calculation, 0–744 each, alternative at most current | Estimate or incomplete |
| Hourly cost, optional monthly costs in full | Inputs | Enter BRL | UI 0–1,000,000 each, freed hours × rate minus optional costs | Gross and optional net, including loss |
| Preencher exemplo ilustrativo | Button | Load | Mock fill 40 h, 30 h and R$50/h and mark submitted | Calculated example |
| Calcular cenário | Submit | Submit form | UI enable invalid-field feedback, all blank stays empty | Errors or result |
| Limpar | Button | Reset | UI clear inputs and submitted state | Initial prompt |
| Abrir calculadora completa | Embedded link | Select | Nav without carrying values | /calculator |

```mermaid
flowchart LR
  Empty -->|Edit or example| Evaluate -->|Valid| Result
  Evaluate -->|Invalid and submitted| Errors -->|Edit| Evaluate
  Result -->|Clear| Empty
```

### FAQ

**Route & file path**

`/faq`

- `frontend/app/(marketing)/faq/page.tsx`
- `frontend/components/marketing/faq-accordion.tsx`
- `frontend/lib/content/landing.ts`

**Purpose** — Find grouped answers and continue to the calculator.

```text
+-----------------------------------+
| [Back] Frequently asked questions |
| [category anchors ...]            |
| Category heading                  |
|   [question +] -> answer          |
| [calculator]                      |
+-----------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Voltar, calculator CTA | Links | Select | Nav | /, /calculator |
| Category | Anchor | Select | Nav to generated category slug | Matching heading |
| Question | Summary | Toggle | UI independent native details | Show or hide answer |

### Pricing

**Route & file path**

`/pricing`

- `frontend/app/(marketing)/pricing/page.tsx`

**Purpose** — Review the commercial status and planned capabilities. Prices and contracting terms remain undefined.

```text
+------------------------------------------------+
| [Back] Planos e preços                         |
| Commercial notice      | Calculator invitation |
| Capability list        | [Calculator] [FAQ]    |
+------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Voltar, Abrir calculadora completa, Ler perguntas frequentes | Links | Select | Nav | /, /calculator, /faq |

### Login preview

**Route & file path**

`/login`

- `frontend/app/(auth)/login/page.tsx`
- `frontend/app/(auth)/layout.tsx`

**Purpose** — Enter the synthetic workspace or visit registration.

```text
+---------------------------------------------------+
| [Logo]                             [Back to site] |
| [Email] [Password]       | desktop information    |
| [Entrar disabled]        | panel                  |
| [Explore prototype]      |                        |
| [Create account]         |                        |
+---------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Logo, back to site | Links | Select | Nav | / |
| Email, password, Entrar | Form | Unavailable | Disabled, no credentials submitted | Same page |
| Explorar protótipo autenticado | Link | Select | Nav bypasses credentials | /app |
| Criar conta | Link | Select | Nav | /sign-up |

### Sign-up preview

**Route & file path**

`/sign-up`

- `frontend/app/(auth)/sign-up/page.tsx`
- `frontend/app/(auth)/layout.tsx`

**Purpose** — Inspect the future registration fields and return to login.

```text
+---------------------------------------------------+
| [Logo]                             [Back to site] |
| [Full name] [Work email] | desktop information    |
| [Password]               | panel                  |
| [Create disabled]        |                        |
| [Entrar]                 |                        |
+---------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Logo, back to site | Links | Select | Nav | / |
| Full name, professional email, password, Criar conta | Form | Unavailable | Disabled, eight-character hint only | Same page |
| Entrar | Link | Select | Nav | /login |

### Workspace entry

**Route & file path**

`/app`

- `frontend/app/(workspace)/app/page.tsx`

**Purpose** — Resolve the initial workspace destination after client hydration.

```text
+----------------------------------------------------------+
|              Abrindo ambiente da clínica...              |
+----------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Mount | Effect | Visit URL | Store wait for hydration then Nav replace | Selector if ID absent, otherwise schedule for Gerente or dashboard for Gestor |

```mermaid
flowchart LR
  Hydrate --> ID{Active ID?}
  ID -->|No| Clinics
  ID -->|Gerente| Schedule
  ID -->|Gestor| Dashboard
```

### Clinic selector

**Route & file path**

`/app/clinics`

- `frontend/app/(workspace)/app/clinics/page.tsx`

**Purpose** — Choose a synthetic clinic or start onboarding.

```text
+------------------------------------------------------+
| [Logo]                             [Voltar ao site]  |
| Choose clinic              [Configurar nova clínica] |
| Clinic card               | Clinic card              |
| role / clinic figures     | ...                      |
| [Abrir clínica] [Agenda]  | ...                      |
+------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Logo, Voltar ao site | Links | Select | Nav | / |
| Configurar nova clínica | Link | Select | Nav | /app/clinics/new |
| Abrir clínica | Button | Choose card | Store switch then push by role | Gerente schedule, Gestor dashboard |
| Agenda | Link | Select | Store switch and Nav regardless of role | Selected clinic schedule |

```mermaid
flowchart LR
  Choose -->|Open| Role{Gerente?} -->|Yes| Schedule
  Role -->|No| Dashboard
  Choose -->|Agenda| Schedule
```

### Clinic onboarding

**Route & file path**

`/app/clinics/new`

- `frontend/app/(workspace)/app/clinics/new/page.tsx`
- `frontend/components/workspace/onboarding-wizard.tsx`

**Purpose** — Create a clinic in two steps. The draft is cached in sessionStorage.

```text
+--------------------------------------------------------+
| [Logo]                                [Back]           |
| 1  [Name] [Address] [Contact] [Institutional email]    |
|    [Size] [Time zone]                  [Continue]      |
| 2  [Mon-Fri] [Mon-Sun] [individual days]               |
|    [Morning] [start] [end]   [Afternoon] [start] [end] |
|    [Back]                              [Finish]        |
+--------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Logo, header back | Links | Select | Nav | /app/clinics |
| Name, address, contact and institutional emails | Text fields | Edit | UI draft, name and contact required | Step 1 |
| Size, time zone | Selects | Choose | UI draft | Step 1 |
| Continuar para funcionamento | Submit | Advance | UI check trimmed name and contact containing @ | Error or step 2 |
| Seg–Sex, Seg–Dom, day chips | Buttons | Replace set or toggle individually | UI operating days | Updated draft |
| Morning and afternoon | Checkboxes and selects | Enable shifts and choose endpoints | UI disabled times when off, starts 7–10 or 12–15, ends 11–13 or 16–20 | Updated draft |
| Voltar | Button | Go back | UI retain draft | Step 1 |
| Concluir e abrir dashboard | Submit | Finish | Store require days and valid non-overlapping shifts, create and activate clinic, clear draft | Error or new dashboard |

```mermaid
flowchart LR
  Identity -->|Valid| Hours -->|Back| Identity
  Hours -->|Invalid| Hours
  Hours -->|Create| Dashboard
```

### Clinic layout and workspace shell

**Route & file path**

All `/app/[clinicId]/*` pages

- `frontend/app/(workspace)/app/[clinicId]/layout.tsx`
- `frontend/components/workspace/app-shell.tsx`

**Purpose** — Resolve the URL clinic, switch sections and simulate access. The shell appears only for a recognized clinic after hydration. Dashboard counts open issues and Otimização counts pending and awaiting-manager proposals.

```text
+-----------------------------------------------------------------+
| [Logo] [fold] | [clinic v] [search] [role] [delegation] [reset] |
| [New patient] |------------------------------------------------ |
| Dashboard     | current page                                    |
| Agenda        |                                                 |
| Pacientes     |                                                 |
| Profissionais |                                                 |
| Otimização    |                                                 |
| Importação    |                                                 |
| Configurações |                                 [assistant]     |
| [Public site] |                                                 |
+-----------------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Route mount | Effect | Visit clinic child | Store wait for hydration and sync known clinic | Shell or Clínica não encontrada |
| Unknown clinic recovery | Link | Select | Nav | /app/clinics |
| Logo, Novo paciente, Voltar ao site público | Links | Select | Nav | dashboard, patients/new, / |
| Dashboard, Agenda, Pacientes, Profissionais | Sidebar links | Select | Nav highlight current section | dashboard, schedule, patients, professionals |
| Otimização, Importação, Configurações | Sidebar links | Select | Nav | optimization, import, settings |
| Collapse / expand | Button | Toggle | Store sidebar preference | Icons or full sidebar |
| Menu icon | Button | Open on mobile | UI native dialog | Mobile drawer |
| Clinic name | Button | Toggle or press outside | UI dropdown | Clinic menu or closed |
| Search / Ctrl+K / Cmd+K | Button or shortcut | Open | UI show dialog | Global search |
| Gestor / Gerente | Role buttons | Select | Store simulated role, no redirect | Same page |
| Sem delegação / Delegação ativa | Toggle | Switch as Gerente on XL screens | Store global high-impact flag | Approval eligibility changes |
| Restaurar demo | Button | Activate | Store reset fixtures, preferences and undo immediately | Same URL, possibly missing clinic |
| Assistant launcher | Button | Toggle | UI | Assistant panel |

```mermaid
flowchart LR
  Visit --> Hydrate --> Known{Known clinic?}
  Known -->|No| Missing --> Selector
  Known -->|Yes| Shell --> Overlay --> Shell
  Shell -->|Reset| Known
```

### Clinic dropdown

**Route & file path**

All `/app/[clinicId]/*` pages

- `frontend/components/workspace/app-shell.tsx`

**Purpose** — Switch clinics while retaining the top-level section.

```text
+-----------------------------+
| [clinic v]                  |
|   Clinics and record counts |
|   [clinic row ...]          |
|   [Configure] [All clinics] |
+-----------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Clinic row | Button | Choose | Store switch, Nav using pathname segment 3 only | New clinic same section, nested ID, tab and query dropped |
| Configurar nova clínica, Ver todas as clínicas | Links | Select | UI close and Nav | /app/clinics/new, /app/clinics |
| Trigger or outside press | Dismiss | Click | UI close | Same page |

### Workspace mobile drawer

**Route & file path**

All `/app/[clinicId]/*` pages

- `frontend/components/workspace/app-shell.tsx`

**Purpose** — Access workspace navigation from small screens.

```text
+-------------------------------+
| GradeLeve                 [X] |
| [Novo paciente]               |
| Seven section links           |
| [Gestor] [Gerente]            |
| [Voltar ao site público]      |
+-------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| X, backdrop, Escape | Dialog controls | Dismiss | UI close | Current page |
| Novo paciente, public site | Links | Select | UI close and Nav | patients/new, / |
| Dashboard, Agenda, Pacientes, Profissionais, Otimização, Importação, Configurações | Links | Select | UI close and Nav | Same seven paths as desktop |
| Gestor, Gerente | Buttons | Choose | Store switch role | Drawer remains |

```mermaid
flowchart LR
  Page --> Drawer -->|Role| Drawer
  Drawer -->|Close| Page
  Drawer -->|Navigate| Section
```

### Global search dialog

**Route & file path**

All `/app/[clinicId]/*` pages

- `frontend/components/workspace/global-search-dialog.tsx`

**Purpose** — Find shortcuts, records and open issues in the current clinic.

```text
+----------------------------------------------+
| [ Search clinic ...                    ] [X] |
|   group   title                 subtitle     |
|   > highlighted result                       |
|   results or no matches                      |
|   keyboard hints                             |
+----------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Search field | Input | Type or clear | UI 100 ms debounce, normalized title, subtitle or group match | First 10 when empty, up to 12 matches otherwise |
| Hover, Up, Down | Pointer or keys | Highlight | UI arrow selection wraps | Active row |
| Shortcut row | Click or Enter | Choose | UI close and Nav | dashboard, schedule, patients/new, optimization, import, settings/users, settings/trash or /app/clinics |
| Patient, professional or open issue | Click or Enter | Choose | UI close and Nav | Record detail or issue.targetPath |
| X, backdrop, Escape | Dialog controls | Dismiss | UI close and clear search text | Previous page |

```mermaid
flowchart LR
  Open --> Query --> Results -->|Hover or arrows| Highlight -->|Enter| Navigate
  Query --> Empty --> Query
  Results -->|Click| Navigate
```

### Contextual assistant

**Route & file path**

All `/app/[clinicId]/*` pages

- `frontend/components/workspace/ai-assistant-panel.tsx`
- `frontend/lib/workspace/ai-simulator.ts`

**Purpose** — Ask a local keyword matcher about the current clinic. The floating conversation is component state.

```text
+------------------------------------+
| Assistente GradeLeve          [X]  |
| [free hours] [issues] [A] [load]   |
| question / answer / [context link] |
| [ question ... ]           [send]  |
|                          [toggle]  |
+------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Launcher, collapse X | Buttons | Toggle or close | UI hide/show | Same route |
| Psychology availability, pending decisions, Paciente A, staff load | Prompt buttons | Select | Mock run preset immediately from empty conversation | Conversation |
| Question, send or Enter | Form | Submit | Mock ignore blank, match proposals, issues, patient, availability or load, otherwise fallback | Append reply |
| Reply link when supplied | Link | Select | UI close and Nav | Dashboard or schedule, optionally patient, specialty or professional view |

```mermaid
flowchart LR
  Closed --> Open --> Prompt --> Match{Supported?}
  Match -->|Yes| Reply -->|Optional link| Page
  Match -->|No| Fallback --> Prompt
```

### Dashboard

**Route & file path**

`/app/[clinicId]/dashboard`

- `frontend/app/(workspace)/app/[clinicId]/dashboard/page.tsx`
- `frontend/components/workspace/dashboard-view.tsx`
- `frontend/lib/workspace/metrics.ts`

**Purpose** — Review planned weekly capacity and pending work. With zero active professionals and zero active patients, onboarding shortcuts replace the regular dashboard.

```text
+-----------------------------------------------------------+
| Empty    [Open empty schedule]                            |
|          [Import] [Staff] [Patients] [Schedule]           |
|          unavailable metrics                              |
| Populated   weekly overview    [New patient] [Schedule]   |
|          vacancy / team / occupancy / issues              |
|          open issues and actions  | capacity by specialty |
+-----------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Abrir agenda vazia, Visualizar agenda | Empty links | Select | Nav | schedule |
| Importar arquivos, Cadastrar profissionais, Cadastrar pacientes | Empty cards | Select | Nav to modules or lists | import, professionals, patients |
| Novo paciente, Abrir agenda semanal | Links | Select | Nav | patients/new, schedule |
| Issue CTA | Link | Open | Nav via stored targetPath | Focused schedule, import or patient detail |
| Marcar revisado | Import issue button | Select | Store resolve that issue only | Removed from open issues |
| Specialty capacity row | Link | Select | Nav | schedule?view=especialidade&entity=ID |

```mermaid
flowchart LR
  Load --> Records{Any active records?}
  Records -->|No| Setup --> Lists
  Records -->|Yes| Indicators --> Issues --> Target
  Issues -->|Mark reviewed| Indicators
```

### Availability editor

**Route & file path**

`/app/[clinicId]/patients/new`, `/app/[clinicId]/patients/[id]`, `/app/[clinicId]/professionals/new`, `/app/[clinicId]/professionals/[id]`

- `frontend/components/workspace/availability-grid.tsx`

**Purpose** — Draft weekly availability inside the four record forms. The parent owns the draft and its eventual save.

```text
+----------------------------------------------------+
| [Tempo integral] [Manhãs] [Tardes] [Limpar semana] |
| selected / operating hours                         |
|   replace custom selection? [Confirmar] [Cancelar] |
| hour     day     day     day ...                   |
| 08       [x]     [ ]     [x]                       |
| 09       [ ]     [x]     [ ]                       |
+----------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Hour cell | Grid button | Pointer down or Enter/Space | UI toggle window | Updated count |
| Drag across cells | Pointer | Enter cells while pressed | UI add or erase based on first cell, release ends drag | Updated draft |
| Tempo integral | Button | Select | UI fill empty, clear full, prompt on partial | All, none or inline confirmation |
| Confirmar / Cancelar | Buttons | Respond | UI replace with all or keep custom | Grid |
| Manhãs / Tardes | Presets | Select | UI replace across days with hours before 12 or from 13 | Grid |
| Limpar semana | Button | Clear | UI remove selection | Empty grid |

```mermaid
flowchart LR
  Partial -->|Full time| Confirm -->|Accept| All -->|Full time| Empty -->|Full time| All
  Confirm -->|Cancel| Partial
```

### Patients list

**Route & file path**

`/app/[clinicId]/patients`

- `frontend/app/(workspace)/app/[clinicId]/patients/page.tsx`
- `frontend/components/workspace/patients/patients-list-view.tsx`

**Purpose** — Filter patients and open records or schedules.

```text
+------------------------------------------------------+
| Directory                                     [New]  |
| [Search name] [Specialty] [Demand]                   |
| Name / therapies / requested vs scheduled / links    |
| [Name]       weekly indicators      [Agenda] [Ficha] |
| No matches -> [Register]                             |
+------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Novo / Cadastrar paciente | Links | Select header or empty CTA | Nav | patients/new |
| Search | Input | Type name | UI case-insensitive substring | Filtered rows |
| Specialty | Select | Choose or clear | UI match requested therapy | Rows or empty state |
| Demand | Select | All or unmet | UI require remaining demand when filtered | Rows or empty state |
| Name / Ficha | Links | Select row action | Nav | patients/[id] |
| Agenda | Link | Select | Nav | schedule?view=paciente&entity=ID |

```mermaid
flowchart LR
  List --> Filters --> Matches --> Detail
  Filters --> Empty --> Create
  Matches --> Schedule
```

### Professionals list

**Route & file path**

`/app/[clinicId]/professionals`

- `frontend/app/(workspace)/app/[clinicId]/professionals/page.tsx`
- `frontend/components/workspace/professionals/professionals-list-view.tsx`

**Purpose** — Filter professionals and open records or schedules.

```text
+------------------------------------------------------+
| Directory                                     [New]  |
| [Search name] [Specialty]                            |
| Name / specialties / availability / load / links     |
| [Name]       weekly indicators      [Agenda] [Ficha] |
| No matches -> [Register]                             |
+------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Novo / Cadastrar profissional | Links | Select header or empty CTA | Nav | professionals/new |
| Search | Input | Type name | UI case-insensitive substring | Filtered rows |
| Specialty | Select | Choose or clear | UI match qualification | Rows or empty state |
| Name / Ficha | Links | Select row action | Nav | professionals/[id] |
| Agenda | Link | Select | Nav | schedule?view=profissional&entity=ID |

```mermaid
flowchart LR
  List --> Filters --> Matches --> Detail
  Filters --> Empty --> Create
  Matches --> Schedule
```

### Patient admission · review

**Route & file path**

`/app/[clinicId]/patients/new`

- `frontend/app/(workspace)/app/[clinicId]/patients/new/page.tsx`
- `frontend/components/workspace/patients/patient-intake-wizard.tsx`
- `frontend/lib/workspace/admission-simulator.ts`

**Purpose** — Prepare a single editable patient draft from text or manual input. The initial draft requests one hour of the first specialty when available.

```text
+--------------------------------------------------+
| [Patients]                           Step 1 of 2 |
| [IA - texto livre] [Formulário manual]           |
|   [Viable] [Deficit] [message] [Extract]         |
|   review flags / [JSON]                          |
| [Name] [Guardian]    [hours per specialty]       |
| Availability editor                [Allocation]  |
+--------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Voltar para pacientes | Link | Leave wizard | Nav | patients |
| IA / manual | Tabs | Switch | UI show or hide extraction, same editable draft | Review |
| Exemplo viável / Exemplo com déficit (Fono) | Buttons | Select | Mock fill text and immediately parse | Draft, flags and JSON |
| Text and Extrair campos para revisão | Textarea and button | Paste then extract | Mock reject empty or replace draft via parser | Error or review |
| Ver JSON estruturado extraído | Disclosure | Toggle | UI expose parsed snapshot | Expanded or collapsed |
| Name, guardian | Inputs | Edit | UI update draft | Review |
| Hours per specialty | Selects | Choose 0–6 | UI zero removes demand | Updated requirements |
| Availability | Grid | Edit | UI shared availability editor | Draft |
| Escolher modo de alocação | Button | Continue | UI require name, demand and availability, reset simulation | Error or step 2 |

```mermaid
flowchart LR
  Text --> Extract --> Review
  Manual --> Review --> Check{Complete?}
  Check -->|No| Review
  Check -->|Yes| Allocation
```

### Patient admission · allocation

**Route & file path**

`/app/[clinicId]/patients/new`

- `frontend/app/(workspace)/app/[clinicId]/patients/new/page.tsx`
- `frontend/components/workspace/patients/patient-intake-wizard.tsx`
- `frontend/lib/workspace/admission-simulator.ts`

**Purpose** — Choose how to allocate independently of how the data was entered.

```text
+---------------------------------------------------------+
| [Patients]                               Step 2 of 2    |
| [Optimized]                       [Manual]              |
| Demand + [Run]                 OR [specialty] [staff]   |
| Result / proposed slots           [day] [hour] [Add]    |
| [Propose or alternatives]         slots [remove] [Save] |
| [Back to review]                                        |
+---------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Patients link, Voltar para revisão | Link and button | Exit or go back | Nav to list or UI step 1 | patients or review |
| Alocação otimizada / manual | Buttons | Choose | UI change branch | Simulation or slot editor |
| Executar otimização | Button | Run | Mock synchronous admission simulation | Full result or automatic alternatives dialog |
| Criar proposta na agenda | Full result button | Confirm | Store save patient, run and proposal with proposed slots | schedule |
| Abrir modal de alternativas | Button | Reopen | UI show non-full outcome | Alternatives |
| Specialty, professional, day, hour | Selects | Choose candidate | UI draft slot | Manual editor |
| Validar e adicionar horário | Button | Add | Mock validate temporary patient against clinic and reject duplicate draft time | Error or staged slot |
| Remove icon | Button | Select slot | UI remove staged item | Manual editor |
| Salvar paciente e horários manuais | Button | Commit | Store save patient and staged scheduled sessions, even with zero slots | schedule |

```mermaid
flowchart LR
  Choice --> Optimized --> Run --> Full{Full fit?}
  Full -->|Yes| Propose --> Schedule
  Full -->|No| Alternatives
  Choice --> Manual --> Validate --> Manual
  Manual --> Save --> Schedule
```

### Insufficient capacity dialog

**Route & file path**

`/app/[clinicId]/patients/new`

- `frontend/app/(workspace)/app/[clinicId]/patients/new/page.tsx`
- `frontend/components/workspace/patients/patient-intake-wizard.tsx`
- `frontend/lib/workspace/admission-simulator.ts`

**Purpose** — Compare shortfalls and choose what to record. The simulator returns `insufficient_patient_time` for too few patient windows, otherwise `counter_offer` for a partial fit or `manager_action` for no fit.

```text
+-------------------------------------------------+
| Capacidade insuficiente                     [X] |
| summary / requested vs missing by specialty     |
| [alternative title, explanation and impact ...] |
+-------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| X, backdrop, Escape | Dialog controls | Dismiss | UI retain simulation | Step 2 |
| Oferta / Contraproposta parcial with slots | Choice | Select | Store partial proposal, patient and run | schedule |
| Revisar disponibilidade do paciente with no slots | Choice | Select | Store record_pending despite label | optimization |
| Expand load, delay start, plan hire | Choices | Select one | Store record_pending with selected title, no staffing or date mutation | optimization |
| Save patient with issue / register pending | Choice | Select | Store patient, run and pending issue without publishing | optimization |

```mermaid
flowchart LR
  Shortfall --> Dialog -->|Close| Allocation
  Dialog -->|Partial with slots| Proposal --> Schedule
  Dialog -->|Other choices| Pending --> Optimization
```

### Professional registration

**Route & file path**

`/app/[clinicId]/professionals/new`

- `frontend/app/(workspace)/app/[clinicId]/professionals/new/page.tsx`
- `frontend/components/workspace/professionals/professional-create-form.tsx`

**Purpose** — Add an active professional and open the new record.

```text
+-------------------------------------------+
| [Professionals]         Novo profissional |
| [Name] [Role title] [Contract hours/week] |
| [Specialty chips ...]                     |
| Weekly availability grid                  |
|                              [Register]   |
+-------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Voltar | Link | Leave | Nav | professionals |
| Name, role, hours | Text and number | Edit | UI contract input 1–60, blank title defaults to Especialista | Draft |
| Specialties | Buttons | Toggle each | UI multi-select | Draft |
| Availability | Grid | Mark slots | UI shared editor | Draft |
| Cadastrar profissional | Submit | Save | Store require name and specialty, generate ID | Error or professionals/[id] |

```mermaid
flowchart LR
  Draft --> Check{Valid?} -->|Yes| Detail
  Check -->|No| Draft
```

### Patient record

**Route & file path**

`/app/[clinicId]/patients/[id]`

- `frontend/app/(workspace)/app/[clinicId]/patients/[id]/page.tsx`
- `frontend/components/workspace/patients/patient-detail-view.tsx`

**Purpose** — Edit the central record and inspect associated sessions. Missing IDs show recovery links in place of the record.

```text
+-----------------------------------------------------------+
| [Back]                            [Schedule] [Save]       |
| Record summary                              [Trash]       |
| [Resumo e terapias] [Disponibilidade] [Vínculos] [Agenda] |
|   Profile fields + weekly demand  /  availability editor  |
|   Links [Remove] [specialty] [professional] [Define]      |
|   Session rows                              [Schedule]    |
| Missing ID -> [List] [Trash]                              |
+-----------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Voltar, missing record list and trash links | Links | Select | Nav | patients or settings/trash |
| Ver na agenda | Link | Select | Nav | schedule?view=paciente&entity=ID |
| Resumo e terapias, Disponibilidade, Vínculos obrigatórios, Agenda do paciente | Tabs | Switch | UI keep draft mounted in parent | Selected pane |
| Name, preferred name, guardian, contact | Text inputs | Edit | UI draft optional fields | Summary |
| Therapy hours | Select per specialty | Choose 0–6 | UI zero removes requirement | Summary |
| Specialty and professional | Selects | Choose when staff exist | UI prepare mandatory link | Links pane |
| Definir vínculo | Button | Apply | Store immediate upsert by patient and specialty | Updated links |
| Remover vínculo | Button | Remove | Store immediate deletion | Updated or empty links |
| Availability | Grid | Edit | UI shared editor | Draft |
| Salvar alterações | Button | Save | Store require nonblank name and persist fields and windows | Inline feedback |
| Session schedule link | Link | Choose session | Nav add &focus=appointmentID to record schedule URL | Schedule side panel |
| Mover para lixeira (30d) | Button | Remove | Store soft-delete record and remove related appointments and links immediately | patients |

```mermaid
flowchart LR
  Lookup -->|Missing| Recovery --> Trash
  Lookup -->|Found| Record --> Edit --> Save --> Record
  Record --> Sessions --> Schedule
  Record -->|Delete| List
```

### Professional record

**Route & file path**

`/app/[clinicId]/professionals/[id]`

- `frontend/app/(workspace)/app/[clinicId]/professionals/[id]/page.tsx`
- `frontend/components/workspace/professionals/professional-detail-view.tsx`

**Purpose** — Edit the central record and inspect associated sessions. Missing IDs show recovery links in place of the record.

```text
+-----------------------------------------------------------------+
| [Back]                            [Schedule] [Save]             |
| Record summary                              [Trash]             |
| [Perfil e especialidades] [Disponibilidade] [Agenda e vínculos] |
|   Name / title / contract / specialty chips                     |
|   Availability editor or agenda and linked patient information  |
|   Session rows                              [Schedule]          |
| Missing ID -> [List] [Trash]                                    |
+-----------------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Voltar, missing record list and trash links | Links | Select | Nav | professionals or settings/trash |
| Ver na agenda | Link | Select | Nav | schedule?view=profissional&entity=ID |
| Perfil e especialidades, Disponibilidade, Agenda e vínculos | Tabs | Switch | UI retain draft | Selected pane |
| Name, title, contracted hours | Inputs | Edit | UI hours input 1–60, save clamps minimum to 1 and defaults title to Terapeuta | Profile |
| Specialty chips | Buttons | Toggle | UI if none selected save preserves previous specialties | Profile |
| Availability | Grid | Edit | UI shared editor | Draft |
| Salvar alterações | Button | Save | Store require nonblank name and persist fields and windows | Inline feedback |
| Session schedule link | Link | Choose session | Nav add &focus=appointmentID to record schedule URL | Schedule side panel |
| Mover para lixeira (30d) | Button | Remove | Store soft-delete record and remove related appointments and links immediately | professionals |

```mermaid
flowchart LR
  Lookup -->|Missing| Recovery --> Trash
  Lookup -->|Found| Record --> Edit --> Save --> Record
  Record --> Sessions --> Schedule
  Record -->|Delete| List
```

### Schedule week and mobile day

**Route & file path**

`/app/[clinicId]/schedule`

- `frontend/app/(workspace)/app/[clinicId]/schedule/page.tsx`
- `frontend/components/workspace/schedule/schedule-workspace.tsx`
- `frontend/components/workspace/schedule/schedule-grid.tsx`
- `frontend/components/workspace/schedule/schedule-slot-card.tsx`

**Purpose** — Inspect the same appointments from four perspectives. The page supplies a Suspense loading fallback. The contextual panel follows the grid in the layout. The accepted `view` values are `clinica`, `profissional`, `paciente` and `especialidade`.

```text
+---------------------------------------------------------------+
| [Clinic] [Professional] [Patient] [Specialty]  [<] [week] [>] |
| [entity] [specialty] [status] [show openings]   counts        |
| [move error                                         ] [Close] |
| time   day 1      day 2      day ...   | contextual panel     |
| shift  [session]  [proposal]           | summary / review     |
| hour   [open]     [conflict]           | manual / edit        |
| legend and instructions                                       |
| Mobile   [day chips] -> hourly cards -> panel                 |
+---------------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| URL parameters | Mount or sync | Follow link | UI valid view accepts entity, valid focus selects appointment before new=1 fallback | View and panel |
| Clínica, Profissional, Paciente, Especialidade | Tabs | Click or Left/Right/Home/End | Store view preference, clear drop error, no URL rewrite | Clinic aggregate or entity perspective |
| Professional, patient or specialty | Conditional selector | Choose entity | UI first available fallback when invalid | Matching sessions |
| Previous, week label, next | Buttons | Decrement, reset, increment | UI change displayed week offset only | Same appointment data |
| Specialty filter | Select | All or one outside specialty perspective | UI narrow visible appointments | Filtered grid |
| Status | Select | All, scheduled, proposals or conflicts | UI filter kind or status | Filtered grid |
| Show open slots | Checkbox | Toggle | UI desktop available-cell labels, blank cells remain buttons | Same week |
| Mobile day | Buttons | Select operating day | UI swap hourly list | Selected day |
| Scheduled or proposal card | Button | Select | UI clear drop error and select appointment | Edit or review panel |
| Empty cell / available slot | Button | Click or tap | UI select day and hour | Manual panel |
| Movable card and target cell | Desktop drag/drop | Drag scheduled non-fixed session, hover and drop | Store validate move, announce outcome, select moved appointment on success | Edit panel or error banner |
| Fechar | Button | Dismiss drop failure | UI clear message | Grid |

```mermaid
flowchart LR
  Grid -->|Card| Kind{Proposal?}
  Kind -->|Yes| Review
  Kind -->|No| Edit
  Grid -->|Empty cell| Manual
  Grid -->|Drop| Validate -->|Invalid| Error --> Grid
  Validate -->|Valid| Edit
  Review & Edit & Manual -->|Close| Summary
```

### Schedule panel · summary

**Route & file path**

`/app/[clinicId]/schedule`

- `frontend/app/(workspace)/app/[clinicId]/schedule/page.tsx`
- `frontend/components/workspace/schedule/schedule-side-panel.tsx`
- `frontend/lib/workspace/validator.ts`

**Purpose** — Start from no selection and inspect proposals or initiate a manual appointment.

```text
+------------------------------------+
| Featured proposal / weekly summary |
| rationale, time, summary [Review]  |
| [Other proposals ...] or none      |
| [New manual appointment] [Undo]    |
+------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Revisar proposta, other proposal rows | Buttons | Select | UI select linked target appointment when available | Review |
| Novo atendimento manual | Button | Start | UI disabled without patients, first operating day and first shift start, fallback 0 and 8 | Manual panel |
| Desfazer última alteração | Conditional button | Undo | Store restore latest clinic snapshot | Updated grid |

```mermaid
flowchart LR
  Summary -->|Review| Proposal
  Summary -->|New| Manual
  Summary -->|Undo| Summary
```

### Schedule panel · manual allocation

**Route & file path**

`/app/[clinicId]/schedule`

- `frontend/app/(workspace)/app/[clinicId]/schedule/page.tsx`
- `frontend/components/workspace/schedule/schedule-side-panel.tsx`
- `frontend/lib/workspace/validator.ts`

**Purpose** — Allocate one session at the selected day and hour. Without patients, professionals or specialties the panel shows a prerequisite message.

```text
+--------------------------------------+
| Alocação manual               [X]    |
| selected day / time                  |
| [Patient] [Specialty] [Professional] |
| validation preview / violations      |
| [Alocar sessão manualmente]          |
+--------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| X | Button | Clear selection | UI | Summary |
| Patient, specialty, professional | Selects | Choose | UI specialty can preselect matching professional, validate candidate | Preview or violations |
| Alocar sessão manualmente | Submit | Confirm valid candidate | Store recheck and create scheduled appointment, version and undo snapshot | Summary on success or feedback |

```mermaid
flowchart LR
  Slot --> Ready{Records available?} -->|No| Notice
  Ready -->|Yes| Form --> Preview -->|Invalid| Form
  Preview -->|Valid| Allocate --> Summary
```

### Schedule panel · scheduled session

**Route & file path**

`/app/[clinicId]/schedule`

- `frontend/app/(workspace)/app/[clinicId]/schedule/page.tsx`
- `frontend/components/workspace/schedule/schedule-side-panel.tsx`
- `frontend/lib/workspace/validator.ts`

**Purpose** — Check conflicts, fixed sessions and care links, then edit without dragging.

```text
+---------------------------------------+
| Atendimento selecionado           [X] |
| patient, specialty, staff, time       |
| fixed / mandatory link / conflict     |
| [Day] [Hour] [Professional]           |
| impact and violations                 |
| [Confirm] [Undo] [Remove session]     |
+---------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| X | Button | Close | UI clear selection | Summary |
| Day, hour, professional | Selects | Edit | UI preview move, time change medium, professional change high impact | Validation and impact |
| Confirmar alteração | Submit | Confirm | Store blocked if unchanged, invalid, fixed or approval required, otherwise move | Updated appointment or feedback |
| Desfazer | Conditional button | Undo | Store restore last snapshot for this clinic | Updated grid |
| Remover sessão | Button | Delete | Store trash session even when fixed, capture undo | Summary on success |

```mermaid
flowchart LR
  Edit --> Preview --> Allowed{Changed and allowed?}
  Allowed -->|No| Edit
  Allowed -->|Yes| Save --> Edit
  Edit -->|Remove| Summary
```

### Schedule panel · proposal review

**Route & file path**

`/app/[clinicId]/schedule`

- `frontend/app/(workspace)/app/[clinicId]/schedule/page.tsx`
- `frontend/components/workspace/schedule/schedule-side-panel.tsx`
- `frontend/lib/workspace/validator.ts`

**Purpose** — Inspect the proposed session and decide the entire linked proposal. Direct approval or rejection clears selection. Escalation keeps the review open.

```text
+-------------------------------------+
| Proposta de encaixe             [X] |
| impact / pending or waiting         |
| patient / time / staff / rationale  |
| authorization and feedback          |
| [Publish or request] [Reject]       |
+-------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| X | Button | Close | UI clear selection | Summary |
| Confirmar e publicar | Button | Approve eligible proposal | Store promote target appointments to scheduled, update proposal, version and issues | Published |
| Request Gestor approval | Alternate button | Approve high impact as undelegated Gerente | Store awaiting_manager and approval issue, leave schedule unchanged | Waiting for Gestor |
| Reject | Button | Decline | Store mark rejected and remove target proposals from grid | Updated pending list |

```mermaid
flowchart LR
  Pending --> Decision{Action?}
  Decision -->|Reject| Rejected
  Decision -->|Approve| Allowed{Direct publication?}
  Allowed -->|Yes| Published
  Allowed -->|No| Waiting -->|Review again| Decision
```

### Optimization hub

**Route & file path**

`/app/[clinicId]/optimization`

- `frontend/app/(workspace)/app/[clinicId]/optimization/page.tsx`
- `frontend/components/workspace/optimization/optimization-hub-view.tsx`

**Purpose** — Review pending and awaiting-manager proposals alongside run history. Actions return feedback in this view.

```text
+----------------------------------------------------------+
| Otimização e propostas           [New admission]         |
| Feedback                                                 |
| Proposal card            | Proposal card                 |
| impact / status / summary / [decision] [reject] [agenda] |
| or empty prompt [admit]                                  |
| Run history table or no runs                             |
+----------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Nova admissão otimizada and empty-state admission | Links | Start | Nav to normal intake | patients/new |
| Ver na agenda | Link | Open proposal | Nav to first target | schedule?focus=ID |
| Confirmar e publicar | Button | Approve eligible proposal | Store promote target appointments to scheduled, update proposal, version and issues | Published |
| Request Gestor approval | Alternate button | Approve high impact as undelegated Gerente | Store awaiting_manager and approval issue, leave schedule unchanged | Waiting for Gestor |
| Reject | Button | Decline | Store mark rejected and remove target proposals from grid | Updated pending list |

```mermaid
flowchart LR
  Pending --> Decision{Action?}
  Decision -->|Reject| Rejected
  Decision -->|Approve| Allowed{Direct publication?}
  Allowed -->|Yes| Published
  Allowed -->|No| Waiting -->|Review again| Decision
```

### Assisted import

**Route & file path**

`/app/[clinicId]/import`

- `frontend/app/(workspace)/app/[clinicId]/import/page.tsx`
- `frontend/components/workspace/import/import-workflow-view.tsx`
- `frontend/lib/workspace/import-simulator.ts`

**Purpose** — Stage a simulated batch, resolve extraction flags and consolidate. Only filenames are read.

```text
+-----------------------------------------------------+
| Importação assistida                  [Load demo]   |
| [Choose multiple files]           errors / feedback |
| Batch status and counts   | Review flags            |
| files and parser labels   | [guided answers ...]    |
| [Consolidate]             | [manual value] [Apply]  |
| [Human support]           | resolved values         |
+-----------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Carregar lote demonstrativo | Button | Load | Mock start fixture batch | Active batch |
| File picker | Multiple input | Select files | Mock validate 1–6 CSV, XLSX, PDF or DOCX names, simulate parser/OCR | Error or staged batch |
| Guided answers | Buttons per unresolved flag | Choose | Store resolve immediately | Confirmed value |
| Manual value, Aplicar | Text and button | Enter then apply | Store ignore blank, otherwise resolve flag | Updated blocking count |
| Consolidate | Button | Commit | Store disabled until blocking flags resolved and after consolidation, add synthetic patient and close import issues | Consolidado |
| Preciso de assistência humana | Button | Open | UI show support dialog | Support form |

```mermaid
flowchart LR
  Picker --> Validate -->|Invalid| Error --> Picker
  Validate -->|Valid| Batch
  Demo --> Batch --> Flags -->|Blocking remain| Flags
  Flags -->|Ready| Consolidate
  Batch --> Support --> Batch
```

### Human assistance dialog

**Route & file path**

`/app/[clinicId]/import`

- `frontend/app/(workspace)/app/[clinicId]/import/page.tsx`
- `frontend/components/workspace/import/import-workflow-view.tsx`
- `frontend/lib/workspace/import-simulator.ts`

**Purpose** — Record a support request for the active batch locally.

```text
+------------------------------------------+
| Preciso de assistência humana       [X]  |
| Clinic / batch context                   |
| [Optional note                       ]   |
| [Cancelar]       [Registrar solicitação] |
+------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| X, backdrop, Escape, Cancelar | Dialog controls | Dismiss | UI close without request | Batch |
| Summary | Textarea | Edit | UI optional note | Draft |
| Registrar solicitação | Button | Submit | Store timestamp on batch and note in local audit, no attachments sent | Closed dialog and request indicator |

```mermaid
flowchart LR
  Batch --> Dialog -->|Cancel| Batch
  Dialog -->|Register| Logged --> Batch
```

### Clinic settings

**Route & file path**

`/app/[clinicId]/settings`

- `frontend/app/(workspace)/app/[clinicId]/settings/page.tsx`
- `frontend/components/workspace/settings/settings-tabs.tsx`
- `frontend/components/workspace/settings/clinic-settings-view.tsx`

**Purpose** — Update institutional data and operating days or add a specialty.

```text
+--------------------------------------------------+
| Gestão da clínica                                |
| [Clinic] [Users] [Audit] [Trash]                 |
| [Name] [Address]          | Specialty catalog    |
| [Contact email] [Size]    | Existing specialties |
| [Days ...]                | [New name] [Color]   |
| [Save]                    | [Add]                |
+--------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Clínica e horários, Usuários e permissões, Auditoria, Lixeira | Tab links | Choose | Nav highlight exact path | settings, settings/users, settings/audit, settings/trash |
| Name, address, contact email, size | Fields and select | Edit | UI draft | Clinic form |
| Days | Buttons | Toggle | UI sort active days | Draft |
| Salvar alterações | Submit | Save | Store require at least one day, blank name retains existing | Feedback |
| Specialty name and color | Text and select | Edit | UI choose honeydew, soft blue, lavender, apricot or sage | Catalog draft |
| Adicionar ao catálogo | Submit | Add | Store require name, derive six-character short name, clear successful input | Catalog or error |

```mermaid
flowchart LR
  Form --> Save -->|No days| Form
  Save --> Clinic
  Catalog --> Add -->|Valid| Catalog
  Add -->|Blank| Error
```

### Users and permissions

**Route & file path**

`/app/[clinicId]/settings/users`

- `frontend/app/(workspace)/app/[clinicId]/settings/users/page.tsx`
- `frontend/components/workspace/settings/settings-tabs.tsx`
- `frontend/components/workspace/settings/users-permissions-view.tsx`

**Purpose** — Simulate inviting and managing up to three Gerentes per clinic.

```text
+------------------------------------------------------+
| [Clinic] [Users] [Audit] [Trash]                     |
| Manager count   [Name] [Email] [Invite]              |
| Member card       role             [Revoke]          |
| [Edit clinic] [Records] [Low] [Medium]               |
| Delegation status / actor / time   [Grant or revoke] |
+------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Clínica e horários, Usuários e permissões, Auditoria, Lixeira | Tab links | Choose | Nav highlight exact path | settings, settings/users, settings/audit, settings/trash |
| Manager name, email, Convidar gerente | Invite form | Enter and submit | Store require name and @, add member and clear fields, disable form at three | Feedback and updated count |
| Edit clinic, manage records, approve low, approve medium | Checkboxes | Toggle individually | Store update permission booleans immediately, disabled for Gestor | Member card |
| Conceder / Revogar delegação | Gerente button | Toggle | Store member high-impact grant and attribution or revoke | Member status |
| Revogar acesso | Gerente button | Select | Store remove member immediately | Slot available |

```mermaid
flowchart LR
  Invite -->|Valid| Member --> Permissions --> Member
  Member --> Delegate --> Member
  Member -->|Remove| Invite
  Invite -->|Three managers| Disabled -->|Remove one| Invite
```

### Audit log

**Route & file path**

`/app/[clinicId]/settings/audit`

- `frontend/app/(workspace)/app/[clinicId]/settings/audit/page.tsx`
- `frontend/components/workspace/settings/settings-tabs.tsx`
- `frontend/components/workspace/settings/audit-log-view.tsx`

**Purpose** — Inspect local action history and schedule versions.

```text
+---------------------------------------------------+
| [Clinic] [Users] [Audit] [Trash]                  |
| [Search action, actor or detail] [Origin]         |
| time / actor / origin / action / detail / version |
+---------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Clínica e horários, Usuários e permissões, Auditoria, Lixeira | Tab links | Choose | Nav highlight exact path | settings, settings/users, settings/audit, settings/trash |
| Search | Input | Type or clear | UI case-insensitive action, actor or detail match | Filtered table |
| Origin | Select | All, Manual, Motor or IA | UI combine with query | Rows or empty body |

### Trash and recovery

**Route & file path**

`/app/[clinicId]/settings/trash`

- `frontend/app/(workspace)/app/[clinicId]/settings/trash/page.tsx`
- `frontend/components/workspace/settings/settings-tabs.tsx`
- `frontend/components/workspace/settings/trash-recovery-view.tsx`

**Purpose** — Inspect the displayed 30-day recovery window and restore deleted items.

```text
+------------------------------------------------------+
| [Clinic] [Users] [Audit] [Trash]                     |
| Recovery notice / feedback                           |
| type, remaining days, name, detail, actor  [Restore] |
| or Lixeira vazia                                     |
+------------------------------------------------------+
```

| Element | Type | User Action | Current Behavior (State / Mock / API) | Next State / Destination |
|---|---|---|---|---|
| Clínica e horários, Usuários e permissões, Auditoria, Lixeira | Tab links | Choose | Nav highlight exact path | settings, settings/users, settings/audit, settings/trash |
| Restaurar com revalidação on session | Button | Restore | Store validate against current schedule, block on violation | Error or restored session and updated list |
| Same on patient or professional | Button | Restore | Store reinsert record payload only | Updated or empty list |

```mermaid
flowchart LR
  Item --> Kind{Session?}
  Kind -->|Yes| Validate -->|Blocked| Item
  Validate -->|Valid| Restore
  Kind -->|No| Restore --> List
```

## 3. Frontend-to-Backend Integration Summary

### Data inventory and ownership

| Verified boundary | Integration | Remaining dependency |
|---|---|---|
| Identity and entry | Supabase Auth and FastAPI GET /me return verified account context, active links and remaining allowance. | 03 invitations and operational access, 14 live eligibility |
| Setup and recovery | Account-scoped v2 draft, in-memory selector start and atomic POST /clinics with one audit and receipt. GET-only opening after commit. | 04 actual professional capacity, 14 live allocations, 15 deletion and recovery |

**Historical inventory at `e5e7363`.** The prototype frontend definitions are in `frontend/lib/workspace/types.ts`. The operations below refer to `frontend/lib/workspace/store.tsx` unless another file is named. The right column describes integration work inferred from current interactions. It makes no claim about existing server routes or deployed services.

| Data and actions | Current implementation | Integration needed to replace the simulation |
|---|---|---|
| Landing content, example slots and proposals, FAQ categories and questions, pricing copy | Static components and `frontend/lib/content/landing.ts` | None for present behavior |
| Savings inputs, field errors, freed hours, gross and optional net values | `frontend/lib/savings.ts` and component state | None for calculation |
| Name, email, password, current identity and role | Disabled auth forms, simulated actor names and `setRole` | Registration, login, session resolution and server authorization on each workspace read and write |
| Clinic membership, invitation date, manager permissions, delegation actor and timestamp | `inviteClinicManager`, `removeClinicManager`, `updateMemberPermissions`, `toggleMemberHighImpactDelegation`. New managers get records and low-impact approval enabled | Membership reads, authorized invitation delivery and acceptance, atomic three-manager limit, permission updates, revocation and audited delegation |
| Clinics, ID, size, address, emails, timezone, operating days and shifts | `switchClinic`, `createClinic`, `updateClinicSettings`. Onboarding uses sessionStorage key `gradeleve-onboarding-draft-v1`. A new clinic receives three default specialties, an example Gestor and version v1.0 | List permitted clinics, verify URL membership, create clinic and initial owner together, validate settings against existing sessions |
| Specialty name, short name and tint | `addClinicSpecialty`, fixture catalog | Authorized catalog read and create scoped to clinic |
| Sidebar, preferred view, active clinic, demo reset, delegation preview | Browser preferences and test controls | Keep display preferences local if desired. Derive actual authorization from membership. Isolate demo reset from production data |
| Patients, preferred names, guardians, contacts, requirements, availability, active status | `savePatient`, admission commits, directory filters and detail lookup | Authorized list, search, read, create and update, validate demand and weekly windows |
| Professionals, title, qualifications, contract, availability, active status | `saveProfessional` and local directory calculations | Authorized list, read, create and update, validate qualifications and load |
| Mandatory patient–specialty–professional links | `upsertCareLink`, `removeCareLink` | Enforce clinic membership of linked records, qualifications and uniqueness per patient and specialty. Recheck affected sessions |
| Appointment, duration, kind, status, fixed flag, conflict note, schedule version and validation violations | `createManualAppointment`, `moveAppointment`, `deleteAppointment`. `frontend/lib/workspace/validator.ts` checks clinic hours, availability, specialty, mandatory links, patient/staff overlap and move locks | Read a scoped schedule, validate and commit creates, moves, reassignment and removals against a current version. Enforce impact permissions and handle concurrent edits |
| Intake text, extracted JSON, flags and draft | `parsePatientIntakeText` in `frontend/lib/workspace/admission-simulator.ts` uses patterns and inferred windows | If replacing the parser with AI, authorize extraction, validate structured output, retain review before saving |
| Manual allocations, optimized slots, shortfalls, alternatives, run job/solver/domain status | `simulateAdmissionOptimization` greedily scans eligible windows. `commitManualPatientAdmission` inserts scheduled slots. `commitOptimizedAdmission` stores a completed run on decision, plus patient, issue and optional proposal | Revalidate the manual batch atomically. For real optimization, submit an authorized job, run a solver worker, expose status, failure and result, then commit the chosen outcome against the schedule version |
| Proposal, impact, rationale, target IDs, review state and approval requests | Full admission produces low impact, partial medium. `approveProposal` escalates or publishes. `rejectProposal` discards candidate sessions | Read proposals and runs, authorize and revalidate decisions, prevent duplicate decisions, update targets and issues together, deliver approval requests |
| Open issues, priority, origin, descriptions, deep links and resolution | `resolvePendingIssue`, schedule and import mutations | Clinic-scoped queue, authorized resolution and synchronization with underlying conflict, batch or proposal |
| Weekly counts, utilization, vacancy, unmet demand and specialty capacity | `frontend/lib/workspace/metrics.ts` caps available hours per active professional at contract hours, counts scheduled duration without proposals and handles a zero denominator | Supply consistent authorized records or weekly aggregates. Keep calculations local if the complete dataset is available |
| Search results, assistant prompts, messages, allowed intents, reply bullets and links | Search filters in memory. `frontend/lib/workspace/ai-simulator.ts` matches keywords against the clinic | Permission-filter records and issues before returning results. Any remote assistant needs scoped read operations and validated destinations |
| Batch, file names, formats, parser labels, counts, flags, answers and status | `frontend/lib/workspace/import-simulator.ts`, `startImportBatch`, `resolveImportFlag`, `consolidateImportBatch`. Thursday availability and main specialty block consolidation. Possible duplication is a warning | Authorized upload and storage, file validation, parsing/OCR workers, persisted staging and review, deduplication and transactional consolidation |
| Support note, clinic and batch identifiers, request time | `requestHumanImportSupport` stamps batch and writes note into audit | Create an authorized support ticket with minimal metadata and show delivery outcome |
| Deleted item, original payload, actor, deletion and expiry times | `softDeletePatient`, `softDeleteProfessional`, `deleteAppointment`, `restoreDeletedItem` | Enforce delete and restore permissions, consistent related-record policy, expiry check and scheduled purge |
| Audit events, actor, origin, action, detail, time and version | Local audit array with example actors | Server-generated attribution and append-only event writes with authorized filtered reads |
| Undo entries and previous schedule state | `undoLastMove` consumes the latest matching clinic entry from a shared stack of up to ten | For shared state, authorize a version-checked reversal and record the reversal in history |

## 4. Current Gaps & Change Log

### Controls and missing states

**Current limits.** No production purchase source or clinical modules. GET /me omits consumed allocation. With zero links, spare allowance and no surviving evidence, first setup remains available under D41. HIGH-01 and MEDIUM-01 are resolved within this boundary.

**Historical gaps at `e5e7363`**

| Where | Observed behavior and planning consequence |
|---|---|
| Auth and public pages | Both auth submits and all credential fields are disabled. The prototype link works independently. Pricing has no checkout. Footer privacy and terms are copy only. The hero perspective labels and illustrative operations are static. No explicit TODO or FIXME markers were found in app, components or lib. |
| Shell and permissions | Anyone with a workspace URL can switch roles. The XL Gerente toggle uses a global flag independent of member delegation. The four member permission switches save values but do not gate the corresponding screens or decisions. |
| Persistence | Storage failures fall back to in-memory behavior without a visible persistence warning. Demo reset is immediate and can leave a newly created clinic URL pointing at a missing record. Entered records, filenames and audit notes can persist in the browser. Use synthetic data for this prototype. |
| Routing and feedback | Entry and clinic hydration, schedule Suspense, missing clinics and missing records have explicit views. The skip target is absent on the entry and clinic loading/error branches. There are no route-level loading or error files for server operations. Audit filtering has no dedicated no-results message. |
| Schedule | Week navigation shifts a Monday–Friday label based on 21 December 2026 while reusing the same appointments. Hiding openings still leaves clickable desktop blanks. Mobile renders empty hours as available independently of the desktop toggle. A blocked high-impact move has no request action. |
| Schedule integrity | Fixed sessions cannot move but still offer removal. Approval checks impact without rerunning all slot checks. Undo covers moves, manual slot creation, deletion, approval and rejection, restoring appointments, version and issues only. Proposal status, trash and audit can consequently disagree with the restored grid. |
| Intake | Extraction can return up to ten hours while selectors offer zero through six. Returning to step one retains staged manual slots. Manual commit allows zero slots and does not rerun all staged checks. Failed admission commits have no explicit failure branch in the wizard. |
| Alternatives | “Revisar disponibilidade do paciente” with no slots records a pending decision and navigates away. Closing and going back is how to actually revise availability. Staffing and delayed-start choices only record a decision. Partial offers create reviewable proposals. |
| Optimization and assistant | Solver statuses and completed jobs are synthetic. There is no remote progress, retry or worker failure flow. An unmatched patient query containing “paciente” can fall back to the first patient. |
| Import | No file contents are uploaded or parsed. There is no previous-batch picker. Consolidation inserts one generated patient with one hour of demand and fixed windows, regardless of displayed counts, and resolves all import-flag issues for the clinic. Dashboard review can hide an issue without resolving batch flags. Support sends no ticket. |
| Settings and recovery | Clinic settings omit shift times, timezone and institutional email editing after onboarding. Record deletion immediately removes associated sessions and care links. Restoring the person does not recreate them. The countdown does not enforce expiry or purge. Only appointment restoration calls the scheduling validator. |

### Change log

| Date | Revision | Scope | Verification |
|---|---|---|---|
| 2026-12-31 | `2a3dda0` | Verified 01/02 journey, recovery gate and separate future restriction flow | 28 local acceptance checks, 32 browser cases. Lifecycle design only. |
| 2026-12-27 | `e5e7363` | Initial public, auth and workspace wireflow | Static route, control and state review |

When changing a journey, update its screen table, the affected diagram, integration row and gap in the same revision. Record what was verified above.

## Planned Changes & New Ideas

### [Change title]

- Date, owner and status —
- User goal and affected roles —
- Route, component and control —
- Current behavior —
- Proposed states and destinations —
- Data, permissions, endpoint or worker changes —
- Loading, empty, failure and recovery behavior —
- Acceptance checks —
- Open decisions —
- Implementation revision and verification —
