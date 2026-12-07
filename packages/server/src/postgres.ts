import type { PoolConfig } from 'pg'
import { supabaseRootCertificate } from './supabase-root-ca'

const isPooler = (address: URL) => address.hostname.endsWith('.pooler.supabase.com')
const directProject = (address: URL) => address.hostname.match(/^db\.([a-z0-9-]+)\.supabase\.co$/)?.[1]

function postgresAddress(connectionString: string) {
  const parsed = new URL(connectionString)
  if (!parsed.hostname || (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:')) {
    throw new Error('Provide a PostgreSQL connection URL.')
  }
  // node-postgres gives these parameters precedence over the URL authority.
  if (parsed.searchParams.has('host') || parsed.searchParams.has('user')) {
    throw new Error('Put the PostgreSQL host and user in the connection URL authority.')
  }
  return parsed
}

export function databaseLocation(connectionString?: string) {
  if (!connectionString) return
  try {
    const parsed = postgresAddress(connectionString)
    if (isPooler(parsed)) {
      const project = decodeURIComponent(parsed.username).match(/\.([a-z0-9-]+)$/i)?.[1].toLowerCase()
      return project ? { project, identifier: project } : undefined
    }
    const project = directProject(parsed)
    return { project, identifier: project ?? parsed.hostname + parsed.pathname }
  } catch { return }
}

export function postgresPoolConfig(connectionString: string): PoolConfig {
  const parsed = postgresAddress(connectionString)
  if (!isPooler(parsed) && !directProject(parsed)) return { connectionString }
  // node-postgres otherwise replaces the explicit TLS settings with URL options.
  for (const option of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert']) parsed.searchParams.delete(option)
  return {
    connectionString: parsed.toString(),
    ssl: { ca: supabaseRootCertificate, rejectUnauthorized: true },
  }
}
