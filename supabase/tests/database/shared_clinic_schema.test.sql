begin;
create extension if not exists pgtap with schema extensions;
set local search_path = app, extensions, public;
select plan(21);

select tables_are('app', array[
    'profiles', 'clinics', 'clinic_memberships', 'membership_permissions',
    'clinic_hours', 'clinic_creation_receipts', 'audit_events'
]);
select has_index('app', 'clinic_memberships', 'clinic_memberships_user_status_clinic_idx',
    array['user_id', 'status', 'clinic_id'], 'membership lookup index follows user and status');

insert into auth.users (id, email) values
    ('11111111-1111-4111-8111-111111111111', 'one@example.org'),
    ('22222222-2222-4222-8222-222222222222', 'two@example.org');

insert into profiles (user_id) values ('11111111-1111-4111-8111-111111111111');
select ok(full_name is null and created_at = now(), 'profile name is optional') from profiles;
select throws_ok($$insert into profiles (user_id) values (gen_random_uuid())$$,
    '23503', null, 'profile must reference an auth user');

-- Duplicate names and both estimate endpoints are valid.
insert into clinics (name, contact_email, timezone, professional_count_estimate) values
    ('Test', 'one@example.org', 'America/Sao_Paulo', 0),
    ('Test', 'two@example.org', 'America/Sao_Paulo', 200);
select is(count(distinct id), 2::bigint, 'generated clinic IDs are independent of name')
    from clinics where created_at = now();
update clinics set professional_count_estimate = null where professional_count_estimate = 0;
select is(count(*), 1::bigint, 'estimate can be omitted')
    from clinics where professional_count_estimate is null;
select throws_ok($$update clinics set professional_count_estimate = -1$$,
    '23514', null, 'reject negative estimate');
select throws_ok($$update clinics set professional_count_estimate = 201$$,
    '23514', null, 'reject estimate above 200');
select throws_ok($$update clinics set name = ' Test'$$, '23514', null, 'require trimmed name');
select throws_ok($$update clinics set name = repeat('a', 121)$$, '23514', null, 'limit name');
select throws_ok($$update clinics set address = repeat('a', 301)$$, '23514', null, 'limit address');
select throws_ok($$update clinics set contact_email = null$$, '23502', null, 'require contact');
select throws_ok($$update clinics set institutional_email = repeat('a', 255)$$,
    '23514', null, 'limit institutional email');

-- Only the first user has a profile. Both may hold memberships.
insert into clinic_memberships (clinic_id, user_id, role, status)
select c.id, u.id, case when u.email = 'one@example.org' then 'gestor' else 'gerente' end, 'active'
from clinics c join auth.users u on u.email = c.contact_email;
select is(count(distinct clinic_id), 2::bigint, 'two users linked to separate clinics')
    from clinic_memberships where created_at = now();
select throws_ok($$update clinic_memberships set role = 'admin'$$, '23514', null, 'reject invalid role');
select throws_ok($$update clinic_memberships set status = 'pending'$$, '23514', null, 'reject invalid status');
select throws_ok($$insert into clinic_memberships select * from clinic_memberships$$,
    '23505', null, 'reject duplicate membership');
select throws_ok($$update clinic_memberships set clinic_id = gen_random_uuid()$$,
    '23503', null, 'require existing clinic');

insert into membership_permissions (clinic_id, user_id, permission)
select clinic_id, user_id, 'test' from clinic_memberships;
select is(count(*), 2::bigint, 'permissions default to disabled')
    from membership_permissions where not enabled;
select throws_ok($$insert into membership_permissions select * from membership_permissions$$,
    '23505', null, 'reject duplicate permission');
select throws_ok($$
    insert into membership_permissions (clinic_id, user_id, permission)
    select a.clinic_id, b.user_id, 'test'
    from clinic_memberships a join clinic_memberships b on a.clinic_id <> b.clinic_id
$$, '23503', null, 'reject an existing user paired with the wrong clinic');

select * from finish();
rollback;
