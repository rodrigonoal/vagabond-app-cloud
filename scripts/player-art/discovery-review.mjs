// Exercise the installed Desk through its real controls with the network disabled.
import { expect } from '@playwright/test'
import { gmStorageKey, gmBackup, initialGmTable } from '../../packages/domain/src/gm-table.ts'
import { sceneryDraft } from '../../packages/domain/src/gm-scenery.ts'
import { expeditionTable } from '../../tests/fixtures/gm-expedition.ts'
import { savedGmTable } from '../../tests/e2e/gm-workspace-navigation.ts'
export async function inspectDiscoveries(page, builder, press, choose) {
  page.setDefaultTimeout(12000)
  const grid = page.locator('.gm-grid')
  const button = (name, root = page) => root.getByRole('button', { name, exact: true })
  const click = (name, root) => button(name, root).click()
  const file = (name) => 'test-results-art/discoveries/' + name + '.png'
  const table = initialGmTable()
  const sample = expeditionTable()
  table.heroes = sample.heroes
  for (const [i, tone] of ['pearl', 'coal'].entries())
    Object.assign(table.heroes[i].combat.sprite.appearance, { fabric: tone, dye: tone, trimColor: tone })
  const enc = table.sessions[0].encounters[0]
  const scene = sample.sessions[0].encounters[0]
  const actors = scene.tokens.filter((t) => t.kind !== 'object')
  Object.assign(enc, {
    enemies: scene.enemies,
    heroIds: scene.heroIds,
    columns: 14,
    rows: 11,
    tokens: [
      ...actors.map((t, i) => ({ ...t, x: [2, 5, 8, 2, 6, 9][i], y: i < 3 ? 6 : 2 })),
      { ...sceneryDraft('barrel'), id: 450, x: 9, y: 6, terrain: 'wall', mapRole: 'obstacle' },
      { ...sceneryDraft('cabinet'), id: 451, x: 11, y: 3, terrain: 'wall', mapRole: 'obstacle' },
      { ...sceneryDraft('pine'), id: 452, x: 8, y: 7, terrain: 'wall', mapRole: 'obstacle' },
    ],
  })
  const current = async () => (await savedGmTable(page)).sessions[0].encounters[0]
  const pin = grid.locator('.gm-find-pin')
  const desk = page.locator('.gm-map-scroll')
  const hero = grid.locator('[data-kind=hero][data-x="2"]').first()
  const cell = async (x, y) => {
    const box = await grid.boundingBox()
    return [box.x + ((x + 0.5) * box.width) / 14, box.y + ((y + 0.5) * box.height) / 11]
  }
  for (const surface of ['stone', 'snow', 'grass', 'water', 'wood']) {
    enc.surface = surface
    await page.evaluate(([key, save]) => localStorage.setItem(key, save), [gmStorageKey, gmBackup(table)])
    await page.reload()
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(6)
    if (!(await grid.getAttribute('data-diorama'))) await click('Diorama')
    await expect(grid).toHaveAttribute('data-surface', surface)
    const pine = grid.locator('[data-prop=pine] .gm-prop-art').last()
    await expect(pine).toHaveCSS('opacity', '1')
    await expect(pine).toHaveCSS('mask-image', /radial-gradient.*radial-gradient/)
    await expect(pine).toHaveCSS('mask-composite', /intersect/)
    await grid.locator('img').evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())))
    await page.mouse.move(0, 0)
    await desk.screenshot({ path: file(surface) })
    await hero.click()
    await expect(grid.locator('[data-tactical=movement]').first()).toBeVisible()
    await grid.press('=')
    await desk.screenshot({ path: file(surface + '-guide') })
    await grid.press('-')
  }
  const finds = page.locator('.gm-finds')
  const action = (name) => click(name, finds)
  const inspect = async () => {
    if ((await button('Inspecionar mapa').getAttribute('aria-pressed')) !== 'true') await click('Inspecionar mapa')
  }
  await inspect()
  await grid.locator('[data-prop=barrel]').click()
  await action('Vasculhar')
  await expect(finds).toContainText('Nada encontrado.')
  await action('Adicionar tesouro')
  await finds.getByLabel('Nome da descoberta').fill('Hidden coins')
  await finds.getByLabel('Notas do Mestre').fill('GM_SECRET')
  await action('Salvar descoberta')
  await action('Editar')
  await finds.getByLabel('Nome da descoberta').fill('Offering')
  await action('Salvar descoberta')
  await action('Marcar como encontrado')
  await action('Revelar')
  await expect.poll(async () => (await current()).discoveries?.[0]?.revealed).toBe(true)
  await action('Ocultar')
  await action('Marcar como coletado')
  await expect.poll(async () => (await current()).discoveries?.[0]?.state).toBe('collected')
  await click('Fechar inspeção do mapa')
  await inspect()
  await page.mouse.click(...(await cell(3, 6)))
  await action('Adicionar armadilha')
  await finds.getByLabel('Largura').fill('2')
  await action('Salvar descoberta')
  await action('Desarmar')
  await action('Rearmar')
  await click('Descobertas')
  await expect(pin).toHaveCount(2)
  await finds.screenshot({ path: file('inspector') })
  await click('Fechar inspeção do mapa')
  await click('Descobertas')
  await expect(pin).toHaveCount(0)
  await page.mouse.move(...(await cell(2, 6)))
  await page.mouse.down()
  await page.mouse.move(...(await cell(6, 6)), { steps: 12 })
  await expect(page.locator('.gm-trap-alert')).toHaveCount(0)
  await page.mouse.up()
  await expect(page.locator('.gm-trap-alert')).toContainText('Armadilha acionada')
  await expect.poll(async () => (await current()).discoveries?.[1]?.pending).toBe(true)
  await page.reload()
  await expect(page.locator('.gm-trap-alert')).toContainText('Armadilha acionada')
  await page.locator('.gm-trap-alert').screenshot({ path: file('trigger') })
  await click('Inspecionar armadilha')
  await action('Revelar')
  await click('Marcar como resolvida')
  await expect(page.locator('.gm-trap-alert')).toHaveCount(0)
  await action('Rearmar')
  await action('Remover')
  await expect.poll(async () => (await current()).discoveries?.length).toBe(1)
  await click('Fechar inspeção do mapa')
  await builder()
  const dialog = page.getByRole('dialog')
  const setting = async (label, choice) =>
    dialog.getByRole('radiogroup', { name: label, exact: true }).getByText(choice, { exact: true }).click()
  await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
  await choose('Cenário', 'laurewind')
  await choose('Ambiente', 'alchemyLab')
  await dialog.getByText('Semente e reprodução', { exact: true }).click()
  await dialog.getByLabel('Semente', { exact: true }).fill('32')
  await setting('Tesouros e achados', 'Nenhum')
  await setting('Armadilhas', 'Nenhum')
  await press('Gerar prévia')
  const preview = dialog.locator('.gm-grid')
  const geometry = () =>
    preview
      .locator('button.gm-marker')
      .evaluateAll((markers) =>
        markers.map((m) => [m.dataset.x, m.dataset.y, m.dataset.kind, m.dataset.prop, m.getAttribute('aria-label')]),
      )
  await expect(preview.locator('button.gm-marker').first()).toBeVisible()
  const original = await geometry()
  await expect(preview.locator('.gm-find-pin')).toHaveCount(0)
  await dialog.getByText('Ajustar tesouros e armadilhas', { exact:true }).click()
  await setting('Tesouros e achados', 'Alto')
  await setting('Armadilhas', 'Alto')
  await expect(preview.locator('.gm-find-pin').first()).toBeVisible()
  expect(await geometry()).toEqual(original)
  await dialog
    .locator('.gm-generation-result-group')
    .first()
    .screenshot({ path: file('frequency') })
  const generated = await preview.locator('.gm-find-pin').count()
  await press('Criar novo encontro')
  await expect(dialog).toBeHidden()
  await expect
    .poll(async () => (await savedGmTable(page)).sessions[0].encounters.at(-1).discoveries?.length)
    .toBe(generated)
  console.log('Offline controls, inspection, movement and persistence passed.')
}
