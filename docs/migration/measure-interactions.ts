import { chromium, expect } from '@playwright/test'
import type { CDPSession, Locator, Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { advancedPlayClass } from '../../tests/fixtures/class-play'
import { presentationFixture } from '../../tests/fixtures/gm-presentation'

const [, , baseline, preview, output] = process.argv
if (!baseline || !preview || !output) throw new Error('Usage: tsx docs/migration/measure-interactions.ts BASELINE_URL PREVIEW_URL OUTPUT_FILE')
const latencyMs = Number(process.env.VAGABOND_BENCH_LATENCY_MS ?? 80)
const repeats = Number(process.env.VAGABOND_BENCH_SAMPLES ?? 10)
if (!Number.isSafeInteger(repeats) || repeats < 1) throw new Error('VAGABOND_BENCH_SAMPLES must be a positive integer')

type Result = { name: string; domMs: number; scriptMs: number; apiCalls: number }
type Readiness = { selector: string; text?: string; maxCount?: number }

const scriptDuration = async (session: CDPSession) =>
  (await session.send('Performance.getMetrics')).metrics.find(({ name }) => name === 'ScriptDuration')!.value * 1_000
const round = (value: number) => Math.round(value * 10) / 10

async function observe(
  control: Locator, event: 'input' | 'change' | 'click' | 'keydown', ready: Readiness, action: () => Promise<unknown>,
) {
  const observation = await control.evaluateHandle((control, { event, selector, text, maxCount }) => {
    const condition = {
      matches() {
        const nodes = [...document.querySelectorAll(selector)]
        return (maxCount === undefined || nodes.length <= maxCount)
          && nodes.some((node) => text === undefined || node.textContent?.trim() === text)
      },
    }
    if (condition.matches()) throw new Error('Expected the result to change after the interaction')
    return {
      result: new Promise<number>((resolve) => {
        control.addEventListener(event, () => {
          const start = performance.now()
          const observer = new MutationObserver(() => {
            if (!condition.matches()) return
            observer.disconnect()
            resolve(performance.now() - start)
          })
          observer.observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true })
        }, { capture: true, once: true })
        setTimeout(() => resolve(-1), 5_000)
      }),
    }
  }, { event, ...ready })
  try {
    await action()
    const duration = await observation.evaluate(({ result }) => result)
    if (duration < 0) throw new Error('Expected result did not appear: ' + JSON.stringify(ready))
    return duration
  } finally {
    await observation.dispose()
  }
}

