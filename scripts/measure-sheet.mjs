import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { buyer } from '../tests/fixtures/purchases.ts'

const key = 'vagabond-character-draft'
const choices = { ...buyer, purchases: [{ id: 'dagger', quantity: 1 }], tracking: { hp: 3 } }
const server = await preview({ root: 'apps/web', preview: { host: '127.0.0.1', port: 4788, strictPort: true } })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 850 } })
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
try {
  const count = Number(process.argv[2] ?? 100)
  const cdp = await page.context().newCDPSession(page)
  const sprite = page.locator('.character-portrait-display canvas')
  const raster = () => sprite.evaluate((el) => el.toDataURL())
  const button = (name) => page.getByRole('button', { name, exact: true })
  const inventory = page.locator('#equipamento-jogo')
  const details = inventory.locator('summary').first()
  const editor = page.locator('.look-editor')
  const report = async (cycle) => {
    await cdp.send('HeapProfiler.collectGarbage')
    const heap = await cdp.send('Runtime.getHeapUsage')
    console.log(
      JSON.stringify({
        cycle,
        time: performance.now(),
        bytes: heap.usedSize,
        ...(await cdp.send('Memory.getDOMCounters')),
        errors,
      }),
    )
  }
  await page.route('**/api/v1/auth/config', (r) => r.fulfill({ json: { enabled: false } }))
  await page.addInitScript(
    ([k, choices]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ version: 2, choices }))
    },
    [key, choices],
  )
  await page.goto('http://127.0.0.1:4788/#ficha')
  await sprite.waitFor()
  await report(0)
  for (let i = 1; i <= count; i++) {
    await page.locator('.sheet-mode').getByText('Editar', { exact: true }).click()
    await button(/^(Adicionar|Editar) retrato$/).click()
    await button('Editar miniatura').click()
    const colors = editor.getByRole('group', { name: 'Cor do cabelo' }).locator('button[aria-pressed=false]')
    await colors.first().waitFor()
    await colors.nth(i % (await colors.count())).click()
    await button('Salvar retrato').click()
    await page.locator('.sheet-mode').getByText(/Jogar/i).click()
    await page
      .getByRole('dialog', { name: /Salvar alterações/i })
      .getByRole('button', { name: /Salvar/ })
      .click()
    if (!(await details.evaluate((el) => el.parentElement.open))) await details.click()
    const previous = await raster()
    for (const side of ['esquerda', 'direita']) {
      const field = inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão ' + side })
      await field.check()
      if ((await raster()) === previous) throw Error('Missing equipment appearance at cycle ' + i)
      if (side === 'direita') await field.uncheck()
    }
    if ((await raster()) !== previous) throw Error('Unstable portrait after removing gear')
    if (i % 10 === 0 || i === count) await report(i)
    if (errors.length) throw Error(errors.join(', '))
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
