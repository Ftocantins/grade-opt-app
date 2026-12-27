# PRD-01 · Authentication and protected workspace entry

GradeLeve · v1.0 · 27 December 2026 · Implementation specification · UI in pt-BR

Source baseline — WIREFLOW.md at e5e7363, Login preview through Workspace shell, and Architecture Map sections Identity and access, Frontend and API. Resolves UI-01–07 and DOC-01–05, DOC-09 for entry. PRD-02 owns the selector and clinic wizard. These are proposed implementation contracts. Inspect migrations, installed SDKs and existing routes before applying them. Reconcile existing equivalents in place.

## 1. Goal and boundaries

A verified staff account can sign up, recover access, enter only authorized clinics, switch context and sign out. A new account can reach setup without belonging to a clinic. A direct URL must receive the same checks as navigation.

Exclude OAuth, MFA, invitations, member administration, guardians, commercial access, clinic writes and clinical records. Do not connect the synthetic workspace to production. Remove the prototype shortcut, role and delegation toggles, fixture reset and fixture loading from the production build. Until a module has authorized data, show an empty shell or unavailable screen.

Design defaults for this release — email/password with mandatory confirmation, minimum eight characters matching the preview, same-tab clinic preference and explicit clinic selection on a fresh session. These are proposed defaults. Use a stronger provider minimum if configured and mirror it in the form.

## 2. Screen-to-logic mapping

