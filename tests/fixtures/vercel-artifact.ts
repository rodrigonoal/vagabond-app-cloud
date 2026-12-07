import { equal, ok } from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { serveRequest } from '@vagabond/server/node-http'

export async function serveVercelArtifact(output: string, dispatchApi = (request: () => Promise<Response>) => request()) {
  const config = JSON.parse(await readFile(join(output, 'config.json'), 'utf8')) as {
    version: number
    routes: Array<{ src?: string; dest?: string; check?: boolean }>
  }
  equal(config.version, 3)
  const route = config.routes.find(({ src, dest }) => src && dest?.includes('__vagabond_path='))
  ok(route?.src && route.dest && route.check, 'Expected a generated API rewrite with an existing destination')
  const match = new RegExp(route.src)
  const destination = route.dest
  const functionRoot = join(output, 'functions', 'api', 'index.func')
  const metadata = JSON.parse(await readFile(join(functionRoot, '.vc-config.json'), 'utf8')) as {
    runtime: string; handler: string; maxDuration: number
  }
  equal(metadata.runtime, 'nodejs24.x')
  equal(metadata.maxDuration, 15)

  const { default: api } = await import(pathToFileURL(resolve(functionRoot, metadata.handler)).href) as {
    default: { fetch: (request: Request) => Promise<Response> }
  }
  equal(typeof api.fetch, 'function')

  const staticRoot = resolve(output, 'static')
  const contentTypes: Readonly<Record<string, string>> = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2',
    '.webmanifest': 'application/manifest+json',
  }
  const server = createServer((incoming, outgoing) => {
    void serveRequest(incoming, outgoing, async (request) => {
      const url = new URL(request.url)
      if (match.test(url.pathname)) {
        const target = new URL(url.pathname.replace(match, destination), url)
        ok(target.pathname === '/api/index' || target.pathname === '/api', 'Rewrite must target the bundled API function')
        const rewrittenParams = new Set(target.searchParams.keys())
        for (const [name, value] of url.searchParams) {
          if (!rewrittenParams.has(name)) target.searchParams.append(name, value)
        }
        return dispatchApi(() => api.fetch(new Request(target, request)))
      }

      const file = resolve(staticRoot, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname))
      const localPath = relative(staticRoot, file)
      if (isAbsolute(localPath) || localPath === '..' || localPath.startsWith('..' + sep)) return new Response(null, { status: 404 })
      try {
        const contents = await readFile(file)
        return new Response(request.method === 'HEAD' ? null : contents, {
          headers: { 'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream' },
        })
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Response(null, { status: 404 })
        throw error
      }
    }).catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : 'Local artifact request failed')
      if (!outgoing.headersSent) outgoing.statusCode = 500
      outgoing.end()
    })
  })

  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
  return { origin, metadata, destination, close: () => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  }) }
}
