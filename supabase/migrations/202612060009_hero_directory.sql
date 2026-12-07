create table private.hero_directory_admins (
  account_id uuid primary key references vagabond_identity."user"(id) on delete cascade
);
revoke all on private.hero_directory_admins from public, anon, authenticated, service_role;

create function private.can_read_hero_directory() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.hero_directory_admins
    where account_id = private.current_account()
  )
$$;
revoke all on function private.can_read_hero_directory() from public, anon, authenticated, service_role;
grant execute on function private.can_read_hero_directory() to vagabond_reader;

create policy heroes_select_directory on public.heroes for select to vagabond_reader
  using ((select private.can_read_hero_directory()));

create function private.hero_directory_username(p_account uuid) returns text
language sql stable security definer set search_path = '' as $$
  select username from vagabond_identity."user"
  where id = p_account and private.can_read_hero_directory()
$$;
revoke all on function private.hero_directory_username(uuid) from public, anon, authenticated, service_role;
grant execute on function private.hero_directory_username(uuid) to vagabond_reader;