async function workflow(page: Page, session: CDPSession, url: string) {
  const output: Result[] = []
  let requests = 0
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) requests += 1
  })
  const measure = async (name: string, operation: () => Promise<number>) => {
    const requestsBefore = requests
    const scriptBefore = await scriptDuration(session)
    const domMs = await operation()
    output.push({
      name, domMs: round(domMs), scriptMs: round(await scriptDuration(session) - scriptBefore), apiCalls: requests - requestsBefore,
    })
  }
  await page.goto(new URL('#ficha', url).href)
  await expect(page.getByRole('heading', { name: 'Ada', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Abrir calculadora de magia' }).click()
  const calculator = page.getByRole('dialog', { name: 'Calculadora De Magia' })
  await calculator.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  const delivery = calculator.getByRole('combobox', { name: 'Forma de Entrega' })
  await delivery.selectOption('touch')
  await measure('spell-delivery', () => observe(delivery, 'change',
    { selector: '.spell-calculator-cost p', text: 'Comprimento · 6 m · 3 quadrados' }, () => delivery.selectOption('cone')))
  await expect(calculator.getByRole('status')).toHaveText('2 Mana')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Ajustar Pontos de Vida', exact: true }).click()
  const hp = page.getByRole('dialog', { name: 'Pontos De Vida', exact: true })
  await hp.getByRole('spinbutton', { name: 'Valor' }).fill('3')
  const save = hp.getByRole('button', { name: 'Salvar', exact: true })
  const maxHp = (await page.locator('#play-hp-value').textContent())!.split('/')[1].trim()
  await measure('hit-points', () => observe(save, 'click',
    { selector: '#play-hp-value', text: '3 / ' + maxHp }, () => save.click()))
  const draft = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
  await expect.poll(async () => (await draft()).tracking.hp).toBe(3)

  await page.getByRole('button', { name: 'Nível 1', exact: true }).click()
  const advance = page.getByRole('dialog', { name: 'Avançar Para O Nível 2' })
  await advance.getByRole('combobox', { name: 'Atributo a aumentar' }).selectOption('might')
  const confirm = advance.getByRole('button', { name: 'Confirmar avanço', exact: true })
  await measure('level-advance', () => observe(confirm, 'click',
    { selector: '.character-edition', text: 'Nível 2' }, () => confirm.click()))
  await expect.poll(async () => (await draft()).progress.advances[0]?.choices.stat).toBe('might')

  await page.getByRole('link', { name: 'Referência', exact: true }).click()
  const search = page.getByRole('searchbox', { name: 'Buscar feitiços' })
  await expect(page.locator('.reference-card-title')).toHaveCount(59)
  await measure('spell-search', () => observe(search, 'input',
    { selector: '.reference-card-title', text: 'Combustão', maxCount: 58 }, () => search.fill('BURN')))

  await page.getByRole('link', { name: 'Ficha', exact: true }).click()
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  const scores = page.getByRole('combobox', { name: 'Valores', exact: true })
  await expect(page.locator('#creation-status')).toHaveClass(/ready/)
  await measure('choice-validation', () => observe(scores, 'change',
    { selector: '#creation-status:not(.ready)' }, () => scores.selectOption('0')))
  await expect.poll(async () => (await draft()).array).toBe(2)

  const token = page.locator('.gm-grid').getByRole('button', { name: /^Vera ·/ })
  await measure('campaign-open', async () => {
    const start = await page.evaluate(() => {
      const start = performance.now()
      window.location.hash = 'gm'
      return start
    })
    const result = await page.waitForFunction((start) => {
      const underlay = document.querySelector<HTMLImageElement>('.gm-grid img.gm-map-underlay')
      return underlay?.complete && underlay.naturalWidth > 0 && document.querySelector('.gm-grid [data-x="1"][data-y="1"]')
        ? performance.now() - start : undefined
    }, start)
    try { return (await result.jsonValue())! } finally { await result.dispose() }
  })
  await expect(token).toHaveAttribute('data-y', '1')
  await measure('map-step', () => observe(token, 'keydown',
    { selector: '.gm-grid [data-x="1"][data-y="2"]' }, () => token.press('ArrowDown')))
  await expect(token).toHaveAttribute('data-y', '2')
  return output
}

const fixture = advancedPlayClass('wizard', 1)
const choices = { ...fixture, name: 'Ada', spells: { ...fixture.spells, 'class-1': 'freeze' } }
const stored = gmBackup(presentationFixture().table, false)
const browser = await chromium.launch()
const results: Array<{ build: string; sample: number; metrics: Result[] }> = []
try {
  const builds = [{ build: 'baseline', url: baseline }, { build: 'preview', url: preview }]
  for (let sample = 0; sample <= repeats; sample++) {
    const order = sample % 2 ? [...builds].reverse() : builds
    for (const { build, url } of order) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      try {
        await context.addInitScript(({ choices, key, stored }) => {
          localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
          localStorage.setItem(key, stored)
        }, { choices, key: gmStorageKey, stored })
        const page = await context.newPage()
        page.setDefaultTimeout(7_500)
        const session = await context.newCDPSession(page)
        await session.send('Performance.enable')
        await session.send('Network.emulateNetworkConditions', {
          offline: false, latency: latencyMs, downloadThroughput: 1_500_000, uploadThroughput: 750_000,
        })
        const metrics = await workflow(page, session, url)
        if (sample > 0) results.push({ build, sample, metrics })
        console.log(build, sample === 0 ? 'warm-up' : sample, metrics.map(({ name, domMs }) => name + '=' + domMs).join(' '))
      } finally {
        await context.close()
      }
    }
  }
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, JSON.stringify({ latencyMs, repeats, results }, null, 2) + '\n')
} finally {
  await browser.close()
}
