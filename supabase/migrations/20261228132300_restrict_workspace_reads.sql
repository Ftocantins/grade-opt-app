-- The API connection must assume this role inside each transaction.
-- Provision the login separately. Never use a table owner as the API login.
create role gradeleve_api nologin noinherit nobypassrls;

revoke all on schema app from public, anon, authenticated;
revoke all on all tables in schema app from public, anon, authenticated;
grant usage on schema app to gradeleve_api;
grant select on app.profiles, app.clinic_memberships, app.membership_permissions
    to gradeleve_api;
grant select (id, name) on app.clinics to gradeleve_api;

-- After verifying the subject, bind it with
-- SELECT set_config('app.user_id', $1, true) in the transaction doing the reads.
-- PostgreSQL may leave an empty setting after a prior transaction ends.
create function app.current_user_id() returns uuid
language sql stable security invoker
set search_path = pg_catalog
as $$
    select case when pg_input_is_valid(subject, 'uuid') then subject::uuid end
    from (select current_setting('app.user_id', true) as subject) as context;
$$;

revoke all on function app.current_user_id() from public, anon, authenticated;
grant execute on function app.current_user_id() to gradeleve_api;

alter table app.profiles enable row level security;
alter table app.clinic_memberships enable row level security;
alter table app.clinics enable row level security;
alter table app.membership_permissions enable row level security;

create policy own_profile on app.profiles
    for select to gradeleve_api
    using (user_id = (select app.current_user_id()));

-- Keep this policy independent of clinics and permissions to avoid recursion.
create policy own_active_memberships on app.clinic_memberships
    for select to gradeleve_api
    using (user_id = (select app.current_user_id()) and status = 'active');

-- The membership policy scopes both lookups to the current user's active links.
create policy linked_clinics on app.clinics
    for select to gradeleve_api
    using (exists (
        select 1 from app.clinic_memberships m
        where m.clinic_id = clinics.id
    ));

create policy own_enabled_permissions on app.membership_permissions
    for select to gradeleve_api
    using (enabled and exists (
        select 1 from app.clinic_memberships m
        where m.clinic_id = membership_permissions.clinic_id
          and m.user_id = membership_permissions.user_id
    ));
