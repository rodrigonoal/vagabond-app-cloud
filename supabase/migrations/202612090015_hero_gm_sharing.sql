create table private.gm_accounts (
  account_id uuid primary key references vagabond_identity."user"(id) on delete cascade
);
revoke all on private.gm_accounts from public, anon, authenticated, service_role, vagabond_reader;
-- Preserve the GM access previously granted through the combined privilege.
insert into private.gm_accounts select account_id from private.hero_directory_admins;

create table private.hero_gm_shares (
  hero_id uuid not null references public.heroes(id) on delete cascade,
  gm_id uuid not null references private.gm_accounts(account_id) on delete cascade,
  primary key (hero_id, gm_id)
);
create index hero_gm_shares_recipient on private.hero_gm_shares(gm_id, hero_id);
revoke all on private.hero_gm_shares from public, anon, authenticated, service_role, vagabond_reader;

create function private.can_use_gm_tools() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.gm_accounts g join vagabond_identity."user" u on u.id = g.account_id
    where g.account_id = private.current_account() and u.disabled_at is null
  )
$$;
revoke all on function private.can_use_gm_tools() from public, anon, authenticated, service_role;
grant execute on function private.can_use_gm_tools() to vagabond_reader;

create function private.can_read_shared_hero(p_hero uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.can_use_gm_tools() and exists (
    select 1 from private.hero_gm_shares s where s.hero_id = p_hero and s.gm_id = private.current_account()
  )
$$;
revoke all on function private.can_read_shared_hero(uuid) from public, anon, authenticated, service_role;
grant execute on function private.can_read_shared_hero(uuid) to vagabond_reader;

create policy heroes_select_shared on public.heroes for select to vagabond_reader
  using (deleted_at is null and private.can_read_shared_hero(id));

create function private.hero_sharing_options(p_hero uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select jsonb_agg(jsonb_build_object('id', u.id, 'username', u.username, 'shared', s.hero_id is not null)
      order by lower(u.username), u.id)
    from private.gm_accounts g join vagabond_identity."user" u on u.id = g.account_id
    left join private.hero_gm_shares s on s.gm_id = g.account_id and s.hero_id = h.id
    where u.id <> h.owner_id and u.disabled_at is null and u.username is not null
  ), '[]'::jsonb)
  from public.heroes h where h.id = p_hero and h.owner_id = private.current_account() and h.deleted_at is null
$$;
revoke all on function private.hero_sharing_options(uuid) from public, anon, authenticated, service_role;
grant execute on function private.hero_sharing_options(uuid) to vagabond_reader;

create function public.set_hero_gm_share(p_user uuid, p_hero uuid, p_gm uuid, p_granted boolean) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.heroes where id = p_hero and owner_id = p_user and deleted_at is null for update;
  if not found then return 'missing'; end if;
  if p_granted then
    if p_user = p_gm then return 'invalid'; end if;
    perform 1 from private.gm_accounts g join vagabond_identity."user" u on u.id = g.account_id
      where g.account_id = p_gm and u.disabled_at is null for key share of g, u;
    if not found then return 'invalid'; end if;
    insert into private.hero_gm_shares (hero_id, gm_id) values (p_hero, p_gm) on conflict do nothing;
  else
    delete from private.hero_gm_shares where hero_id = p_hero and gm_id = p_gm;
  end if;
  return 'saved';
end
$$;
revoke all on function public.set_hero_gm_share(uuid, uuid, uuid, boolean) from public, anon, authenticated, vagabond_reader;
grant execute on function public.set_hero_gm_share(uuid, uuid, uuid, boolean) to service_role;
