create or replace function public.apply_campaign_mutation(
  p_user uuid, p_action text, p_campaign uuid, p_revision integer, p_request uuid, p_fingerprint text, p_payload jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  refs jsonb := p_payload->'desk'->'refs';
begin
  if p_action = 'save' and refs is not null then
    -- Match the lock order of the mutation so membership and ownership checks cover the actual write.
    perform pg_advisory_xact_lock(hashtextextended('campaign-user:' || p_user::text, 0));
    perform 1 from public.campaigns where id = p_campaign for update;
    if private.campaign_role(p_campaign, p_user) in ('owner', 'gm')
      and exists (select 1 from public.campaigns c where c.id = p_campaign and c.revision = p_revision and c.deleted_at is null)
      and (
      exists (select 1 from public.campaign_sessions s where s.campaign_id = p_campaign
        and not (refs ? s.session_key::text) and s.created_by is distinct from p_user)
      or exists (select 1 from public.campaign_encounters e where e.campaign_id = p_campaign
        and not coalesce((refs->e.session_key::text) @> jsonb_build_array(e.encounter_key), false)
        and e.created_by is distinct from p_user)
    ) then
      return jsonb_build_object('outcome', 'forbidden');
    end if;
  end if;
  perform set_config('vagabond.campaign_actor', p_user::text, true);
  return private.apply_campaign_mutation(p_user, p_action, p_campaign, p_revision, p_request, p_fingerprint, p_payload);
end
$$;

-- Keep erased session and encounter data outside the active desk until the retention window closes.
create table private.campaign_record_trash (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  session_key bigint not null,
  encounter_key bigint,
  created_by uuid references private.account_ids(id) on delete set null,
  state jsonb not null,
  deleted_at timestamptz not null default statement_timestamp()
);
create index campaign_record_trash_expiry on private.campaign_record_trash(deleted_at);
revoke all on private.campaign_record_trash from public, anon, authenticated, service_role, vagabond_reader;

create function private.retain_campaign_record() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('vagabond.purging_campaign_records', true) is distinct from 'on'
    and exists (select 1 from public.campaigns where id = old.campaign_id) then
    insert into private.campaign_record_trash (campaign_id, session_key, encounter_key, created_by, state)
      values (old.campaign_id, old.session_key, (to_jsonb(old)->>'encounter_key')::bigint, old.created_by, old.state);
  end if;
  return old;
end
$$;
revoke all on function private.retain_campaign_record() from public, anon, authenticated, service_role, vagabond_reader;
create trigger retain_deleted_campaign_session before delete on public.campaign_sessions
  for each row execute function private.retain_campaign_record();
create trigger retain_deleted_campaign_encounter before delete on public.campaign_encounters
  for each row execute function private.retain_campaign_record();

create function private.purge_unregistered_records(p_at timestamptz default statement_timestamp()) returns jsonb
language plpgsql set search_path = '' as $$
declare
  cutoff timestamptz := p_at - interval '24 hours';
  removed_heroes bigint;
  removed_rolls bigint;
  removed_trash bigint;
  removed_sessions bigint := 0;
  removed_encounters bigint := 0;
  removed bigint;
  campaign public.campaigns%rowtype;
  session public.campaign_sessions%rowtype;
  session_ids jsonb;
  encounter_ids jsonb;
  new_session_id bigint;
  replacement_author uuid;
  new_encounter_id bigint;
  empty_time constant jsonb := '{"round":0,"scene":0,"shift":0}'::jsonb;
begin
  -- An account that is disabled can still be registered. A legacy UUID by itself cannot author records.
  -- Serialize against desk writers before removing the relational rows and the matching JSON references.
  perform set_config('vagabond.purging_campaign_records', 'on', true);
  for campaign in
    select c.* from public.campaigns c
    where exists (
      select 1 from public.campaign_sessions s where s.campaign_id = c.id
        and not exists (select 1 from vagabond_identity."user" u where u.id = s.created_by)
    ) or exists (
      select 1 from public.campaign_encounters e where e.campaign_id = c.id
        and not exists (select 1 from vagabond_identity."user" u where u.id = e.created_by)
    )
    order by c.id for update of c
  loop
    select coalesce(max(session_key), 0) + 1 into new_session_id
      from public.campaign_sessions where campaign_id = campaign.id;
    delete from public.campaign_sessions s where s.campaign_id = campaign.id
      and not exists (select 1 from vagabond_identity."user" u where u.id = s.created_by);
    get diagnostics removed = row_count;
    removed_sessions := removed_sessions + removed;

    for session in select s.* from public.campaign_sessions s where s.campaign_id = campaign.id loop
      delete from public.campaign_encounters e where e.campaign_id = campaign.id and e.session_key = session.session_key
        and not exists (select 1 from vagabond_identity."user" u where u.id = e.created_by);
      get diagnostics removed = row_count;
      removed_encounters := removed_encounters + removed;
      if removed = 0 then continue; end if;
      select coalesce(jsonb_agg(entry.key order by entry.position), '[]'::jsonb) into encounter_ids
        from jsonb_array_elements(session.state->'encounterIds') with ordinality as entry(key, position)
        join public.campaign_encounters e on e.campaign_id = campaign.id and e.session_key = session.session_key
          and to_jsonb(e.encounter_key) = entry.key;
      if encounter_ids = '[]'::jsonb then
        new_encounter_id := greatest(1, coalesce((session.state->>'nextEncounterId')::bigint, 1));
        insert into public.campaign_encounters (campaign_id, session_key, encounter_key, created_by, state)
          values (campaign.id, session.session_key, new_encounter_id, session.created_by,
            jsonb_build_object('id', new_encounter_id, 'name', '', 'columns', 12, 'rows', 9, 'time', empty_time,
              'enemies', '[]'::jsonb, 'tokens', '[]'::jsonb, 'heroIds', '[]'::jsonb, 'notes', ''));
        encounter_ids := jsonb_build_array(new_encounter_id);
        session.state := session.state || jsonb_build_object('nextEncounterId', new_encounter_id + 1);
      end if;
      update public.campaign_sessions s set state = session.state || jsonb_build_object(
        'encounterIds', encounter_ids, 'activeEncounter', case
          when encounter_ids @> jsonb_build_array(session.state->'activeEncounter') then session.state->'activeEncounter'
          else encounter_ids->0 end)
        where s.campaign_id = campaign.id and s.session_key = session.session_key;
    end loop;

    select coalesce(jsonb_agg(entry.key order by entry.position), '[]'::jsonb) into session_ids
      from public.campaign_desk d cross join lateral jsonb_array_elements(d.head->'sessionIds') with ordinality as entry(key, position)
      join public.campaign_sessions s on s.campaign_id = campaign.id and to_jsonb(s.session_key) = entry.key
      where d.campaign_id = campaign.id;
    if session_ids = '[]'::jsonb then
      select u.id into replacement_author
      from vagabond_identity."user" u
      left join public.campaign_members m on m.user_id = u.id and m.campaign_id = campaign.id and m.role = 'gm'
      where u.id = campaign.owner_id or m.user_id is not null and u.disabled_at is null
      order by (u.id = campaign.owner_id) desc, u.id
      limit 1;
    end if;
    if session_ids = '[]'::jsonb and replacement_author is not null then
      insert into public.campaign_sessions (campaign_id, session_key, created_by, state)
        values (campaign.id, new_session_id, replacement_author,
          jsonb_build_object('id', new_session_id, 'name', '', 'notes', '', 'activeEncounter', 1, 'nextEncounterId', 2,
            'encounterIds', jsonb_build_array(1), 'clocks', '[]'::jsonb, 'time', empty_time));
      insert into public.campaign_encounters (campaign_id, session_key, encounter_key, created_by, state)
        values (campaign.id, new_session_id, 1, replacement_author,
          jsonb_build_object('id', 1, 'name', '', 'columns', 12, 'rows', 9, 'time', empty_time,
            'enemies', '[]'::jsonb, 'tokens', '[]'::jsonb, 'heroIds', '[]'::jsonb, 'notes', ''));
      session_ids := jsonb_build_array(new_session_id);
    end if;
    update public.campaign_desk d set head = d.head || jsonb_build_object(
      'sessionIds', session_ids, 'activeSession', case
        when session_ids @> jsonb_build_array(d.head->'activeSession') then d.head->'activeSession'
        else session_ids->0 end) where d.campaign_id = campaign.id;
    update public.campaigns set revision = revision + 1, updated_at = p_at where id = campaign.id;
  end loop;
  perform set_config('vagabond.purging_campaign_records', 'off', true);

  delete from private.campaign_record_trash t where t.deleted_at < cutoff
    or not exists (select 1 from vagabond_identity."user" u where u.id = t.created_by);
  get diagnostics removed_trash = row_count;
  delete from public.heroes h where h.deleted_at < cutoff
    or not exists (select 1 from vagabond_identity."user" u where u.id = h.owner_id);
  get diagnostics removed_heroes = row_count;
  delete from private.dice_rolls r where r.created_at < cutoff
    or not exists (select 1 from vagabond_identity."user" u where u.id = r.user_id);
  get diagnostics removed_rolls = row_count;
  return jsonb_build_object('heroes', removed_heroes, 'sessions', removed_sessions, 'encounters', removed_encounters,
    'campaignTrash', removed_trash, 'diceRolls', removed_rolls);
end
$$;
revoke all on function private.purge_unregistered_records(timestamptz) from public, anon, authenticated, service_role, vagabond_reader;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.unschedule(jobid) from cron.job where jobname = 'vagabond-purge-dice-rolls';
    -- Supabase Cron uses UTC. The local-time guard also handles a future São Paulo offset change.
    perform cron.schedule('vagabond-purge-unregistered-records', '0 * * * *',
      $job$select private.purge_unregistered_records()
        where extract(hour from statement_timestamp() at time zone 'America/Sao_Paulo') = 4$job$);
  end if;
end
$$;
