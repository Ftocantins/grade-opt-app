create role gradeleve_clinic_creator nologin noinherit nobypassrls;
grant usage on schema app to gradeleve_clinic_creator;
grant execute on function app.current_user_id() to gradeleve_clinic_creator;

grant insert (id, name, address, contact_email, institutional_email, professional_count_estimate, timezone)
    on app.clinics to gradeleve_clinic_creator;
grant insert (clinic_id, user_id, role, status), select (clinic_id, user_id, status)
    on app.clinic_memberships to gradeleve_clinic_creator;
grant insert on app.clinic_hours to gradeleve_clinic_creator;
grant insert (clinic_id, actor_id, action, origin, target_id, request_id)
    on app.audit_events to gradeleve_clinic_creator;
grant insert (actor_id, idempotency_key, payload_digest, clinic_id),
      select (actor_id, idempotency_key, payload_digest, clinic_id)
    on app.clinic_creation_receipts to gradeleve_clinic_creator;

create policy create_scoped_clinic on app.clinics
    for insert to gradeleve_clinic_creator with check (
        (select app.current_user_id()) is not null
        and id::text = (select current_setting('app.clinic_id', true))
    );

create policy create_own_gestor on app.clinic_memberships
    for insert to gradeleve_clinic_creator with check (
        clinic_id::text = (select current_setting('app.clinic_id', true))
        and user_id = (select app.current_user_id())
        and role = 'gestor' and status = 'active'
    );

create policy create_scoped_hours on app.clinic_hours
    for insert to gradeleve_clinic_creator with check (
        (select app.current_user_id()) is not null
        and clinic_id::text = (select current_setting('app.clinic_id', true))
    );

create policy record_own_creation on app.audit_events
    for insert to gradeleve_clinic_creator with check (
        clinic_id::text = (select current_setting('app.clinic_id', true))
        and actor_id = (select app.current_user_id())
    );

create policy create_own_receipt on app.clinic_creation_receipts
    for insert to gradeleve_clinic_creator with check (
        clinic_id::text = (select current_setting('app.clinic_id', true))
        and actor_id = (select app.current_user_id())
    );

create policy read_own_receipt on app.clinic_creation_receipts
    for select to gradeleve_clinic_creator
    using (actor_id = (select app.current_user_id()));

create policy read_own_active_membership on app.clinic_memberships
    for select to gradeleve_clinic_creator
    using (user_id = (select app.current_user_id()) and status = 'active');

-- 02-D2a accepts the normalized seven-field payload. Keep execution private
-- until 02-D2b guards these writes with replay and subscription allocation.
create function app.create_clinic(key uuid, payload jsonb, request_id uuid)
returns table (clinic_id uuid, creator_user_id uuid, replay boolean)
language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    actor constant uuid := app.current_user_id();
    prior_scope constant text := current_setting('app.clinic_id', true);
    new_id constant uuid := gen_random_uuid();
    fields constant text[] := array['name', 'address', 'contact_email', 'institutional_email',
                                    'professional_count_estimate', 'timezone', 'operating_hours'];
    hours constant jsonb := payload -> 'operating_hours';
    written integer;
begin
    if actor is null then
        raise insufficient_privilege using message = 'access_denied';
    end if;
    if key is null or request_id is null
       or jsonb_typeof(payload) is distinct from 'object'
       or not (payload ?& fields) or payload - fields <> '{}'::jsonb
       or jsonb_typeof(hours) is distinct from 'array'
       or jsonb_array_length(hours) not between 1 and 91 then
        raise invalid_parameter_value using message = 'invalid_clinic_payload';
    end if;

    perform set_config('app.clinic_id', new_id::text, true);
    insert into app.clinics (id, name, address, contact_email, institutional_email,
                             professional_count_estimate, timezone)
    values (new_id, payload ->> 'name', payload ->> 'address', payload ->> 'contact_email',
            payload ->> 'institutional_email', (payload ->> 'professional_count_estimate')::smallint,
            payload ->> 'timezone');

    insert into app.clinic_memberships (clinic_id, user_id, role, status)
    values (new_id, actor, 'gestor', 'active');

    insert into app.clinic_hours (clinic_id, weekday, start_local, end_local)
    select new_id, h.weekday, h."start", h."end"
    from jsonb_to_recordset(hours) as h(weekday smallint, "start" time, "end" time);
    get diagnostics written = row_count;
    if written <> jsonb_array_length(hours) then
        raise exception 'clinic_hours_count_mismatch';
    end if;

    insert into app.audit_events (clinic_id, actor_id, action, origin, target_id, request_id)
    values (new_id, actor, 'clinic.created', 'manual', new_id, request_id);

    insert into app.clinic_creation_receipts (actor_id, idempotency_key, payload_digest, clinic_id)
    values (actor, key, sha256(convert_to(payload::text, 'UTF8')), new_id);

    perform set_config('app.clinic_id', coalesce(prior_scope, ''), true);
    return query select new_id, actor, false;
end;
$$;

revoke all on function app.create_clinic(uuid, jsonb, uuid)
    from public, anon, authenticated, gradeleve_api;
-- Only the ownership transfer needs schema CREATE and SET ROLE.
grant gradeleve_clinic_creator to postgres with set true, inherit false;
grant create on schema app to gradeleve_clinic_creator;
alter function app.create_clinic(uuid, jsonb, uuid) owner to gradeleve_clinic_creator;
revoke create on schema app from gradeleve_clinic_creator;
revoke gradeleve_clinic_creator from postgres;
