import { randomBytes } from 'node:crypto'
import pg from 'pg'
import { identitySettings, invitationDigest, makeIdentity } from '../packages/server/src/identity'
import { postgresPoolConfig } from '../packages/server/src/postgres'

const settings = identitySettings(process.env)
const [action, argument, ...extra] = process.argv.slice(2)
const withoutArgument = ['list', 'usage']
const withArgument = ['migrate', 'recover', 'revoke', 'disable', 'enable', 'grant-hero-admin', 'revoke-hero-admin', 'grant-gm', 'revoke-gm']
const validAction = action === 'invite' || withoutArgument.includes(action) && argument === undefined ||
  withArgument.includes(action) && Boolean(argument?.trim())
if (!settings || extra.length || !validAction) {
  throw new Error('Set DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET. Run invite [hours], list, usage, migrate <verified legacy UUID>, recover <username>, revoke <username>, disable <username>, enable <username>, grant-hero-admin <account UUID>, revoke-hero-admin <account UUID>, grant-gm <account UUID> or revoke-gm <account UUID>.')
}

const pool = new pg.Pool({ ...postgresPoolConfig(settings.connectionString), max: 1, connectionTimeoutMillis: 4_000 })
try {
  if (action === 'invite' || action === 'migrate') {
    const hours = action === 'migrate' || argument === undefined ? 24 : Number(argument)
    if (!Number.isInteger(hours) || hours < 1 || hours > 168) throw new Error('Invitation validity must be between 1 and 168 hours.')
    const token = randomBytes(32).toString('base64url')
    if (action === 'invite') {
      await pool.query(
        'insert into vagabond_identity.invitation (digest, expires_at) values ($1, now() + make_interval(hours => $2))',
        [invitationDigest(token), hours],
      )
    } else {
      if (!argument || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(argument)) throw new Error('Provide the verified legacy account UUID.')
      const { rowCount } = await pool.query(
        'insert into vagabond_identity.invitation (digest, expires_at, account_id)'
        + " select $2, now() + interval '24 hours', id from private.account_ids where id = $1"
        + ' and not exists (select 1 from vagabond_identity."user" where id = $1)'
        + ' on conflict (account_id) where account_id is not null and used_at is null'
        + ' do update set digest = excluded.digest, expires_at = excluded.expires_at',
        [argument, invitationDigest(token)],
      )
      if (rowCount !== 1) throw new Error('Legacy account does not exist or has already migrated.')
    }
    process.stdout.write(token + '\n')
  } else if (action === 'list') {
    const { rows } = await pool.query(`
      select u.id, u.username, u.disabled_at is not null as disabled, count(s.id)::int as active_sessions
      from vagabond_identity."user" u
      left join vagabond_identity.session s on s."userId" = u.id and s."expiresAt" > now()
      group by u.id order by u.username
    `)
    console.table(rows)
  } else if (action === 'usage') {
    const { rows } = await pool.query(`
      select bucket_id, count(*)::int as files, coalesce(sum((metadata->>'size')::bigint), 0)::float8 as bytes
      from storage.objects where bucket_id in ('vagabond-campaign-maps', 'vagabond-campaign-originals')
      group by bucket_id order by bucket_id
    `)
    console.table(rows)
    const { rows: [database] } = await pool.query('select pg_database_size(current_database())::float8 as bytes')
    console.log('PostgreSQL bytes:', database.bytes)
  } else if (action === 'grant-hero-admin' || action === 'revoke-hero-admin' || action === 'grant-gm' || action === 'revoke-gm') {
    if (!argument || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(argument)) throw new Error('Provide the verified account UUID.')
    const user = await pool.query('select 1 from vagabond_identity."user" where id = $1', [argument])
    if (!user.rowCount) throw new Error('Account not found.')
    const gm = action === 'grant-gm' || action === 'revoke-gm'
    const table = gm ? 'private.gm_accounts' : 'private.hero_directory_admins'
    const privilege = gm ? 'GM tools' : 'Hero directory access'
    if (action === 'grant-hero-admin' || action === 'grant-gm') {
      await pool.query('insert into ' + table + ' values ($1) on conflict do nothing', [argument])
      console.log(privilege + ' granted.')
    } else {
      await pool.query('delete from ' + table + ' where account_id = $1', [argument])
      console.log(privilege + ' revoked.')
    }
  } else if (action === 'disable' || action === 'enable') {
    const { rowCount } = await pool.query(`
        update vagabond_identity."user" set disabled_at = case when $2::boolean then coalesce(disabled_at, now()) else null end
        where username = $1
    `, [argument.trim().toLowerCase(), action === 'disable'])
    if (rowCount !== 1) throw new Error('Account not found.')
    process.stdout.write(action === 'disable' ? 'Account disabled and sessions revoked.\n' : 'Account enabled.\n')
  } else {
    const account = await pool.query<{ id: string; email: string; disabled_at: Date | null }>(
      'select id, email, disabled_at from vagabond_identity."user" where username = $1', [argument.trim().toLowerCase()],
    )
    const user = account.rows[0]
    if (!user) throw new Error('Account not found.')
    if (action === 'revoke') {
      await pool.query('delete from vagabond_identity.session where "userId" = $1', [user.id])
      process.stdout.write('Sessions revoked.\n')
    } else {
      if (user.disabled_at) throw new Error('Enable this account before issuing a recovery code.')
      let generated: string | undefined
      const auth = makeIdentity(settings, pool, async ({ token, user: recipient }) => {
        if (recipient.id === user.id) generated = token
      })
      await auth.api.requestPasswordReset({ body: { email: user.email } })
      if (!generated) throw new Error('Password recovery code could not be issued.')
      process.stdout.write(generated + '\n')
    }
  }
} finally {
  await pool.end()
}
