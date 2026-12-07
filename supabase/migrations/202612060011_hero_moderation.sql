alter table public.hero_mutations add column actor_id uuid references private.account_ids(id) on delete set null;

create function public.moderate_hero(
  p_actor uuid, p_action text, p_hero uuid, p_revision integer, p_request_id uuid, p_fingerprint text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  target_owner uuid;
  result jsonb;
begin
  if p_action is null or p_action not in ('archive', 'restore') then
    raise exception 'Unsupported hero moderation action';
  end if;

  perform 1 from private.hero_directory_admins a join vagabond_identity."user" u on u.id = a.account_id
  where a.account_id = p_actor and u.disabled_at is null for share of a, u;
  if not found then return jsonb_build_object('outcome', 'forbidden'); end if;

  select owner_id into target_owner from public.heroes where id = p_hero;
  if not found then return jsonb_build_object('outcome', 'missing'); end if;

  result := public.apply_hero_mutation(target_owner, p_action, p_hero, p_revision, p_request_id, p_fingerprint, null);
  if result->>'outcome' = 'saved' then
    update public.hero_mutations set actor_id = p_actor where owner_id = target_owner and request_id = p_request_id;
  end if;
  return result;
end;
$$;
revoke all on function public.moderate_hero(uuid, text, uuid, integer, uuid, text) from public, anon, authenticated;
grant execute on function public.moderate_hero(uuid, text, uuid, integer, uuid, text) to service_role;
