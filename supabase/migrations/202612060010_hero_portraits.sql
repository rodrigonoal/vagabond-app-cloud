alter table public.heroes add column portrait_version text check (portrait_version ~ '^[0-9a-f]{64}$');

create table private.hero_portraits (
  hero_id uuid primary key references public.heroes(id) on delete cascade,
  image bytea not null check (octet_length(image) between 4 and 98304)
);
alter table private.hero_portraits enable row level security;
revoke all on private.hero_portraits from public, anon, authenticated, service_role;
grant select on private.hero_portraits to vagabond_reader;
create policy hero_portrait_read on private.hero_portraits for select to vagabond_reader
  using (exists (select 1 from public.heroes h where h.id = hero_id));

create function public.set_hero_portrait(
  p_owner uuid, p_hero uuid, p_expected text, p_version text, p_image_hex text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  current_version text;
begin
  select portrait_version into current_version from public.heroes
  where id = p_hero and owner_id = p_owner and deleted_at is null for update;
  if not found then return jsonb_build_object('outcome', 'missing'); end if;
  if current_version is not distinct from p_version then
    return jsonb_build_object('outcome', 'saved', 'version', p_version);
  end if;
  if current_version is distinct from p_expected then
    return jsonb_build_object('outcome', 'conflict');
  end if;

  if p_version is null then
    delete from private.hero_portraits where hero_id = p_hero;
  else
    insert into private.hero_portraits (hero_id, image) values (p_hero, pg_catalog.decode(p_image_hex, 'hex'))
    on conflict (hero_id) do update set image = excluded.image;
  end if;
  update public.heroes set portrait_version = p_version where id = p_hero;
  return jsonb_build_object('outcome', 'saved', 'version', p_version);
end;
$$;
revoke all on function public.set_hero_portrait(uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.set_hero_portrait(uuid, uuid, text, text, text) to service_role;
