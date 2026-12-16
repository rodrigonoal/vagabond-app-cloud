import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '@vagabond/domain/gm-table'

const phase = process.argv[2] ?? 'after'
const host = process.env.VAGABOND_TACTICAL_URL ?? 'http://127.0.0.1:5191'
const output = process.env.VAGABOND_UX_OUTPUT ?? 'test-results-tactical-ux-comparison'
const viewports = [
  ['desktop', 1440, 940], ['laptop', 1024, 640], ['tablet', 820, 1024], ['mobile', 390, 740],
] as const
const browser = await chromium.launch()
const table = initialGmTable()
table.heroes = gmRepresentativeHeroes()
table.sessions[0].encounters[0].name = 'Acampamento'
const results = []
mkdirSync(output, { recursive: true })
try {
  for (const [label, width, height] of viewports) {
    if (phase === 'stacked' && (label === 'tablet' || label === 'mobile')) continue
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: label === 'mobile' || label === 'tablet' })
    try {
      await page.addInitScript(({ key, value }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, value)
      }, { key: gmStorageKey, value: gmBackup(table) })
      await page.goto(host + '/#gm')
      await page.locator('.gm-workspace').waitFor()
      const tools = page.getByRole('button', { name: 'Ferramentas da mesa', exact: true })
      if (await tools.isVisible()) await tools.click()
      const generator = page.getByRole('button', { name: 'Gerar encontro tático' })
      if (!await generator.isVisible()) await page.getByLabel('Encontros', { exact: true }).click()
      await generator.click()
      const dialog = page.getByRole('dialog')
      if (phase === 'stacked') await page.addStyleTag({ content:
        '.gm-generation-preview-layout:has(.gm-generation-map) { grid-template-columns: minmax(0, 1fr) !important; }' })
      const seed = dialog.getByLabel('Semente', { exact: true })
      const shot = (name: string) => dialog.screenshot({ path: join(output, `${phase}-${label}-${name}.png`), animations: 'disabled' })
      const inspect = () => dialog.evaluate((paper) => {
        const content = paper.querySelector('.MuiDialogContent-root')!
        const generate = [...paper.querySelectorAll('button')].find((item) => item.textContent?.trim() === 'Gerar prévia')
        const grid = paper.querySelector('.gm-grid')?.getBoundingClientRect()
        const result = paper.querySelector('.gm-generation-result')?.getBoundingClientRect()
        const create = [...paper.querySelectorAll('button')].find((item) => item.textContent?.trim() === 'Criar novo encontro')
          ?.getBoundingClientRect()
        const viewport = content.getBoundingClientRect()
        const action = generate?.getBoundingClientRect()
        return {
          gridInView: !!grid?.height && grid.top >= viewport.top && grid.bottom <= viewport.bottom,
          createInView: !!create?.height && create.top >= 0 && create.bottom <= innerHeight,
          resultInView: !!result?.height && result.top >= viewport.top && result.bottom <= viewport.bottom,
          scrollPx: Math.max(0, content.scrollHeight - content.clientHeight),
          horizontalOverflowPx: Math.max(0, content.scrollWidth - content.clientWidth),
          actionInView: !!action && action.height > 0 && action.bottom <= (content.contains(generate!) ? viewport.bottom : innerHeight),
          scrollBeforeAction: Math.round(content.scrollTop),
          nestedScrollAreas: [...content.querySelectorAll('*')].filter((el) => {
            const style = getComputedStyle(el)
            return /auto|scroll/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1
          }).length }
      })
      const initial = await inspect()
      await shot('configuracao')
      if (phase === 'before') {
        await seed.fill('63')
        await dialog.getByText('Configurações adicionais', { exact: true }).click()
        await dialog.getByLabel('Mínimo de criaturas', { exact: true }).scrollIntoViewIfNeeded()
        await shot('avancado')
        await dialog.getByText('Configurações adicionais', { exact: true }).click()
      } else {
        await dialog.getByText('Semente e reprodução', { exact: true }).click()
        await seed.fill('63')
        await shot('avancado')
        await dialog.getByText('Semente e reprodução', { exact: true }).click()
      }
      const action = dialog.getByRole('button', { name: 'Gerar prévia', exact: true })
      const start = Date.now()
      const response = page.waitForResponse((response) => response.url().endsWith('/api/v1/tactics/generate'))
      await action.click()
      const received = await response
      const elapsedToResponse = Date.now() - start
      const { status, board, used, usedTl } = await received.json()
      await dialog.locator('.gm-grid').waitFor()
      const elapsedToMap = Date.now() - start

      await shot('previa')
      results.push({ label, width, height, initial, preview: await inspect(), elapsedToResponse, elapsedToMap, status,
        output: { ...(phase === 'before' ? { used } : { usedTl }), columns: board?.columns, rows: board?.rows, tokens: board?.tokens?.length } })
      console.log(label, status, elapsedToMap)
    } finally { await page.close() }
  }
  writeFileSync(join(output, `${phase}.json`), JSON.stringify(results, null, 2) + '\n')
} finally { await browser.close() }
