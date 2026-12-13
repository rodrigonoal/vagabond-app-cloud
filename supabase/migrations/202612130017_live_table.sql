
-- Room metadata is private. Pawn positions continue to live in campaign_encounters.
create table private.live_tables (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null unique,
  session_key bigint not null,
  encounter_key bigint not null,
  operator_id uuid not null references private.account_ids(id) on delete cascade,
  movement boolean not null default false,
  approved_map text,
  publication jsonb not null default '[]',
  areas jsonb not null default '[]',
  board_version integer not null default 1,
  configuration integer not null default 1,
  motion integer not null default 0,
  presence jsonb not null default '{}',
  operator_seen timestamptz not null default now(),
  ended_at timestamptz,
  foreign key (campaign_id, session_key, encounter_key)
    references public.campaign_encounters(campaign_id, session_key, encounter_key) on delete cascade
);
create table private.live_table_setups (
  campaign_id uuid not null,
  session_key bigint not null,
  encounter_key bigint not null,
  approved_map text,
  publication jsonb not null,
  areas jsonb not null,
  primary key (campaign_id, session_key, encounter_key),
  foreign key (campaign_id, session_key, encounter_key)
    references public.campaign_encounters(campaign_id, session_key, encounter_key) on delete cascade
);
create table private.live_move_receipts (
  room_id uuid not null references private.live_tables(id) on delete cascade,
  account_id uuid not null references private.account_ids(id) on delete cascade,
  request_id uuid not null,
  fingerprint text not null,
  answer jsonb not null,
  created_at timestamptz not null default now(),
  primary key (room_id, account_id, request_id)
);
revoke all on private.live_tables, private.live_table_setups, private.live_move_receipts from public, anon, authenticated, service_role, vagabond_reader;

