create role vagabond_reader nologin noinherit nobypassrls;
grant vagabond_reader to postgres;
grant usage on schema public, private to vagabond_reader;

-- Existing records keep their owner UUIDs. An administrator can issue an
-- invitation for a legacy UUID after verifying its owner out of band.
create table private.account_ids (id uuid primary key);
revoke all on private.account_ids from public, anon, authenticated, service_role;
insert into private.account_ids
select owner_id from public.heroes
union select owner_id from public.hero_mutations
union select owner_id from public.campaigns
union select user_id from public.campaign_members
union select user_id from public.campaign_mutations
union select uploader_id from public.campaign_assets where uploader_id is not null
union select user_id from public.campaign_desk_uploads
union select id from vagabond_identity."user";

alter table vagabond_identity.invitation add column account_id uuid references private.account_ids(id) on delete cascade;
create unique index identity_one_active_migration_invite on vagabond_identity.invitation(account_id)
  where account_id is not null and used_at is null;

create or replace function vagabond_identity.claim_invitation()
returns trigger language plpgsql set search_path = '' as $$
declare existing_id uuid;
begin
  update vagabond_identity.invitation
  set used_at = now()
  where digest = new."invitationDigest" and used_at is null and expires_at > now()
  returning account_id into existing_id;
  if not found then
    raise exception 'Invitation is invalid or expired' using errcode = 'P0001';
  end if;
  if existing_id is null then
    insert into private.account_ids values (new.id);
  else
    new.id := existing_id;
  end if;
  new."invitationDigest" = null;
  return new;
end;
$$;

alter table public.heroes drop constraint heroes_owner_id_fkey,
  add foreign key (owner_id) references private.account_ids(id) on delete cascade;
alter table public.hero_mutations drop constraint hero_mutations_owner_id_fkey,
  add foreign key (owner_id) references private.account_ids(id) on delete cascade;
alter table public.campaigns drop constraint campaigns_owner_id_fkey,
  add foreign key (owner_id) references private.account_ids(id) on delete cascade;
alter table public.campaign_members drop constraint campaign_members_user_id_fkey,
  add foreign key (user_id) references private.account_ids(id) on delete cascade;
alter table public.campaign_mutations drop constraint campaign_mutations_user_id_fkey,
  add foreign key (user_id) references private.account_ids(id) on delete cascade;
alter table public.campaign_assets drop constraint campaign_assets_uploader_id_fkey,
  add foreign key (uploader_id) references private.account_ids(id) on delete set null;
alter table public.campaign_desk_uploads drop constraint campaign_desk_uploads_user_id_fkey,
  add foreign key (user_id) references private.account_ids(id) on delete cascade;

create function private.current_account() returns uuid
language sql stable set search_path = '' as $$
  select nullif(current_setting('vagabond.account_id', true), '')::uuid
$$;
revoke all on function private.current_account() from public, anon, authenticated;
grant execute on function private.current_account() to vagabond_reader;

create or replace function private.current_campaign_role(p_campaign uuid) returns text
language sql stable security definer set search_path = '' as $$
  select private.campaign_role(p_campaign, private.current_account())
$$;
revoke all on function private.current_campaign_role(uuid) from authenticated;
grant execute on function private.current_campaign_role(uuid) to vagabond_reader;

revoke select on public.heroes, public.campaigns, public.campaign_members, public.campaign_desk, public.campaign_sessions,
  public.campaign_encounters, public.campaign_heroes, public.campaign_assets from authenticated;
grant select on public.heroes, public.campaigns, public.campaign_members, public.campaign_desk, public.campaign_sessions,
  public.campaign_encounters, public.campaign_heroes, public.campaign_assets to vagabond_reader;

alter policy heroes_select_own on public.heroes to vagabond_reader using (owner_id = (select private.current_account()));
alter policy campaign_read on public.campaigns to vagabond_reader;
alter policy campaign_desk_read on public.campaign_desk to vagabond_reader;
alter policy campaign_session_read on public.campaign_sessions to vagabond_reader;
alter policy campaign_encounter_read on public.campaign_encounters to vagabond_reader;
alter policy campaign_members_read on public.campaign_members to vagabond_reader using (
  private.current_campaign_role(campaign_id) = 'owner'
  or (user_id = (select private.current_account()) and private.current_campaign_role(campaign_id) is not null)
);
alter policy campaign_association_read on public.campaign_heroes to vagabond_reader using (
  private.current_campaign_role(campaign_id) in ('owner', 'gm')
  or (private.current_campaign_role(campaign_id) = 'player' and exists (
    select 1 from public.heroes h where h.id = hero_id and h.owner_id = (select private.current_account())
  ))
);
alter policy campaign_assets_read on public.campaign_assets to vagabond_reader using (
  private.current_campaign_role(campaign_id) in ('owner', 'gm')
  and (status = 'ready' or uploader_id = (select private.current_account()))
);

create or replace function public.read_campaign_heroes(p_campaign uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with permitted as (select private.campaign_role(p_campaign, private.current_account()) as role)
  select coalesce(jsonb_agg(case when permitted.role = 'player' then jsonb_build_object(
    'id', a.hero_id, 'name', a.shared_summary->'name', 'level', a.shared_summary->'level',
    'ancestry', a.shared_summary->'ancestry', 'heroClass', a.shared_summary->'heroClass'
  ) else a.shared_summary end order by a.created_at), '[]'::jsonb)
  from public.campaign_heroes a cross join permitted where a.campaign_id = p_campaign and permitted.role is not null
$$;
revoke execute on function public.read_campaign_heroes(uuid), public.read_campaign_desk(uuid),
  public.read_campaign_desk_slice(uuid, integer, integer) from authenticated;
grant execute on function public.read_campaign_heroes(uuid), public.read_campaign_desk(uuid),
  public.read_campaign_desk_slice(uuid, integer, integer) to vagabond_reader;

create or replace function public.set_campaign_member(p_user uuid, p_campaign uuid, p_member uuid, p_role text)
returns text language plpgsql security definer set search_path = '' as $$
declare c public.campaigns%rowtype;
begin
  select * into c from public.campaigns where id = p_campaign and deleted_at is null for update;
  if not found or c.owner_id <> p_user then return 'missing'; end if;
  if p_member = c.owner_id then return 'invalid'; end if;
  if p_role is null then
    delete from public.campaign_members where campaign_id = p_campaign and user_id = p_member;
  else
    if p_role not in ('gm', 'player') or not exists (select 1 from vagabond_identity."user" where id = p_member) then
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