| UI element / action | Frontend state | API endpoint / worker | Database / RLS impact |
|---|---|---|---|
| /sign-up → Criar conta | editing → submitting → check email | Supabase signUp | Auth owns account and credentials |
| /check-email → Reenviar | cooldown or sent | Supabase resend | No business write |
| /auth/confirm → Confirmar | validating → entry or expired | Supabase verifyOtp | Provider session only |
| /login → Entrar | submitting → resolving | signInWithPassword then GET /me | Own profile and active memberships |
| Esqueci minha senha → /forgot-password | sending → generic success | resetPasswordForEmail | Provider delivery only |
| Recovery link → /reset-password | confirmed recovery → saving → login | verifyOtp, updateUser, signOut | Auth owns password |
| /app, refresh, browser back | loading → allowed destination | GET /me | Same scoped read |
| /app/clinics and /app/clinics/new | authenticated without clinic required | GET /me | Own memberships may be empty |
| /app/[clinicId]/* or clinic switch | clear previous view → checking → render or deny | GET /me plus scoped API authorization on each feature request | Active membership and action checks |
| Sair | signing out → /login | Supabase signOut | Clear user-bound UI state |

No worker, queue, application email job, polling or Realtime subscription in this slice.

## 3. Required UI states

| Condition | Render and recovery |
|---|---|
| Initial load or switch | “Verificando acesso…” with aria-busy. Keep protected content unmounted. Include a working skip link to main. |
| Empty memberships | “Você ainda não tem uma clínica.” Link to /app/clinics/new from the selector. |
| Invalid form | Inline Portuguese errors, first invalid field focused. Preserve nonsecret fields. |
| Invalid credentials | “Não foi possível entrar. Confira seus dados.” Offer recovery. |
| Unconfirmed email | Offer resend after provider signals confirmation required. Generic signup and recovery feedback regardless of account existence. |
| Expired or consumed link | “Link inválido ou expirado.” Offer a fresh email for the same flow. |
| 401 | Refresh at most once. Persistent failure clears protected state and redirects to /login with “Sua sessão expirou.” |
| 403, missing or malformed clinic ID | “Clínica indisponível para esta conta.” Link to selector without confirming existence. |
| 429 | Disable resubmit for Retry-After seconds, default 60. Show countdown. |
| Offline, timeout, 5xx | “Não foi possível verificar seu acesso.” Retry manually. Never load fixtures or interpret failure as empty membership. |

Disable repeat submission while pending. Announce errors via role=alert and status via aria-live. Use keyboard-operable controls and appropriate browser autocomplete. Never echo provider diagnostics.

## 4. Sequence

~~~mermaid
sequenceDiagram
    actor U as Staff
    participant F as Next.js
    participant S as Supabase Auth
    participant A as FastAPI
    participant D as PostgreSQL
    U->>F: Entrar
    F->>S: Email and password
    S-->>F: Confirmed session or provider error
    opt Valid session
        F->>A: GET /me with access token
        A->>A: Verify JWT and subject
        alt Invalid token
            A-->>F: 401
            F->>S: Refresh once then retry if successful
        else Verified
            A->>D: Begin and set local user scope
            A->>D: Read own profile and active clinic contexts
            D-->>A: Filtered rows and commit
            A-->>F: 200 with memberships
            F->>F: Check requested clinic and route
        end
    end
~~~

## 5. Hard contracts

### Auth adapter

Use the installed Supabase SSR helpers with request-scoped server clients and a browser client. Persist sessions through the supported cookie flow. Apply refreshed cookies to request and response, use HTTPS in production and disable caching on authenticated responses. Never trust a decoded browser session for authorization. Only the access token goes to FastAPI. Restrict production callbacks to the configured canonical origin. No arbitrary return URLs.

The following JSON maps SDK methods to exact argument lists. Replace example values at runtime. Production emails use a configured sender. Require trimmed valid email up to 254 characters, trimmed full name 1–120 characters and matching new password confirmation on reset. Do not trim passwords. Treat full_name as untrusted display text.

~~~json
{
  "signUp": [{"email":"ana@example.org","password":"example-only-73","options":{"data":{"full_name":"Ana Lima"}}}],
  "resend": [{"type":"signup","email":"ana@example.org"}],
  "signInWithPassword": [{"email":"ana@example.org","password":"example-only-73"}],
  "resetPasswordForEmail": ["ana@example.org"],
  "verifyOtp": [{"token_hash":"example-token-hash","type":"email"}],
  "updateUser": [{"password":"example-only-84"}],
  "signOut": [{"scope":"local"}]
}
~~~

Configure confirmation and recovery email templates to point to the canonical /auth/confirm?token_hash=…&type=email or type=recovery respectively. Allow only these two types and a nonempty token hash. Show a confirmation button before verification to avoid consuming links on prefetch. On click pass the exact type and hash to verifyOtp, clear the URL, and route email to /app or recovery to /reset-password. Suppress referrers, analytics and query logging on these routes. Require successful recovery verification before showing reset. If recovery state is lost, request another link. After reset sign out locally and return to login. Do not claim that local logout invalidates every issued JWT immediately.

Normalize SDK responses at the adapter boundary. Only the following shapes may reach components. Provider session data stays in the auth layer.

~~~json
[
  {"state":"email_sent"},
  {"state":"authenticated"},
  {"state":"recovery_verified"},
  {"state":"password_updated"},
  {"state":"signed_out"},
  {"state":"error","code":"invalid_credentials","retry_after_seconds":null}
]
~~~

Error codes are invalid_credentials, confirmation_required, invalid_link, invalid_input, rate_limited and unavailable. Only rate_limited has a positive integer cooldown. Map existing-account signup and unknown-address recovery responses to email_sent. On logout failure hide protected content, clear application state, show “Não foi possível concluir a saída” and allow retry. On successful logout clear SDK session, application caches and per-user drafts in open tabs via the SDK auth-state listener.

### FastAPI contract shared with PRD-02

Use HTTPS, Authorization: Bearer ACCESS_TOKEN, Accept: application/json and Cache-Control: private, no-store. Restrict browser origins to configured frontend origins. GET /me takes no query or body. No user, email, clinic or role supplied by the browser. Return 200 with exactly these fields.

~~~json
{
  "user":{"id":"11111111-1111-4111-8111-111111111111","email":"ana@example.org","full_name":"Ana Lima"},
  "memberships":[
    {"clinic_id":"22222222-2222-4222-8222-222222222222","clinic_name":"Clínica Horizonte","role":"gestor","permissions":[]}
  ]
}
~~~

IDs are UUID strings. Email comes from verified identity. Full name is string or null, preferring the profile then validated display metadata. No profile row is required at first login. Memberships is an array, empty when appropriate, sorted by clinic name then ID. Roles are gestor or gerente. Permissions is a sorted array of explicit enabled keys, empty until PRD-03. Gestor authority derives from membership. Empty Gerente grants allow only entry and a schedule shell. Deny privileged operations by default.

All FastAPI errors in both PRDs have this envelope. fields is an array of objects with path and code, empty except for validation. request_id is a server-generated UUID. Never include submitted credentials, SQL or raw exception text.

~~~json
{"error":{"code":"unauthenticated","fields":[],"request_id":"33333333-3333-4333-8333-333333333333"}}
~~~

401 unauthenticated for missing, invalid or expired credentials. 403 access_denied for valid identity lacking required scope. 429 rate_limited with Retry-After. 500 internal_error or 503 unavailable for infrastructure failures. PRD-02 adds 409 and 422. Never return 403 for a verified account merely because memberships is empty.

### Routing and revocation

1. Protect all /app paths before rendering. Authorize server reads independently of the layout. Resolve /me again on entry, clinic switch, new session and tab focus. Deduplicate concurrent reads for the same request only.
2. Explicit permitted deep links win. Reject unknown or revoked IDs. A stale preference on /app falls back to /app/clinics. With no preference show the selector even for one membership. Authenticated /login and /sign-up redirect to /app except during recovery.
3. Store only the selected UUID under gradeleve:active:{user_id} in sessionStorage. Gestor opens /app/{id}/dashboard, Gerente /app/{id}/schedule. Bare clinic routes redirect accordingly. On switch preserve a permitted top-level section only, dropping entity IDs, query and fragments. Cancel outdated requests and discard late responses.
4. On revocation clear affected data and preference. On a feature-only denial preserve authorized clinic context. No cross-account cache reuse. Scope cache keys by user and clinic. No automatic replay of writes without their idempotency rules.

### Data ownership and RLS

Use Supabase CLI migrations in order. PRD-01 creates the minimal shared schema below, including clinic columns needed for PRD-02. PRD-02 adds creation-specific tables and write authority. Schema app is private. All listed columns are NOT NULL unless marked optional. Use timestamptz with now() defaults for created_at and server-generated UUIDs for business IDs.

| Table | Columns and invariants | Runtime policy in PRD-01 |
|---|---|---|
| auth.users | Provider-managed id, email, confirmation and metadata | No direct application password or identity writes |
| app.profiles | user_id uuid PK FK auth.users.id, full_name text optional, created_at | SELECT own row only. Optional preexisting profile. No GET side effects. |
| app.clinics | id uuid PK, name text, address text optional, contact_email text, institutional_email text optional, size_band text optional, timezone text, created_at | SELECT id and name for active own memberships only |
| app.clinic_memberships | clinic_id uuid FK clinics.id, user_id uuid FK auth.users.id, role text in gestor/gerente, status text in active/revoked, created_at, PK (clinic_id,user_id) | SELECT own active links only. Index (user_id,status,clinic_id). |
| app.membership_permissions | clinic_id uuid, user_id uuid, permission text, enabled boolean default false, PK (clinic_id,user_id,permission), composite FK to membership | SELECT own enabled grants for active links only |

FastAPI validates signature through a maintained JWT library with configured Supabase issuer, audience authenticated, allowed asymmetric algorithm, cached JWKS, key rotation, expiry, UUID sub and authenticated role. Require confirmed email accounts, disable anonymous login and auto-confirmation in production. Reject anonymous identities. Use provider verification if confirmation cannot be established. Fail closed on verification errors.

Use a non-owner, non-BYPASSRLS runtime role. Enable RLS on every app table. Revoke public, anon and authenticated direct table access. Set app.user_id transaction-locally from verified sub using parameterized set_config with local=true. Missing or empty context denies access. For /me only, list own active links across clinics. Membership policies depend on user scope alone to avoid recursion. Clinic and permission policies may consult those links. Future tenant reads and writes also require transaction-local app.clinic_id and active membership with action permission. Never rely on auth.uid() implicitly on a direct SQL connection. No generic INSERT, UPDATE or DELETE grants here.

## 6. Acceptance and implementation

- [ ] Given a new address, when signup succeeds, then confirmation precedes workspace access and a consumed link cannot be reused.
- [ ] Given an unknown recovery email, when submitted, then the same generic feedback appears as for a known email.
- [ ] Given a valid recovery link, when the password changes, then login accepts the new password and rejects the old one.
- [ ] Given no membership, when /me succeeds, then the selector offers onboarding without a redirect loop.
- [ ] Given two memberships, when the active role changes by clinic, then the correct home opens and previous clinic data disappears.
- [ ] Given a forged URL or simulated role, when access is attempted, then no protected record or fixture appears.
- [ ] Given an expired token, when refresh fails, then exactly one refresh attempt precedes login. A 503 offers retry without logout.
- [ ] Given a pooled connection used for A, when reused for B or without context, then A's links and grants are invisible.
- [ ] Given logout in one tab, when another tab resumes, then protected data is cleared and browser back cannot restore it.

| Session | Bounded deliverable | Verification before handoff |
|---|---|---|
| 01-D1 Data | Create or reconcile five app tables, keys and index | Clean local migration and fixture with two users in separate clinics |
| 01-D2 Data | Grants, RLS and transaction context | SQL tests for self, other, revoked and absent context |
| 01-B1 Backend | Token dependency and safe error envelope | Invalid signature, wrong issuer, expired and anonymous tests |
| 01-B2 Backend | Implement GET /me and deterministic ordering | Response fixtures including empty list and reused connection |
| 01-W Worker | No implementation | Confirm no jobs or queue access |
| 01-F1 Frontend | Wire signup, confirmation, resend and login | Local email round trip and duplicate-submit test |
| 01-F2 Frontend | Recovery, reset, logout and session refresh | Expired link, refresh failure and two-tab logout |
| 01-F3 Frontend | Protected layout, routing and minimal selector handoff | Direct links and role routing, no production demo controls |
| 01-V Verify | Run API, database and browser regression tests | Record commands, results and unresolved configuration, update WIREFLOW.md |

Use isolated local Supabase and synthetic accounts. Never reset a shared database. Production delivery requires configured redirects, email templates and SMTP. Reference [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [password auth](https://supabase.com/docs/guides/auth/passwords) and [JWT verification](https://supabase.com/docs/guides/auth/jwts).