create function private.live_token_identity(t jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_array(t->'id', t->'instanceId', t->'kind', t->'heroId', t->'enemyId')
$$;
create function private.live_token_space(t jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_array(t->'x', t->'y', t->'width', t->'height', t->'facing',
    t->'footprint'->'archetype', t->'footprint'->'count', t->'movement', t->'movementMode', t->'speeds', t->'creatureRush',
    (select jsonb_agg(jsonb_build_array(cell->'x', cell->'y') order by ordinality)
      from jsonb_array_elements(t->'footprint'->'cells') with ordinality f(cell, ordinality)))
$$;

create function private.live_operator(campaign uuid, account uuid) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(private.campaign_role(campaign, account) = 'gm'
    or (private.campaign_role(campaign, account) = 'owner' and exists (
      select 1 from private.gm_accounts where account_id = account
    )), false) and exists (select 1 from vagabond_identity."user" where id = account and disabled_at is null)
$$;

create function private.live_hero_access(campaign uuid, account uuid, hero uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.campaign_heroes a
    join public.heroes h on h.id = a.hero_id
    join vagabond_identity."user" u on u.id = h.owner_id and u.disabled_at is null
    where a.campaign_id = campaign and a.hero_id = hero and h.owner_id = account
      and h.deleted_at is null and private.campaign_role(campaign, account) is not null
  )
$$;

create function private.live_board(state jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_array(state->'columns', state->'rows', coalesce(state->'grid'->>'mode', 'square'))
$$;

-- Every writer of campaign_encounters participates, including the existing batched Desk save.
-- When a numeric ID points to a different pawn, drop the publication and grant.
create function private.live_encounter_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  room private.live_tables%rowtype;
  geometry_changed boolean := private.live_board(old.state) is distinct from private.live_board(new.state);
  square boolean := coalesce(new.state->'grid'->>'mode', 'square') = 'square';
  revised jsonb;
begin
  if old.state is not distinct from new.state then return new; end if;
  select * into room from private.live_tables l where l.campaign_id = new.campaign_id
    and l.session_key = new.session_key and l.encounter_key = new.encounter_key and l.ended_at is null;
  if not found then return new; end if;

  select coalesce(jsonb_agg(case when private.live_token_space(n.t) is distinct from private.live_token_space(o.t)
    then jsonb_set(p.pin, '{version}', to_jsonb((p.pin->>'version')::integer + 1))
    else p.pin end order by p.ordinality), '[]'::jsonb) into revised
  from jsonb_array_elements(room.publication) with ordinality p(pin, ordinality)
  join jsonb_array_elements(new.state->'tokens') n(t) on private.live_token_identity(n.t) = p.pin->'identity'
  join jsonb_array_elements(old.state->'tokens') o(t) on private.live_token_identity(o.t) = p.pin->'identity';

  update private.live_tables set
    publication = revised,
    configuration = configuration + case when jsonb_array_length(revised) <> jsonb_array_length(room.publication)
      or room.approved_map is distinct from new.state->'underlay'->>'assetId' and room.approved_map is not null then 1 else 0 end,
    approved_map = case when approved_map = new.state->'underlay'->>'assetId' then approved_map else null end,
    board_version = board_version + case when geometry_changed then 1 else 0 end,
    ended_at = case when square then null else now() end
  where id = room.id;
  return new;
end
$$;
create trigger live_encounter_changed after update of state on public.campaign_encounters
  for each row execute function private.live_encounter_changed();

create function private.live_invalidate_grants() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  campaign uuid := old.campaign_id;
  matching_key text := case when tg_table_name = 'campaign_members' then 'account' else 'hero' end;
  matching_id text := to_jsonb(old)->>case when tg_table_name = 'campaign_members' then 'user_id' else 'hero_id' end;
begin
  update private.live_tables l set configuration = configuration + 1,
    publication = (select jsonb_agg(case when pin->>matching_key = matching_id then pin - 'account' - 'hero'
      else pin end order by ordinality) from jsonb_array_elements(l.publication) with ordinality p(pin, ordinality))
  where l.campaign_id = campaign and l.ended_at is null
    and exists (select 1 from jsonb_array_elements(l.publication) p(pin) where pin->>matching_key = matching_id);
  if matching_key = 'account' then
    update private.live_tables set movement = false, ended_at = now()
      where campaign_id = campaign and operator_id::text = matching_id and ended_at is null;
  end if;
  return old;
end
$$;
create trigger live_member_revoked after delete on public.campaign_members
  for each row execute function private.live_invalidate_grants();
create trigger live_hero_unlinked after delete on public.campaign_heroes
  for each row execute function private.live_invalidate_grants();

create function private.live_campaign_archived() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update private.live_tables set ended_at = now(), movement = false where campaign_id = new.id and ended_at is null;
  return new;
end
$$;
create trigger live_campaign_archived after update of deleted_at on public.campaigns
  for each row when (new.deleted_at is not null and old.deleted_at is distinct from new.deleted_at)
  execute function private.live_campaign_archived();


-- The read role belongs to the API's authenticated transaction. Its result is an
-- internal snapshot consumed by the server's allowlist, never an HTTP response.
create function public.read_live_table(p_id uuid, p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  actor uuid := private.current_account();
  operator_options jsonb := '[]';
  room jsonb;
begin
  if actor is null or not exists (select 1 from vagabond_identity."user" where id = actor and disabled_at is null) then return null; end if;
  if p_id is null and p_campaign is null then
    return (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', e.state->'name', 'campaign', c.name,
      'movement', l.movement and l.operator_seen > now() - interval '60 seconds') order by c.name, l.id), '[]'::jsonb)
      from private.live_tables l
      join public.campaigns c on c.id = l.campaign_id and c.deleted_at is null
      join public.campaign_encounters e using (campaign_id, session_key, encounter_key)
      where l.ended_at is null and l.operator_seen > now() - interval '8 hours'
        and private.campaign_role(l.campaign_id, actor) is not null and private.live_operator(l.campaign_id, l.operator_id));
  end if;
  if p_campaign is not null then
    if not private.live_operator(p_campaign, actor)
      or not exists (select 1 from public.campaigns where id = p_campaign and deleted_at is null) then return null; end if;
    select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'name', a.shared_summary->'name', 'username', u.username)
      order by u.username, h.id), '[]'::jsonb) into operator_options
      from public.campaign_heroes a join public.heroes h on h.id = a.hero_id
      join vagabond_identity."user" u on u.id = h.owner_id and u.disabled_at is null
      where a.campaign_id = p_campaign and h.deleted_at is null and h.owner_id <> actor
        and private.campaign_role(p_campaign, h.owner_id) is not null;
  end if;

  select jsonb_build_object(
    'id', l.id, 'campaignId', c.id, 'campaign', c.name, 'revision', c.revision,
    'sessionKey', l.session_key, 'encounterKey', l.encounter_key, 'state', e.state,
    'heroes', d.head->'heroes', 'operator', l.operator_id = actor and private.live_operator(c.id, actor),
    'movement', l.movement and l.operator_seen > now() - interval '60 seconds',
    'away', l.operator_seen <= now() - interval '60 seconds',
    'configuration', l.configuration, 'boardVersion', l.board_version, 'motion', l.motion, 'areas', l.areas,
    'map', case when img.id is not null then jsonb_build_object('id', img.id, 'type', img.mime_type) end,
    'publication', (select coalesce(jsonb_agg(
      case when private.live_hero_access(c.id, (pin->>'account')::uuid, (pin->>'hero')::uuid)
        and (pin->'identity'->>3 is null or exists (
          select 1 from jsonb_array_elements(d.head->'heroes') h(hero)
          where hero->>'id' = pin->'identity'->>3 and hero->>'cloudHeroId' = pin->>'hero'
        ))
      then pin || case when (pin->>'account')::uuid = actor then jsonb_build_object('heroName', (
        select a.shared_summary->'name' from public.campaign_heroes a where a.campaign_id = c.id and a.hero_id = (pin->>'hero')::uuid
      )) else '{}'::jsonb end
      else pin - 'account' - 'hero' end order by ordinality), '[]'::jsonb)
      from jsonb_array_elements(l.publication) with ordinality p(pin, ordinality)),
    'activePlayers', case when p_campaign is not null then (select coalesce(jsonb_agg(u.username order by u.username), '[]'::jsonb)
      from jsonb_each_text(l.presence) p(account, seen)
      join vagabond_identity."user" u on u.id = p.account::uuid and u.disabled_at is null
      where seen::timestamptz > now() - interval '45 seconds'
        and private.campaign_role(c.id, u.id) is not null) else '[]'::jsonb end
  ) into room
  from private.live_tables l
  join public.campaigns c on c.id = l.campaign_id and c.deleted_at is null
  join public.campaign_encounters e using (campaign_id, session_key, encounter_key)
  join public.campaign_desk d on d.campaign_id = c.id
  left join public.campaign_assets img on img.campaign_id = c.id and img.status = 'ready'
    and img.original_of is null and img.id = l.approved_map and img.id = e.state->'underlay'->>'assetId'
  where (p_id is null or l.id = p_id) and (p_campaign is null or l.campaign_id = p_campaign)
    and l.ended_at is null and l.operator_seen > now() - interval '8 hours'
    and private.campaign_role(c.id, actor) is not null and private.live_operator(c.id, l.operator_id);

  if p_campaign is not null then return jsonb_build_object('room', room, 'options', operator_options); end if;
  return room;
