create function public.create_hero_with_portrait(
  p_owner uuid, p_request_id uuid, p_fingerprint text, p_payload jsonb, p_version text, p_image_hex text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  result jsonb;
  portrait jsonb;
begin
  result := public.apply_hero_mutation(p_owner, 'create', null, null, p_request_id, p_fingerprint, p_payload);
  if result->>'outcome' <> 'saved' then return result; end if;

  portrait := public.set_hero_portrait(p_owner, (result #>> '{record,id}')::uuid, null, p_version, p_image_hex);
  if portrait->>'outcome' is distinct from 'saved' then raise exception 'Could not save hero portrait'; end if;
  return jsonb_set(result, '{record,portrait_version}', to_jsonb(p_version));
end;
$$;
revoke all on function public.create_hero_with_portrait(uuid, uuid, text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.create_hero_with_portrait(uuid, uuid, text, jsonb, text, text) to service_role;
