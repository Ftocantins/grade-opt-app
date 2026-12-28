-- Local CLI only. No purchase data is loaded on reset. Never ship as a migration.
create schema local_purchases;
revoke all on schema local_purchases from public, anon, authenticated;
grant usage on schema local_purchases to supabase_auth_admin, gradeleve_api;

create table local_purchases.subscriptions (
    id uuid primary key,
    email text unique not null check (email = lower(btrim(email)) and email like '%@example.org'),
    active boolean not null,
    plan text not null check (plan in ('Essencial', 'Professional', 'Escala', 'Personalizado')),
    custom_limit integer check (custom_limit is null or (custom_limit > 0 and plan = 'Personalizado')),
    clinic_limit integer generated always as (
        case plan when 'Escala' then 3 when 'Personalizado' then custom_limit else 1 end
    ) stored,
    pending_id uuid unique references auth.users(id) on delete set null,
    -- Preserve the binding even if Auth deletes the account or releases its email.
    purchaser_id uuid unique,
    check (pending_id is null or purchaser_id is null)
);

create table local_purchases.allocations (
    clinic_id uuid primary key references app.clinics(id),
    subscription_id uuid not null references local_purchases.subscriptions(id)
);
create index allocations_subscription_idx on local_purchases.allocations (subscription_id);

alter table local_purchases.subscriptions enable row level security;
alter table local_purchases.allocations enable row level security;
grant select, update (pending_id, purchaser_id) on local_purchases.subscriptions to supabase_auth_admin;
create policy auth_lookup on local_purchases.subscriptions for select to supabase_auth_admin
    using (true);
create policy auth_bind on local_purchases.subscriptions for update to supabase_auth_admin
    using (purchaser_id is null) with check (true);

grant select (id, clinic_limit) on local_purchases.subscriptions to gradeleve_api;
create policy own_purchase on local_purchases.subscriptions for select to gradeleve_api
    using (active and purchaser_id = (select app.current_user_id()));
grant select (subscription_id) on local_purchases.allocations to gradeleve_api;
create policy own_allocations on local_purchases.allocations for select to gradeleve_api
    using (subscription_id in (select id from local_purchases.subscriptions));

create function local_purchases.before_user_created(event jsonb) returns jsonb
language sql stable security invoker set search_path = '' as $$
    select case when exists (
        select from local_purchases.subscriptions
        where email = lower(btrim(event #>> '{user,email}'))
          and active and clinic_limit > 0 and purchaser_id is null and pending_id is null
    ) then '{}'::jsonb
    else '{"error":{"http_code":403,"message":"Cadastro indisponível."}}'::jsonb end;
$$;
revoke all on function local_purchases.before_user_created(jsonb) from public, anon, authenticated;
grant execute on function local_purchases.before_user_created(jsonb) to supabase_auth_admin;

-- Reserve an exact account on creation. Only the first confirmation of that
-- account with the original purchase email can consume its reservation.
create function local_purchases.bind_purchase() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
    if tg_op = 'INSERT' then
        update local_purchases.subscriptions
        set pending_id = new.id
        where email = lower(new.email) and active and clinic_limit > 0
          and pending_id is null and purchaser_id is null;
    end if;
    if new.email_confirmed_at is not null and
       (tg_op = 'INSERT' or old.email_confirmed_at is null) then
        update local_purchases.subscriptions
        set pending_id = null, purchaser_id = new.id
        where pending_id = new.id and email = lower(new.email)
          and active and clinic_limit > 0 and purchaser_id is null;
    end if;
    return new;
end;
$$;
revoke all on function local_purchases.bind_purchase() from public, anon, authenticated;
create trigger bind_local_purchase after insert or update of email_confirmed_at on auth.users
    for each row execute function local_purchases.bind_purchase();
