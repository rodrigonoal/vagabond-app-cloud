create table public.heroes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 200),
  ancestry_id text not null check (length(ancestry_id) between 1 and 100),
  class_id text not null check (length(class_id) between 1 and 100),
  level integer not null check (level between 1 and 10),
  ruleset_version text not null,
  schema_version integer not null check (schema_version > 0),
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 1048576),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index heroes_owner_recent on public.heroes (owner_id, updated_at desc, id) where deleted_at is null;
create index heroes_owner_trash on public.heroes (owner_id, deleted_at desc, id) where deleted_at is not null;

alter table public.heroes enable row level security;
revoke all on public.heroes from anon, authenticated;
grant select on public.heroes to authenticated;
grant select, insert, update on public.heroes to service_role;
create policy heroes_select_own on public.heroes for select to authenticated using (owner_id = (select auth.uid()));

create table public.hero_mutations (
  owner_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null,
  hero_id uuid not null references public.heroes (id) on delete cascade,
  revision integer not null check (revision > 0),
  fingerprint text not null check (length(fingerprint) = 64),
  recorded_at timestamptz not null default now(),
  primary key (owner_id, request_id)
);

create index hero_mutations_owner_recent on public.hero_mutations (owner_id, recorded_at desc);
alter table public.hero_mutations enable row level security;
revoke all on public.hero_mutations from anon, authenticated;
grant select, insert on public.hero_mutations to service_role;

-- Writes enter here after the API verifies the caller and validates the domain payload.
-- The owner is checked in every resource lookup. The lock makes revision checks and replay atomic.
create function public.apply_hero_mutation(
  p_owner uuid,
  p_action text,
  p_id uuid,
  p_revision integer,
  p_request_id uuid,
  p_fingerprint text,
  p_payload jsonb
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  previous public.hero_mutations%rowtype;
  hero public.heroes%rowtype;
  archive_time timestamptz;
begin
  if p_action not in ('create', 'replace', 'archive', 'restore') then
    raise exception 'Unsupported hero action';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('hero:' || p_owner::text, 0));
  select * into previous from public.hero_mutations where owner_id = p_owner and request_id = p_request_id;
  if found then
    if previous.fingerprint <> p_fingerprint then
      return jsonb_build_object('outcome', 'idempotency_conflict');
    end if;
    select * into strict hero from public.heroes where id = previous.hero_id and owner_id = p_owner;
    return jsonb_build_object('outcome', 'replayed', 'record', to_jsonb(hero), 'applied_revision', previous.revision);
  end if;

  if exists (
    select 1 from public.hero_mutations where owner_id = p_owner and recorded_at > now() - interval '1 minute'
    order by recorded_at desc offset 59 limit 1
  ) then
    return jsonb_build_object('outcome', 'rate_limited');
  end if;

  if p_action = 'create' then
    if exists (select 1 from public.heroes where owner_id = p_owner offset 99 limit 1) then
      return jsonb_build_object('outcome', 'quota');
    end if;
    insert into public.heroes (owner_id, name, ancestry_id, class_id, level, ruleset_version, schema_version, state)
    values (p_owner, p_payload->>'name', p_payload->>'ancestry', p_payload->>'heroClass', (p_payload->>'level')::integer,
      p_payload->>'rulesetVersion', (p_payload->>'schemaVersion')::integer, p_payload->'estado')
    returning * into hero;
  else
    select * into hero from public.heroes where id = p_id and owner_id = p_owner for update;
    if not found then return jsonb_build_object('outcome', 'missing'); end if;
    if hero.revision is distinct from p_revision then
      return jsonb_build_object('outcome', 'stale', 'revision', hero.revision);
    end if;
    if (p_action = 'restore') <> (hero.deleted_at is not null) then
      return jsonb_build_object('outcome', 'missing');
    end if;
    if p_action = 'replace' then
      if hero.ruleset_version <> p_payload->>'rulesetVersion' or hero.schema_version <> (p_payload->>'schemaVersion')::integer then
        return jsonb_build_object('outcome', 'version_conflict');
      end if;
      update public.heroes set name = p_payload->>'name', ancestry_id = p_payload->>'ancestry',
        class_id = p_payload->>'heroClass', level = (p_payload->>'level')::integer, state = p_payload->'estado',
        revision = hero.revision + 1, updated_at = now()
      where id = hero.id and owner_id = p_owner returning * into hero;
    else
      archive_time := case when p_action = 'archive' then now() else null end;
      update public.heroes set deleted_at = archive_time, revision = hero.revision + 1, updated_at = now()
      where id = hero.id and owner_id = p_owner returning * into hero;
    end if;
  end if;

  insert into public.hero_mutations (owner_id, request_id, hero_id, revision, fingerprint)
    values (p_owner, p_request_id, hero.id, hero.revision, p_fingerprint);
  return jsonb_build_object('outcome', 'saved', 'record', to_jsonb(hero), 'applied_revision', hero.revision);
end;
$$;

revoke all on function public.apply_hero_mutation(uuid, text, uuid, integer, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.apply_hero_mutation(uuid, text, uuid, integer, uuid, text, jsonb) to service_role;
