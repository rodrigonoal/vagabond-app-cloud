import { apiPrefix } from '@vagabond/contracts/api'
import { ApiError, errorResponse, json, methodNotAllowed } from './http'
import { campaigns } from './campaigns'
import { heroes } from './heroes'
import { authenticate, publicAuthConfig, vercelEnvironment } from './supabase'
import type { SupabaseEnvironment } from './supabase'

export async function handleRequest(request: Request, environment: SupabaseEnvironment = vercelEnvironment(process.env)): Promise<Response> {
  try {
    const { pathname, searchParams } = new URL(request.url)
    const rewrite = pathname === '/api' || pathname === '/api/index' ? searchParams.get('__vagabond_path') : undefined
    const path = rewrite ?? (pathname.startsWith(apiPrefix + '/') ? pathname.slice(apiPrefix.length + 1) : '')
    if (!/^[\w-]{1,100}(\/[\w-]{1,100}){0,7}\/?$/.test(path)) throw new ApiError('NOT_FOUND', 'API route not found.')
    const [resource, ...parts] = path.replace(/\/$/, '').split('/')
    if (resource === 'health' && !parts.length) {
      return request.method === 'GET' ? json({ status: 'ok', apiVersion: 1 }) : methodNotAllowed(['GET'])
    }
    if (resource === 'auth' && parts.length === 1 && parts[0] === 'config') {
      return request.method === 'GET' ? json(publicAuthConfig(environment)) : methodNotAllowed(['GET'])
    }
    if (resource === 'account' && !parts.length) {
      if (request.method !== 'GET') return methodNotAllowed(['GET'])
      const { id, email } = await authenticate(request, environment)
      return json({ id, email })
    }
    if (resource === 'campaigns') return await campaigns(request, parts, searchParams, environment)
    if (resource === 'heroes') return await heroes(request, parts, searchParams, environment)
    if (resource === 'rules') return (await import('./rules')).rules(request, parts, searchParams)
    if (resource === 'characters' && parts.length === 1) return await (await import('./mechanics')).characters(request, parts[0])
    if (resource === 'magic' && parts.length === 1 && parts[0] === 'calculate') return await (await import('./mechanics')).estimateMagic(request)
    throw new ApiError('NOT_FOUND', 'API route not found.')
  } catch (error) {
    return errorResponse(error)
  }
}
