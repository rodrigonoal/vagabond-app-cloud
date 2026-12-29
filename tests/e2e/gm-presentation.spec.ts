import { expectChoice, selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { PresentationMessage } from '@vagabond/domain/gm-presentation'
import { gmBackup, gmStorageKey, placeParticipant } from '@vagabond/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'

declare global {
  interface Window { receivedGmPresentation?: PresentationMessage[]; gmPresentationProbe?: BroadcastChannel }
}

import { enableGmAccount } from './account-navigation'
import { areasFor, stage } from './gm-native'

test.beforeEach(({ context }) => enableGmAccount(context))

test('the player legend follows the GM language in the open window', async ({ page, context }) => {
  const { table } = presentationFixture()
  await page.goto('/mesa-local/gm-apresentacao?lang=en')
  await expect(page.getByRole('main')).toHaveText('Open the player map from the GM Table.')
  await expect(page.locator('.gm-workspace')).toHaveCount(0)
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([key, save]) => localStorage.setItem(key, save), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm?lang=en')
  const [player] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Show to players', exact: true }).click(),
  ])
  const legend = player.locator('.gm-map-legend summary')
  await expect(legend).toHaveText('Map legend')
  await page.getByRole('button', { name: 'PT — Português' }).click()
  await expect(legend).toHaveText('Legenda do mapa')
  await expect(player.locator('main')).toHaveAttribute('lang', 'pt-BR')
  await expect(player.locator('body')).not.toContainText('Alarme secreto')
})

