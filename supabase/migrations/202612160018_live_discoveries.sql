-- Apply server-calculated triggers under the pawn revision lock. They never enter receipts.
create or replace function public.live_table_command(p_user uuid, p_campaign uuid, p_id uuid, p_action text, p_input jsonb) returns jsonb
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
    update public.campaign_encounters set state = jsonb_set(
      case when p_action = 'move' and p_input ? 'discoveries'
        then jsonb_set(state, '{discoveries}', p_input->'discoveries') else state end,
      array['tokens', n::text], updated_pawn)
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
