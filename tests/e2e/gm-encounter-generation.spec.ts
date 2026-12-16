import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { selectChoice } from './selection'
import { enableGmAccount } from './account-navigation'
import { savedGmTable } from './gm-workspace-navigation'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import type { GmTable, GmToken } from '../../packages/domain/src/gm-table'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import type { GmTacticalDraftResult } from '../../packages/domain/src/gm-tactical-draft'

async function openDesk(page: Page, table: GmTable, viewport = { width: 1440, height: 940 }) {
  await page.addInitScript(({ key, content }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, content)
  }, { key: gmStorageKey, content: gmBackup(table) })
  await page.setViewportSize(viewport)
  await page.goto('/#gm')
}
async function builder(page: Page) {
  await page.locator('.gm-workspace').waitFor()
  const tools = page.getByRole('button', { name: 'Ferramentas da mesa', exact: true })
  if (await tools.isVisible()) await tools.click()
  await page.getByRole('button', { name: 'Gerar encontro tático' }).click()
  return page.getByRole('dialog')
}

test.beforeEach(({ context }) => enableGmAccount(context))

test('orçamento de TL, prévia do mapa real e confirmação em encontro separado', async ({ page }, testInfo) => {
  const table = initialGmTable()
  table.heroes = gmRepresentativeHeroes()
  table.sessions[0].encounters[0].name = 'Acampamento'
  await openDesk(page, table)
  const dialog = await builder(page)
  await dialog.getByText('Semente e reprodução', { exact: true }).click()
  await dialog.getByLabel('Semente', { exact: true }).fill('63')
  await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
  await selectChoice(dialog.getByLabel('Ambiente', { exact: true }), 'hall')
  const response = page.waitForResponse((response) => response.url().endsWith('/api/v1/tactics/generate'))
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  const draft = await (await response).json() as GmTacticalDraftResult
  expect(draft.status).toBe('ready')
  expect(draft.usedTl).toBeLessThanOrEqual(3.6)
  const grid = dialog.locator('.gm-grid')
  await expect(grid.locator('[data-tactical="movement"]').first()).toBeVisible()
  expect((await savedGmTable(page)).sessions[0].encounters).toHaveLength(1)

  for (const { id, kind, facing } of draft.board!.tokens) {
    if (kind === 'hero' || kind === 'enemy') {
      expect(facing).toBe(kind === 'hero' ? 'east' : 'west')
      await expect(grid.locator(`[data-token="${id}"]`)).toHaveAttribute('data-facing', facing!)
    }
  }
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
  expect(session.encounters[1].tokens.filter(({ kind }) => kind === 'hero' || kind === 'enemy'))
    .toEqual(updated.board!.tokens.filter(({ kind }) => kind === 'hero' || kind === 'enemy'))
  expect(session.encounters[1].enemies.every(({ hp, maxHp }) => hp === maxHp)).toBe(true)
})

