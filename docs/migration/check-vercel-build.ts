import { deepEqual, equal, ok } from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import type { BrowserContext } from '@playwright/test'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { serveVercelArtifact } from '../../tests/fixtures/vercel-artifact'
import { presentationFixture } from '../../tests/fixtures/gm-presentation'
import { enableGmAccount } from '../../tests/e2e/account-navigation'
import example from '../example-hazel.json' with { type: 'json' }

const output = process.argv[2]
if (!output) throw new Error('Usage: tsx docs/migration/check-vercel-build.ts PATH_TO_VERCEL_OUTPUT')

const authEnvironment = {
  SUPABASE_URL: 'https://unused-production-artifact.supabase.co',
  SUPABASE_SECRET_KEY: 'sb_secret_unused_artifact',
  DATABASE_URL: 'postgresql://postgres:ignored@db.unused-production-artifact.supabase.co/postgres',
  BETTER_AUTH_URL: 'https://unused-production-artifact.example.test',
  BETTER_AUTH_SECRET: 'production_signing_secret'.repeat(3),
}
for (const name of Object.keys(process.env)) {
  if (/^(SUPABASE_|BETTER_AUTH_|DATABASE_)/.test(name)) delete process.env[name]
}
Object.assign(process.env, authEnvironment, { VERCEL_ENV: 'preview' })
const { origin, metadata, destination, close } = await serveVercelArtifact(output)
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
  Object.assign(process.env, {
    SUPABASE_PREVIEW_URL: authEnvironment.SUPABASE_URL,
    SUPABASE_PREVIEW_SECRET_KEY: 'sb_secret_preview_artifact',
    DATABASE_PREVIEW_URL: 'postgresql://postgres:ignored@db.unused-preview-artifact.supabase.co/postgres',
    BETTER_AUTH_PREVIEW_URL: 'https://unused-preview-artifact.example.test',
    BETTER_AUTH_PREVIEW_SECRET: 'preview_signing_secret'.repeat(3),
  })
  deepEqual(await (await call('/auth/config')).json(), { enabled: false })
  process.env.SUPABASE_PREVIEW_URL = previewUrl
  deepEqual(await (await call('/auth/config')).json(), { enabled: true })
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

    await page.goto('/#gm')
    await expect(page).toHaveURL(/#ficha$/)
    await expect(page.getByRole('link', { name: 'Mesa', exact: true })).toHaveCount(0)
    await enableGmAccount(context)
    await page.goto('/?artifact=desk#gm')
    await expect(page.getByRole('heading', { name: 'Mesa do Mestre', exact: true })).toBeVisible()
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
    await expect(mobile.getByRole('navigation', { name: 'Navegação principal' })).toBeHidden()
    await mobile.getByRole('button', { name: 'Abrir menu' }).click()
    await expect(mobile.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible()
    equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390)
    deepEqual(errors, [])
    console.log(JSON.stringify({ runtime: metadata.runtime, maxDurationSeconds: metadata.maxDuration, rewrite: destination,
      verified: ['health', 'localized rule and ETag', 'character derivation', 'anonymous access', 'preview isolation',
        'direct reference and sheet', 'GM role gate', 'public presentation after refresh', 'mobile guide and collapsed navigation'] }))
  } finally {
    await browser.close()
  }
} finally {
  await close()
}
