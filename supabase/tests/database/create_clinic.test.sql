begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(31);

select ok(p.prosecdef and p.proconfig @> array['search_path=pg_catalog, pg_temp']
    and r.rolname = 'gradeleve_clinic_creator' and not r.rolcanlogin
    and not r.rolsuper and not r.rolbypassrls
    and not has_schema_privilege(r.oid, 'app', 'create')
    and not exists (select from pg_class where relnamespace = 'app'::regnamespace and relowner = r.oid),
    'restricted definer owns the function without owning tables or schema creation rights')
from pg_proc p join pg_roles r on r.oid = p.proowner
where p.oid = 'app.create_clinic(uuid,jsonb,uuid)'::regprocedure;

select ok(not bool_or(has_function_privilege(client, 'app.create_clinic(uuid,jsonb,uuid)', 'execute')),
    'browser roles cannot execute creation')
from unnest(array['anon','authenticated']::name[]) client;
select ok(not bool_or(pg_has_role(client, 'gradeleve_clinic_creator', 'set')
    or has_function_privilege(client, 'app.lock_clinic_capacity()', 'execute')
    or has_function_privilege(client, 'app.allocate_clinic(uuid,uuid)', 'execute')
    or has_any_column_privilege(client, 'local_purchases.allocations', 'insert,update')
    or has_table_privilege(client, 'local_purchases.allocations', 'delete,truncate')),
    'no direct capacity operations or definer role access')
from unnest(array['anon','authenticated','gradeleve_api']::name[]) client;

grant gradeleve_api, gradeleve_clinic_creator to postgres with set true, inherit false;
grant usage on schema extensions to gradeleve_api, gradeleve_clinic_creator;

insert into local_purchases.subscriptions (id,email,active,plan)
values (gen_random_uuid(),'creator@example.org',true,'Essencial');
insert into auth.users (id, email) values
    ('11111111-1111-4111-8111-111111111111','creator@example.org'),
    ('22222222-2222-4222-8222-222222222222','other@example.org');

update auth.users set email_confirmed_at = now() where email = 'creator@example.org';

create temp table input as
select gen_random_uuid() as key, gen_random_uuid() as request_id,
    jsonb_build_object('name','Local','address',null,'contact_email','clinic@example.org',
        'institutional_email',null,'professional_count_estimate',0,'timezone','America/Sao_Paulo',
        'operating_hours',jsonb_agg(jsonb_build_object('weekday',day,'start',opening,'end',closing)
            order by day,opening)) as payload
from generate_series(1,5) day cross join (values ('08:00','12:00'),('13:00','18:00')) shifts(opening,closing);
grant select on input to gradeleve_api;

set local role gradeleve_api;
select ok(has_function_privilege(current_user, 'app.create_clinic(uuid,jsonb,uuid)', 'execute'),
    'seed permits restricted API execution');
select throws_ok($$insert into app.clinics default values$$, '42501', null, 'direct runtime write denied');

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
-- Simulate an allocation insert suppressed after all application writes.
reset role;
create function pg_temp.skip_allocation() returns trigger language plpgsql as $$
begin
    return null;
end;
$$;
create trigger skip_allocation before insert on local_purchases.allocations
for each row execute function pg_temp.skip_allocation();
set local role gradeleve_api;
select throws_ok($$select app.create_clinic(key,payload,request_id) from input$$,
    'P0001','clinic_allocation_failed','allocation failure aborts creation');
reset role;
drop trigger skip_allocation on local_purchases.allocations;
select is((select count(*) from app.clinics) + (select count(*) from app.clinic_memberships)
    + (select count(*) from app.clinic_hours) + (select count(*) from app.audit_events)
    + (select count(*) from app.clinic_creation_receipts) + (select count(*) from local_purchases.allocations),
    0::bigint, 'no partial creation, receipt or allocation survives');

set local role gradeleve_api;
create temp table result as select made.* from input i
cross join lateral app.create_clinic(i.key,i.payload,i.request_id) made;
select is(current_setting('app.clinic_id'),'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','success restores scope');
select ok(made.replay and made.clinic_id = r.clinic_id and made.creator_user_id = r.creator_user_id,
    'authorized replay precedes full capacity check')
from input i cross join lateral app.create_clinic(i.key,i.payload,gen_random_uuid()) made cross join result r;
select throws_ok($$select app.create_clinic(key,payload || '{"name":"Changed"}',request_id) from input$$,
    'P0001','idempotency_conflict','changed intent conflicts even at capacity');
select throws_ok($$select app.create_clinic(gen_random_uuid(),payload,request_id) from input$$,
    '42501','clinic_limit_reached','fresh key cannot exceed capacity');
set local app.user_id = '22222222-2222-4222-8222-222222222222';
select throws_ok($$select app.create_clinic(key,payload,request_id) from input$$,
    '42501','subscription_required','another actor cannot reuse the receipt or purchase');
set local app.user_id = '11111111-1111-4111-8111-111111111111';
reset role;

select is(count(*),1::bigint,'one matching allocation')
from local_purchases.allocations a join result using (clinic_id)
join local_purchases.subscriptions s on s.id = a.subscription_id and s.purchaser_id = creator_user_id;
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
reset role;
update app.clinic_memberships set status = 'revoked' where user_id = '11111111-1111-4111-8111-111111111111';
set local role gradeleve_api;
set local app.user_id = '11111111-1111-4111-8111-111111111111';
select throws_ok($$select app.create_clinic(key,payload || '{"name":"Changed"}',request_id) from input$$,
    '42501','access_denied','revocation checked before digest conflict');
select * from finish();
rollback;
