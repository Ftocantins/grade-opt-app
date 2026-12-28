-- Exercise transaction boundaries on one physical connection. Only the
-- session-local prepared statement survives. No fixture data is committed.
prepare bind_subject(uuid) as
    select set_config('app.user_id', $1::text, true) is not null;
begin;
execute bind_subject('11111111-1111-4111-8111-111111111111');
commit;

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
-- Test harness only. Keep the API role independent of pgTAP in production.
grant gradeleve_api to postgres with set true, inherit false;
grant usage on schema extensions to gradeleve_api;
select plan(23);

select ok(not rolsuper and not rolbypassrls and not rolcanlogin
    and not exists (select from pg_class where relnamespace = 'app'::regnamespace
                    and relowner = r.oid), 'restricted non-owner role')
from pg_roles r where rolname = 'gradeleve_api';

select ok(bool_and(relrowsecurity), 'RLS enabled on all application tables')
from pg_class where relnamespace = 'app'::regnamespace and relkind = 'r';

select ok(not bool_or(has_schema_privilege(client, 'app', 'usage')
    or has_any_column_privilege(client, c.oid, 'select,insert,update,references')
    or has_table_privilege(client, c.oid, 'delete,truncate,trigger')),
    'browser roles have no direct access, including through PUBLIC')
from pg_class c cross join unnest(array['anon','authenticated']::name[]) client
where c.relnamespace = 'app'::regnamespace and c.relkind = 'r';

select ok(not bool_or(has_any_column_privilege('gradeleve_api', oid, 'insert,update,references')
    or has_table_privilege('gradeleve_api', oid, 'delete,truncate,trigger')),
    'no write privileges on any application table')
from pg_class where relnamespace = 'app'::regnamespace and relkind = 'r';

insert into auth.users (id, email) values
    ('11111111-1111-4111-8111-111111111111', 'a@example.org'),
    ('22222222-2222-4222-8222-222222222222', 'b@example.org');
insert into app.profiles (user_id, full_name) values
    ('11111111-1111-4111-8111-111111111111', 'A'),
    ('22222222-2222-4222-8222-222222222222', 'B');
insert into app.clinics (name, contact_email, timezone)
select label, 'test@example.org', 'America/Sao_Paulo'
from unnest(array['First', 'Shared', 'Second']) label;

-- A has two active links and a revoked link to B's clinic.
insert into app.clinic_memberships (clinic_id, user_id, role, status)
select c.id, p.user_id, 'gerente',
       case when p.full_name = 'A' and c.name = 'Second' then 'revoked' else 'active' end
from app.clinics c cross join app.profiles p
where p.full_name = 'A' or c.name <> 'First';
insert into app.membership_permissions (clinic_id, user_id, permission, enabled)
select m.clinic_id, m.user_id, p.full_name || ':' || c.name, true
from app.clinic_memberships m
join app.profiles p using (user_id)
join app.clinics c on c.id = m.clinic_id;
insert into app.membership_permissions (clinic_id, user_id, permission)
select clinic_id, user_id, 'disabled' from app.clinic_memberships;

set local role gradeleve_api;
select is(current_user::text, 'gradeleve_api', 'queries use the API role');
select is(app.current_user_id(), null::uuid, 'prior committed scope is gone');
select is((select count(*) from app.profiles), 0::bigint, 'no unscoped profiles');
select is((select count(*) from app.clinic_memberships), 0::bigint, 'no unscoped links');
select is((select count(id) from app.clinics), 0::bigint, 'no unscoped clinics');
select is((select count(*) from app.membership_permissions), 0::bigint, 'no unscoped permissions');
set local app.user_id = 'invalid';
select is(app.current_user_id(), null::uuid, 'malformed subject fails closed');
set local app.user_id = '';
select is(app.current_user_id(), null::uuid, 'empty subject fails closed');

execute bind_subject('22222222-2222-4222-8222-222222222222');
select is((select full_name from app.profiles), 'B', 'B sees only own profile');
select is((select array_agg(name order by name) from app.clinics),
    array['Second','Shared'], 'B sees only linked clinics');
select is((select array_agg(permission order by permission) from app.membership_permissions),
    array['B:Second','B:Shared'], 'B cannot see grants for A in a shared clinic');

execute bind_subject('11111111-1111-4111-8111-111111111111');
select is((select full_name from app.profiles), 'A', 'A sees only own profile');
select is((select count(*) from app.clinic_memberships), 2::bigint, 'only active links for A');
select is((select array_agg(name order by name) from app.clinics),
    array['First','Shared'], 'revoked clinic hidden even with other active members');
select is((select array_agg(permission order by permission) from app.membership_permissions),
    array['A:First','A:Shared'], 'disabled, foreign and revoked grants hidden');

select throws_ok('select contact_email from app.clinics', '42501', null, 'no private clinic fields');
select throws_ok('insert into app.profiles default values', '42501', null, 'insert denied');
select throws_ok($$update app.clinic_memberships set role = 'gestor'$$, '42501', null, 'role change denied');
select throws_ok('delete from app.membership_permissions', '42501', null, 'delete denied');

select * from finish();
rollback;
deallocate bind_subject;