end
$$;
revoke all on function public.read_live_table(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.read_live_table(uuid, uuid) to vagabond_reader;


create function public.read_live_table_setup(p_campaign uuid, p_session bigint, p_encounter bigint) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'background', s.approved_map is not null and s.approved_map = e.state->'underlay'->>'assetId'
      and exists (select 1 from public.campaign_assets a where a.campaign_id = s.campaign_id
        and a.id = s.approved_map and a.status = 'ready' and a.original_of is null),
    'pawns', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('tokenId', t->'id',
      'heroId', case when access.valid then pin->'hero' end,
      'vitals', case when access.valid and pin->'vitals' = 'true'::jsonb then true end))), '[]')
      from jsonb_array_elements(s.publication) p(pin)
      join lateral jsonb_array_elements(e.state->'tokens') n(t) on private.live_token_identity(t) = pin->'identity'
        and t->>'instanceId' is not null
      cross join lateral (select private.live_hero_access(s.campaign_id, (pin->>'account')::uuid, (pin->>'hero')::uuid)
        and (pin->>'account')::uuid <> private.current_account() and (t->>'heroId' is null or exists (
          select 1 from jsonb_array_elements(d.head->'heroes') h(hero)
          where hero->>'id' = t->>'heroId' and hero->>'cloudHeroId' = pin->>'hero'
        )) as valid) access),
    'areas', (select coalesce(jsonb_agg(t->'id'), '[]') from jsonb_array_elements(e.state->'overlays') n(t)
      where t->'public' = 'true'::jsonb and t->>'instanceId' is not null
        and s.areas @> jsonb_build_array(jsonb_build_array(t->'id', t->'instanceId')))
  )
  from private.live_table_setups s
  join public.campaigns c on c.id = s.campaign_id and c.deleted_at is null
  join public.campaign_encounters e using (campaign_id, session_key, encounter_key)
  join public.campaign_desk d on d.campaign_id = c.id
  where s.campaign_id = p_campaign and s.session_key = p_session and s.encounter_key = p_encounter
    and private.live_operator(s.campaign_id, private.current_account())
