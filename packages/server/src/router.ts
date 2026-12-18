import { apiPrefix } from '@vagabond/contracts/api'
import { ApiError, errorResponse, json, methodNotAllowed } from './http'
import { campaigns } from './campaigns'
import { accountPermissions, heroes } from './heroes'
import { authenticate, cloudEnvironmentForRequest, publicAuthConfig, vercelEnvironment } from './supabase'
import type { SupabaseEnvironment } from './supabase'
import { identityResponse, identityServices } from './identity'

export async function handleRequest(request: Request, environment: SupabaseEnvironment = vercelEnvironment(process.env)): Promise<Response> {
  try {
    environment = cloudEnvironmentForRequest(request, environment)
    const { pathname, searchParams } = new URL(request.url)
    const rewrite = pathname === '/api' || pathname === '/api/index' ? searchParams.get('__vagabond_path') : undefined
    const path = rewrite ?? (pathname.startsWith(apiPrefix + '/') ? pathname.slice(apiPrefix.length + 1) : '')
    if (!/^[\w-]{1,100}(\/[\w-]{1,100}){0,7}\/?$/.test(path)) throw new ApiError('NOT_FOUND', 'API route not found.')
    const [resource, ...parts] = path.replace(/\/$/, '').split('/')
    if (resource === 'health' && !parts.length) {
      return request.method === 'GET' ? json({ status: 'ok', apiVersion: 1 }) : methodNotAllowed(['GET'])
    }
    if (resource === 'auth') {
      if (parts.length === 1 && parts[0] === 'config') {
        return request.method === 'GET' ? json(publicAuthConfig(environment)) : methodNotAllowed(['GET'])
      }
      const service = identityServices(environment)
      if (!service) throw new ApiError('UNAVAILABLE', 'Accounts are unavailable in this environment.')
      return await identityResponse(request, parts.join('/'), service)
    }
    if (resource === 'account' && (!parts.length || parts.length === 1 && parts[0] === 'hero-directory')) {
      if (request.method !== 'GET') return methodNotAllowed(['GET'])
      const principal = await authenticate(request, environment)
      return parts.length ? json(await accountPermissions(principal))
        : json({ id: principal.id, username: principal.username })
    }
    if (resource === 'campaigns') return await campaigns(request, parts, searchParams, environment)
    if (resource === 'live') return await (await import('./live-table')).liveTable(request, parts, environment)
    if (resource === 'heroes') return await heroes(request, parts, searchParams, environment)
    if (resource === 'dice' && parts.length === 1 && parts[0] === 'roll') {
      return await (await import('./dice')).rollDiceForAccount(request, environment)
    }
    if (resource === 'dice' && parts.length === 1 && parts[0] === 'rolls') {
      return await (await import('./dice')).listDiceRolls(request, searchParams, environment)
    }
    if (resource === 'tactics' && parts.length === 1 && parts[0] === 'generate') {
      return await (await import('./tactical-generation')).tacticalGeneration(request)
    }
    if (resource === 'rules') return (await import('./rules')).rules(request, parts, searchParams)
    if (resource === 'characters' && parts.length === 1) return await (await import('./mechanics')).characters(request, parts[0])
    if (resource === 'magic' && parts.length === 1 && parts[0] === 'calculate') return await (await import('./mechanics')).estimateMagic(request)
    throw new ApiError('NOT_FOUND', 'API route not found.')
  } catch (error) {
    return errorResponse(error)
  }
}
