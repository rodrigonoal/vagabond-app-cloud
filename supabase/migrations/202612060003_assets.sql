insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('vagabond-campaign-maps', 'vagabond-campaign-maps', false, 480000, array['image/png', 'image/jpeg', 'image/webp']),
  ('vagabond-campaign-originals', 'vagabond-campaign-originals', false, 20971520, array['image/png', 'image/jpeg', 'image/webp']);

-- Users receive temporary, object-specific URLs only after the API checks the campaign role.
create table public.campaign_assets (
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{64}$'),
  uploader_id uuid references auth.users(id) on delete set null,
  filename text not null check (length(filename) between 1 and 200),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),
  original_of text,
  bytes integer not null check (bytes between 1 and (case when original_of is null then 480000 else 20971520 end)),
  width integer check (width between 1 and 16000),
  height integer check (height between 1 and 16000),
  status text not null default 'pending' check (status in ('pending', 'ready', 'deleting')),
  created_at timestamptz not null default now(),
  upload_until timestamptz not null default now() + interval '2 hours 5 minutes',
  primary key (campaign_id, id),
  foreign key (campaign_id, original_of) references public.campaign_assets(campaign_id, id) on delete restrict
);
create index campaign_asset_original_parent on public.campaign_assets(campaign_id, original_of) where original_of is not null;
create index campaign_assets_uploader on public.campaign_assets(uploader_id);
create index campaign_assets_expiring on public.campaign_assets(upload_until) where status <> 'ready';

create table public.campaign_asset_refs (
  campaign_id uuid not null references public.campaign_desk(campaign_id) on delete cascade,
  asset_id text not null,
  primary key (campaign_id, asset_id),
  foreign key (campaign_id, asset_id) references public.campaign_assets(campaign_id, id) on delete restrict
);
alter table public.campaign_assets enable row level security;
alter table public.campaign_asset_refs enable row level security;
revoke all on public.campaign_assets, public.campaign_asset_refs from anon, authenticated;
grant select on public.campaign_assets to authenticated;
grant select, insert, update, delete on public.campaign_assets, public.campaign_asset_refs to service_role;
create policy campaign_assets_read on public.campaign_assets for select to authenticated using (
  private.current_campaign_role(campaign_id) in ('owner', 'gm') and (status = 'ready' or uploader_id = (select auth.uid()))
);

create function private.sync_campaign_assets() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare asset_key text;
begin
  if tg_op = 'UPDATE' and (old.head->'mapLibrary') is not distinct from (new.head->'mapLibrary') then return new; end if;
  delete from public.campaign_asset_refs where campaign_id = new.campaign_id;
  for asset_key in select value->>'id' from jsonb_array_elements(coalesce(nullif(new.head->'mapLibrary', 'null'), '[]')) loop
    perform 1 from public.campaign_assets where campaign_id = new.campaign_id and id = asset_key and status = 'ready' and original_of is null for share;
    if not found then raise exception using errcode = 'P0001', message = 'Unverified campaign asset'; end if;
    insert into public.campaign_asset_refs(campaign_id, asset_id) values (new.campaign_id, asset_key);
  end loop;
  return new;
end;
$$;
create trigger campaign_asset_references after insert or update of head on public.campaign_desk
for each row execute function private.sync_campaign_assets();

