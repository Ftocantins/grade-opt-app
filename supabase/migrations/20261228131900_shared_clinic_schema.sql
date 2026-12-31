create schema app;

create table app.profiles (
    user_id uuid primary key references auth.users (id),
    full_name text,
    created_at timestamptz not null default now()
);

create table app.clinics (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(name) between 1 and 120
        and name !~ '^[[:space:]]|[[:space:]]$'),
    address text check (char_length(address) between 1 and 300
        and address !~ '^[[:space:]]|[[:space:]]$'),
    contact_email text not null check (char_length(contact_email) between 1 and 254
        and contact_email !~ '[[:space:]]'),
    institutional_email text check (char_length(institutional_email) between 1 and 254
        and institutional_email !~ '[[:space:]]'),
    professional_count_estimate smallint check (professional_count_estimate between 0 and 200),
    timezone text not null check (timezone <> '' and timezone !~ '[[:space:]]'),
    created_at timestamptz not null default now()
);

create table app.clinic_memberships (
    clinic_id uuid not null references app.clinics (id),
    user_id uuid not null references auth.users (id),
    role text not null check (role in ('gestor', 'gerente')),
    status text not null check (status in ('active', 'revoked')),
    created_at timestamptz not null default now(),
    primary key (clinic_id, user_id)
);

create index clinic_memberships_user_status_clinic_idx
    on app.clinic_memberships (user_id, status, clinic_id);

create table app.membership_permissions (
    clinic_id uuid not null,
    user_id uuid not null,
    permission text not null,
    enabled boolean not null default false,
    primary key (clinic_id, user_id, permission),
    foreign key (clinic_id, user_id) references app.clinic_memberships (clinic_id, user_id)
);
