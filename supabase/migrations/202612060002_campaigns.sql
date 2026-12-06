create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 200),
  description text not null default '' check (length(description) <= 4000),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index campaigns_owner_recent on public.campaigns (owner_id, updated_at desc);
create table public.campaign_members (
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('gm', 'player')),
  created_at timestamptz not null default now(),
  primary key (campaign_id, user_id)
);
create index campaign_member_user on public.campaign_members (user_id, campaign_id);

create function private.campaign_role(p_campaign uuid, p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when c.owner_id = p_user then 'owner' when c.deleted_at is null then m.role end
  from public.campaigns c left join public.campaign_members m on m.campaign_id = c.id and m.user_id = p_user
  where c.id = p_campaign
$$;
revoke all on function private.campaign_role(uuid, uuid) from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.campaign_role(uuid, uuid) to service_role;

create function private.current_campaign_role(p_campaign uuid) returns text
language sql stable security definer set search_path = '' as $$
  select private.campaign_role(p_campaign, auth.uid())
$$;
revoke all on function private.current_campaign_role(uuid) from public, anon;
grant execute on function private.current_campaign_role(uuid) to authenticated;

create table public.campaign_desk (
  campaign_id uuid primary key references public.campaigns (id) on delete cascade,
  head jsonb not null check (jsonb_typeof(head) = 'object')
);
create table public.campaign_sessions (
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  session_key bigint not null check (session_key between 1 and 9007199254740991),
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  primary key (campaign_id, session_key)
);
create table public.campaign_encounters (
  campaign_id uuid not null,
  session_key bigint not null,
  encounter_key bigint not null check (encounter_key between 1 and 9007199254740991),
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  primary key (campaign_id, session_key, encounter_key),
  foreign key (campaign_id, session_key) references public.campaign_sessions (campaign_id, session_key) on delete cascade
);
create table public.campaign_heroes (
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  hero_id uuid not null references public.heroes (id) on delete cascade,
  shared_summary jsonb not null,
  created_at timestamptz not null default now(),
  primary key (campaign_id, hero_id)
);
create index campaign_heroes_hero on public.campaign_heroes (hero_id);
create table public.campaign_mutations (
  user_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  fingerprint text not null check (length(fingerprint) = 64),
  recorded_at timestamptz not null default now(),
  primary key (user_id, request_id)
);
create index campaign_mutations_user_recent on public.campaign_mutations (user_id, recorded_at desc);

alter table public.campaigns enable row level security;
alter table public.campaign_members enable row level security;
alter table public.campaign_desk enable row level security;
alter table public.campaign_sessions enable row level security;
alter table public.campaign_encounters enable row level security;
alter table public.campaign_heroes enable row level security;
alter table public.campaign_mutations enable row level security;
revoke all on public.campaigns, public.campaign_members, public.campaign_desk, public.campaign_sessions,
  public.campaign_encounters, public.campaign_heroes, public.campaign_mutations from anon, authenticated;
grant select on public.campaigns, public.campaign_members, public.campaign_desk, public.campaign_sessions,
  public.campaign_encounters, public.campaign_heroes to authenticated;
grant select, insert, update, delete on public.campaigns, public.campaign_members, public.campaign_desk,
  public.campaign_sessions, public.campaign_encounters, public.campaign_heroes, public.campaign_mutations to service_role;

create policy campaign_read on public.campaigns for select to authenticated using (private.current_campaign_role(id) is not null);
create policy campaign_members_read on public.campaign_members for select to authenticated using (
  private.current_campaign_role(campaign_id) = 'owner' or (user_id = (select auth.uid()) and private.current_campaign_role(campaign_id) is not null)
);
create policy campaign_desk_read on public.campaign_desk for select to authenticated using (private.current_campaign_role(campaign_id) in ('owner', 'gm'));
create policy campaign_session_read on public.campaign_sessions for select to authenticated using (private.current_campaign_role(campaign_id) in ('owner', 'gm'));
create policy campaign_encounter_read on public.campaign_encounters for select to authenticated using (private.current_campaign_role(campaign_id) in ('owner', 'gm'));
create policy campaign_association_read on public.campaign_heroes for select to authenticated using (
  private.current_campaign_role(campaign_id) in ('owner', 'gm')
  or (private.current_campaign_role(campaign_id) = 'player' and exists (
    select 1 from public.heroes h where h.id = hero_id and h.owner_id = (select auth.uid())
  ))
);

create function public.read_campaign_heroes(p_campaign uuid) returns jsonb
language sql stable security definer set search_path = '' as $party$
  with permitted as (select private.campaign_role(p_campaign, auth.uid()) as role)
  select coalesce(jsonb_agg(case when permitted.role = 'player' then jsonb_build_object(
    'id', a.hero_id, 'name', a.shared_summary->'name', 'level', a.shared_summary->'level',
    'ancestry', a.shared_summary->'ancestry', 'heroClass', a.shared_summary->'heroClass'
  ) else a.shared_summary end order by a.created_at), '[]'::jsonb)
  from public.campaign_heroes a cross join permitted where a.campaign_id = p_campaign and permitted.role is not null
$party$;
revoke all on function public.read_campaign_heroes(uuid) from public, anon;
grant execute on function public.read_campaign_heroes(uuid) to authenticated;

create function public.read_campaign_desk(p_campaign uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('campaign', to_jsonb(c), 'desk', jsonb_build_object(
    'head', d.head,
    'sessions', coalesce((select jsonb_agg(s.state order by s.session_key) from public.campaign_sessions s where s.campaign_id = c.id), '[]'::jsonb),
    'encounters', coalesce((select jsonb_agg(jsonb_build_object('sessionId', e.session_key, 'state', e.state)
      order by e.session_key, e.encounter_key) from public.campaign_encounters e where e.campaign_id = c.id), '[]'::jsonb)
  )) from public.campaigns c join public.campaign_desk d on d.campaign_id = c.id where c.id = p_campaign
$$;
revoke all on function public.read_campaign_desk(uuid) from public, anon;
grant execute on function public.read_campaign_desk(uuid) to authenticated;

-- The caller sends only changed documents and the authoritative lists of active keys. All updates commit together.
create function public.apply_campaign_mutation(
  p_user uuid, p_action text, p_campaign uuid, p_revision integer, p_request uuid, p_fingerprint text, p_payload jsonb
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  c public.campaigns%rowtype;
  receipt public.campaign_mutations%rowtype;
  role_name text;
  d jsonb;
  s jsonb;
  e jsonb;
  refs jsonb;
begin
  if p_action not in ('create', 'save', 'archive', 'restore') then raise exception 'Unsupported campaign action'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('campaign-user:' || p_user::text, 0));
  select * into receipt from public.campaign_mutations where user_id = p_user and request_id = p_request;
  if found then
    if receipt.fingerprint <> p_fingerprint then return jsonb_build_object('outcome', 'idempotency_conflict'); end if;
    select * into c from public.campaigns where id = receipt.campaign_id;
    role_name := private.campaign_role(c.id, p_user);
    if role_name is null then return jsonb_build_object('outcome', 'missing'); end if;
    return jsonb_build_object('outcome', 'replayed', 'record', to_jsonb(c), 'role', role_name);
  end if;
  if exists (
    select 1 from public.campaign_mutations where user_id = p_user and recorded_at > now() - interval '1 minute'
    order by recorded_at desc offset 59 limit 1
  ) then return jsonb_build_object('outcome', 'rate_limited'); end if;

  if p_action = 'create' then
    if exists (select 1 from public.campaigns where owner_id = p_user offset 19 limit 1) then
      return jsonb_build_object('outcome', 'quota');
    end if;
    insert into public.campaigns (owner_id, name, description)
      values (p_user, p_payload->>'name', coalesce(p_payload->>'description', '')) returning * into c;
    role_name := 'owner';
  else
    select * into c from public.campaigns where id = p_campaign for update;
    if not found then return jsonb_build_object('outcome', 'missing'); end if;
    role_name := private.campaign_role(c.id, p_user);
    if role_name is null then return jsonb_build_object('outcome', 'missing'); end if;
    if role_name <> 'owner' and (role_name <> 'gm' or p_action <> 'save' or p_payload ? 'name' or p_payload ? 'description') then
      return jsonb_build_object('outcome', 'forbidden');
    end if;
    if c.revision is distinct from p_revision then return jsonb_build_object('outcome', 'stale', 'revision', c.revision); end if;
    if (p_action = 'restore') <> (c.deleted_at is not null) then return jsonb_build_object('outcome', 'missing'); end if;
    update public.campaigns set
      name = coalesce(p_payload->>'name', c.name), description = coalesce(p_payload->>'description', c.description),
      deleted_at = case when p_action = 'archive' then now() else null end, updated_at = now(), revision = c.revision + 1
      where id = c.id returning * into c;
  end if;

  d := p_payload->'desk';
  if d is not null then
    if d ? 'head' then
      insert into public.campaign_desk(campaign_id, head) values (c.id, d->'head')
      on conflict (campaign_id) do update set head = excluded.head;
    end if;
    refs := d->'refs';
    if refs is not null then
      delete from public.campaign_sessions where campaign_id = c.id
        and not exists (select 1 from jsonb_each(refs) r where r.key = session_key::text);
      delete from public.campaign_encounters where campaign_id = c.id
        and not exists (select 1 from jsonb_array_elements(refs->session_key::text) as k where k = to_jsonb(encounter_key));
    end if;
    for s in select value from jsonb_array_elements(d->'sessions') loop
      insert into public.campaign_sessions(campaign_id, session_key, state) values (c.id, (s->>'id')::bigint, s)
      on conflict (campaign_id, session_key) do update set state = excluded.state;
    end loop;
    for e in select value from jsonb_array_elements(d->'encounters') loop
      insert into public.campaign_encounters(campaign_id, session_key, encounter_key, state)
        values (c.id, (e->>'sessionId')::bigint, (e->'state'->>'id')::bigint, e->'state')
      on conflict (campaign_id, session_key, encounter_key) do update set state = excluded.state;
    end loop;
  end if;

  insert into public.campaign_mutations(user_id, request_id, campaign_id, fingerprint) values (p_user, p_request, c.id, p_fingerprint);
  return jsonb_build_object('outcome', 'saved', 'record', to_jsonb(c), 'role', role_name);
end;
$$;
revoke all on function public.apply_campaign_mutation(uuid, text, uuid, integer, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.apply_campaign_mutation(uuid, text, uuid, integer, uuid, text, jsonb) to service_role;

create function public.set_campaign_member(p_user uuid, p_campaign uuid, p_member uuid, p_role text)
returns text language plpgsql security invoker set search_path = '' as $$
declare c public.campaigns%rowtype;
begin
  select * into c from public.campaigns where id = p_campaign and deleted_at is null for update;
  if not found or c.owner_id <> p_user then return 'missing'; end if;
  if p_member = c.owner_id then return 'invalid'; end if;
  if p_role is null then
    delete from public.campaign_members where campaign_id = p_campaign and user_id = p_member;
  else
    if p_role not in ('gm', 'player') or not exists (select 1 from auth.users where id = p_member) then
      return 'invalid';
    end if;
    if not exists (select 1 from public.campaign_members where campaign_id = p_campaign and user_id = p_member)
      and exists (select 1 from public.campaign_members where campaign_id = p_campaign offset 24 limit 1) then
      return 'quota';
    end if;
    insert into public.campaign_members(campaign_id, user_id, role) values (p_campaign, p_member, p_role)
      on conflict (campaign_id, user_id) do update set role = excluded.role;
  end if;
  return 'saved';
end;
$$;
-- This function needs read-only access to the Auth identity table. Its arguments are accepted only from the backend role.
alter function public.set_campaign_member(uuid, uuid, uuid, text) security definer;
revoke all on function public.set_campaign_member(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.set_campaign_member(uuid, uuid, uuid, text) to service_role;

create function public.set_campaign_hero(p_user uuid, p_campaign uuid, p_hero uuid, p_attach boolean, p_revision integer, p_summary jsonb)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  c public.campaigns%rowtype;
  h public.heroes%rowtype;
  v_role text;
begin
  select * into c from public.campaigns where id = p_campaign and deleted_at is null for update;
  if not found then return 'missing'; end if;
  v_role := private.campaign_role(p_campaign, p_user);
  if v_role is null then return 'missing'; end if;
  select * into h from public.heroes where id = p_hero;
  if not found then return 'missing'; end if;

  if p_attach then
    if h.owner_id <> p_user or h.deleted_at is not null then return 'missing'; end if;
    if h.revision is distinct from p_revision or jsonb_typeof(p_summary) is distinct from 'object' then return 'stale'; end if;
    insert into public.campaign_heroes (campaign_id, hero_id, shared_summary) values (p_campaign, h.id, p_summary) on conflict (campaign_id, hero_id) do update set shared_summary = excluded.shared_summary;
  else
    if h.owner_id <> p_user and v_role not in ('owner', 'gm') then return 'missing'; end if;
    delete from public.campaign_heroes where campaign_id = p_campaign and hero_id = h.id;
  end if;
  return 'saved';
end;
$$;
revoke all on function public.set_campaign_hero(uuid, uuid, uuid, boolean, integer, jsonb) from public, anon, authenticated;
grant execute on function public.set_campaign_hero(uuid, uuid, uuid, boolean, integer, jsonb) to service_role;
