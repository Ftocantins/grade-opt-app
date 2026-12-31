begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(10);

insert into local_purchases.subscriptions (id, email, active, plan, custom_limit) values
    (gen_random_uuid(), 'a@example.org', true, 'Essencial', null),
    (gen_random_uuid(), 'b@example.org', true, 'Professional', null),
    (gen_random_uuid(), 'c@example.org', true, 'Escala', null),
    (gen_random_uuid(), 'd@example.org', true, 'Personalizado', 6),
    (gen_random_uuid(), 'e@example.org', true, 'Personalizado', null);

select is((select array_agg(clinic_limit order by email)
           from local_purchases.subscriptions where email ~ '^[a-e]@example[.]org$'),
          array[1,1,3,6,null], 'clinic limits including negotiated and missing custom terms');
select throws_ok($$update local_purchases.subscriptions set custom_limit = 4
                   where email = 'b@example.org'$$, '23514', null, 'fixed tiers cannot be overridden');
select is(local_purchases.before_user_created('{"user":{"email":"A@example.org"}}'),
          '{}'::jsonb, 'eligible email accepts normalized case');
select is(local_purchases.before_user_created('{"user":{"email":"e@example.org"}}')
          #>> '{error,http_code}', '403', 'missing custom terms deny signup');
select is(local_purchases.before_user_created('{"user":{"user_metadata":{"email":"a@example.org"}}}')
          #>> '{error,http_code}', '403', 'metadata cannot substitute for the purchase address');

select ok(not bool_or(has_schema_privilege(client, 'local_purchases', 'usage')
    or has_function_privilege(client, 'local_purchases.before_user_created(jsonb)', 'execute')),
    'no client fixture or hook access')
from unnest(array['anon','authenticated']::name[]) client;
select ok(not has_any_column_privilege('gradeleve_api', 'local_purchases.subscriptions', 'insert,update')
          and not has_column_privilege('gradeleve_api', 'local_purchases.subscriptions', 'email', 'select'),
          'API cannot issue purchases or read purchase emails');

insert into auth.users (id, email) values
    ('11111111-1111-4111-8111-111111111111', 'a@example.org');
update local_purchases.subscriptions set active = false where email = 'a@example.org';
update auth.users set email_confirmed_at = now() where email = 'a@example.org';
select is((select purchaser_id from local_purchases.subscriptions where email = 'a@example.org'),
          null::uuid, 'recheck activity at confirmation');
update auth.users set email = 'b@example.org' where email = 'a@example.org';
select is((select purchaser_id from local_purchases.subscriptions where email = 'b@example.org'),
          null::uuid, 'email changes cannot claim a second purchase');
select is((select count(*) from app.clinic_memberships), 0::bigint,
          'registration never creates a membership or invitation');
select * from finish();
rollback;
