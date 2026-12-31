-- No live entitlement provider yet. Only the local CLI seed supplies these
-- private invoker functions and enables the API entry point.
create function app.lock_clinic_capacity() returns uuid
language plpgsql security invoker set search_path = pg_catalog, pg_temp
as $$
begin
    raise insufficient_privilege using message = 'subscription_required';
end;
$$;

create function app.allocate_clinic(subscription uuid, new_id uuid) returns void
language plpgsql security invoker set search_path = pg_catalog, pg_temp
as $$
begin
    raise insufficient_privilege using message = 'subscription_required';
end;
$$;

revoke all on function app.lock_clinic_capacity(), app.allocate_clinic(uuid, uuid)
    from public, anon, authenticated, gradeleve_api;
grant execute on function app.lock_clinic_capacity(), app.allocate_clinic(uuid, uuid)
    to gradeleve_clinic_creator;

grant gradeleve_clinic_creator to postgres with set true, inherit false;
grant create on schema app to gradeleve_clinic_creator;
set role gradeleve_clinic_creator;

create or replace function app.create_clinic(key uuid, payload jsonb, request_id uuid)
returns table (clinic_id uuid, creator_user_id uuid, replay boolean)
language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    actor constant uuid := app.current_user_id();
    prior_scope constant text := current_setting('app.clinic_id', true);
    new_id uuid;
    subscription uuid;
    prior_id uuid;
    prior_digest bytea;
    digest bytea;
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

    -- Each query after a lock wait must see the winner's commit.
    if current_setting('transaction_isolation') <> 'read committed' then
        raise exception 'read_committed_required';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(actor::text || ':' || key::text, 0));
    select r.clinic_id, r.payload_digest into prior_id, prior_digest
    from app.clinic_creation_receipts r
    where r.actor_id = actor and r.idempotency_key = key;

    -- The caller supplies normalized JSONB with sorted, merged intervals.
    digest := sha256(convert_to(payload::text, 'UTF8'));
    if prior_id is not null then
        if not exists (
            select from app.clinic_memberships m
            where m.clinic_id = prior_id and m.user_id = actor and m.status = 'active'
        ) then
            raise insufficient_privilege using message = 'access_denied';
        end if;
        if prior_digest <> digest then
            raise exception using errcode = 'P0001', message = 'idempotency_conflict';
        end if;
        return query select prior_id, actor, true;
        return;
    end if;

    subscription := app.lock_clinic_capacity();
    new_id := gen_random_uuid();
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
    values (actor, key, digest, new_id);

    perform app.allocate_clinic(subscription, new_id);

    perform set_config('app.clinic_id', coalesce(prior_scope, ''), true);
    return query select new_id, actor, false;
end;
$$;

revoke all on function app.create_clinic(uuid, jsonb, uuid)
    from public, anon, authenticated, gradeleve_api;
reset role;
revoke create on schema app from gradeleve_clinic_creator;
revoke gradeleve_clinic_creator from postgres;