$$;
revoke all on function public.read_live_table_setup(uuid, bigint, bigint) from public, anon, authenticated, service_role;
grant execute on function public.read_live_table_setup(uuid, bigint, bigint) to vagabond_reader;

create function public.live_table_command(p_user uuid, p_campaign uuid, p_id uuid, p_action text, p_input jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.campaigns%rowtype;
  room private.live_tables%rowtype;
  e public.campaign_encounters%rowtype;
  chosen uuid;
  options jsonb := '[]';
  approved_areas jsonb := '[]';
  item jsonb;
  pin jsonb;
  pawn jsonb;
  n integer;
  hero uuid;
  controller uuid;
  approved text;
  requested uuid;
  receipt private.live_move_receipts%rowtype;
  answer jsonb;
  updated_pawn jsonb;
  role_name text;
begin
  if p_id is not null then
    select l.campaign_id into chosen from private.live_tables l where l.id = p_id;
  else
    chosen := p_campaign;
  end if;
  select * into c from public.campaigns where id = chosen and deleted_at is null for update;
  if not found then return '{"outcome":"missing"}'; end if;
  role_name := private.campaign_role(c.id, p_user);
  if role_name is null then return '{"outcome":"missing"}'; end if;
  perform 1 from vagabond_identity."user" where id = p_user and disabled_at is null for share;
  if not found then return '{"outcome":"missing"}'; end if;

  select * into room from private.live_tables l where l.campaign_id = c.id;
  if p_action = 'start' then
    if not private.live_operator(c.id, p_user) then return '{"outcome":"missing"}'; end if;
    if room.id is not null and room.ended_at is null and room.operator_seen > now() - interval '8 hours'
      and private.live_operator(c.id, room.operator_id) then
      return '{"outcome":"active"}';
    end if;
    if c.revision <> (p_input->>'revision')::integer then return '{"outcome":"stale"}'; end if;
    select * into e from public.campaign_encounters
      where campaign_id = c.id and session_key = (p_input->>'sessionKey')::bigint and encounter_key = (p_input->>'encounterKey')::bigint;
    if not found or coalesce(e.state->'grid'->>'mode', 'square') <> 'square' then return '{"outcome":"invalid"}'; end if;
  else
    if room.id is distinct from p_id or room.id is null or room.ended_at is not null
      or room.operator_seen <= now() - interval '8 hours' or not private.live_operator(c.id, room.operator_id) then return '{"outcome":"missing"}'; end if;
    if p_action in ('configure', 'movement', 'end')
      and (room.operator_id is distinct from p_user or not private.live_operator(c.id, p_user)) then return '{"outcome":"missing"}'; end if;
    if p_action in ('configure', 'movement') and room.configuration <> (p_input->>'version')::integer then
      return '{"outcome":"stale"}';
    end if;
    if p_action = 'presence' then
      if room.operator_id = p_user and private.live_operator(c.id, p_user) then
        update private.live_tables set movement = movement and operator_seen > now() - interval '60 seconds',
          configuration = configuration + case when movement and operator_seen <= now() - interval '60 seconds' then 1 else 0 end,
          operator_seen = now() where id = room.id and operator_seen < now() - interval '10 seconds';
      else
        update private.live_tables set presence = jsonb_set(presence, array[p_user::text], to_jsonb(now()))
          where id = room.id and coalesce((presence->>p_user::text)::timestamptz, 'epoch') < now() - interval '10 seconds';
      end if;
      return '{"outcome":"saved"}';
    elsif p_action = 'end' then
      update private.live_tables set ended_at = now(), movement = false where id = room.id;
      return '{"outcome":"saved"}';
    elsif p_action = 'movement' then
      update private.live_tables set movement = (p_input->>'enabled')::boolean, operator_seen = now(),
        configuration = configuration + 1 where id = room.id;
      return '{"outcome":"saved"}';
    end if;
    select * into e from public.campaign_encounters
      where campaign_id = c.id and session_key = room.session_key and encounter_key = room.encounter_key;
    if not found or coalesce(e.state->'grid'->>'mode', 'square') <> 'square' then return '{"outcome":"missing"}'; end if;
  end if;

  if p_action in ('start', 'configure') then
    if c.revision <> (p_input->>'revision')::integer then return '{"outcome":"retry"}'; end if;
    if (p_input->>'background')::boolean then
      approved := e.state->'underlay'->>'assetId';
      if approved is null or not exists (select 1 from public.campaign_assets where
        campaign_id = c.id and id = approved and original_of is null and status = 'ready') then return '{"outcome":"invalid"}'; end if;
    end if;
    for item in select value from jsonb_array_elements(p_input->'pawns') loop
      select t into pawn from jsonb_array_elements(e.state->'tokens') p(t) where t->>'id' = item->>'tokenId';
      if not found or pawn->>'instanceId' is null then return '{"outcome":"stale"}'; end if;
      hero := (item->>'heroId')::uuid;
      controller := null;
      if hero is not null then
        select owner_id into controller from public.heroes where id = hero and deleted_at is null for share;
        if not found or controller = p_user or pawn->>'kind' = 'object'
          or not private.live_hero_access(c.id, controller, hero) then return '{"outcome":"invalid"}'; end if;
        if pawn->>'heroId' is not null and not exists (
          select 1 from public.campaign_desk d, jsonb_array_elements(d.head->'heroes') h(roster)
          where d.campaign_id = c.id and roster->>'id' = pawn->>'heroId' and roster->>'cloudHeroId' = hero::text
        ) then return '{"outcome":"invalid"}'; end if;
      end if;
      select p.value into pin from jsonb_array_elements(coalesce(room.publication, '[]'::jsonb)) p
        where p.value->'identity' = private.live_token_identity(pawn) and p_action <> 'start';
      if not found or pin->>'account' is distinct from controller::text or pin->>'hero' is distinct from hero::text then
        pin := jsonb_build_object('id', gen_random_uuid(), 'identity', private.live_token_identity(pawn), 'version', 1);
      end if;
      options := options || jsonb_build_array(pin || jsonb_build_object('hero', hero, 'account', controller, 'vitals',
        controller is not null and pawn->>'heroId' is null and item->'vitals' = 'true'::jsonb));
    end loop;
    for item in select value from jsonb_array_elements(p_input->'areas') loop
      select t into pawn from jsonb_array_elements(e.state->'overlays') p(t)
        where t->'id' = item and t->'public' = 'true'::jsonb;
      if not found or pawn->>'instanceId' is null then return '{"outcome":"stale"}'; end if;
      approved_areas := approved_areas || jsonb_build_array(jsonb_build_array(pawn->'id', pawn->'instanceId'));
    end loop;
    if p_action = 'start' then
      delete from private.live_tables where campaign_id = c.id;
      insert into private.live_tables (campaign_id, session_key, encounter_key, operator_id, approved_map, publication, areas)
      values (c.id, e.session_key, e.encounter_key, p_user, approved, options, approved_areas) returning id into requested;
    else
      update private.live_tables set approved_map = approved, publication = options, areas = approved_areas, configuration = configuration + 1
        where id = room.id returning id into requested;
    end if;
    insert into private.live_table_setups (campaign_id, session_key, encounter_key, approved_map, publication, areas)
      values (c.id, e.session_key, e.encounter_key, approved, options, approved_areas)
      on conflict (campaign_id, session_key, encounter_key) do update set
        approved_map = excluded.approved_map, publication = excluded.publication, areas = excluded.areas;
    return jsonb_build_object('outcome', 'saved', 'id', requested);
  end if;

  if p_action not in ('move', 'tracking', 'new-turn', 'mode', 'rush') then return '{"outcome":"invalid"}'; end if;
  select p.value into pin from jsonb_array_elements(room.publication) p where p.value->>'id' = p_input->>'pawn';
  if not found or pin->>'account' is distinct from p_user::text then return '{"outcome":"denied"}'; end if;
  hero := (pin->>'hero')::uuid;
  perform 1 from public.heroes where id = hero and owner_id = p_user and deleted_at is null for share;
  if not found or not private.live_hero_access(c.id, p_user, hero)
    or (pin->'identity'->>3 is not null and not exists (
      select 1 from public.campaign_desk d, jsonb_array_elements(d.head->'heroes') h(roster)
      where d.campaign_id = c.id and roster->>'id' = pin->'identity'->>3 and roster->>'cloudHeroId' = hero::text
    )) then return '{"outcome":"denied"}'; end if;
  select t, (ordinality - 1)::integer into pawn, n
    from jsonb_array_elements(e.state->'tokens') with ordinality p(t, ordinality)
    where private.live_token_identity(t) = pin->'identity';
  if not found then return '{"outcome":"denied"}'; end if;
  requested := (p_input->>'request')::uuid;
  select * into receipt from private.live_move_receipts
    where room_id = room.id and account_id = p_user and request_id = requested;
  if found then
    if receipt.fingerprint <> p_input->>'fingerprint' then return '{"outcome":"stale"}'; end if;
    return jsonb_build_object('outcome', 'saved', 'confirmation', receipt.answer);
  end if;
  if p_action in ('move', 'rush') and (not room.movement or room.operator_seen <= now() - interval '60 seconds') then
    return '{"outcome":"paused"}';
  end if;
  if room.board_version <> (p_input->>'boardVersion')::integer or pin->>'version' <> p_input->>'pawnVersion' then
    return '{"outcome":"stale"}';
  end if;
  if c.revision <> (p_input->>'revision')::integer then return '{"outcome":"retry"}'; end if;
  if p_input ? 'rejection' then return jsonb_build_object('outcome', p_input->>'rejection'); end if;
  if (select count(*) from private.live_move_receipts where room_id = room.id and account_id = p_user
      and created_at > now() - interval '10 seconds') >= 16 then return '{"outcome":"limited"}'; end if;
  delete from private.live_move_receipts where room_id = room.id and created_at < now() - interval '15 minutes';

  answer := jsonb_build_object('pawn', pin->>'id', 'x', p_input->'x', 'y', p_input->'y',
    'pawnVersion', pin->'version', 'movement', p_input->'budget', 'moveVersion', p_input->'moveVersion');
  updated_pawn := pawn || jsonb_build_object('x', p_input->'x', 'y', p_input->'y');
  if p_input ? 'record' then updated_pawn := jsonb_set(updated_pawn, '{movement}', p_input->'record'); end if;
  if p_action = 'mode' then updated_pawn := jsonb_set(updated_pawn, '{movementMode}', p_input->'mode'); end if;
  if updated_pawn is distinct from pawn then
    update public.campaign_encounters set state = jsonb_set(state, array['tokens', n::text], updated_pawn)
      where campaign_id = c.id and session_key = room.session_key and encounter_key = room.encounter_key;
    update public.campaigns set revision = revision + 1, updated_at = now() where id = c.id;
    update private.live_tables set motion = motion + 1 where id = room.id;
    answer := jsonb_set(answer, '{pawnVersion}', to_jsonb((pin->>'version')::integer + 1));
  end if;
  insert into private.live_move_receipts (room_id, account_id, request_id, fingerprint, answer)
    values (room.id, p_user, requested, p_input->>'fingerprint', answer);
  return jsonb_build_object('outcome', 'saved', 'confirmation', answer);
end
$$;
revoke all on function public.live_table_command(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated, vagabond_reader;
grant execute on function public.live_table_command(uuid, uuid, uuid, text, jsonb) to service_role;
revoke all on function private.live_token_identity(jsonb), private.live_token_space(jsonb), private.live_board(jsonb),
  private.live_hero_access(uuid, uuid, uuid), private.live_operator(uuid, uuid), private.live_encounter_changed(),
  private.live_invalidate_grants(), private.live_campaign_archived() from public, anon, authenticated, service_role, vagabond_reader;
