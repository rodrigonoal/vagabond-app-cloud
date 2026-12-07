create function public.read_campaign_members(p_campaign uuid)
returns table(user_id uuid, role text, username text)
language sql stable security definer set search_path = '' as $$
  select m.user_id, m.role, u.username
  from public.campaigns c
  join public.campaign_members m on m.campaign_id = c.id
  left join vagabond_identity."user" u on u.id = m.user_id
  where c.id = p_campaign and c.owner_id = private.current_account() and c.deleted_at is null
  order by m.created_at, m.user_id
$$;
revoke all on function public.read_campaign_members(uuid) from public, anon, authenticated, service_role;
grant execute on function public.read_campaign_members(uuid) to vagabond_reader;

create function public.set_campaign_member_by_username(p_user uuid, p_campaign uuid, p_username text, p_role text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare member uuid;
begin
  if not exists (select 1 from public.campaigns where id = p_campaign and owner_id = p_user and deleted_at is null) then
    return jsonb_build_object('outcome', 'missing');
  end if;
  select id into member from vagabond_identity."user" where username = p_username;
  if member is null then return jsonb_build_object('outcome', 'invalid'); end if;
  return jsonb_build_object('outcome', public.set_campaign_member(p_user, p_campaign, member, p_role), 'userId', member);
end;
$$;
revoke all on function public.set_campaign_member_by_username(uuid, uuid, text, text)
from public, anon, authenticated, vagabond_reader;
grant execute on function public.set_campaign_member_by_username(uuid, uuid, text, text) to service_role;
