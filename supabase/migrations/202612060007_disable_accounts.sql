alter table vagabond_identity."user" add column disabled_at timestamptz;

-- Serialize session creation with disabling the account. In either lock order,
-- a disabled account has no remaining session after the transaction commits.
create function vagabond_identity.require_enabled_user()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform 1 from vagabond_identity."user"
    where id = new."userId" and disabled_at is null for share;
  if not found then
    raise exception 'Account is disabled' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger identity_session_requires_enabled_user
before insert or update of "userId" on vagabond_identity.session
for each row execute function vagabond_identity.require_enabled_user();

create function vagabond_identity.revoke_disabled_user()
returns trigger language plpgsql set search_path = '' as $$
begin
  delete from vagabond_identity.session where "userId" = new.id;
  delete from vagabond_identity.verification where value = new.id::text;
  return new;
end;
$$;

create trigger identity_user_revoke_on_disable
after update of disabled_at on vagabond_identity."user"
for each row when (new.disabled_at is not null and old.disabled_at is distinct from new.disabled_at)
execute function vagabond_identity.revoke_disabled_user();

revoke all on function vagabond_identity.require_enabled_user(), vagabond_identity.revoke_disabled_user()
from public, anon, authenticated, service_role;
