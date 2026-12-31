create extension if not exists btree_gist with schema extensions;

create table app.clinic_hours (
    clinic_id uuid not null references app.clinics (id),
    weekday smallint not null check (weekday between 1 and 7),
    start_local time not null check (mod(extract(epoch from start_local), 3600) = 0),
    end_local time not null check (mod(extract(epoch from end_local), 3600) = 0),
    primary key (clinic_id, weekday, start_local),
    check (start_local >= time '07:00' and start_local < end_local and end_local <= time '20:00'),
    -- Whole-hour endpoints give exact minutes since local midnight.
    constraint clinic_hours_no_overlap exclude using gist (
        clinic_id with =,
        weekday with =,
        int4range(extract(hour from start_local)::integer * 60,
                  extract(hour from end_local)::integer * 60, '[)') with &&
    )
);

create table app.clinic_creation_receipts (
    actor_id uuid not null references auth.users (id),
    idempotency_key uuid not null,
    payload_digest bytea not null check (octet_length(payload_digest) = 32),
    clinic_id uuid not null unique references app.clinics (id),
    created_at timestamptz not null default now(),
    primary key (actor_id, idempotency_key)
);

create table app.audit_events (
    id uuid primary key default gen_random_uuid(),
    clinic_id uuid not null references app.clinics (id),
    actor_id uuid not null references auth.users (id),
    action text not null check (action = 'clinic.created'),
    origin text not null check (origin = 'manual'),
    target_id uuid not null check (target_id = clinic_id),
    request_id uuid not null,
    created_at timestamptz not null default now()
);

create unique index audit_events_one_creation_per_clinic_idx
    on app.audit_events (clinic_id) where action = 'clinic.created';

-- Default deny until the dedicated creation role has scoped policies.
alter table app.clinic_hours enable row level security;
alter table app.clinic_creation_receipts enable row level security;
alter table app.audit_events enable row level security;

revoke all on app.clinic_hours, app.clinic_creation_receipts, app.audit_events
    from public, anon, authenticated, gradeleve_api;
