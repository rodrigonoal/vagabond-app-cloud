create table private.dice_rolls (
  user_id uuid not null references private.account_ids(id) on delete cascade,
  id uuid not null,
  hero_id uuid references public.heroes(id) on delete set null,
  configuration jsonb not null check (jsonb_typeof(configuration) = 'array'),
  results jsonb not null check (jsonb_typeof(results->'groups') = 'array'),
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);
create index dice_rolls_created on private.dice_rolls (created_at desc, id desc);
create index dice_rolls_hero on private.dice_rolls (hero_id, created_at desc) where hero_id is not null;
alter table private.dice_rolls enable row level security;
revoke all on private.dice_rolls from public, anon, authenticated, service_role, vagabond_reader;

create function public.record_dice_roll(p_user uuid, p_id uuid, p_hero uuid, p_configuration jsonb, p_results jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare saved private.dice_rolls%rowtype;
begin
  if p_hero is not null and not exists (
    select 1 from public.heroes
    where id = p_hero and owner_id = p_user and deleted_at is null
    for share
  ) then
    return jsonb_build_object('status', 'hero_not_found');
  end if;

  insert into private.dice_rolls (user_id, id, hero_id, configuration, results)
    values (p_user, p_id, p_hero, p_configuration, p_results)
    on conflict (user_id, id) do nothing returning * into saved;
  if not found then
    select * into saved from private.dice_rolls where user_id = p_user and id = p_id;
    if not found or saved.created_at <= statement_timestamp() - interval '24 hours'
      or saved.hero_id is distinct from p_hero or saved.configuration is distinct from p_configuration then
      return jsonb_build_object('status', 'conflict');
    end if;
  end if;

  return jsonb_build_object('status', 'saved', 'result', saved.results, 'createdAt', saved.created_at);
end;
$$;
revoke all on function public.record_dice_roll(uuid, uuid, uuid, jsonb, jsonb) from public, anon, authenticated, vagabond_reader;
grant execute on function public.record_dice_roll(uuid, uuid, uuid, jsonb, jsonb) to service_role;

create function private.read_dice_rolls(
  p_campaign uuid, p_user uuid, p_hero uuid, p_before timestamptz, p_before_id uuid, p_before_user uuid, p_limit integer
) returns jsonb
language sql stable security definer set search_path = '' as $$
  with access as materialized (
    select private.current_account() as account, private.can_read_hero_directory() as admin,
      exists (select 1 from public.campaigns c where c.id = p_campaign and c.deleted_at is null
        and private.current_campaign_role(c.id) = 'gm') as campaign_gm
  ), recent as materialized (
    select r.*, u.username, case when a.admin or r.user_id = a.account then h.name else link.shared_summary->>'name' end as hero_name
    from private.dice_rolls r
    join vagabond_identity."user" u on u.id = r.user_id
    left join public.heroes h on h.id = r.hero_id
    left join public.campaign_heroes link on link.campaign_id = p_campaign and link.hero_id = r.hero_id
    cross join access a
    where r.created_at > statement_timestamp() - interval '24 hours'
      and (a.admin or (a.campaign_gm and (
        r.user_id = a.account or (
          link.hero_id is not null and h.owner_id = r.user_id and h.deleted_at is null
          and private.campaign_role(p_campaign, r.user_id) is not null
        )
      )))
  ), page as (
    select * from recent
    where (p_user is null or user_id = p_user) and (p_hero is null or hero_id = p_hero)
      and (p_before is null or (created_at, id, user_id) < (p_before, p_before_id, p_before_user))
    order by created_at desc, id desc, user_id desc
    limit least(greatest(p_limit, 1), 50) + 1
  )
  select case when a.admin or a.campaign_gm then jsonb_build_object(
    'asOf', statement_timestamp(),
    'entries', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'userId', user_id, 'username', username, 'heroId', hero_id, 'heroName', hero_name,
      'createdAt', created_at, 'result', results
    ) order by created_at desc, id desc, user_id desc), '[]'::jsonb) from page),
    'players', (select coalesce(jsonb_agg(jsonb_build_object('id', user_id, 'name', username) order by username, user_id), '[]'::jsonb)
      from (select distinct user_id, username from recent order by username, user_id limit 300) players),
    'heroes', (select coalesce(jsonb_agg(jsonb_build_object('id', hero_id, 'name', hero_name) order by hero_name, hero_id), '[]'::jsonb)
      from (select distinct hero_id, hero_name from recent where hero_id is not null order by hero_name, hero_id limit 300) heroes)
  ) end from access a
$$;
revoke all on function private.read_dice_rolls(uuid, uuid, uuid, timestamptz, uuid, uuid, integer)
  from public, anon, authenticated, service_role;
grant execute on function private.read_dice_rolls(uuid, uuid, uuid, timestamptz, uuid, uuid, integer) to vagabond_reader;

create function private.purge_expired_dice_rolls() returns bigint
language sql set search_path = '' as $$
  with deleted as (
    delete from private.dice_rolls where created_at <= statement_timestamp() - interval '24 hours' returning 1
  )
  select count(*) from deleted
$$;
revoke all on function private.purge_expired_dice_rolls() from public, anon, authenticated, service_role, vagabond_reader;

-- The isolated PostgreSQL test runtime uses the same cleanup function without a cron worker.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.schedule('vagabond-purge-dice-rolls', '*/5 * * * *', 'select private.purge_expired_dice_rolls()');
  end if;
end
$$;
