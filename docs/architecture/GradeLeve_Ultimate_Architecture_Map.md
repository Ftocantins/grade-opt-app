# GradeLeve | Ground-truth architecture map

**26 December 2026 • Target design and study guide • Brazilian Portuguese product interface**

GradeLeve helps a therapy clinic fit a patient's weekly treatment into a working schedule while preserving continuity of care. The most important boundary is between **computing a proposal** and **publishing a schedule**. The clinic must be able to keep working while a proposal is calculated, reviewed or rejected.

This is a design reference. It does not claim that the components are deployed. The maps describe different views of the same application. Their order is for navigation.

## Study index

| Question | Map |
|---|---|
| Where does each part run? | [System and decisions](#system-and-decisions) |
| What happens when I click a button? | [Frontend and API](#frontend-and-api) |
| Why can one person see a patient and another cannot? | [Identity and access](#identity-and-access) |
| How is the clinic represented in SQL? | [Database and migrations](#database-and-migrations) |
| How does work continue after I close the tab? | [Queue and worker](#queue-and-worker) |
| Where do progress updates appear? | [Polling and Realtime](#polling-and-realtime) |
| How can the optimizer safely change a week? | [Scheduling and publication](#scheduling-and-publication) |
| How do files, AI, messages and payments fit? | [External services](#external-services) |
| Which tools do I install, configure or operate? | [Tool inventory](#tool-inventory) |
| How do I know the system works? | [Operations and verification](#operations-and-verification) |

## System and decisions

**Confirmed** means the project has selected the component or behavior. **Proposed** identifies an implementation choice in this guide. **Open** means the architecture permits alternatives. **Optional** identifies a feature or tool that can be absent without breaking the scheduling core.

| Building block | Decision | Responsibility |
|---|---|---|
| Interface | Confirmed • Next.js, TypeScript and Vercel | Render public pages, authenticated workflows and patient portal. |
| Identity | Confirmed • Supabase Auth | Verify credentials, issue sessions and refresh access tokens. |
| Business operations | Confirmed • FastAPI on Railway | Decide who may act, validate input, serve queries and publish changes. |
| Data | Confirmed • Supabase PostgreSQL | Persist clinic data, constraints, access policies, revisions and jobs. Railway hosts compute only. |
| Schema control | Selected for this design • Supabase CLI | Keep one versioned SQL migration history including functions, grants and row policies. |
| Durable queue | Core requirement • proposed Supabase Queues powered by PGMQ | Hand off work reliably inside the same PostgreSQL database. No Redis dependency. |
| Worker | Confirmed • private Railway service | Execute slow tasks outside HTTP requests. No public endpoint. |
| Optimizer | Confirmed • Python OR-Tools CP-SAT | Compute feasible allocations and explain shortfalls through structured results. |
| Live feedback | Open • API polling or private Supabase Realtime Broadcast | Both use the same persisted status and authorized API read. |
| Payments | Confirmed • Stripe only | Checkout, subscriptions, customer portal and verified events. |
| Imports and assistant | Product scope • proposed private Supabase Storage and OpenAI API | Stage files, extract drafts and explain scoped facts. Manual workflows remain available. |
| Communications | Internal notices and email. WhatsApp optional | Inform recipients without giving messaging providers control of clinic data. |

### Map A · Deployment

Solid arrows identify ordinary calls or data access. The dashed line is the open update option. The queue lives inside Supabase PostgreSQL. It is drawn separately to show its function.

```mermaid
flowchart TD
    U["Browser · clinic or family"] <-->|"Pages and assets"| V["Vercel · Next.js"]
    U <-->|"Login and session"| A["Supabase Auth"]
    U <-->|"HTTPS and bearer token"| F["Railway · FastAPI"]
    V -->|"Authorized server rendering"| F
    F -->|"Public signing keys"| A
    subgraph SB["Supabase application data"]
      D[("PostgreSQL · business records and jobs")]
      Q["Queues · PGMQ"]
      O["Private Storage"]
    end
    F <-->|"SQL over TLS"| D
    F -->|"Same transaction as job"| Q
    F -->|"File authorization"| O
    W["Railway · private worker"] <-->|"Read and acknowledge"| Q
    W <-->|"Snapshots and results"| D
    W -->|"Read staged file"| O
    W --> C["CP-SAT and validator"]
    D -.-> R["Optional Realtime Broadcast"]
    R -.->|"Refresh hint"| U
```

Stripe, AI and email are shown in the external services section. A direct URL to the worker is unnecessary because the worker initiates the queue read. Railway and Supabase are separate providers. Configure a reachable TLS database connection and choose regions using measured latency.

**Trace one action.** A Gerente clicks “Otimizar”. The browser requests an admission. FastAPI checks the Gerente's permission and commits a job plus a queue message. The worker reads that message and produces a proposal. The browser learns that the job finished, then asks FastAPI for the authorized result. Only a separate publication decision can change the calendar.

## Frontend and API

### What direct frontend database access means

Imagine opening “Pacientes”. With direct access, a browser uses the Supabase JavaScript client to ask the Supabase Data API for patient rows. Supabase translates the request into a database query. In the usual browser setup, the client supplies a publishable key and the user's access token. Database grants and row-level security determine which rows the user can see. The browser does not need a PostgreSQL password to do this.

With the proposed GradeLeve design, the browser asks FastAPI for patients. FastAPI verifies the user, clinic and permission, selects only the permitted fields, queries the database and returns a purpose-built response. This keeps access checks, audit events and scheduling rules in one place.

### Map B · Two ways to load a patient list

```mermaid
flowchart TD
    B["Browser opens Pacientes"] --> A["GradeLeve path · FastAPI"]
    A --> C["Verify clinic and allowed fields"]
    C --> D[("PostgreSQL with row policies")]
    B -.-> X["Alternative · Supabase Data API"]
    X -.-> D
```

| Operation | Proposed browser call | Boundary |
|---|---|---|
| Sign in or refresh | Supabase Auth SDK | Identity only. |
| Read a calendar, edit a patient, approve a proposal | FastAPI | All clinical queries and mutations pass through the API. |
| Upload an authorized file | FastAPI or a short-lived signed Storage upload URL | Restricted to one object. The API verifies completion and ownership. |
| Receive a change hint if Realtime is selected | Private channel | Fetch current details through FastAPI. |
| Read queue messages or run SQL | No browser operation | Restricted to backend roles. |

A protected Next.js server component can also call FastAPI. If it queried Supabase tables itself, it would create another path around the business rules. Keep business tables in an unexposed schema or revoke unnecessary Data API access. Test that an ordinary signed-in account cannot bypass FastAPI using public project settings.

### Frontend building blocks

| Component | What to build or learn |
|---|---|
| Next.js App Router | Route groups for public pages, Auth, clinic workspace and family portal. Layouts share navigation. Server components render suitable initial content. Client components handle drag, selection and live updates. |
| Forms | Typed fields, inline validation, loading, duplicate-submit protection and readable server errors. FastAPI revalidates every request. |
| Data client | Generate TypeScript types from FastAPI OpenAPI. Use fetch with bearer token, cancellation, request IDs and consistent error handling. Avoid blind retries of writes. |
| Client state | Keep selected week, filters and unfinished drag edits local. Key remote data by account, clinic, patient scope and week. Invalidate after publication. Clear private caches on logout and clinic switch. |
| Calendar | Weekly grid, multiple daily intervals, accessible keyboard/form alternatives, previews, conflict messages, change comparisons and version labels. Calendar library remains open. |
| Reliability | Empty, loading, offline, expired-session, forbidden, stale-version and retry states. Avoid globally caching private pages or API responses. |

| Surface | GradeLeve behavior |
|---|---|
| Public | Green, light PT-BR interface with subtle neuroscience references. Landing page for TEA clinics, savings calculator section and page, FAQ, pricing when defined, login and registration. Keep trial conditions configurable. |
| Onboarding | Clinic name, address, contact and institutional emails, optional professional estimate (0–200), time zone and non-overlapping opening intervals. Allow matching emails. Offer assisted import separately and allow skipping it. |
| Dashboard | Show open hours, active and contracted professionals, hours per professional, capacity by specialty, unresolved requests, import issues and admission decisions. Empty clinics get next actions. |
| Weekly calendar | Default clinic week, filters per professional and patient, linked patient detail, multi-day selection, full-time shortcuts for weekdays or all operating days, drag preview and keyboard/form alternative. Restrict shortcuts to operating intervals. Calendar library remains open. |
| Intake | Manual form or reviewed free-text extraction creates typed demand. A manual form may still request optimization. Only explicitly fixed scheduling bypasses the solver. |
| Portal | Separate authorized view of published sessions, pending requests and decision notices. Revocation takes effect on the next protected request. Never expose another patient's timetable, staffing notes or solver alternatives. |

**Dashboard definitions** — For the same week, scope and published revision, available minutes are usable working intervals after blocks and clinic limits. Vacant minutes equal available minus occupied minutes. Occupancy equals booked ÷ available, displayed as unavailable when the denominator is zero. Never double-count a multi-qualified therapist's time across specialties. Report contracted, available, booked and actually delivered time separately. A missed session is never marked delivered. Reschedule against the original care link. Introduce attendance and remuneration together with explicit eligibility rules.

### Backend building blocks

| Layer | Example for a schedule edit |
|---|---|
| HTTP router | Parse method, clinic ID, appointment ID, access token and request identifier. |
| Authentication and authorization dependencies | Resolve the verified user and the exact permission required. |
| Pydantic schemas | Validate timestamps, duration, base revision and allowed fields. Return a stable response shape. |
| Application service | Calculate impact, require approval if needed, invoke the common schedule validator. |
| Data access | Use parameterized queries, a restricted database role and a short transaction. |
| Database safeguards | Check foreign keys, uniqueness, row access, valid intervals and version conflicts. |
| Response and audit | Return the resulting revision or a useful conflict. Record who acted without copying clinical payloads to logs. |

**HTTP vocabulary.** GET reads data. POST requests an action. PATCH edits selected fields. A 202 response means work was accepted. A 401 means authentication failed. A 403 means the caller lacks permission. A 409 signals conflicting state. A 422 identifies invalid input. A 429 asks the caller to slow down.

All business routes below are **proposed contracts**. Prefix clinic-specific routes with /clinics/{clinic_id}. GET /me and POST /clinics are global routes. The API derives the actor from the verified token.

| User action | Client and API | Database effect and visible result |
|---|---|---|
| Register or sign in | Supabase confirmation, login and session refresh, then GET /me | Resolve account and grants. Route to clinic setup, clinic selection or authorized portal. Support recovery and logout. |
| Create clinic | POST /clinics with an idempotency key | Create clinic, hours and Gestor membership together. Return the empty dashboard. No patient or staff prerequisite. |
| Open week | GET /schedule?week=… and GET /dashboard?week=… | Read the same published revision. Return revision IDs so the UI can refresh inconsistent views. |
| Drag or fix a session | POST /schedule/changes with base revision and proposed edit | Validate scope and constraints, show impact or conflict. No optimizer. A rejected drag restores the previous UI state. |
| Add patient | POST /patients, then POST /admissions for confirmed demand in optimized mode | Save patient independently of placement. Snapshot inputs and queue once. Return 202 and a job ID. A pending patient remains visible. |
| Review result | GET /jobs/{id}, then GET /proposals/{id} | Display status, changed appointments, missing minutes and alternatives. Restrict access to the originating clinic. |
| Approve or refuse | POST /proposals/{id}/decision | Bind approval to the exact diff. Rejection leaves the published week intact. Edits require fresh validation and approval. |
| Publish | POST /proposals/{id}/publish or authorized automatic path | Recheck authority and inputs, validate, publish once and refresh calendar, dashboard and pending decisions. |
| Request a change | POST /appointments/{id}/requests | Save request and notify clinic. Current appointment stays active while pending. |
| Decide a request | POST /requests/{id}/decision | On approval, commit the valid session change, decision, audit and internal notice together. On refusal, keep session and notify requester. |

## Identity and access

### Map C · Login and a protected request

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Supabase Auth
    participant F as FastAPI
    participant D as PostgreSQL
    B->>A: Sign in with verified credentials
    A-->>B: Session with access and refresh tokens
    B->>F: GET /me with access token
    F->>A: Retrieve public keys on cache miss
    F->>F: Verify token and extract subject
    F->>D: Resolve own memberships and patient grants
    D-->>F: Authorized contexts
    F-->>B: Clinic selector or portal
    B->>F: Open a specific clinic week
    F->>D: Check current access and read permitted sessions
    D-->>F: Scoped records
    F-->>B: Calendar response and revision
```

**Vocabulary.** A JWT is a signed token. Its subject identifies the account. JWKS exposes public verification keys for asymmetric signing. A membership connects the account to a clinic. A permission allows a particular action. RLS means row-level security, the database rules filtering which records a role may read or change.

Gate account creation at the provider boundary using verified purchase eligibility. PRD-03 adds verified invitations. For 01/02 allow synthetic purchases only in isolated local tests and development. Block production registration pending live verification.

Use the Supabase session helpers for signup, confirmation, login, password recovery, refresh and logout. Configure allowed redirect URLs and a production email sender. Send only the access token to FastAPI. A clinic selected in a URL or a hidden UI button provides no proof of access.

**Authorization sequence**

1. Validate the Supabase access token using an established library, configured issuer, audience, expiry and allowed signing algorithm. With asymmetric keys use cached JWKS and handle key rotation. Reject an unrecognized issuer or key. Never use email as the account key.
2. Resolve the authenticated subject. For account bootstrap, allow only self-profile and membership discovery, eligible clinic creation or valid invitation acceptance in PRD-03. For other operations, check active membership and permission or an explicit patient grant. Treat every URL ID as untrusted.
3. In a database transaction, set verified identity and scope locally. Restrict membership lookup to the caller's own links. Require clinic filters and RLS policies for reads and writes, including WITH CHECK. Use non-owner runtime roles without BYPASSRLS. Missing context must deny access. Test reused pooled connections.
4. Put clinic_id on tenant rows and enforce same-clinic references with composite keys. For portal reads additionally restrict by authorized patient and published version. A clinic filter alone exposes other families. Use a narrow worker claim operation returning only leased job identifiers, then restrict snapshot and result access to that job.
5. Serialize manager invitation acceptance on the clinic row, recheck active count and consume the invitation atomically. Cap active Gerentes at three. Prevent self-escalation and removal of the last Gestor without a valid transfer.

| Actor | Allowed scope |
|---|---|
| Gestor | Clinic administration, invitations, delegated permissions, decisions and publication within the clinic. |
| Gerente | Explicitly delegated actions. Coordination is an interface for this role. Recheck authority at commit. |
| Patient or guardian | Only linked patients' published appointments, internal notices and change/cancellation requests. One account can represent multiple authorized patients. |
| Professional | A scheduling resource by default. Separate professional sign-in remains open. |
| Worker / AI | Worker can complete leased jobs. AI receives only authorized, minimal information and has no database credentials. |

**A subtle integration detail.** A Python SQL connection authenticates as a database role. The bearer token arriving at FastAPI does not automatically set PostgreSQL's user context. For direct SQL, use restricted roles with transaction-local verified user and clinic IDs, plus policies that check membership or patient grants. For example, a policy can read a transaction-local application setting through current_setting with missing values denied. Do not assume auth.uid() is populated on this path. Keep schema ownership and migration privileges separate. Treat application-set context as a safeguard against accidental scope mistakes, never as a substitute for API authorization.

## Database and migrations

### Map D · Clinic relationships

Proposed logical model. Use UUIDs, timestamped events, a clinic time zone and local recurring hours. Store dated sessions as instants with a positive duration. Convert minutes to solver units explicitly. Reject unsupported durations instead of rounding them.

```mermaid
erDiagram
    ACCOUNT ||--o{ MEMBERSHIP : holds
    CLINIC ||--o{ MEMBERSHIP : grants
    ACCOUNT ||--o{ PATIENT_ACCESS : receives
    PATIENT ||--o{ PATIENT_ACCESS : authorizes
    CLINIC ||--o{ PATIENT : serves
    CLINIC ||--o{ PROFESSIONAL : employs
    PATIENT ||--o{ DEMAND : needs
    SPECIALTY ||--o{ DEMAND : defines
    PROFESSIONAL ||--o{ QUALIFICATION : holds
    SPECIALTY ||--o{ QUALIFICATION : defines
    PATIENT ||--o{ CARE_LINK : maintains
    PROFESSIONAL ||--o{ CARE_LINK : maintains
    CLINIC ||--o{ SCHEDULE_VERSION : publishes
    SCHEDULE_VERSION ||--o{ SESSION : contains
    PROFESSIONAL ||--o{ SESSION : delivers
    DEMAND ||--o{ SESSION : fulfills
    SESSION ||--o{ APPOINTMENT_REQUEST : receives
```

| Group | Minimum records and invariants |
|---|---|
| Foundation | profiles keyed by auth.users.id, clinics, clinic_hours, clinic_memberships, membership_permissions, invitations. One membership per user/clinic. Invitations scoped to clinic and intended verified email, expiring and single-use. |
| Care | patients with preferred name, professionals, specialties, qualifications, weekly demands with frequency and duration, effective care links by specialty. Keep individual records separate from logins. |
| Time | Multiple daily availability intervals, blocked periods, shifts, contracted capacity and fixed commitments. Distinguish unknown availability from confirmed free time. |
| Calendar | A clinic-week record points to the published version. Versioned session rows carry stable appointment IDs across revisions, demand, professional, times and state. Scope overlap constraints to the same version and active individual sessions. |
| Decisions | Jobs reference immutable input snapshots, solver configuration and base revision. Proposals contain diffs, deficits, impact and decision state. Record actor, reason, origin, time and affected revisions in audit history. |
| Portal | patient_access grants a verified account access to specific patients, with relationship, approval and revocation. Requests reference stable appointment ID and observed revision. Notifications have recipient and read state. |

Additional records include import batches, source files, unresolved questions, job attempts, subscription state and processed Stripe event IDs. Use the Supabase Auth UUID for accounts. A patient record and a professional record do not require a login.

**Read the diagram.** One patient can have many therapy demands. Each demand identifies one specialty. A professional's qualifications determine eligibility. A care link preserves an existing therapeutic relationship. A session realizes part of a demand within a particular schedule version.

| PostgreSQL building block | GradeLeve example |
|---|---|
| Primary and foreign keys | A session references its demand, professional and version. Composite references prevent crossing clinic boundaries. |
| Constraints | Require positive durations, unique memberships and valid start/end times. Use appropriate exclusion constraints for overlapping individual sessions per resource and version. |
| Indexes | Start with clinic and week, user and membership status, patient grants, active jobs and proposal state. Inspect query plans before adding more. |
| Transaction | Create clinic, operating hours and the creator's Gestor membership together, or roll them all back. |
| Concurrency | Lock the clinic row when assigning limited seats. Compare calendar and input revisions before committing changes. |
| Grants and RLS | Grants determine allowed operations. Policies limit affected rows. Test read, insert, update and delete independently. |
| Views and functions | Aggregate dashboard metrics and encapsulate narrow queue operations. Audit function privileges and search paths. |

### Why use Supabase CLI?

The earlier Alembic recommendation followed the Railway database option. With Supabase hosting PostgreSQL, the CLI fits the project because a single SQL history can describe tables, policies, indexes, extensions, functions and grants. SQLAlchemy can still issue queries at runtime. Avoid having Alembic and Supabase CLI manage the same schema.

| Tool or file | Purpose |
|---|---|
| supabase/config.toml | Local project configuration. Keep secrets outside Git. |
| supabase/migrations/ | Timestamped SQL files reviewed with the application code. |
| supabase/seed.sql | Synthetic clinic fixtures for local development. |
| supabase init and supabase start | Initialize a new local setup if absent and launch local services with Docker. |
| supabase migration new clinic_hours | Create a migration file for review. |
| supabase db reset --local | Rebuild the disposable local database from migrations and seed. This removes local data. |
| supabase db lint and supabase test db | Check SQL and run database tests, including pgTAP policy cases where configured. |
| supabase link and supabase db push | Select the intended remote project and apply reviewed migrations using a single deployment writer. Verify the target and pending changes first. |

If a remote project already contains tables or policies, inventory and reconcile its schema and migration history before applying changes. Keep provider dashboard settings such as redirects and SMTP in an environment checklist. SQL migrations alone cannot reproduce those settings.

**Connection choice.** For long-lived Railway processes, evaluate a direct Supabase connection where network support permits, or Supavisor session mode for IPv4 connectivity. Keep application pools bounded across all processes. Transaction pooling is another option if concurrency warrants it. Verify driver compatibility and avoid relying on session state across transactions. Use a migration-compatible connection for schema changes.

## Queue and worker

**Include the queue in the design now.** The earlier map already proposed queuing work in PostgreSQL. The choice was whether GradeLeve needed a separate Redis service. Supabase Queues provides PostgreSQL-backed messaging through PGMQ, so the app can use a durable queue without operating Redis or writing its own queue from scratch.

| Building block | What it stores or does | Example |
|---|---|---|
| Job record | Business-visible status, clinic, creator, timestamps, attempt, stage and safe error code | Job J42 is running. |
| Immutable snapshot | The minimal authorized input, solver options, calendar revision and input revision | J42 is evaluating week W at revision 12. |
| Queue message | A small reference telling a worker which task to claim | Admission job J42. No patient name or file contents. |
| Worker | Reads a message, claims the attempt, runs the task and persists the result | Compute a placement or parse a staged file. |
| Proposal | A validated, reviewable schedule difference with deficits and required approvals | Four of five sessions fit. |
| Status endpoint | An authorized read of the job record | GET /jobs/J42. |

### Map E · Durable work and recovery

```mermaid
sequenceDiagram
    participant U as Browser
    participant F as FastAPI
    participant D as Postgres and PGMQ
    participant W as Worker
    U->>F: POST admission with idempotency key
    F->>D: Commit snapshot, job and queue message together
    D-->>F: Job J42 persisted
    F-->>U: 202 with job ID and status URL
    W->>D: Read with visibility timeout and claim attempt
    D-->>W: Job reference and scoped input
    W->>W: Solve and validate without holding SQL connection
    W->>D: Commit result and acknowledge message
    U->>F: Read job J42 now or after reopening
    F->>D: Check access and load persisted result
    F-->>U: Reviewable proposal or actionable failure
```

**Implementation contract**

- The API writes the snapshot, job and PGMQ send through the same database transaction. Calling an independent HTTP queue service after a commit would leave a failure gap. Keep queue access server-side through restricted SQL functions.
- Read with a visibility timeout. The message temporarily disappears from other consumers while a worker processes it. A destructive pop before computation would lose the recovery mechanism.
- Size the timeout for the task or renew it. Guard completion with a current attempt token and expiry. If a worker dies, the message can become visible again. Use atomic ownership checks so a late attempt cannot overwrite its successor.
- Make processing idempotent. A repeated request with the same clinic, operation and key returns the original job. Reject a changed payload under that key. Enforce unique proposal outputs. Commit the result and delete or archive the message together when using the same database.
- Retry transient failures with bounded backoff. Preserve terminal errors for inspection. Invalid demand requires correction. A feasible partial offer is a completed computation. Neither should cycle through retries.
- Track queue age, attempt count, worker heartbeat, solve duration and failed jobs. Cap parallel solves and CPU threads. Separate import and solver queues if file processing delays admissions.

**Where a queue helps.** Use it for optimization, document parsing, long-running extraction and retryable external deliveries. Login, ordinary reads, drag validation and a small atomic publication stay synchronous. A queue is useful even at five or six runs per user per day because jobs can outlive an HTTP request or survive a worker restart.

## Polling and Realtime

**Decision remains open.** Store job status in PostgreSQL and expose a permission-checked GET endpoint in either design. A queue delivers work to a worker. Polling or Realtime tells the user when to check what happened. The two decisions are independent.

### Map F · How the same progress reaches the screen

```mermaid
flowchart TD
    W["Worker records stage"] --> D[("Persisted job status")]
    D --> F["FastAPI status endpoint"]
    P["Polling · timer while job active"] -->|"GET status"| F
    D -.->|"Optional database trigger"| R["Private Realtime Broadcast"]
    R -.->|"Refresh hint"| B["Browser subscription"]
    B -->|"GET status on hint or reconnect"| F
    F --> V["Display authorized current state"]
```

| Screen or task | What the person needs | Suitable feedback |
|---|---|---|
| Login, save a form, open a patient | Waiting, success or validation error | Ordinary HTTP response and local loading state. |
| Upload | Bytes transferred, then server processing | Browser upload progress for bytes. Job status for parsing. |
| Import review | Files processed, unresolved questions and partial failures | Polling or Realtime. Counts are meaningful when the total is known. |
| Optimization | “Na fila”, “Calculando”, “Validando”, “Proposta pronta” or a failure | Polling or Realtime. Display elapsed time instead of fabricated percentages. |
| Simultaneous edits | Another staff member published a newer week | Refresh on focus or private notification. Always check the revision on save. |
| Dashboard and portal | Pending approvals and request decisions | Refresh on navigation or focus. Live notifications are useful when several staff work together. |
| Stripe return | Whether the subscription is active | Read backend billing state and briefly recheck while a webhook is pending. |

| Question | API polling | Supabase Realtime with private Broadcast |
|---|---|---|
| Who initiates updates? | Browser repeatedly requests current status. | A committed database change prompts a private event. Browser then fetches current status. |
| What must be built? | Status endpoint, timer, backoff, stop and reconnect behavior. | Same endpoint plus trigger, topic authorization, subscription lifecycle and reconnect handling. |
| How quickly does it feel current? | Usually within the chosen polling interval plus request time. | Often sooner, depending on the connection and event delivery. |
| What happens on a missed update? | The next successful read recovers. | Fetch after joining, reconnecting or returning to the tab. Use a fallback refresh for stalled jobs. |
| Where is access checked? | FastAPI on every read. | Private channel policies and FastAPI on every detail read. |
| What drives cost? | Number of active viewers divided by polling interval, plus query cost. | Open connections, message volume, fan-out and the subsequent API reads. |
| Best fit | Occasional jobs and a preference for fewer moving parts. | Shared calendars, simultaneous operators and timely approval notices. |

**Worked comparison.** With 30 active viewers polling once every three seconds, the API receives about 10 status requests per second. With no active jobs and timers stopped, job polling adds zero. Realtime replaces the periodic checks with connections and event-driven reads. Measure both under the same workload. Neither is intrinsically cheaper.

**Polling design.** Read immediately, then every two to five seconds while visible and active as an initial experiment. Avoid overlapping requests, slow down after failures, stop on terminal states, and recheck on focus. An active-jobs endpoint allows one request to cover multiple jobs.

**Realtime design.** Use authenticated private channels and RLS on realtime.messages. Scope the topic to an authorized user or job, restrict client publishing, and emit a minimal refresh signal using a database trigger. Avoid broadcasting entire job rows or patient details. Channel permissions can be cached during a connection, so a fresh API authorization remains essential. Reconcile after subscription to cover changes that happened before the connection was ready.

**How to choose.** Supabase Realtime is a good candidate if staff need to see each other's publications and approvals promptly. For occasional optimizer feedback alone, polling is simpler. Compare time from database commit to visible update, API traffic, reconnect recovery, permission revocation and operating cost. Keep one status contract so the UI can change transport without changing the solver.

## Scheduling and publication

### Map G · From patient demand to a published week

```mermaid
flowchart TD
    I["Confirmed patient and therapy demand"] --> M{"Fixed appointments?"}
    M -->|"Yes"| V["Validate manual changes"]
    M -->|"No"| J["Snapshot and queue admission"]
    J --> S["Solve and independently verify"]
    S --> F{"Valid candidate?"}
    F -->|"No"| P["Show shortfall, correction or retry"]
    F -->|"Yes"| D["Review exact changes and impact"]
    V -->|"Valid"| D
    V -->|"Conflict"| P
    D --> A{"Authorized to proceed?"}
    A -->|"Pending or refused"| H["Keep current week"]
    A -->|"Yes"| C{"Revision and inputs current?"}
    C -->|"No"| R["Refresh and recompute or revalidate"]
    C -->|"Yes"| T["Commit version, history and notices"]
```

**Publication rule.** Maintain a scheduling input revision that changes when relevant availability, qualifications, links, demand or appointments change. In one short transaction lock the affected clinic-week and revision guard, compare both revisions, recheck the actor, validate the exact candidate, write the new version, advance the pointer, record the decision and create internal notifications. All edits use the same guard. Reject stale work with HTTP 409. Duplicate submissions return the original outcome. Undo after publication creates a compensating revision. A failed external delivery never republishes a week.

**Impact policy** — Low-impact full insertion into free slots may auto-apply only under an explicit delegated policy with no displaced sessions or changed links. Initially default to a confirmation click. Medium impact requires preview, confirmation and notice to the Gestor. High impact requires Gestor approval or explicit delegation. Staffing recommendations require a human decision and updated capacity before rescheduling. Thresholds remain open.

**Example** — A patient needs three weekly speech therapy sessions and two occupational therapy sessions, each 60 minutes. Four fit. Show 180/180 and 60/120 minutes respectively, identify the missing occupational therapy hour and preserve the existing week. If a manager changes the therapist's availability while the proposal is open, reject the old approval and recompute. An accepted partial offer remains visibly short by 60 minutes.

**Hard constraints** — For individual therapy prevent patient and professional overlaps. Enforce specialty qualification, clinic hours, both parties' windows and restrictions, shifts, duration, capacity limits, mandatory care links and fixed sessions. Strict admission fills all requested demand by specialty. Preserve the same therapist on rescheduling. Never silently relax a hard rule.

**Preferences** — Among valid solutions prioritize stable care and minimal disruption, then reduce unusable gaps and balance workload. Document weights and tie-breakers with regression cases. The experimental 5 × 8 grid is a fixture. Derive supported slots from clinic hours and session lengths. Start with one week. Verify what the existing solver actually supports before enabling multiple qualifications, custom masks or hour banks.

| Business outcome | What the user sees | Allowed effect |
|---|---|---|
| full_admission | Full coverage and exact assignments | Apply through publication policy only. |
| counter_offer | Achievable sessions and remaining minutes by specialty | Explicit acceptance, retain unmet demand. |
| manager_action | Extra hours, hiring or permitted moves with projected effect | Record decision. Re-run after a real input change. |
| insufficient_patient_time | Required duration versus usable windows | Request revised availability. Hiring cannot fix this alone. |
| no_permitted_repair | No feasible repair within allowed changes | Leave pending and explain blocking rules. |
| undetermined | Search limit or insufficient evidence | Offer retry or review. Never label this infeasible. |

**Execution state is separate** — queued → running → completed or failed. A completed computation may return no placement. A proposal can remain pending, be declined, become stale or be published. Record solver version, time limit, input revision, validation result and reason codes. Expose stages in Portuguese, for example “Na fila”, “Calculando” and “Aguardando revisão”. Avoid synthetic completion percentages.

**Independent validation.** Convert typed clinic data into solver input, then check resulting assignments again outside the optimization model. Use the same validator for fixed/manual edits. A valid result must pass both structural checks and current business rules. Keep an infeasibility explanation separate from a solver timeout.

**Additional modeling boundaries.** Model recurring availability separately from dated sessions. Preserve fixed appointments when calculating an incremental admission. A reported absence does not count as delivered care. Replacements retain the therapist unless a properly authorized exception is modeled. Treat future discharge dates and a proposed one-to-two-week delay as forecasts until capacity is confirmed. Group sessions, shared rooms and co-treatment require explicit resource rules.

## External services

### Map H · Assisted intake

```mermaid
flowchart TD
    F["Authorized file upload"] --> S["Private temporary Storage"]
    S --> W["Queued parser and extraction"]
    T["Pasted intake text"] --> E["Structured draft"]
    W --> E
    E --> V["Validate schema, duplicates and source"]
    V --> H{"Blocking uncertainty?"}
    H -->|"Yes"| Q["Guided question or manual correction"]
    Q --> V
    H -->|"No"| P["Review and confirm"]
    P --> A["FastAPI saves confirmed inputs"]
    A --> M["Manual schedule or optimization"]
```

**Assisted import** — Preserve the intended five-to-six-file batch, with the exact cap open. Accept CSV, XLSX, PDF and DOCX as parsers become reliable. Validate size and type, stage privately, preserve source location, normalize, deduplicate, flag uncertainty and show a proposed diff. Guided questions and manual edits must update the same draft. Resolve blocking flags before consolidation. “Preciso de assistência humana” sends a minimal support request without automatically attaching documents. Define file expiry and review provider handling before processing real files.

**Assistant** — An authenticated panel can explain an authorized result or prepare a structured draft. Restrict tools to named backend functions, derive clinic scope server-side, validate outputs and require the normal command flow. No raw SQL, unrestricted patient lists or autonomous publication. Apply per-clinic cost limits and avoid logging prompts with patient data.

**File handling.** Use clinic-scoped random object paths, private buckets, size limits, format checks, safe parser limits and temporary access. Treat document instructions as untrusted data. Preserve source file, worksheet, cell or page when available. Distinguish an unreadable file from a patient with no availability. Restrict external model inputs and review provider retention. Reject unsupported scans clearly unless OCR is enabled.

**Communication.** Persist recipient-scoped internal notices with the related decision. Use transactional email for invitations, recovery and minimal support requests. Track delivery independently from publication. If WhatsApp Business is enabled, verify contacts, consent preferences, webhook authenticity and duplicate events. Start with notifications. Never infer clinical authority from a phone number.

### Map I · Stripe subscriptions

```mermaid
sequenceDiagram
participant U as Buyer
    participant F as FastAPI
    participant S as Stripe
    participant D as PostgreSQL
    participant A as Supabase Auth
    U->>F: Choose plan before registration
    F->>S: Create checkout for allowed price
    S-->>U: Hosted checkout
    S->>F: Signed payment event
    F->>D: Deduplicate and record verified purchase
    U->>A: Register with purchase email
    A->>D: Check eligibility before account creation
    A-->>U: Confirm email
    U->>F: Create clinic with confirmed identity
    F->>D: Allocate capacity and create clinic with Gestor atomically
    D-->>F: Committed receipt
    F-->>U: Open authorized clinic
```

This diagram describes the PRD-14 production target. PRD-01/02 exercise only the eligibility and allocation interfaces with local synthetic purchases. Existing accounts retain login and recovery.

**Stripe is the sole payment provider.** A purchaser can hold a subscription before any clinic exists. Each covered clinic consumes one allowance under that subscription. Professional limits apply across its clinics. Purchase alone grants no clinical authority. See [D32–D37](DECISIONS.md). The backend maps an allowed plan to a Stripe Price ID and controls customer linkage. Store the customer ID, subscription ID, price, status, relevant period dates and unique processed event IDs. Keep patient names and clinical details out of payment metadata.

| Building block | Purpose |
|---|---|
| Stripe Products and Prices | Define the commercial plan, amount, currency and recurring interval. |
| POST /billing/checkout-session | Allow initial purchase without a clinic. Validate plan and checkout identity server-side, require billing authority for existing subscriptions and use idempotency keys. |
| POST /billing/portal-session | Create a short-lived route to Stripe's hosted billing management for the correct customer. |
| POST /webhooks/stripe | Authenticate using the webhook signing secret and raw request. Deduplicate deliveries and reconcile out-of-order changes against Stripe. |
| GET /billing/status | Return the synchronized subscription and allowed features. A successful redirect alone grants nothing. |
| Entitlement checks | Apply commercial limits in FastAPI independently of user permissions. A paid plan cannot grant access to someone else's patients. |

Handle checkout completion, subscription updates and deletion, paid invoices and payment failures. If processing is slow, persist a verified event and enqueue it transactionally before acknowledging. Test duplicate delivery, cancellation and recovery. [D44–D48](DECISIONS.md) govern future access during payment failure, restriction, renewal, downgrade and deletion. Keep authentication, clinic permissions, commercial access and independent holds separate. PRD-03/04 establish the shared server check before operational writes. PRD-14 supplies verified live events. PRD-15 coordinates retention and recovery. The billing routes above remain design targets outside the verified 01/02 interfaces.

## Tool inventory

Read each row as a capability. **Core** identifies a required responsibility in this architecture. **Example** identifies a replaceable implementation. **Conditional** applies when its feature is enabled. The libraries are recommendations until checked against the repository lockfiles.

### Workstation and code

| Domain | Tools and documentation | What to learn |
|---|---|---|
| Source control • core | [Git](https://git-scm.com/doc), [GitHub](https://docs.github.com/) | Branches, small diffs, code review, protected secrets and reproducible lockfiles. |
| Frontend runtime • core | [Node.js](https://nodejs.org/en/learn), [npm](https://docs.npmjs.com/) or the repository's existing manager | Install dependencies from the lockfile, run development server, type-check and build. Use one package manager. |
| Frontend • core | [React](https://react.dev/learn), [Next.js](https://nextjs.org/docs), [TypeScript](https://www.typescriptlang.org/docs/) | Components, routing, server versus browser execution, state, requests and response types. |
| UI • examples | [Tailwind CSS](https://tailwindcss.com/docs), [React Hook Form](https://react-hook-form.com/), [Zod](https://zod.dev/), [TanStack Query](https://tanstack.com/query/latest) | Styling, accessible forms, client validation, caching and refresh. Native CSS and fetch can cover simple screens. |
| Calendar • open | [FullCalendar](https://fullcalendar.io/docs), [React Big Calendar](https://github.com/jquense/react-big-calendar), or a custom grid | Compare resource views, licensing, keyboard access, drag precision and therapist density on the same clinic fixture. Choose one. |
| Local Python • core | [Python](https://docs.python.org/3/), venv with pip or [uv](https://docs.astral.sh/uv/) | Reproduce a pinned environment shared by API, worker and tests. |
| Local services • core | [Docker](https://docs.docker.com/), [Supabase CLI](https://supabase.com/docs/reference/cli/introduction) | Run local Supabase and build one backend image with separate API and worker commands. |
| Debugging • core skill | Browser DevTools, FastAPI /docs in development, curl, SQL editor or psql | Trace a request from the Network tab to the API response and a synthetic row. Never paste live tokens into third-party tools. |

### Application runtime

| Domain | Tools and documentation | Responsibility |
|---|---|---|
| Hosting • core | [Vercel](https://vercel.com/docs), [Railway](https://docs.railway.com/) | Set frontend and backend roots, environment variables, build commands, health checks and worker start command. |
| HTTP • core | [FastAPI](https://fastapi.tiangolo.com/), [Pydantic](https://docs.pydantic.dev/), [Uvicorn](https://www.uvicorn.org/) | Routers, validation, dependency injection, generated OpenAPI and ASGI serving. |
| API client • example | [openapi-typescript](https://openapi-ts.dev/) | Generate browser contracts from API schemas. Direct database table types are unnecessary for API-only business access. |
| Identity • core | [Supabase Auth](https://supabase.com/docs/guides/auth), [Supabase SSR](https://supabase.com/docs/guides/auth/server-side), [JWT verification](https://supabase.com/docs/guides/auth/jwts) | Browser and server clients, cookies, callbacks and session refresh. Example Python verifier is PyJWT with cryptography support. |
| SQL • core | [PostgreSQL](https://www.postgresql.org/docs/current/), [SQLAlchemy](https://docs.sqlalchemy.org/), [Psycopg](https://www.psycopg.org/psycopg3/docs/) | SQL, transactions, parameter binding, pooling and database roles. SQLAlchemy and Psycopg are the proposed Python access stack. |
| Database control • core | [Migrations](https://supabase.com/docs/guides/deployment/database-migrations), [connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Data API](https://supabase.com/docs/guides/api/securing-your-api) | Schema history, least privilege, network compatibility and isolation. |
| Queue • core | [Supabase Queues](https://supabase.com/docs/guides/queues), [setup](https://supabase.com/docs/guides/queues/quickstart), [message operations](https://supabase.com/docs/guides/queues/api) | Enable PGMQ, create queues, limit access, read with timeout, acknowledge and recover. |
| Optimization • core | [OR-Tools CP-SAT](https://developers.google.com/optimization/cp/cp_solver) | Integer time units, constraints, objective, search limits, solver statuses and independent validation. |
| Live changes • open | Browser timer and fetch, or [Realtime Broadcast](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes) with [authorization](https://supabase.com/docs/guides/realtime/authorization) | Compare freshness, channel authorization and recovery when disconnected. |
| Files • conditional | [Supabase Storage](https://supabase.com/docs/guides/storage/security/access-control), Python csv, openpyxl, pypdf, python-docx | Private object storage and format-specific parsing. Scanned files may require OCR. |
| AI • conditional | [OpenAI API](https://platform.openai.com/docs/), server-side SDK and Pydantic | Structured extraction, small authorized tools, schema validation, usage limits and human review. |
| Billing • core commercial | [Stripe Checkout](https://docs.stripe.com/payments/checkout), [Customer Portal](https://docs.stripe.com/customer-management), [subscription webhooks](https://docs.stripe.com/billing/subscriptions/webhooks), [Stripe CLI](https://docs.stripe.com/stripe-cli) | Hosted payment flows, subscription state, signed local test events and reconciliation. |
| Email and messaging | [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp), transactional email provider, optional [WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api/) | Authentication mail, invitations, delivery failures, consent and channel separation. Provider choice remains open. |

### Engineering checks and file ownership

| Capability | Suggested tools | What belongs there |
|---|---|---|
| Frontend verification | ESLint, TypeScript, Vitest, React Testing Library, [Playwright](https://playwright.dev/) | UI states, keyboard operation and entire journeys in real browsers. |
| Backend verification | [pytest](https://docs.pytest.org/), HTTPX, Ruff, mypy | API contracts, business rules, solver fixtures, retries and type checks. |
| Database verification | Local Supabase, pgTAP or integration tests with real restricted roles | Schema rebuilds, RLS, permissions, foreign keys, transaction races and queue recovery. |
| Automation | [GitHub Actions](https://docs.github.com/actions) or equivalent | Reproduce builds and tests on pull requests. Restrict migration execution to a controlled deployment job. |
| Observability | Platform logs and metrics, optional [Sentry](https://docs.sentry.io/) | Correlate request, job, attempt and revision IDs. Scrub personal data before reporting. |
| Agent-assisted work | AGENTS.md, scoped Codex or Antigravity tasks, optional read-only development connectors | Record commands, boundaries and acceptance cases. Human review of access policies, billing and migrations remains essential. |

| Repository area | Ownership |
|---|---|
| frontend/app, frontend/components, frontend/lib | Routes, screens, forms, session helpers, typed API client and update transport. |
| backend/main.py, backend/api, backend/core, backend/schemas | Application startup, HTTP routes, authentication, configuration, error handling and contracts. |
| backend/services, backend/solver, backend/workers | Business transactions, pure optimization and background execution. Keep SQL connections out of the solver. |
| backend/tests and frontend tests | Domain fixtures, authorization checks, UI and integration tests. |
| supabase/config.toml, supabase/migrations, supabase/seed.sql | One SQL history and synthetic development data. |
| docs/architecture and docs/database | This map, design decisions, data dictionary and restore instructions. |

## Operations and verification

### Configuration boundaries

| Environment | Appropriate configuration | Exclude |
|---|---|---|
| Browser and Vercel public bundle | Supabase project URL, publishable key and FastAPI base URL | Database passwords, secret keys, webhook secrets and refresh tokens in logs. |
| Railway API | Restricted API database connection, expected JWT issuer and audience, allowed origins, required service credentials | Migration-owner privileges and unnecessary provider credentials. |
| Railway worker | Separate limited database connection, permitted queue operations and file or model credentials only when needed | Public ingress, clinic publication privileges and unrelated payment credentials. |
| Deployment runner | Project reference and protected migration access | Client exposure and routine application use of deployment credentials. |
| Stripe endpoints | Separate test and live signing secrets, registered HTTPS endpoints | Patient identifiers, clinical notes and browser-supplied prices. |

Use separate local, remote test and production configurations. Keep previews isolated from real records. Configure HTTPS, DNS, Auth redirect allowlists, CORS, secure cookies where used, origin checks for cookie-based mutations, request size limits and per-user or clinic rate limits. Maintain an inventory of secrets and practice rotation.

**Operational signals.** Monitor API errors and latency, database pool saturation, queue backlog and oldest message, worker heartbeat, solve time, job retries, stale publications, webhook failures, email delivery and external spend. A healthy API process does not prove a worker is consuming messages. Alert separately on stalled jobs. Test restoration of business records and private files separately. Define tolerable data loss and recovery time with the clinic.

**Required regression cases**

- Race two invitations for the last Gerente slot. Only one succeeds. A Gerente cannot grant themselves approval rights.
- Reuse one pooled connection across clinics. Try another clinic's patient, job, proposal and download IDs. Expect no data leakage or writes.
- Change an assigned therapist's availability after solving. The candidate becomes stale even if the week pointer has not moved.
- Let a worker lease expire, then finish the old attempt. Only the new lease holder can persist the result.
- Approve a cancellation while another user edits the same session. Exactly one revision wins. A rejected request preserves the session.
- Load the test workbook into a safe staging environment. Its 663 reference rows include unresolved issues. Test classification, traceability and blocking behavior separately from known-feasible synthetic solver cases.

**Before real patient data** — Review LGPD responsibilities, purpose, data minimization, provider access, retention and incident response with qualified support. Restrict production access, verify encrypted transport and storage, exercise backup restoration and document recovery targets. Separate test and production credentials, origins, callback URLs and data. Keep tokens, patient names, documents and raw payloads out of logs and agent prompts. Monitor request/job IDs, error rates, queue age, stale proposals and costs. The proposed 30-day deleted-item recovery window still needs approval and is separate from audit and backup retention.


### Study exercises using synthetic data

| Question | Experiment | Expected observation |
|---|---|---|
| Where does the user ID come from? | Inspect the login and /me calls in browser DevTools without copying tokens. | Auth establishes identity. FastAPI returns the permitted clinic contexts. |
| Does the UI enforce security? | Run a test with a valid account from another clinic against the same appointment ID. | The API denies access and direct Data API access cannot expose the row. |
| Is the queue durable? | Pause the local worker, request optimization and close the tab. Restart it and reopen the job. | The job survives and produces at most one accepted result per alternative. |
| How does progress recover? | Disconnect during optimization and reconnect after completion. | Both proposed transports converge on the stored result. |
| Does a migration capture the whole schema? | Rebuild a disposable local database and run authorization tests. | Tables, constraints, functions, queue setup and policies are reproducible. |
| Does payment grant clinical access? | Replay a Stripe test event and open the clinic with an unrelated account. | No duplicate entitlement changes and no permission escalation. |

**Fixture context.** The project's test workbook contains 61 patient rows, 48 professional rows, 8 specialties, 284 demands and 663 reference rows. Its 205 review flags include 28 overlap flags. These counts support import and conflict tests. Use separately verified feasible synthetic schedules to test optimization quality.

**Open decisions.** Polling versus private Broadcast, calendar component, exact approval thresholds, guardian verification, supported session lengths, file retention, email provider, plan pricing and legal retention validation remain open. The database host, API host, Auth provider and Stripe selection are settled.

**Basis.** This rewrite applies the user's latest hosting and payment decisions to the earlier GradeLeve map, consolidated user journey, database and Phase 02 plans, and the original scheduling brief. It preserves the project requirements while labeling proposed libraries and interfaces. It is independent of any claim about repository or deployment status.
