begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(22);

select ok(p.prosecdef and p.proconfig @> array['search_path=pg_catalog, pg_temp']
    and r.rolname = 'gradeleve_clinic_creator' and not r.rolcanlogin
    and not r.rolsuper and not r.rolbypassrls
    and not has_schema_privilege(r.oid, 'app', 'create')
    and not exists (select from pg_class where relnamespace = 'app'::regnamespace and relowner = r.oid),
    'restricted definer owns the function without owning tables or schema creation rights')
from pg_proc p join pg_roles r on r.oid = p.proowner
where p.oid = 'app.create_clinic(uuid,jsonb,uuid)'::regprocedure;

select ok(not bool_or(has_function_privilege(client, 'app.create_clinic(uuid,jsonb,uuid)', 'execute')
    or pg_has_role(client, 'gradeleve_clinic_creator', 'set')),
    'browser and API roles cannot execute or assume the definer')
from unnest(array['anon','authenticated','gradeleve_api']::name[]) client;

-- The caller and all test grants disappear at rollback.
create role gradeleve_test_caller nologin;
grant gradeleve_test_caller, gradeleve_api, gradeleve_clinic_creator to postgres with set true, inherit false;
grant usage on schema extensions to gradeleve_test_caller, gradeleve_api, gradeleve_clinic_creator;
grant usage on schema app to gradeleve_test_caller;
set local role gradeleve_clinic_creator;
grant execute on function app.create_clinic(uuid,jsonb,uuid) to gradeleve_test_caller;
reset role;

insert into auth.users (id, email) values
    ('11111111-1111-4111-8111-111111111111','creator@example.org'),
    ('22222222-2222-4222-8222-222222222222','other@example.org');

create temp table input as
select gen_random_uuid() as key, gen_random_uuid() as request_id,
    jsonb_build_object('name','Local','address',null,'contact_email','clinic@example.org',
        'institutional_email',null,'professional_count_estimate',0,'timezone','America/Sao_Paulo',
        'operating_hours',jsonb_agg(jsonb_build_object('weekday',day,'start',opening,'end',closing)
            order by day,opening)) as payload
from generate_series(1,5) day cross join (values ('08:00','12:00'),('13:00','18:00')) shifts(opening,closing);
grant select on input to gradeleve_test_caller;

set local role gradeleve_api;
select throws_ok($$select * from app.create_clinic(gen_random_uuid(),'{}',gen_random_uuid())$$,
    '42501', null, 'runtime execution denied');
select throws_ok($$insert into app.clinics default values$$, '42501', null, 'direct runtime write denied');
reset role;

set local role gradeleve_test_caller;
select throws_ok($$select app.create_clinic(key,payload,request_id) from input$$,
    '42501','access_denied','missing actor denied');
set local app.user_id = 'invalid';
select throws_ok($$select app.create_clinic(key,payload,request_id) from input$$,
    '42501','access_denied','malformed actor denied');
set local app.user_id = '11111111-1111-4111-8111-111111111111';
set local app.clinic_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select throws_ok($$select app.create_clinic(key,payload || '{"role":"gestor"}',request_id) from input$$,
    '22023',null,'caller cannot supply authority');
select throws_ok($$select app.create_clinic(key,payload || '{"operating_hours":[]}',request_id) from input$$,
    '22023',null,'empty hours rejected');
select throws_ok($$select app.create_clinic(key,jsonb_set(payload,'{operating_hours,0,start}','"06:00"'),
    request_id) from input$$,'23514',null,'invalid hours abort the statement');
select is(current_setting('app.clinic_id'),'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','failure restores scope');
create temp table result as select made.* from input i
cross join lateral app.create_clinic(i.key,i.payload,i.request_id) made;
select is(current_setting('app.clinic_id'),'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','success restores scope');
reset role;

select is(count(*),1::bigint,'only successful creation persists') from app.clinics;
select is(count(*),1::bigint,'generated clinic, verified actor and active Gestor')
from result r join app.clinics c on c.id = r.clinic_id
join app.clinic_memberships m using (clinic_id)
where c.id <> current_setting('app.clinic_id')::uuid and c.name = 'Local'
    and c.professional_count_estimate = 0 and c.address is null
    and m.user_id = r.creator_user_id and m.user_id = app.current_user_id()
    and m.role = 'gestor' and m.status = 'active' and not r.replay;
select is(count(*),10::bigint,'five split days') from app.clinic_hours join result using (clinic_id);
select is(count(*),1::bigint,'single matching audit') from app.audit_events a
join result using (clinic_id) cross join input i
where a.actor_id = creator_user_id and a.request_id = i.request_id;
select is(count(*),1::bigint,'receipt binds actor, key and exact normalized payload')
from app.clinic_creation_receipts r join result using (clinic_id) cross join input i
where r.actor_id = creator_user_id and r.idempotency_key = i.key
    and r.payload_digest = sha256(convert_to(i.payload::text,'UTF8'));

set local role gradeleve_clinic_creator;
select is(count(clinic_id),1::bigint,'own receipt visible') from app.clinic_creation_receipts;
select throws_ok($$insert into app.clinic_hours values (gen_random_uuid(),1,'08:00','12:00')$$,
    '42501',null,'cannot write hours outside generated scope');
select throws_ok($$insert into app.clinic_memberships (clinic_id,user_id,role,status)
    values (current_setting('app.clinic_id')::uuid,app.current_user_id(),'gerente','active')$$,
    '42501',null,'cannot create Gerente membership');
select throws_ok($$insert into app.clinic_memberships (clinic_id,user_id,role,status)
    values (current_setting('app.clinic_id')::uuid,gen_random_uuid(),'gestor','active')$$,
    '42501',null,'cannot create membership for another actor');
set local app.user_id = '22222222-2222-4222-8222-222222222222';
select is(count(clinic_id),0::bigint,'foreign receipt hidden') from app.clinic_creation_receipts;
select is(count(clinic_id),0::bigint,'foreign membership hidden') from app.clinic_memberships;
select * from finish();
rollback;
