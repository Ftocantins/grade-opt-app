begin;
create extension if not exists pgtap with schema extensions;
set local search_path = app, extensions, public;
select plan(31);

insert into auth.users (id, email) values
    ('11111111-1111-4111-8111-111111111111', 'one@example.org'),
    ('22222222-2222-4222-8222-222222222222', 'two@example.org');
insert into clinics (name, contact_email, timezone)
select label, 'test@example.org', 'America/Sao_Paulo'
from unnest(array['A', 'B', 'C']) label;

prepare hours(smallint, time, time) as
    insert into clinic_hours select id, $1, $2, $3 from clinics where name = 'A';

execute hours(1, '07:00', '12:00');
execute hours(1, '13:00', '20:00');
execute hours(7, '07:00', '20:00');
insert into clinic_hours select id, 1, '07:00', '20:00' from clinics where name = 'B';
select is(count(*), 4::bigint, 'split shifts and independent clinics and weekdays')
from clinic_hours;
select lives_ok($$execute hours(1, '12:00', '13:00')$$, 'noon may touch both shifts');
select throws_ok($$execute hours(1, '11:00', '14:00')$$, '23P01', null, 'reject partial overlap');
select throws_ok($$execute hours(7, '08:00', '10:00')$$, '23P01', null, 'reject contained interval');
select throws_ok($$execute hours(1, '07:00', '12:00')$$, '23505', null, 'reject duplicate start');
select throws_ok(format('execute hours(%s, %L, %L)', day, opening, closing),
    '23514', null, reason)
from (values
    (0, '08:00', '09:00', 'weekday below Monday'),
    (8, '08:00', '09:00', 'weekday above Sunday'),
    (2, '06:00', '08:00', 'opens too early'),
    (2, '19:00', '21:00', 'closes too late'),
    (2, '10:00', '10:00', 'empty interval'),
    (2, '12:00', '10:00', 'reversed interval'),
    (2, '08:30', '11:00', 'fractional start'),
    (2, '08:00', '11:00:00.000001', 'fractional end')
) as invalid(day, opening, closing, reason);
select throws_ok($$insert into clinic_hours values (gen_random_uuid(), 1, '07:00', '08:00')$$,
    '23503', null, 'hours require an existing clinic');
deallocate hours;

prepare receipt(text, text, uuid) as
    insert into clinic_creation_receipts (actor_id, idempotency_key, payload_digest, clinic_id)
    select u.id, $3, sha256('test'::bytea), c.id
    from auth.users u cross join clinics c where u.email = $1 and c.name = $2;
execute receipt('one@example.org', 'A', '33333333-3333-4333-8333-333333333333');
execute receipt('two@example.org', 'B', '33333333-3333-4333-8333-333333333333');
select is(count(*), 2::bigint, 'different actors may reuse the same key')
from clinic_creation_receipts where created_at = now();
select throws_ok($$execute receipt('one@example.org', 'C', '33333333-3333-4333-8333-333333333333')$$,
    '23505', null, 'actor and key identify one receipt');
select throws_ok($$execute receipt('two@example.org', 'A', gen_random_uuid())$$,
    '23505', null, 'only one receipt per clinic');
select throws_ok($$update clinic_creation_receipts set payload_digest = 'short'::bytea$$,
    '23514', null, 'require a SHA-256 sized digest');
select throws_ok($$update clinic_creation_receipts set actor_id = gen_random_uuid()$$,
    '23503', null, 'receipt requires an existing user');
select throws_ok($$update clinic_creation_receipts set clinic_id = gen_random_uuid()$$,
    '23503', null, 'receipt requires an existing clinic');
deallocate receipt;

insert into audit_events (clinic_id, actor_id, action, origin, target_id, request_id)
select clinic_id, actor_id, 'clinic.created', 'manual', clinic_id, gen_random_uuid()
from clinic_creation_receipts;
select is(count(distinct id), 2::bigint, 'creation events have generated IDs and timestamps')
from audit_events where created_at = now();
select throws_ok($$insert into audit_events (clinic_id, actor_id, action, origin, target_id, request_id)
    select clinic_id, actor_id, action, origin, target_id, gen_random_uuid() from audit_events$$,
    '23505', null, 'a second request cannot duplicate a clinic creation event');
select throws_ok($$update audit_events set target_id = gen_random_uuid()$$,
    '23514', null, 'target must match clinic');
select throws_ok($$update audit_events set action = 'other'$$,
    '23514', null, 'only clinic creation is defined');
select throws_ok($$update audit_events set origin = 'other'$$,
    '23514', null, 'creation is manual');
select throws_ok($$update audit_events set request_id = null$$,
    '23502', null, 'request ID required');
select throws_ok($$update audit_events set actor_id = gen_random_uuid()$$,
    '23503', null, 'audit actor must exist');

-- Verify RLS separately from the absence of runtime grants.
select ok(not bool_or(has_any_column_privilege('gradeleve_api', oid, 'select')),
    'API cannot directly read hours, receipts or audit')
from pg_class where relnamespace = 'app'::regnamespace
    and relname in ('clinic_hours', 'clinic_creation_receipts', 'audit_events');
grant gradeleve_api to postgres with set true, inherit false;
grant usage on schema extensions to gradeleve_api;
grant select on clinic_hours, clinic_creation_receipts, audit_events to gradeleve_api;
set local role gradeleve_api;
set local app.user_id = '11111111-1111-4111-8111-111111111111';
select is(count(*), 0::bigint, 'RLS hides hours') from clinic_hours;
select is(count(*), 0::bigint, 'RLS hides even own receipts') from clinic_creation_receipts;
select is(count(*), 0::bigint, 'RLS hides audit events') from audit_events;
select * from finish();
rollback;
