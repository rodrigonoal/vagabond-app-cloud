create schema vagabond_identity;
revoke all on schema vagabond_identity from public, anon, authenticated, service_role;

create table vagabond_identity."user" (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null,
  image text,
  "createdAt" timestamptz not null,
  "updatedAt" timestamptz not null,
  username text not null unique check (username ~ '^[a-z0-9._]{3,32}$'),
  "displayUsername" text,
  "invitationDigest" text check ("invitationDigest" is null)
);

create table vagabond_identity.session (
  id uuid primary key default gen_random_uuid(),
  "expiresAt" timestamptz not null,
  token text not null unique,
  "createdAt" timestamptz not null,
  "updatedAt" timestamptz not null,
  "ipAddress" text,
  "userAgent" text,
  "userId" uuid not null references vagabond_identity."user"(id) on delete cascade
);
create index identity_session_user on vagabond_identity.session("userId");

create table vagabond_identity.account (
  id uuid primary key default gen_random_uuid(),
  "accountId" text not null,
  "providerId" text not null,
  "userId" uuid not null references vagabond_identity."user"(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz not null,
  "updatedAt" timestamptz not null,
  unique ("providerId", "accountId")
);
create index identity_account_user on vagabond_identity.account("userId");

create table vagabond_identity.verification (
  id uuid primary key default gen_random_uuid(),
  identifier text not null,
  value text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null,
  "updatedAt" timestamptz not null
);
create index identity_verification_identifier on vagabond_identity.verification(identifier);

create table vagabond_identity."rateLimit" (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  count integer not null,
  "lastRequest" bigint not null
);

create table vagabond_identity.invitation (
  digest text primary key check (digest ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null,
  used_at timestamptz
);

-- Better Auth creates the user and credential in one transaction. Claim the
-- invitation in that transaction so concurrent sign-ups cannot reuse it.
create function vagabond_identity.claim_invitation()
returns trigger language plpgsql set search_path = '' as $$
begin
  update vagabond_identity.invitation
  set used_at = now()
  where digest = new."invitationDigest" and used_at is null and expires_at > now();
  if not found then
    raise exception 'Invitation is invalid or expired' using errcode = 'P0001';
  end if;
  new."invitationDigest" = null;
  return new;
end;
$$;
create trigger identity_user_requires_invitation before insert on vagabond_identity."user"
for each row execute function vagabond_identity.claim_invitation();

revoke all on all tables in schema vagabond_identity from public, anon, authenticated, service_role;
revoke all on function vagabond_identity.claim_invitation() from public, anon, authenticated, service_role;
