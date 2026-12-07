alter table public.campaign_sessions add column created_by uuid references private.account_ids(id) on delete set null;
alter table public.campaign_encounters add column created_by uuid references private.account_ids(id) on delete set null;

update public.campaign_sessions s set created_by = c.owner_id from public.campaigns c where c.id = s.campaign_id;
update public.campaign_encounters e set created_by = c.owner_id from public.campaigns c where c.id = e.campaign_id;

create function private.set_campaign_record_creator() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.created_by is null then
    new.created_by := coalesce(
      nullif(current_setting('vagabond.campaign_actor', true), '')::uuid,
      (select owner_id from public.campaigns where id = new.campaign_id)
    );
  end if;
  return new;
end
$$;
revoke all on function private.set_campaign_record_creator() from public, anon, authenticated, service_role;
create trigger set_session_creator before insert on public.campaign_sessions
  for each row execute function private.set_campaign_record_creator();
create trigger set_encounter_creator before insert on public.campaign_encounters
  for each row execute function private.set_campaign_record_creator();

alter function public.apply_campaign_mutation(uuid, text, uuid, integer, uuid, text, jsonb) set schema private;
revoke all on function private.apply_campaign_mutation(uuid, text, uuid, integer, uuid, text, jsonb) from service_role;

create function public.apply_campaign_mutation(
  p_user uuid, p_action text, p_campaign uuid, p_revision integer, p_request uuid, p_fingerprint text, p_payload jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  refs jsonb := p_payload->'desk'->'refs';
begin
  if p_action = 'save' and refs is not null then
    -- Match the lock order of the mutation so membership and ownership checks cover the actual write.
    perform pg_advisory_xact_lock(hashtextextended('campaign-user:' || p_user::text, 0));
    perform 1 from public.campaigns where id = p_campaign for update;
    if private.campaign_role(p_campaign, p_user) = 'gm' and (
      exists (select 1 from public.campaign_sessions s where s.campaign_id = p_campaign
        and not (refs ? s.session_key::text) and s.created_by is distinct from p_user)
      or exists (select 1 from public.campaign_encounters e where e.campaign_id = p_campaign
        and not coalesce((refs->e.session_key::text) @> jsonb_build_array(e.encounter_key), false)
        and e.created_by is distinct from p_user)
    ) then
      return jsonb_build_object('outcome', 'forbidden');
    end if;
  end if;
  perform set_config('vagabond.campaign_actor', p_user::text, true);
  return private.apply_campaign_mutation(p_user, p_action, p_campaign, p_revision, p_request, p_fingerprint, p_payload);
end
$$;
revoke all on function public.apply_campaign_mutation(uuid, text, uuid, integer, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.apply_campaign_mutation(uuid, text, uuid, integer, uuid, text, jsonb) to service_role;
