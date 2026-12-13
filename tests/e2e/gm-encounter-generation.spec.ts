import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { selectChoice } from './selection'
import { enableGmAccount } from './account-navigation'
import { savedGmTable } from './gm-workspace-navigation'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import type { GmTable, GmToken } from '../../packages/domain/src/gm-table'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import type { GmTacticalDraftResult } from '../../packages/domain/src/gm-tactical-draft'

async function openDesk(page: Page, table: GmTable) {
  await page.addInitScript(({ key, content }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, content)
  }, { key: gmStorageKey, content: gmBackup(table) })
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
}
async function builder(page: Page) {
  await page.getByLabel('Encontros', { exact: true }).click()
  await page.getByRole('button', { name: 'Gerar encontro tático' }).click()
  return page.getByRole('dialog')
}

test.beforeEach(({ context }) => enableGmAccount(context))

test('orçamento de PV, prévia do mapa real e confirmação em encontro separado', async ({ page }, testInfo) => {
  const table = initialGmTable()
  table.heroes = gmRepresentativeHeroes()
  table.sessions[0].encounters[0].name = 'Acampamento'
  await openDesk(page, table)
  const dialog = await builder(page)
  await dialog.getByLabel('Semente', { exact: true }).fill('63')
  await dialog.getByLabel('Orçamento máximo de PV').fill('36')
  await selectChoice(dialog.getByLabel('Ambiente', { exact: true }), 'hall')
  const response = page.waitForResponse((response) => response.url().endsWith('/api/v1/tactics/generate'))
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  const draft = await (await response).json() as GmTacticalDraftResult
  expect(draft.status).toBe('ready')
  expect(draft.used).toBeLessThanOrEqual(36)
  const grid = dialog.locator('.gm-grid')
  await expect(grid.locator('[data-tactical="movement"]').first()).toBeVisible()
  expect((await savedGmTable(page)).sessions[0].encounters).toHaveLength(1)

  const pawn = grid.locator('.gm-marker[data-kind="enemy"]').first()
  await pawn.click()
  const inspector = dialog.getByRole('region', { name: 'Inspetor do mapa' })
  await inspector.getByRole('button', { name: 'Preservar na geração' }).click()
  const tokenId = Number(await pawn.getAttribute('data-token'))
  const generated = page.waitForResponse((response) => response.url().endsWith('/api/v1/tactics/generate'))
  await dialog.getByRole('button', { name: 'Regenerar · Posições' }).click()
  const updated = await (await generated).json() as GmTacticalDraftResult
  expect(updated.board?.tokens.find(({ id }) => id === tokenId)).toEqual(draft.board?.tokens.find(({ id }) => id === tokenId))
  await expect(dialog.getByText('1 elemento preservado')).toBeVisible()
  await dialog.screenshot({ path: testInfo.outputPath('previa-com-inspetor.png') })

  await dialog.getByRole('button', { name: 'Criar novo encontro' }).click()
  await expect(dialog).toHaveCount(0)
  await expect.poll(async () => (await savedGmTable(page)).sessions[0].encounters.length).toBe(2)
  const session = (await savedGmTable(page)).sessions[0]
  expect(session.encounters[0]).toMatchObject({ name: 'Acampamento', tokens: [], enemies: [] })
  expect(session.encounters[1]).toMatchObject({ id: session.activeEncounter, heroIds: [1, 2, 3], prepared: { heroIds: [1, 2, 3] } })
  expect(session.encounters[1].enemies.every(({ hp, maxHp }) => hp === maxHp)).toBe(true)
})

test('geometria avulsa e composição aquática manual no renderer da Mesa', async ({ page }, testInfo) => {
  await openDesk(page, initialGmTable())
  const dialog = await builder(page)
  await selectChoice(dialog.getByLabel('Gerar', { exact: true }), 'geometry')
  await selectChoice(dialog.getByLabel('Ambiente', { exact: true }), 'connectedCaves')
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  await expect(dialog.locator('.gm-grid [data-terrain="wall"]').first()).toBeVisible({ timeout: 15_000 })
  await expect(dialog.locator('.gm-grid [data-kind="enemy"]')).toHaveCount(0)
  await dialog.getByText('Configuração da geração', { exact: true }).click()
  await selectChoice(dialog.getByLabel('Gerar', { exact: true }), 'full')
  await selectChoice(dialog.getByLabel('Composição', { exact: true }), 'manual')
  await selectChoice(dialog.getByLabel('Criatura', { exact: true }), 'shark-great-white')
  await selectChoice(dialog.getByLabel('Ambiente', { exact: true }), 'flooded')
  await dialog.getByLabel('Semente', { exact: true }).fill('67')
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  await dialog.getByRole('button', { name: 'Criar novo encontro' }).click({ timeout: 20_000 })
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('[data-terrain="water"]').first()).toBeVisible()
  await expect(grid.locator('[data-semantic="start"]')).toHaveCount(3)
  await expect(grid.locator('[data-semantic="start"] .gm-marker-caption').first()).toBeHidden()
  await grid.locator('.gm-marker[data-kind="enemy"]').click()
  await expect(grid.locator('[data-tactical="movement"]').first()).toBeVisible()
  await grid.screenshot({ path: testInfo.outputPath('mapa-alagado.png') })
})

