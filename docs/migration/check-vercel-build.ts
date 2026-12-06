import { deepEqual, equal, ok } from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import type { BrowserContext } from '@playwright/test'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { serveRequest } from '@vagabond/server/node-http'
import { presentationFixture } from '../../tests/fixtures/gm-presentation'
import example from '../example-hazel.json' with { type: 'json' }

const output = process.argv[2]
if (!output) throw new Error('Usage: tsx docs/migration/check-vercel-build.ts PATH_TO_VERCEL_OUTPUT')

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

const authEnvironment = {
  SUPABASE_URL: 'https://unused-production-artifact.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_unused_artifact',
  SUPABASE_SECRET_KEY: 'sb_secret_unused_artifact',
}
for (const name of Object.keys(process.env)) {
  if (name.startsWith('SUPABASE_') || name === 'AUTH_OAUTH_PROVIDER') delete process.env[name]
}
Object.assign(process.env, authEnvironment, { VERCEL_ENV: 'preview' })
const { default: api } = await import(pathToFileURL(resolve(functionRoot, metadata.handler)).href) as {
  default: { fetch: (request: Request) => Promise<Response> }
}
equal(typeof api.fetch, 'function')

const staticRoot = resolve(output, 'static')
const contentTypes: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2',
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
      return api.fetch(new Request(target, request))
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
const call = (path: string, init?: RequestInit) => fetch(origin + '/api/v1' + path, init)
try {
  const health = await call('/health')
  equal(health.status, 200)
  deepEqual(await health.json(), { status: 'ok', apiVersion: 1 })

  const rulesPath = '/rules/spells?lang=en&limit=1&ids=freeze'
  const rules = await call(rulesPath)
  equal(rules.status, 200)
  expect(await rules.json()).toMatchObject({ limit: 1, total: 1, items: [{ id: 'freeze', name: 'Freeze' }] })
  const etag = rules.headers.get('etag')
  ok(etag)
  equal((await call(rulesPath, { headers: { 'If-None-Match': etag } })).status, 304)

  const saved = readCharacterBackup(JSON.stringify(example))
  ok('backup' in saved && saved.backup)
  const derived = await call('/characters/derive', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ estado: saved.backup.state }),
  })
  equal(derived.status, 200)
  expect(await derived.json()).toMatchObject({ ready: true, level: 1, hp: expect.any(Number) })

  for (const path of ['/heroes', '/campaigns', '/account']) {
    const privateRoute = await call(path)
    equal(privateRoute.status, 401, path)
    equal(privateRoute.headers.get('Cache-Control'), 'private, no-store', path)
    await privateRoute.body?.cancel()
  }
  equal((await call('/inexistente')).status, 404)
  deepEqual(await (await call('/auth/config')).json(), { enabled: false })

  const previewUrl = 'https://unused-preview-artifact.supabase.co'
  const publishableKey = 'sb_publishable_preview_artifact'
  Object.assign(process.env, {
    SUPABASE_PREVIEW_URL: authEnvironment.SUPABASE_URL,
    SUPABASE_PREVIEW_PUBLISHABLE_KEY: publishableKey, SUPABASE_PREVIEW_SECRET_KEY: 'sb_secret_preview_artifact',
  })
  deepEqual(await (await call('/auth/config')).json(), { enabled: false })
  process.env.SUPABASE_PREVIEW_URL = previewUrl
  deepEqual(await (await call('/auth/config')).json(), { enabled: true, url: previewUrl, publishableKey, provider: 'github' })
  delete process.env.SUPABASE_PREVIEW_URL

  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ baseURL: origin, viewport: { width: 1440, height: 900 } })
    const errors: string[] = []
    const watch = (session: BrowserContext) => {
      session.on('weberror', (failure) => errors.push(failure.error().message))
      session.on('response', (response) => {
        if (response.status() >= 400 && new URL(response.url()).pathname !== '/favicon.ico') errors.push(response.status() + ' ' + response.url())
      })
    }
    watch(context)
    await context.addInitScript(({ key, stored }) => {
      if (location.hash === '#gm' && !localStorage.getItem(key)) localStorage.setItem(key, stored)
    }, { key: gmStorageKey, stored: gmBackup(presentationFixture().table, false) })

    const page = await context.newPage()
    await page.goto('/#referencia')
    await expect(page.getByRole('heading', { name: 'Feitiços', level: 1 })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Feitiços', level: 1 })).toBeVisible()
    await page.getByRole('link', { name: 'Ficha', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Novo Personagem', exact: true })).toBeVisible()

    await page.goto('/?artifact=desk#gm')
    await expect(page.getByRole('heading', { name: 'Mesa do Mestre', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
    await expect(page.getByRole('dialog')).toContainText('A biblioteca na nuvem está indisponível neste ambiente.')
    await page.keyboard.press('Escape')
    const opened = context.waitForEvent('page')
    await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
    const display = await opened
    const enemy = display.getByRole('img', { name: 'Homem de sobretudo · Em Chamas', exact: true })
    await expect(enemy).toBeVisible()
    await expect(display.locator('body')).not.toContainText('Dreno arcano')
    await display.reload()
    await expect(enemy).toBeVisible()

    const touch = await browser.newContext({ baseURL: origin, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    watch(touch)
    const mobile = await touch.newPage()
    await mobile.goto('/#guia')
    await expect(mobile.getByRole('heading', { name: /Guia do jogador/i, level: 1 })).toBeVisible()
    await mobile.reload()
    await expect(mobile.getByRole('heading', { name: /Guia do jogador/i, level: 1 })).toBeVisible()
    equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390)
    deepEqual(errors, [])
    console.log(JSON.stringify({ runtime: metadata.runtime, maxDurationSeconds: metadata.maxDuration, rewrite: destination,
      verified: ['health', 'localized rule and ETag', 'character derivation', 'anonymous access', 'preview isolation',
        'direct reference and sheet', 'GM desk without credentials', 'public presentation after refresh', 'mobile guide after refresh'] }))
  } finally {
    await browser.close()
  }
} finally {
  server.close()
  await once(server, 'close')
}