create function public.reserve_campaign_image(
  p_user uuid, p_campaign uuid, p_hash text, p_filename text, p_mime text, p_bytes integer,
  p_global bigint, p_user_quota bigint, p_campaign_quota bigint, p_original_of text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  c public.campaigns%rowtype;
  asset public.campaign_assets%rowtype;
  global_used bigint;
  user_used bigint;
  campaign_used bigint;
  v_role text;
  max_bytes integer := case when p_original_of is null then 480000 else 20971520 end;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('vagabond-campaign-storage-quota', 0));
  select * into c from public.campaigns where id = p_campaign and deleted_at is null for update;
  if not found then return jsonb_build_object('outcome', 'missing'); end if;
  v_role := private.campaign_role(p_campaign, p_user);
  if v_role is null or v_role not in ('owner', 'gm') then return jsonb_build_object('outcome', 'missing'); end if;
  if p_original_of is not null and not exists (select 1 from public.campaign_assets
    where campaign_id = p_campaign and id = p_original_of and status = 'ready' and original_of is null) then
    return jsonb_build_object('outcome', 'missing');
  end if;
  select * into asset from public.campaign_assets where campaign_id = p_campaign and id = p_hash for update;
  if found then
    if asset.original_of is distinct from p_original_of then return jsonb_build_object('outcome', 'conflict'); end if;
    if asset.status = 'ready' then return jsonb_build_object('outcome', 'ready', 'asset', to_jsonb(asset)); end if;
    if asset.uploader_id is distinct from p_user or asset.status <> 'pending'
      or asset.mime_type <> p_mime or asset.bytes <> p_bytes or asset.upload_until <= now() then
      return jsonb_build_object('outcome', 'conflict');
    end if;
    update public.campaign_assets set upload_until = now() + interval '2 hours 5 minutes'
      where campaign_id = p_campaign and id = p_hash returning * into asset;
    return jsonb_build_object('outcome', 'pending', 'asset', to_jsonb(asset));
  end if;

  select coalesce(sum(reserved), 0),
    coalesce(sum(reserved) filter (where uploader_id = p_user), 0),
    coalesce(sum(reserved) filter (where campaign_id = p_campaign), 0)
    into global_used, user_used, campaign_used
  from (select uploader_id, campaign_id, case when status = 'ready' then bytes when original_of is null then 480000 else 20971520 end as reserved
    from public.campaign_assets) assets;
  if global_used + max_bytes > p_global or user_used + max_bytes > p_user_quota or campaign_used + max_bytes > p_campaign_quota
    or exists (select 1 from public.campaign_assets where campaign_id = p_campaign and (original_of is null) = (p_original_of is null) offset 79 limit 1) then
    return jsonb_build_object('outcome', 'quota');
  end if;
  insert into public.campaign_assets (campaign_id, id, uploader_id, filename, mime_type, bytes, original_of)
    values (p_campaign, p_hash, p_user, p_filename, p_mime, p_bytes, p_original_of) returning * into asset;
  return jsonb_build_object('outcome', 'pending', 'asset', to_jsonb(asset));
end;
$$;
revoke all on function public.reserve_campaign_image(uuid, uuid, text, text, text, integer, bigint, bigint, bigint, text) from public, anon, authenticated;
grant execute on function public.reserve_campaign_image(uuid, uuid, text, text, text, integer, bigint, bigint, bigint, text) to service_role;

create function public.complete_campaign_image(p_user uuid, p_campaign uuid, p_hash text, p_width integer, p_height integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  v_role text;
begin
  perform 1 from public.campaigns where id = p_campaign and deleted_at is null for update;
  if not found then return false; end if;
  v_role := private.campaign_role(p_campaign, p_user);
  if v_role is null or v_role not in ('owner', 'gm') then return false; end if;
  update public.campaign_assets set status = 'ready', width = p_width, height = p_height
    where campaign_id = p_campaign and id = p_hash and uploader_id = p_user and status = 'pending';
  return found or exists (select 1 from public.campaign_assets where campaign_id = p_campaign and id = p_hash and status = 'ready');
end;
$$;
revoke all on function public.complete_campaign_image(uuid, uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.complete_campaign_image(uuid, uuid, text, integer, integer) to service_role;

create function public.claim_campaign_image_cleanup(p_user uuid, p_campaign uuid, p_hash text, p_expired boolean)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  asset public.campaign_assets%rowtype;
  v_role text;
begin
  perform 1 from public.campaigns where id = p_campaign and deleted_at is null for update;
  if not found then return 'missing'; end if;
  v_role := private.campaign_role(p_campaign, p_user);
  if v_role is null or v_role not in ('owner', 'gm') then return 'missing'; end if;
  select * into asset from public.campaign_assets where campaign_id = p_campaign and id = p_hash for update;
  if not found then return 'missing'; end if;
  if p_expired and asset.status = 'ready' then return 'conflict'; end if;
  if asset.upload_until > now() or exists (
    select 1 from public.campaign_asset_refs where campaign_id = p_campaign and asset_id = p_hash
  ) or exists (select 1 from public.campaign_assets where campaign_id = p_campaign and original_of = p_hash) then return 'conflict'; end if;
  update public.campaign_assets set status = 'deleting' where campaign_id = p_campaign and id = p_hash;
  return 'deleting';
end;
$$;
revoke all on function public.claim_campaign_image_cleanup(uuid, uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.claim_campaign_image_cleanup(uuid, uuid, text, boolean) to service_role;