function manualInspectionTable() {
  const table = initialGmTable()
  table.heroes = [gmRepresentativeHeroes()[0]]
  const encounter = table.sessions[0].encounters[0]
  encounter.heroIds = [1]
  const object = { kind: 'object', color: 'blue' } as const
  encounter.tokens = [
    { ...object, id: 2, symbol: 'waves', terrain: 'water', name: 'Vau', x: 2, y: 1, width: 4, height: 4,
      publication: { visible: true, showTerrain: true, name: 'Vau público' } },
    { ...object, id: 3, symbol: 'wall', terrain: 'wall', mapRole: 'barrier', name: 'Muro visível', x: 7, y: 1, height: 3,
      publication: { visible: true, showTerrain: true, name: 'Muro público' } },
    { ...object, id: 4, symbol: 'wall', terrain: 'wall', mapRole: 'obstacle', name: 'Pilar privado', x: 9, y: 1,
      publication: { visible: true, showTerrain: false } },
    { ...object, id: 5, symbol: 'flag', mapRole: 'start', name: 'Posição inicial do grupo', x: 1, y: 1 },
    { ...object, id: 6, symbol: 'wall', terrain: 'wall', name: 'Parede secreta', x: 8, y: 4 },
    { id: 1, heroId: 1, kind: 'hero', color: 'blue', symbol: 'initials', name: '', x: 3, y: 2 },
  ] satisfies GmToken[]
  return table
}

test('inspeciona terreno sob o peão, volta a mover e mantém a legenda semântica', async ({ page }, testInfo) => {
  const table = manualInspectionTable()
  await openDesk(page, table)
  const grid = page.locator('.gm-grid')
  const pawn = grid.locator('[data-token="1"]')
  await pawn.click()
  const tools = page.getByRole('button', { name: 'Inspecionar mapa', exact: true })
  await tools.click()
  const selectionStart = Date.now()
  await pawn.click()
  const inspector = page.getByRole('region', { name: 'Inspetor do mapa' })
  await expect(inspector).toBeVisible()
  const selectionMs = Date.now() - selectionStart
  const inspectorStart = Date.now()
  await selectChoice(inspector.getByLabel('Elementos nesta posição'), '2')
  await expect(inspector.getByText('Travessia com custo dobrado.')).toBeVisible()
  const inspectorUpdateMs = Date.now() - inspectorStart
  const renderedBoard = (await page.locator('.gm-map-scroll').boundingBox())!
  const renderedInspector = (await inspector.boundingBox())!
  expect(renderedInspector.y).toBeGreaterThanOrEqual(renderedBoard.y + renderedBoard.height)
  await expect(grid.locator('[data-token="2"]')).toHaveAttribute('data-map-inspected', 'true')
  await expect(pawn).toHaveAttribute('data-x', '3')
  expect((await savedGmTable(page)).sessions[0].encounters[0].tokens).toEqual(table.sessions[0].encounters[0].tokens)
  await page.getByText('Legenda do mapa', { exact: true }).click()
  await page.getByRole('button', { name: 'Barreira', exact: true }).click()
  await expect(inspector.getByText(/Passagem bloqueada/)).toBeVisible()
  await expect(inspector.getByText(/Visão bloqueada/)).toBeVisible()
  await page.getByRole('button', { name: 'Posição inicial', exact: true }).click()
  await expect(inspector.getByText(/bandeira é informativa/)).toBeVisible()
  await expect(inspector.getByText('Travessia com custo normal.')).toBeVisible()
  await page.locator('.gm-map-panel').screenshot({ path: testInfo.outputPath('mapa-manual-inspecionado.png') })
  await inspector.getByRole('button', { name: 'Fechar inspeção do mapa' }).click()
  await pawn.press('ArrowDown')
  await expect(pawn).toHaveAttribute('data-y', '3')
  await testInfo.attach('inspection-ux', { body: JSON.stringify({ stepsToUnderlyingTerrain: 3, selectionMs, inspectorUpdateMs,
    successfulQueries: ['water', 'barrier', 'vision', 'start'], accidentalEdits: 0 }), contentType: 'application/json' })
})

test('apresentação permite consultar somente o terreno publicado', async ({ page, context }) => {
  await openDesk(page, manualInspectionTable())
  const waiting = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const view = await waiting
  await expect(view.locator('.gm-public-marker[data-semantic="water"]')).toHaveCount(1)
  await expect(view.locator('.gm-public-marker[data-semantic="barrier"]')).toHaveCount(1)
  await expect(view.locator('.gm-public-marker[data-semantic="obstacle"]')).toHaveCount(0)
  await expect(view.getByRole('img', { name: /Parede secreta|Pilar privado/ })).toHaveCount(0)
  await view.getByRole('button', { name: 'Inspecionar mapa', exact: true }).click()
  await view.getByRole('img', { name: 'Muro público' }).click()
  await expect(view.getByRole('region', { name: 'Inspetor do mapa' }).getByText(/Passagem bloqueada/)).toBeVisible()
})
