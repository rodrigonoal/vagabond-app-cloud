create table public.campaign_desk_uploads (
  user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  upload_id uuid not null,
  revision integer not null check (revision > 0),
  total_chunks integer not null check (total_chunks between 1 and 128),
  expires_at timestamptz not null default now() + interval '30 minutes',
  primary key (user_id, upload_id)
);

create index campaign_desk_uploads_expiration on public.campaign_desk_uploads(expires_at);

create table public.campaign_desk_upload_chunks (
  user_id uuid not null,
  upload_id uuid not null,
  chunk_index integer not null check (chunk_index between 0 and 127),
  body text not null check (octet_length(body) between 1 and 786432),
  byte_count integer generated always as (octet_length(body)) stored,
  primary key (user_id, upload_id, chunk_index),
  foreign key (user_id, upload_id) references public.campaign_desk_uploads(user_id, upload_id) on delete cascade
);

alter table public.campaign_desk_uploads enable row level security;
alter table public.campaign_desk_upload_chunks enable row level security;
revoke all on public.campaign_desk_uploads, public.campaign_desk_upload_chunks from public, anon, authenticated;
grant select, insert, delete on public.campaign_desk_uploads, public.campaign_desk_upload_chunks to service_role;

create function public.stage_campaign_desk_chunk(
  p_user uuid, p_campaign uuid, p_upload uuid, p_revision integer,
  p_index integer, p_total integer, p_body text
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  c public.campaigns%rowtype;
  u public.campaign_desk_uploads%rowtype;
  previous_body text;
  global_size bigint;
  user_size bigint;
  upload_size bigint;
  n integer := octet_length(p_body);
begin
  if p_total is null or p_total not between 1 and 128 or p_index is null
    or p_index < 0 or p_index >= p_total or n is null or n not between 1 and 786432 then
    return 'invalid';
  end if;
  select * into c from public.campaigns where id = p_campaign and deleted_at is null for share;
  if not found or coalesce(private.campaign_role(p_campaign, p_user), '') not in ('owner', 'gm') then return 'missing'; end if;
  if c.revision is distinct from p_revision then return 'stale'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('vagabond-campaign-staging', 0));
  delete from public.campaign_desk_uploads where expires_at <= now();
  select * into u from public.campaign_desk_uploads where user_id = p_user and upload_id = p_upload;
  if found then
    if u.campaign_id <> p_campaign or u.revision <> p_revision or u.total_chunks <> p_total then return 'mismatch'; end if;
    select body into previous_body from public.campaign_desk_upload_chunks
      where user_id = p_user and upload_id = p_upload and chunk_index = p_index;
    if found then return case when previous_body = p_body then 'staged' else 'mismatch' end; end if;
  elsif p_index <> 0 then
    return 'incomplete';
  elsif (select count(*) from public.campaign_desk_uploads where user_id = p_user) >= 3 then
    return 'quota';
  end if;

  select coalesce(sum(byte_count), 0),
    coalesce(sum(byte_count) filter (where user_id = p_user), 0),
    coalesce(sum(byte_count) filter (where user_id = p_user and upload_id = p_upload), 0)
    into global_size, user_size, upload_size
    from public.campaign_desk_upload_chunks;
  if upload_size + n > 16777216 then return 'size'; end if;
  if global_size + n > 67108864 or user_size + n > 33554432 then return 'quota'; end if;

  insert into public.campaign_desk_uploads(user_id, campaign_id, upload_id, revision, total_chunks)
    values (p_user, p_campaign, p_upload, p_revision, p_total) on conflict do nothing;
  insert into public.campaign_desk_upload_chunks(user_id, upload_id, chunk_index, body)
    values (p_user, p_upload, p_index, p_body);
  return 'staged';
end;
$$;

revoke all on function public.stage_campaign_desk_chunk(uuid, uuid, uuid, integer, integer, integer, text) from public, anon, authenticated;
grant execute on function public.stage_campaign_desk_chunk(uuid, uuid, uuid, integer, integer, integer, text) to service_role;

create function public.read_campaign_desk_upload(
  p_user uuid, p_campaign uuid, p_upload uuid, p_revision integer
) returns text language sql stable security invoker set search_path = '' as $$
  select case when count(k.chunk_index) = u.total_chunks then string_agg(k.body, '' order by k.chunk_index) end
  from public.campaign_desk_uploads u
  join public.campaign_desk_upload_chunks k using (user_id, upload_id)
  where u.user_id = p_user and u.upload_id = p_upload and u.campaign_id = p_campaign and u.revision = p_revision
    and u.expires_at > now() and private.campaign_role(p_campaign, p_user) in ('owner', 'gm')
  group by u.total_chunks
$$;

revoke all on function public.read_campaign_desk_upload(uuid, uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.read_campaign_desk_upload(uuid, uuid, uuid, integer) to service_role;

-- Serialize one bounded slice of a revision. The underlying read applies the same desk RLS as the normal route.
create function public.read_campaign_desk_slice(p_campaign uuid, p_offset integer, p_revision integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with document as materialized (select public.read_campaign_desk(p_campaign) as doc),
  snapshot as (
    select (doc->'campaign'->>'revision')::integer as revision,
      case when p_revision is null or p_revision = (doc->'campaign'->>'revision')::integer then jsonb_build_object(
        'campaign', jsonb_build_object(
          'id', doc->'campaign'->'id', 'name', doc->'campaign'->'name',
          'description', doc->'campaign'->'description', 'role', private.current_campaign_role(p_campaign),
          'revision', doc->'campaign'->'revision', 'createdAt', doc->'campaign'->'created_at',
          'updatedAt', doc->'campaign'->'updated_at', 'deletedAt', doc->'campaign'->'deleted_at'),
        'desk', doc->'desk')::text end as body
    from document where doc is not null and doc->'campaign'->>'deleted_at' is null
  )
  select jsonb_build_object('revision', revision, 'offset', p_offset,
    'total', char_length(body), 'body', substring(body from p_offset + 1 for 240000),
    'nextOffset', case when p_offset + 240000 < char_length(body) then p_offset + 240000 end)
  from snapshot where p_offset between 0 and 33554432
$$;

revoke all on function public.read_campaign_desk_slice(uuid, integer, integer) from public, anon;
grant execute on function public.read_campaign_desk_slice(uuid, integer, integer) to authenticated;