test('geometria avulsa e composição aquática manual no renderer da Mesa', async ({ page }, testInfo) => {
  await openDesk(page, initialGmTable())
  const dialog = await builder(page)
  await dialog.getByRole('radio', { name: 'Só mapa' }).press('Space')
  await selectChoice(dialog.getByLabel('Ambiente', { exact: true }), 'connectedCaves')
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  await expect(dialog.locator('.gm-grid [data-terrain="wall"]').first()).toBeVisible({ timeout: 15_000 })
  await expect(dialog.locator('.gm-grid [data-kind="enemy"]')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Ajustar configuração' }).click()
  await dialog.getByRole('radio', { name: 'Encontro completo' }).press('Space')
  await dialog.getByRole('radio', { name: 'Seleção manual' }).press('Space')
  await selectChoice(dialog.getByLabel('Criatura', { exact: true }), 'shark-great-white')
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  await expect(dialog.getByRole('alert')).toHaveText(/exige uma região aquática/)
  await selectChoice(dialog.getByLabel('Ambiente', { exact: true }), 'flooded')
  await dialog.getByText('Geometria e terreno', { exact: true }).click()
  await selectChoice(dialog.getByLabel('Tipo de terreno', { exact: true }), 'water')
  await dialog.getByText('Semente e reprodução', { exact: true }).click()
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
  // Public artwork ignores pointer events. Inspection resolves the clicked grid cell.
  const grid = view.locator('.gm-public-map')
  const wall = view.getByRole('img', { name: 'Muro público' })
  const position = await wall.evaluate(marker => {
    const style = getComputedStyle(marker.closest('.gm-public-map')!)
    const cell = parseFloat(style.getPropertyValue('--gm-cell'))
    return { x: (Number(marker.getAttribute('data-x')) + .5) * cell,
      y: (Number(marker.getAttribute('data-y')) + .5) * cell * Number(style.getPropertyValue('--gm-pitch')) }
  })
  await grid.click({ position })
  await expect(view.getByRole('region', { name: 'Inspetor do mapa' }).getByText(/Passagem bloqueada/)).toBeVisible()
})

test('gera com os padrões e preserva os valores ao trocar de modo', async ({ page }) => {
  await openDesk(page, initialGmTable())
  const dialog = await builder(page)
  const budget = dialog.getByLabel('Orçamento máximo de ameaça (TL)')
  await expect(budget).toHaveValue('3')
  await dialog.getByRole('radio', { name: 'Encontro completo' }).press('ArrowRight')
  await expect(dialog.getByRole('radio', { name: 'Só mapa' })).toBeChecked()
  await expect(budget).toBeHidden()
  await dialog.getByRole('radio', { name: 'Só mapa' }).press('ArrowLeft')
  await expect(budget).toHaveValue('3')
  await expect(dialog.getByText('3 protagonistas de referência')).toBeVisible()
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  await expect(dialog.getByRole('button', { name: 'Ajustar configuração' })).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'Prévia tática' })).toBeFocused()
  await expect(dialog.getByText(/TL efetivo/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Aumentar zoom' }).click()
  await expect(dialog.getByLabel('Zoom', { exact: true })).toHaveText('125%')
  await page.keyboard.press('f')
  await expect(dialog.getByLabel('Zoom', { exact: true })).toHaveText('100%')
  await dialog.getByRole('button', { name: 'Ajustar configuração' }).click()
  await expect(dialog.getByRole('heading', { name: 'Configuração da geração' })).toBeFocused()
  await expect(budget).toHaveValue('3')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Gerar encontro tático' })).toBeFocused()
})

test('gera uma sala vazia sem obstáculos nem terreno especial', async ({ page }) => {
  await openDesk(page, initialGmTable())
  const dialog = await builder(page)
  await dialog.getByRole('radio', { name: 'Só mapa' }).press('Space')
  await dialog.getByText('Geometria e terreno', { exact: true }).click()
  await selectChoice(dialog.getByLabel('Obstáculos', { exact: true }), 'none')
  await selectChoice(dialog.getByLabel('Terreno especial', { exact: true }), 'none')
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  await expect(dialog.locator('.gm-grid')).toBeVisible()
  await expect(dialog.locator('.gm-grid [data-kind="enemy"], .gm-grid [data-semantic="obstacle"]')).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Criar novo encontro' })).toBeVisible()
})

test('usa o mapa atual e corrige restrições conflitantes da composição no celular', async ({ page }) => {
  const table = manualInspectionTable()
  await openDesk(page, table, { width: 390, height: 740 })
  const dialog = await builder(page)
  const generate = dialog.getByRole('button', { name: 'Gerar prévia' })
  await expect(generate).toBeInViewport()
  await dialog.getByRole('radio', { name: 'Só inimigos' }).press('Space')
  await expect(dialog.getByRole('radiogroup', { name: 'Tamanho' })).toBeHidden()
  await dialog.getByRole('checkbox', { name: 'Copiar o mapa atual para o novo encontro' }).check()
  await dialog.getByText('Filtros da composição', { exact: true }).click()
  await selectChoice(dialog.getByLabel('Criatura obrigatória'), 'archer')
  await selectChoice(dialog.getByLabel('Excluir criatura'), 'archer')
  await expect(generate).toBeInViewport()
  await generate.click()
  await expect(dialog.getByRole('alert')).toHaveText('A mesma criatura está marcada como obrigatória e excluída.')
  await dialog.getByRole('button', { name: /Reincluir/ }).click()
  await selectChoice(dialog.getByLabel('Excluir criatura'), 'bear')
  const response = page.waitForResponse((response) => response.url().endsWith('/api/v1/tactics/generate'))
  await generate.click()
  const draft = await (await response).json() as GmTacticalDraftResult
  expect(draft.status).toBe('ready')
  expect(draft.board?.enemies.some(({ profileId }) => profileId === 'archer')).toBe(true)
  expect(draft.board?.enemies.some(({ profileId }) => profileId === 'bear')).toBe(false)
  expect(draft.board?.tokens).toEqual(table.sessions[0].encounters[0].tokens)
  await expect(dialog.getByText(/Mapa existente/)).toBeVisible()
  await expect(dialog.locator('.gm-grid [data-terrain="water"]')).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Criar novo encontro' })).toBeInViewport()
  expect(await dialog.locator('.MuiDialogContent-root').evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)
})
