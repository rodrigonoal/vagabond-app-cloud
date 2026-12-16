
import { expect, test } from '@playwright/test'
import type { Locator, Page, TestInfo } from '@playwright/test'
import type { LiveScene } from '@vagabond/contracts/live-table'
import { diffCloudDesk, restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { gmApplyDruidForm } from '@vagabond/domain/gm-size'
import { demoCampaign, demoName, startLiveDatabase } from '../fixtures/live-table'
import { largeDemoNames } from '../fixtures/live-table-large'
import { startLiveFrontends } from '../fixtures/live-table-web'
import { closeNavigation, openLogin, openNavigation, switchNavigationLanguage } from './account-navigation'
import type { DiceRollPage } from '@vagabond/contracts/dice'
import { selectChoice } from './selection'

async function login(page: Page, origin: string, credentials: { username: string; password: string }, mobile = false) {
  await page.goto(origin)
  if (mobile) await expect(page.locator('.masthead-toggle')).toBeVisible({ timeout: 20_000 })
  const form = await openLogin(page)
  await form.getByLabel('Usuário').fill(credentials.username)
  await form.getByLabel('Senha', { exact: true }).fill(credentials.password)
  await form.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(form).toBeHidden()
  await openNavigation(page)
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Mesa', exact: true }).click()
}

async function archiveScreenshot(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(name + '.png')
  await page.screenshot({ path, animations: 'disabled' })
  await info.attach(name, { path, contentType: 'image/png' })
}

test('Live Table shows the linked Fiend costume and horns only to her controller', async ({ browser }, info) => {
  test.setTimeout(180_000)
  const ports = [4631, 4632, 4633]
  const origins = ports.map((port) => 'http://127.0.0.1:' + port)
  const pilot = await startLiveDatabase(origins, undefined, {spritePreview:true})
  const frontends = await startLiveFrontends(ports, pilot.api)
  const gmContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const playerContext = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
  const secondContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  let releaseSave: (() => void) | undefined
  try {
    const legacy = await pilot.desk()
    const olderDesk = structuredClone(legacy.desk)
    delete olderDesk.encounters[0].state.tokens[2].instanceId
    delete olderDesk.encounters[0].state.overlays![0].instanceId
    expect((await pilot.call('gm', pilot.path, 'PATCH', {
      revision: legacy.campaign.revision, desk: diffCloudDesk(legacy.desk, olderDesk),
    })).status).toBe(200)
    const gm = await gmContext.newPage()
    const player = await playerContext.newPage()
    const second = await secondContext.newPage()
    await login(gm, origins[0], pilot.credentials.gm)
    await login(player, origins[1], pilot.credentials.player)
    await login(second, origins[2], pilot.credentials.second, true)
    await expect(player.getByText('Nenhum encontro ao vivo disponível.')).toBeVisible()
    await gm.getByRole('button', { name: 'Campanhas na nuvem' }).click()
    await gm.getByRole('listitem').filter({ hasText: demoCampaign }).getByRole('button', { name: 'Abrir mesa' }).click()
    await gm.getByRole('button', { name: 'Abrir Mesa ao Vivo', exact: true }).click()

    const setup = gm.getByRole('dialog', { name: 'Abrir Mesa ao Vivo' })
    await expect(setup).toBeVisible()
    await expect(setup.getByRole('combobox', { name: 'Controle · Lia', exact: true })).toBeDisabled()
    for (const name of ['Imagem de fundo', 'Altar secreto', 'Lia', 'Nilo', 'Bruma', 'Sentinela', 'Batedor']) {
      const shown = setup.getByRole('button', { name: 'Publicar · ' + name, exact: true })
      await expect(shown).toHaveAttribute('aria-pressed', 'false')
      await shown.click()
    }
    await selectChoice(setup.getByRole('combobox', { name: 'Controle · Lia', exact: true }), { label: 'Lia · fixture.1' })
    await selectChoice(setup.getByRole('combobox', { name: 'Controle · Nilo', exact: true }), { label: 'Nilo · fixture.2' })
    await selectChoice(setup.getByRole('combobox', { name: 'Controle · Bruma', exact: true }), { label: 'Lia · fixture.1' })
    await archiveScreenshot(gm, info, 'abertura')
    await setup.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
    await expect(player.getByRole('heading', { name: demoName })).toBeVisible()
    await expect(second.getByRole('heading', { name: demoName })).toBeVisible()

    const playerMap = player.locator('.gm-public-map')
    const secondMap = second.locator('.gm-public-map')
    const sprites = playerMap.locator('canvas.pixel-sprite')
    await expect(sprites).toHaveCount(1)
    await expect(secondMap.locator('canvas.pixel-sprite')).toHaveCount(0)
    await expect(sprites).toBeVisible()
    const room = (await (await player.request.get(origins[1] + '/api/v1/live')).json())[0].id
    const scene = await (await player.request.get(origins[1] + '/api/v1/live/' + room)).json() as LiveScene
    const other = await (await second.request.get(origins[2] + '/api/v1/live/' + room)).json() as LiveScene
    expect(scene.tokens.find(t => t.name === 'Lia')?.sprite).toMatchObject({
      ancestry:'fiend', gender:'feminine', appearance:{hair:'cascade',outfit:'dancer',hornShape:'swept',hornColor:'ice'},
    })
    expect(other.tokens.find(t => t.name === 'Lia')?.sprite).toBeUndefined()
    await playerMap.screenshot({path:info.outputPath('player.png')})
  } finally {
    releaseSave?.()
    await Promise.all([gmContext.close(), playerContext.close(), secondContext.close()])
    await frontends.close()
    await pilot.close()
  }
})
