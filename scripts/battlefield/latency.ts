import { chromium, expect } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { gmStorageKey } from '@vagabond/domain/gm-table'
import { gmPresentationSettingsKey } from '@vagabond/domain/gm-presentation'
import { fixture } from './fixture'
import { url, viewport } from './workload'

type Timing = { input: number[]; sent: number[]; draw: number[] }
declare global {
  interface Window {
    timestamps: Timing
    delay: number
  }
}
const browser = await chromium.launch({ args: ['--enable-gpu'] })
const rows = []
try {
  const f = fixture()
  const context = await browser.newContext(viewport(false))
  await context.addInitScript({ content: 'window.__name=fn=>fn' })
  await context.addInitScript(
    ({ entries }) => {
      if (location.protocol !== 'http:') return
      if (location.pathname.includes('gm-apresentacao')) return
      for (const [k, v] of entries) localStorage.setItem(k, v)
      const time = () => performance.timeOrigin + performance.now()
      const trace: Timing = (window.timestamps = { input: [], sent: [], draw: [] })
      window.delay = 0
      addEventListener(
        'keydown',
        (e) => {
          if (e.key.startsWith('Arrow')) trace.input.push(time())
        },
        true,
      )
      const Channel = BroadcastChannel
      window.BroadcastChannel = class extends Channel {
        postMessage(data: any) {
          if (!data.travel?.length) return super.postMessage(data)
          trace.sent.push(time())
          if (!window.delay) return super.postMessage(data)
          const copy = structuredClone(data)
          setTimeout(() => super.postMessage(copy), window.delay)
        }
      }
    },
    {
      entries: [
        [gmStorageKey, f.stored],
        [gmPresentationSettingsKey, JSON.stringify(f.settings)],
      ],
    },
  )
  const gm = await context.newPage()
  await gm.goto(url + '/mesa-local/gm')
  const button = (name: string) => gm.getByRole('button', { name, exact: true }).first()
  await button('Diorama').click()
  const [player] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
  const stage = (page: typeof gm) => page.locator('canvas[data-battlefield=ready]')
  for (const p of [gm, player])
    await stage(p).evaluate((node) => {
      window.timestamps ??= { input: [], sent: [], draw: [] }
      let active = false
      new MutationObserver(() => {
        const now = node.hasAttribute('data-moving')
        if (now && !active) window.timestamps.draw.push(performance.timeOrigin + performance.now())
        active = now
      }).observe(node, { attributes: true, attributeFilter: ['data-draws'] })
    })
  for (const delay of [0, 80]) {
    await gm.evaluate((delay) => {
      window.delay = delay
    }, delay)
    for (let i = 0; i < 12; i++) {
      const path = f.paths[Math.floor(i / 2) % 2]
      await gm.locator('.gm-grid > [data-token="' + path.id + '"]').press(i % 2 ? path.reverse : path.key)
      const n = rows.length + 1
      await player.waitForFunction((n) => window.timestamps.draw.length >= n, n, { timeout: 3500 })
      await expect(stage(player)).not.toHaveAttribute('data-moving', /./)
      await player.waitForTimeout(100)
      const data = await gm.evaluate(() => window.timestamps)
      const visible = await player.evaluate(() => window.timestamps.draw.at(-1)!)
      expect(data.draw).toHaveLength(n)
      expect(data.sent).toHaveLength(n)
      expect(data.input).toHaveLength(n)
      const key = data.input.at(-1)!
      rows.push({
        delay,
        inputToDesk: Math.round(data.draw.at(-1)! - key),
        inputToPlayer: Math.round(visible - key),
        publishToPlayer: Math.round(visible - data.sent.at(-1)!),
      })
    }
  }
  expect((await stage(player).getAttribute('data-actor-ids'))?.split(',').map(Number)).not.toContain(f.privateId)
  console.log(rows)
  await writeFile('docs/pixi/latency.json', JSON.stringify(rows, null, 2) + '\n')
} finally {
  await browser.close()
}
