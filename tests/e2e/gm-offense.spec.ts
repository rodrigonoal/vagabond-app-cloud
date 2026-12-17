import { test, expect, type Page } from '@playwright/test'
import { gmStorageKey, gmBackup } from '@vagabond/domain/gm-table'
import { patchCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { battleFixture } from '../fixtures/gm-battle'
import { enableGmAccount } from './account-navigation'
import { selectChoice } from './selection'
import { savedGmTable } from './gm-workspace-navigation'

if (process.env.GM_RECORD) test.use({ video:'on' })
async function observe(view: Page) {
  await view.locator('.gm-grid').first().waitFor()
  await view.evaluate(() => {
    const log: string[] = []
    new MutationObserver((list) => {
      for (const entry of list)
        for (const el of entry.addedNodes) {
          if (el instanceof HTMLCanvasElement && el.matches('.gm-impact-hold'))
            document.body.dataset.held = el.closest<HTMLElement>('[data-token]')?.dataset.token
          if (!(el instanceof HTMLElement) || !el.matches('.gm-impact')) continue
          log.push([el.dataset.target, el.dataset.hit, el.dataset.result].join('/'))
          document.body.dataset.events = log.join(' ')
          const marker = el.parentElement!.querySelector('[data-token="' + el.dataset.target + '"]')!
          const box = (marker.querySelector('canvas.pixel-sprite') ?? marker).getBoundingClientRect()
          const hit = el.getBoundingClientRect()
          if (
            el.dataset.result !== 'miss' &&
            Math.hypot(box.x + box.width / 2 - hit.x - hit.width / 2, box.y + box.height / 2 - hit.y - hit.height / 2) >
              3
          )
            document.body.dataset.misaligned = el.dataset.target
        }
    }).observe(document.body, { childList: true, subtree: true })
  })
}
const events = (p: Page) => p.locator('body').getAttribute('data-events')

for (const cloud of [false, true])
  test(
    'resolves party attacks and spells in two windows ' + (cloud ? 'cloud' : 'local'),
    async ({ page, context }, info) => {
      test.setTimeout(110000)
      const { table } = battleFixture()
      await page.setViewportSize({ width: 1550, height: 1010 })
      let desk = splitCloudDesk(table)
      const id = '00000000-0000-4000-8000-000000000021'
      const campaign = {
        id,
        name: 'Campanha de teste',
        description: '',
        role: 'owner',
        revision: 1,
        deletedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      const writes: string[] = []
      if (cloud) {
        await enableGmAccount(context)
        await context.route(/\/api\/v1\/campaigns/, async (route) => {
          const req = route.request()
          const path = new URL(req.url()).pathname
          if (path === '/api/v1/campaigns')
            return route.fulfill({ json: { items: [campaign], total: 1, limit: 20, offset: 0 } })
          if (path.endsWith('/desk')) return route.fulfill({ json: { campaign, desk } })
          if (path.endsWith(id) && req.method() === 'PATCH') {
            const patch = req.postDataJSON()
            expect(patch.revision).toBe(campaign.revision)
            desk = patchCloudDesk(desk, patch.desk)
            writes.push(JSON.stringify(desk))
            campaign.revision++
            return route.fulfill({ json: campaign })
          }
          return route.fulfill({ json: { items: [] } })
        })
        await page.goto('/gm')
        await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
        await page.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
        await expect(page.locator('#gm').getByText(campaign.name, { exact: true })).toBeVisible()
      } else {
        await page.addInitScript(
          ([k, v]) => {
            if (!localStorage.getItem(k)) localStorage.setItem(k, v)
          },
          [gmStorageKey, gmBackup(table)],
        )
        await page.goto('/mesa-local/gm')
      }
      const marker = (id: number) => page.locator('.gm-grid [data-token="' + id + '"]')
      const inspector = page.getByRole('region', { name: 'Participante selecionado' })
      const action = (id: string) => selectChoice(inspector.getByLabel('Ação para consultar'), id)
      const form = inspector.locator('.gm-strike')
      const add = (id: string) => form.getByLabel('Adicionar alvo').selectOption(id)
      const number = (name: string, value: number) => form.getByLabel(name, { exact: true }).fill(String(value))
      const undo = () => page.getByRole('button', { name: 'Desfazer', exact: true }).click()
      const confirm = form.getByRole('button', { name: /Confirmar (ataque|magia)/ })
      await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
      const [publicPage] = await Promise.all([
        context.waitForEvent('page'),
        page.getByRole('button', { name: 'Exibir aos jogadores' }).click(),
      ])
      await Promise.all([page, publicPage].map(observe))
      await marker(1).click()
      await action('weapon-0')
      await form.getByRole('button', { name: 'No mapa' }).click()
      await marker(2).click()
      await expect(confirm).toBeDisabled()
      await form.getByRole('button', { name: 'Acertou', exact: true }).click()
      await expect(confirm).toBeDisabled()
      await expect(form.getByLabel('Tipo de dano')).toHaveValue('slash')
      await form.getByLabel('Tipo de dano').selectOption('pierce')
      await number('Dano informado', 11)
      await expect(form.locator('output')).toContainText('9 → 0')
      await confirm.scrollIntoViewIfNeeded()
      await page.screenshot({ path: info.outputPath('attack.png') })
      await confirm.click()
      for (const view of [page, publicPage]) await expect.poll(() => events(view)).toBe('2/pierce/damage')
      await marker(2).click()
      const death = inspector.getByRole('button', { name: 'Confirmar morte' })
      await expect(death).toHaveCount(0)
      await expect(marker(2).locator('canvas[data-remains]')).toBeVisible()
      await page.screenshot({ path: info.outputPath('automatic-death.png') })
      const body = publicPage.locator('[data-token="2"] canvas[data-remains]')
      await expect(body).toBeVisible()
      if (process.env.GM_RECORD) {
        for (const p of [page, publicPage]) {
          await expect(p.locator('body')).toHaveAttribute('data-held','2',{timeout:1500})
          await expect(p.locator('.gm-impact-hold')).toHaveCount(0)
        }
      }
      await publicPage.screenshot({ path: info.outputPath('death.png') })
      if (cloud) await expect.poll(() => writes.some((w) => w.includes('"remains":"natural"'))).toBe(true)
      await undo()
      await expect(body).toHaveCount(0)
      await expect(marker(2).locator('canvas[data-remains]')).toHaveCount(0)
      await marker(1).click()
      await action('spell-burn')
      await selectChoice(inspector.getByLabel('Método de entrega'), 'sphere')
      await expect(form.getByLabel('Tipo de dano')).toHaveValue('fire')
      await form.getByLabel('Modo').selectOption('both')
      if (!cloud) {
        await inspector.getByRole('button', { name: 'Medir centro da área' }).click()
        await marker(2).click()
        const area = form.getByRole('button', { name: /Área \+/ })
        await area.click()
        await expect(page.locator('.gm-grid [data-chosen-target]')).toHaveCount(
          await form.locator('.gm-strike-row').count(),
        )
        await expect(form.locator('.gm-strike-row')).not.toHaveCount(0)
        await page.screenshot({ path: info.outputPath('area.png') })
        await form.getByRole('button', { name: 'Cancelar', exact: true }).click()
        await action('spell-burn')
        await form.getByLabel('Modo').selectOption('both')
      }
      for (const id of [1, 2, 3, 4]) await add('creature-' + id)
      await number('Conjuração', 14)
      await number('Dano informado', 7)
      await expect(confirm).toBeDisabled()
      await number('Dado extra', 3)
      await expect(form).toContainText('Mana 10 → 7')
      await expect(form).toContainText('Imunidade')
      await expect(form).toContainText('Absorção')
      await expect(form).toContainText('Fraqueza')
      await confirm.evaluate((button) => button.scrollIntoView({ block: 'end' }))
      await page.screenshot({ path: info.outputPath('cast.png') })
      const screenshot = publicPage
        .waitForSelector('.gm-impact[data-hit=fire]')
        .then(() => publicPage.screenshot({ path: info.outputPath('impact.png') }))
      const gmCapture = page
        .waitForSelector('.gm-impact[data-hit=fire]')
        .then(() => page.screenshot({ path: info.outputPath('gm-impact.png') }))
      await confirm.click()
      await Promise.all([screenshot, gmCapture])
      for (const view of [page, publicPage]) {
        await expect
          .poll(() => events(view))
          .toBe('2/pierce/damage 2/fire/damage 3/fire/immune 4/fire/absorb 5/fire/weak')
        expect(await view.locator('body').getAttribute('data-misaligned')).toBeNull()
      }
      await expect(publicPage.locator('body')).not.toContainText('Mana')
      for (const view of [page, publicPage])
        await expect(view.locator('[data-token="5"] canvas[data-remains="ash"]')).toBeVisible()
      if (cloud) {
        await expect.poll(() => writes.at(-1)).toContain('"mana":7')
        await expect.poll(() => writes.at(-1)).toContain('"burning"')
        expect(writes.at(-1)).not.toContain('gm-impact')
      } else {
        await expect.poll(async () => (await savedGmTable(page))?.heroes[0].mana).toBe(7)
        await undo()
        await expect.poll(async () => (await savedGmTable(page))?.heroes[0].mana).toBe(10)
        await action('spell-cure')
        await selectChoice(inspector.getByLabel('Método de entrega'), 'remote')
        await add('hero-2')
        await number('+ Efeito', 1)
        await expect(confirm).toBeDisabled()
        await number('Cura informada', 4)
        await confirm.scrollIntoViewIfNeeded()
        await page.screenshot({ path: info.outputPath('cure.png') })
        await confirm.click()
        await expect.poll(async () => (await savedGmTable(page))?.heroes[1].hp).toBe(7)
        await marker(6).click()
        await action('creature-0')
        await add('hero-1')
        await number('Defesa', 1)
        await expect(form.getByLabel('Dano do Mestre')).toHaveValue(/^\d+$/)
        await number('Dano do Mestre', 6)
        await confirm.scrollIntoViewIfNeeded()
        await page.screenshot({ path: info.outputPath('defense.png') })
        await confirm.click()
        await expect.poll(async () => (await savedGmTable(page))?.heroes[0].hp).toBe(4)
        for (const view of [page, publicPage]) await expect.poll(() => events(view)).toContain('1/fire/damage')
        await publicPage.getByRole('button', { name: 'Aumentar zoom' }).click()
        await marker(2).click()
        await action('creature-0')
        await selectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-1')
        await inspector.getByLabel('Valor d20 informado').fill('2')
        await expect(inspector.getByLabel('Dano bruto informado')).toHaveValue(/^[1-4]$/)
        await inspector.getByRole('button', { name: 'Rolar dano novamente' }).click()
        await expect(inspector.getByLabel('Dano bruto informado')).toHaveValue(/^[1-4]$/)
        await inspector.getByLabel('Dano bruto informado').fill('3')
        await inspector.getByRole('button', { name: 'Confirmar consequências' }).click()
        for (const view of [page, publicPage]) {
          await expect.poll(() => events(view)).toContain('1/pierce/damage')
          expect(await view.locator('body').getAttribute('data-misaligned')).toBeNull()
        }
        await expect.poll(async () => (await savedGmTable(page))?.heroes[0].hp).toBe(3)
        await marker(1).click()
        await inspector.getByRole('button', { name: 'Atacar', exact: true }).click()
        await add('creature-1')
        await form.getByRole('button', { name: 'Errou', exact: true }).click()
        await expect(form.getByLabel('Dano informado')).toHaveCount(0)
        await confirm.click()
        for (const view of [page, publicPage]) await expect.poll(() => events(view)).toContain('2/slash/miss')
        await action('spell-zap')
        await add('creature-1')
        await number('+ Dados', 1)
        await number('Conjuração', 1)
        await confirm.click()
        await expect.poll(async () => (await savedGmTable(page))?.heroes[0].mana).toBe(8)
        for (const view of [page, publicPage]) await expect.poll(() => events(view)).toContain('2/shock/miss')
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await publicPage.emulateMedia({ reducedMotion: 'reduce' })
        const before = await events(page)
        await action('weapon-0')
        await add('creature-1')
        await form.getByRole('button', { name: 'Acertou', exact: true }).click()
        await number('Dano informado', 4)
        await confirm.click()
        await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[0].enemies[0].hp).toBe(7)
        for (const view of [page, publicPage]) expect(await events(view)).toBe(before)
      }
      await publicPage.reload()
      await observe(publicPage)
      await publicPage.waitForTimeout(500)
      expect(await events(publicPage)).toBeNull()
    },
  )
test('duplicates current remains independently without changing the original living profile', async ({ page }) => {
  const { table, creature } = battleFixture()
  Object.assign(creature, { hp: 0, remains: 'natural' })
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.goto('/mesa-local/gm')
  const rows = async () => (await savedGmTable(page))?.sessions[0].encounters[0].enemies
  const inspect = page.getByRole('region', { name: 'Participante selecionado' })
  const original = page.locator('.gm-grid [data-token="2"]')
  const duplicate = async (name: string) => {
    await original.click()
    await inspect.getByRole('tab', { name: 'Gerenciar' }).click()
    const button = inspect.getByRole('button', { name })
    if (!(await button.isVisible())) await inspect.getByText('Duplicar criatura', { exact: true }).click()
    await button.click()
  }
  await duplicate('Copiar estado atual')
  await expect
    .poll(async () => (await rows())?.at(-1))
    .toMatchObject({ profileId: 'goblin', hp: 0, remains: 'natural' })
  await page.reload()
  await duplicate('Copiar perfil original')
  await expect.poll(async () => (await rows())?.length).toBe(7)
  const enemies = (await rows())!
  expect(enemies[5].remains).toBe('natural')
  expect(enemies[6].profileId).toBe('goblin')
  expect(enemies[6].hp).toBeGreaterThan(0)
  expect(enemies[6].remains).toBeUndefined()
  await expect(original.locator('canvas[data-remains]')).toBeVisible()
})

test('accepts a reported hit from an older hero with no attack DC in a narrow inspector', async ({ page }) => {
  const { table, hero } = battleFixture()
  hero.combat!.attacks[0] = { names: ['Adaga', 'Dagger'], damage: 'd4', range: 5 }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.locator('.gm-grid [data-token="1"]').click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await inspector.getByRole('button', { name: 'Atacar', exact: true }).click()
  const form = inspector.locator('.gm-strike')
  await form.getByLabel('Adicionar alvo').selectOption('creature-1')
  await expect(form.getByRole('spinbutton')).toHaveCount(0)
  await form.getByRole('button', { name: 'Acertou', exact: true }).click()
  await expect(form.getByLabel('Tipo de dano')).toHaveValue('pierce')
  const damage = form.getByLabel('Dano informado')
  await expect(damage).toHaveValue('')
  await damage.fill('3')
  const confirm = form.getByRole('button', { name: 'Confirmar ataque' })
  await expect(confirm).toBeInViewport({ ratio: 1 })
  await expect(form.locator('output')).toContainText('9 → 8')
  await form.getByText('Ajustes opcionais').click()
  await form.getByText('Ajustar alvo').click()
  expect(await inspector.locator('.gm-inspector-body').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  await confirm.click()
  await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[0].enemies[0].hp).toBe(8)
})