test('exibe o mapa em outra janela, separa os dados e recupera a apresentação após recarga', async ({ context, page }) => {
  const { table, hero, encounter: tomb, session, creature } = presentationFixture()
  hero.color = 'indigo'
  hero.symbol = 'leaf'
  tomb.enemies.push({ ...creature, id: 3, name: 'Patrulheiro da ponte' })
  session.encounters[0] = placeParticipant(tomb, { type: 'creature', id: 3 }, 7, 3)
  await context.addInitScript(({ stored, key }) => {
    if (location.hash === '#gm' && !localStorage.getItem(key)) localStorage.setItem(key, stored)
  }, { stored: gmBackup(table, false), key: gmStorageKey })
  await page.goto('/#gm')
  const open = page.getByRole('button', { name: 'Exibir aos jogadores', exact: true })
  const opened = context.waitForEvent('page')
  await open.click()
  const display = await opened
  await expect(display.getByRole('heading', { name: 'Mesa para jogadores' })).toBeVisible()
  const heroMarker = display.getByRole('img', { name: 'Vera · 4/8 PV', exact: true })
  await expect(heroMarker).toHaveAttribute('data-token','1')
  await expect(stage(display)).toHaveAttribute('data-actor-ids',/(^|,)1(,|$)/)
  await expect(heroMarker.locator('.gm-public-marker-label')).toContainText('4/8 PV')
  await expect(display.getByRole('img', { name: 'Homem de sobretudo · Em Chamas', exact: true })).toBeVisible()
  await expect(display.getByRole('img', { name: 'Marcador 5', exact: true })).toBeVisible()
  await expect(display.getByRole('img', { name: 'Marcador 3', exact: true })).toHaveCount(0)
  const publicPatrol = display.getByRole('img', { name: 'Patrulheiro da ponte · Em Chamas', exact: true })
  const patrol = page.locator('.gm-marker[data-token="6"]')
  await expect(publicPatrol).toBeVisible()
  await patrol.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Ocultar dos jogadores' }).click()
  await expect(publicPatrol).toHaveCount(0)
  await patrol.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Mostrar aos jogadores' }).click()
  await expect(publicPatrol).toBeVisible()
  await patrol.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Duplicar marcador' }).click()
  await expect(display.getByRole('img', { name: 'Patrulheiro da ponte · 2 · Em Chamas', exact: true })).toBeVisible()
  await expect.poll(async()=>(await areasFor(display,'aura')).map(area=>area?.width)).toEqual([6])
  const underlay = (view:typeof display) => view.locator('.gm-public-map[data-has-underlay=true] canvas[data-battlefield=ready]')
  await expect(underlay(display)).toBeVisible()
  const settings = page.locator('summary[aria-label="Visibilidade da apresentação"]')
  expect((await settings.boundingBox())!.height).toBeCloseTo((await open.boundingBox())!.height)
  await settings.click()
  const boxes = await page.locator('.gm-presentation-settings-body input').evaluateAll((inputs) =>
    inputs.map((input) => { const { left, width } = input.getBoundingClientRect(); return { left, width } }))
  expect(boxes.length).toBeGreaterThan(1)
  for (const { left, width } of boxes) {
    expect(left).toBeCloseTo(boxes[0].left)
    expect(width).toBeLessThan(24)
  }
  const background = page.getByRole('checkbox', { name: 'Imagem de fundo', exact: true })
  const surface = async () => {
    const map=(await display.locator('.gm-public-map').boundingBox())!
    return display.screenshot({clip:{x:Math.round(map.x+map.width*.9),y:Math.round(map.y+map.height*.9),width:16,height:16}})
  }
  const original=await surface()
  await background.uncheck()
  await expect(underlay(display)).toHaveCount(0)
  await expect.poll(async()=>(await surface()).equals(original)).toBe(false)
  await background.check()
  await settings.click()
  await expect(underlay(display)).toBeVisible()
  await expect.poll(async()=>(await surface()).equals(original)).toBe(true)
  await expect(display.getByRole('progressbar', { name: 'Portão' })).toBeVisible()
  await expect(display.getByRole('button', { name: 'Importar mesa' })).toHaveCount(0)
  await expect(display.locator('#gm')).toHaveCount(0)
  await expect(display).toHaveURL(/\/gm-apresentacao\?battlefield=3d$/)
  await expect(display.locator('canvas[data-battlefield=ready]')).toHaveAttribute('data-engine', 'three3d')
  const channelName = 'vagabond-gm-presentation/v1/' + await display.evaluate(() => window.name.split('-').at(-1))
  await page.evaluate((name) => {
    const channel = new BroadcastChannel(name)
    window.gmPresentationProbe = channel
    window.receivedGmPresentation = []
    channel.onmessage = ({ data }) => window.receivedGmPresentation?.push(data)
    channel.postMessage({ type: 'request', revision: -1 })
  }, channelName)
  const getMessages = () => page.evaluate(() => JSON.stringify(window.receivedGmPresentation ?? []))
  await expect.poll(getMessages).toContain('Homem de sobretudo')
  for (const secret of ['Vampiro ancestral', 'Emboscador secreto', 'Dreno arcano', 'Túmulo secreto', 'A área esconde uma armadilha', 'Escolha secreta da protagonista',
    'Surge uma criatura secreta', 'Alarme secreto', 'Armadilha oculta', '"notes"', '"enemyId"', '"morale"']) {
    expect(await getMessages()).not.toContain(secret)
    await expect(display.locator('body')).not.toContainText(secret)
  }
  await patrol.press('Shift+F10')
  await page.getByRole('menuitem', { name: 'Nome e visibilidade públicos' }).click()
  const publication = page.getByRole('dialog', { name: /Nome e visibilidade públicos/i })
  const publicName = publication.getByLabel('Nome público', { exact: true })
  await publication.getByRole('button', { name: 'Usar o nome do marcador' }).click()
  await expect(publicName).toHaveValue('Patrulheiro da ponte')
  await expect(publicPatrol).toBeVisible()
  await publicName.fill('Patrulha da ponte')
  await publication.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(display.getByRole('img', { name: 'Patrulha da ponte · Em Chamas', exact: true })).toBeVisible()

  await display.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
  await expect(display.locator('output[aria-label="Zoom"]')).toHaveText('125%')
  await page.getByText('Visibilidade', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'Nomes públicos' }).uncheck()
  await expect(display.getByRole('img', { name: 'Marcador 1 · 4/8 PV', exact: true })).toBeVisible()
  await expect(display.locator('body')).not.toContainText('Homem de sobretudo')
  await expect.poll(() => page.evaluate(() => window.receivedGmPresentation?.some((frame) =>
    frame.type === 'scene' && frame.baseRevision !== undefined && frame.scene.background === undefined))).toBe(true)
  await expect(underlay(display)).toBeVisible()
  await page.getByRole('checkbox', { name: 'Nomes públicos' }).check()
  await page.getByText('Visibilidade', { exact: true }).click()
  const encounter = page.getByRole('combobox', { name: 'Encontro', exact: true })
  await selectChoice(encounter, '2')
  await expect(display.getByRole('img', { name: 'Vera no pátio · 4/8 PV', exact: true })).toBeVisible()
  await expect(display.getByRole('img', { name: /^Homem de sobretudo/ })).toHaveCount(0)
  await expect(display.locator('output[aria-label="Zoom"]')).toHaveText('125%')
  await page.evaluate(() => {
    const frames = window.receivedGmPresentation?.filter((frame) => frame.type === 'scene')
    if (!frames?.length || frames.length < 2) throw new Error('Public scene revisions missing')
    window.gmPresentationProbe?.postMessage(frames[0])
  })
  await expect(display.getByRole('img', { name: 'Vera no pátio · 4/8 PV', exact: true })).toBeVisible()
  await display.reload()
  await expect(display.getByRole('img', { name: 'Vera no pátio · 4/8 PV', exact: true })).toBeVisible()
  await display.close()
  const reopened = context.waitForEvent('page')
  await open.click()
  const restored = await reopened
  await expect(restored.getByRole('img', { name: 'Vera no pátio · 4/8 PV', exact: true })).toBeVisible()
  await expectChoice(encounter, '2')
  await selectChoice(encounter, '1')
  await expect(underlay(restored)).toBeVisible()
  await restored.reload()
  await expect(underlay(restored)).toBeVisible()
  await settings.click()
  const follow = page.getByRole('checkbox', { name: 'Acompanhar a câmera do mestre' })
  await follow.check()
  await settings.click()
  await expect(restored.locator('.gm-public-viewport')).toHaveAttribute('data-follow', 'true')
  const publicWidth = async () => (await restored.locator('.gm-public-map').boundingBox())?.width ?? 0
  const beforeZoom = await publicWidth()
  await page.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
  await expect.poll(publicWidth).toBeGreaterThan(beforeZoom)
  await settings.click()
  await follow.uncheck()
  await settings.click()
  await page.setViewportSize({ width: 414, height: 800 })
  await expect(open).toBeHidden()
  await page.getByRole('button', { name: 'Ferramentas da mesa', exact: true }).click()
  await expect(open).toHaveAccessibleName('Exibir aos jogadores')
  await expect(open.locator('.gm-presentation-short-label')).toBeVisible()
  await expect(settings.locator('.gm-presentation-label')).toBeHidden()
  await settings.click()
  await expect(page.getByRole('checkbox', { name: 'Grade', exact: true })).toBeVisible()
})
