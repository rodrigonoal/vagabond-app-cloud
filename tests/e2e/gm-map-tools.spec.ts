import { selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'

import { enableGmAccount } from './account-navigation'
import { openCompactMapTools, pickMapArea } from './gm-workspace-navigation'
import { areasFor, stage } from './gm-native'

test.beforeEach(({ context }) => enableGmAccount(context))

const grid = (page: Page) => page.locator('.gm-grid')
const viewport = (page: Page) => page.getByRole('region', { name: 'Grade de combate' })
const marker = (page: Page, name: string) => grid(page).getByRole('button', { name: new RegExp(`^${name} ·`) })
const tool = (page: Page, name: string) => page.getByRole('group', { name: 'Ferramentas do mapa' })
  .getByRole('button', { name, exact: true })
const center = async (target: Locator, x: number, y: number) => {
  const bounds = (await target.boundingBox())!
  const size = bounds.width / 12
  return { x: bounds.x + size * (x + .5), y: bounds.y + size * (y + .5) }
}
const clickCell = async (page: Page, x: number, y: number) => {
  const point = await center(grid(page), x, y)
  await page.mouse.click(point.x, point.y)
}
const dragBetween = async (page: Page, start: { x: number; y: number }, end: { x: number; y: number }, release = true) => {
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: 6 })
  if (release) await page.mouse.up()
}
const addMarker = async (page: Page, name: string, width = 1) => {
  await tool(page, 'Marcador').click()
  const form = page.getByRole('dialog', { name: /Novo Marcador/i })
  await form.getByLabel('Nome', { exact: true }).fill(name)
  if (width > 1) {
    await selectChoice(form.getByLabel('Símbolo'), 'wall')
    await form.getByLabel('Largura em células').fill(String(width))
  }
  await form.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(marker(page, name)).toBeVisible()
}

test.beforeEach(async ({ page, isMobile }) => {
  await page.setViewportSize({ width: isMobile ? 430 : 1440, height: 900 })
  await page.goto('/#gm')
  await expect(viewport(page)).toBeVisible({ timeout: 15_000 })
})

test('preserva a âncora de peças largas e move grupos por teclado e mouse', async ({ page }) => {
  await addMarker(page, 'Muralha', 3)
  const wall = marker(page, 'Muralha')
  const held = await center(grid(page), 2, 0)
  await dragBetween(page, held, { x: held.x + 8, y: held.y + 1 })
  await expect(wall).toHaveAttribute('data-x', '0')

  await dragBetween(page, await center(grid(page), 0, 0), await center(grid(page), 11, 0), false)
  await expect(wall).toHaveCSS('left', '0px')
  await page.mouse.up()
  await expect(wall).toHaveAttribute('data-x', '0')

  await addMarker(page, 'Altar')
  const altar = marker(page, 'Altar')
  await altar.press('ArrowDown')
  await wall.click({ modifiers: ['Shift'] })
  await expect(viewport(page).locator('[aria-pressed=true]')).toHaveCount(2)
  await expect(page.getByText('2 marcadores selecionados')).toBeVisible()
  await dragBetween(page, await center(grid(page), 2, 0), await center(grid(page), 3, 0))
  await expect(wall).toHaveAttribute('data-x', '1')
  await expect(altar).toHaveAttribute('data-x', '4')
  await expect(altar).toHaveAttribute('data-y', '1')
  await wall.press('ArrowDown')
  await expect(wall).toHaveAttribute('data-y', '1')
  await expect(altar).toHaveAttribute('data-y', '2')
  await wall.press('Escape')
  await expect(viewport(page).locator('[aria-pressed=true]')).toHaveCount(0)
  await page.keyboard.down('Shift')
  await dragBetween(page, await center(grid(page), 0, 0), await center(grid(page), 5, 3))
  await page.keyboard.up('Shift')
  await expect(viewport(page).locator('[aria-pressed=true]')).toHaveCount(2)
})

test('Escape cancela a mira com a atmosfera fechada e libera o próximo arraste', async ({ page }) => {
  await addMarker(page,'Guia')
  await expect(tool(page,'Cone')).toHaveCount(0)
  await pickMapArea(page, 'Cone')
  await clickCell(page,4,3)
  await expect(viewport(page)).toHaveAttribute('data-aiming','true')
  await page.keyboard.press('Escape')
  await expect(viewport(page)).not.toHaveAttribute('data-aiming','true')
  await dragBetween(page,await center(grid(page),0,0),await center(grid(page),1,0))
  await expect(marker(page,'Guia')).toHaveAttribute('data-x','1')
})

test('mantém a célula sob a roda e usa as setas para navegar sem mover peças', async ({ page }) => {
  await page.getByRole('button', { name: 'Restaurar zoom' }).click()
  const hold = await center(grid(page), 4, 4)
  await page.mouse.move(hold.x, hold.y)
  await page.mouse.wheel(0, -250)
  await expect(page.getByLabel('Zoom', { exact: true })).toHaveText('115%')
  await expect.poll(async () => Math.abs((await center(grid(page), 4, 4)).x - hold.x)).toBeLessThan(2)
  await expect.poll(async () => Math.abs((await center(grid(page), 4, 4)).y - hold.y)).toBeLessThan(2)
  await tool(page, 'Deslocar vista').click()
  const canPanDown = () => viewport(page).evaluate((target) => target.scrollHeight - target.clientHeight > 8)
  while (!(await canPanDown())) await page.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
  await viewport(page).evaluate((target) => { target.scrollTop = 0 })
  const top = await viewport(page).evaluate((target) => target.scrollTop)
  await viewport(page).press('ArrowDown')
  await expect.poll(() => viewport(page).evaluate((target) => target.scrollTop)).toBeGreaterThan(top)
  await page.getByRole('button', { name: 'Ajustar e centralizar mapa' }).click()
  await tool(page, 'Régua').click()
  await clickCell(page, 2, 2)
  await clickCell(page, 4, 4)
  await expect(page.getByLabel('Distância medida')).toHaveText('4 m · 2 quadrados')
  await expect(page.getByLabel('Distância de deslocamento')).toHaveText('Deslocamento · 5,66 m · 2,83 quadrados')
})

test('mantém o quadro do mapa ao reduzir o zoom e limita a rolagem ao conteúdo do inspetor', async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 752 })
  await page.evaluate(({ key, stored }) => localStorage.setItem(key, stored),
    { key: gmStorageKey, stored: gmBackup(presentationFixture().table, false) })
  await page.reload()
  const hero = marker(page, 'Vera')
  await hero.click()
  await expect(page.locator('.gm-desk-sidebar .gm-inspector-body')).toBeVisible()
  await expect(page.locator('.gm-desk-sidebar')).toHaveCSS('overflow-y', 'hidden')
  await expect(page.locator('.gm-desk-sidebar .gm-inspector-body')).toHaveCSS('overflow-y', 'auto')

  const zoom = page.getByLabel('Zoom', { exact: true })
  const decrease = page.getByRole('button', { name: 'Diminuir zoom' })
  const increase = page.getByRole('button', { name: 'Aumentar zoom' })
  await page.evaluate(() => document.fonts.ready)
  const frame = (await viewport(page).boundingBox())!
  await page.getByRole('button', { name: 'Restaurar zoom' }).click()
  await expect(zoom).toHaveText('100%')
  for (const level of ['75%', '50%', '25%', '20%']) {
    await decrease.click()
    await expect(zoom).toHaveText(level)
  }
  const reducedFrame = await viewport(page).boundingBox()
  expect(reducedFrame).toMatchObject({ width: frame.width, height: frame.height })
  for (const level of ['25%', '50%', '75%', '100%']) {
    await increase.click()
    await expect(zoom).toHaveText(level)
  }
  await page.getByRole('button', { name: 'Ajustar e centralizar mapa' }).click()
  await expect(zoom).not.toHaveText('100%')
  await expect.poll(() => viewport(page).evaluate((target) => {
    const map = target.firstElementChild!.getBoundingClientRect()
    const frame = target.getBoundingClientRect()
    return Math.max(map.right - frame.right, map.bottom - frame.bottom, frame.left - map.left, frame.top - map.top)
  })).toBeLessThan(1)
  await expect(hero).toHaveAttribute('data-x', '1')
  await expect(hero).toHaveAttribute('data-y', '1')

  await page.setViewportSize({ width: 1024, height: 752 })
  const narrowMap = (await viewport(page).boundingBox())!
  expect(narrowMap.height).toBeGreaterThan(0)
  await expect(page.locator('.gm-desk-sidebar .gm-inspector-body')).toHaveCSS('overflow-y', 'auto')
})

test('desenha os raios e acrescenta um quadrado por cubo de amplificação', async ({ page }) => {
  const map = grid(page)
  const rim = async (tool:'aura'|'sphere',width:number) => {
    await expect.poll(async()=>(await areasFor(page,tool))[0]?.width).toBe(width)
    const shape=(await areasFor(page,tool))[0]!
    const box=(await map.boundingBox())!
    const view=(await stage(page).boundingBox())!
    const image=(await stage(page).screenshot()).toString('base64')
    return page.evaluate(async ({image,shape,box,view})=>{
      const source=new Image()
      source.src='data:image/png;base64,'+image
      await source.decode()
      const canvas=document.createElement('canvas')
      canvas.width=source.width
      canvas.height=source.height
      const context=canvas.getContext('2d')!
      context.drawImage(source,0,0)
      const pixels=context.getImageData(0,0,source.width,source.height).data
      let hits=0
      for (let step=0;step<360;step++) {
        const angle=step*Math.PI/180
        for (const offset of [0,1,-1]) {
          const radius=shape.width*box.width/24+offset
          const column=Math.floor((box.x-view.x+shape.x*box.width/12+radius*Math.cos(angle))*source.width/view.width)
          const row=Math.floor((box.y-view.y+shape.y*box.width/12+radius*Math.sin(angle))*source.height/view.height)
          const start=4*(row*source.width+column)
          if (pixels[start]>230 && pixels[start+1]>216 && pixels[start+2]<208) { hits++; break }
        }
      }
      return hits/360
    },{image,shape,box,view})
  }

  await pickMapArea(page, 'Aura')
  await clickCell(page, 4, 3)
  const dashed=await rim('aura',4)
  expect(dashed).toBeGreaterThan(.35)
  expect(dashed).toBeLessThan(.82)
  await page.getByLabel('Aumentos de raio · +2 m').fill('1')
  await expect.poll(async()=>(await areasFor(page,'aura'))[0]?.width).toBe(6)

  await pickMapArea(page, 'Esfera')
  await clickCell(page, 6, 3)
  expect(await rim('sphere',2)).toBeGreaterThan(.9)
  await page.getByLabel('Aumentos de raio · +2 m').fill('1')
  await expect.poll(async()=>(await areasFor(page,'sphere'))[0]?.width).toBe(4)

  await pickMapArea(page, 'Cubo')
  await page.getByLabel('Cubos adicionais').fill('2')
  await clickCell(page, 5, 3)
  await expect.poll(async()=>(await areasFor(page,'cube'))[0]?.cubes).toBe(3)
  await page.getByRole('button', { name: 'Manter no mapa' }).click()
  await page.getByRole('button', { name: 'Salvar sobreposição' }).click()
  await page.reload()
  await expect.poll(async()=>(await areasFor(page,'cube'))[0]?.cubes).toBe(3)
})

for (const published of [false,true]) test(`saved empty-cell glyph triggers once after reload (public: ${published})`, async ({page,context}) => {
  const observe = () => {
    if ('glyphObserver' in document) return
    Object.assign(document, { glyphObserver: true })
    document.addEventListener('battlefield-impact', () => console.log('glyph received'), true)
  }
  await context.addInitScript(observe)
  const impacts = new Map<Page,number>()
  context.on('console',message => {
    const view = message.page()
    if (view && message.text() === 'glyph received') impacts.set(view,(impacts.get(view) ?? 0)+1)
  })
  await pickMapArea(page, 'Glifo')
  await clickCell(page,5,3)
  await page.getByRole('button',{name:'Manter no mapa'}).click()
  await page.getByRole('checkbox',{name:'Exibir aos jogadores'}).setChecked(published)
  await page.getByRole('button',{name:'Salvar sobreposição'}).click()
  await page.reload()
  const [player] = await Promise.all([context.waitForEvent('page'),
    page.getByRole('button',{name:'Exibir aos jogadores',exact:true}).click()])
  const stage = player.locator('canvas[data-battlefield=ready]')
  await expect(stage).toBeVisible()
  await player.evaluate(observe)
  const glyphs = () => stage.evaluate(canvas => {
    const { battlefieldGuides } = canvas as HTMLCanvasElement & {
      battlefieldGuides: { areas: { tool: string; origin: { x: number; y: number } }[] }
    }
    return battlefieldGuides.areas.filter(area => area.tool === 'glyph').map(area => area.origin)
  })
  const visible = published ? [{x:5,y:3}] : []
  await expect.poll(glyphs).toEqual(visible)
  await page.locator('.gm-saved-areas summary').click()
  const trigger = page.getByRole('button',{name:'Acionar glifo'})
  await expect(trigger).toHaveCount(1)
  await trigger.click()
  await expect(trigger).toHaveCount(0)
  await expect.poll(()=>impacts.get(page)).toBe(1)
  await expect.poll(glyphs).toEqual([])
  if (published) await expect.poll(()=>impacts.get(player)).toBe(1)
  await page.getByRole('button',{name:'Desfazer',exact:true}).click()
  await expect(page.locator('.gm-saved-areas')).toHaveCount(1)
  await expect.poll(glyphs).toEqual(visible)
  await player.reload()
  await expect(stage).toBeVisible()
  await expect.poll(glyphs).toEqual(visible)
  await page.getByRole('button',{name:'Refazer',exact:true}).click()
  await expect(page.locator('.gm-saved-areas')).toHaveCount(0)
  await expect.poll(glyphs).toEqual([])
  await page.reload()
  await expect(grid(page).locator('canvas[data-battlefield=ready]')).toBeVisible()
  await expect(page.locator('.gm-saved-areas')).toHaveCount(0)
  expect(impacts.get(page)).toBe(1)
  expect(impacts.get(player) ?? 0).toBe(published ? 1 : 0)
})

test('exibe ao vivo a Aura e a Esfera desenhadas pela ferramenta do mapa', async ({ context, page }) => {
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const display = await opened
  const publicMap = display.locator('.gm-public-map')
  await expect(publicMap).toBeVisible()
  const aura = async () => (await areasFor(display,'aura'))[0]?.width
  const sphere = () => areasFor(display,'sphere')
  const cone = () => areasFor(display,'cone')

  await pickMapArea(page, 'Aura')
  await expect.poll(aura).toBeUndefined()
  await clickCell(page, 4, 3)
  await expect.poll(aura).toBe(4)
  await page.getByLabel('Aumentos de raio · +2 m').fill('1')
  await expect.poll(aura).toBe(6)

  await pickMapArea(page, 'Cone')
  await clickCell(page, 4, 3)
  await expect.poll(aura).toBeUndefined()
  await expect.poll(cone).toHaveLength(0)
  const right = await center(grid(page),6,3)
  const down = await center(grid(page),4,5)
  const aiming = () => stage(page).evaluate(canvas => !!Reflect.get(canvas, 'battlefieldAim'))
  await page.mouse.move(1,1)
  await expect.poll(aiming).toBe(false)
  const bounds = (await stage(page).boundingBox())!
  const left = Math.ceil(bounds.x), top = Math.ceil(bounds.y)
  const capture = () => page.screenshot({ clip: {
    x: left, y: top, width: Math.floor(bounds.x + bounds.width) - left,
    height: Math.floor(bounds.y + bounds.height) - top,
  } })
  const idle = await capture()
  await page.mouse.move(right.x,right.y)
  await expect.poll(aiming).toBe(true)
  const horizontal = await capture()
  expect(horizontal.equals(idle)).toBe(false)
  await page.mouse.move(down.x,down.y)
  const vertical = await capture()
  expect(horizontal.equals(vertical)).toBe(false)
  await page.mouse.move(1,1)
  await expect.poll(aiming).toBe(false)
  await expect.poll(async () => (await capture()).equals(idle)).toBe(true)
  await page.mouse.move(right.x,right.y)
  await expect.poll(async () => (await capture()).equals(horizontal)).toBe(true)
  await expect.poll(cone).toHaveLength(0)
  await expect.poll(() => areasFor(page,'cone')).toHaveLength(0)
  await clickCell(page, 6, 3)
  await expect.poll(cone).toHaveLength(1)

  await pickMapArea(page, 'Esfera')
  await expect.poll(cone).toHaveLength(0)
  await clickCell(page, 6, 3)
  await expect.poll(sphere).toHaveLength(1)
  const section = page.locator('summary[aria-label="Visibilidade da apresentação"]')
  await section.click()
  const shown = page.getByRole('checkbox', { name: 'Áreas de magia públicas' })
  await shown.uncheck()
  await expect.poll(sphere).toHaveLength(0)
  await shown.check()
  await expect.poll(sphere).toHaveLength(1)
  await section.click()

  await page.getByRole('button', { name: 'Manter no mapa' }).click()
  const editor = page.getByRole('dialog', { name: /Sobreposição no mapa/i })
  await expect(editor.getByRole('checkbox', { name: 'Exibir aos jogadores' })).toBeChecked()
  await editor.getByRole('button', { name: 'Salvar sobreposição' }).click()
  await tool(page, 'Mover').click()
  await display.reload()
  await expect.poll(sphere).toHaveLength(1)
  await page.getByText('Sobreposições · 1', { exact: true }).click()
  await page.getByRole('listitem').filter({ hasText: 'Esfera' }).getByRole('button', { name: 'Editar', exact: true }).click()
  await editor.getByRole('checkbox', { name: 'Exibir aos jogadores' }).uncheck()
  await editor.getByRole('button', { name: 'Salvar sobreposição' }).click()
  await expect.poll(sphere).toHaveLength(0)
})

test('salva, move e duplica a direção de uma sobreposição e consulta a nota privada de um ponto', async ({ page }) => {
  await pickMapArea(page, 'Cone')
  await clickCell(page, 1, 1)
  await clickCell(page, 1, 1)
  await expect(page.getByText('Escolha outra célula para indicar a direção.')).toBeVisible()
  const cones = () => areasFor(page,'cone')
  await expect.poll(cones).toHaveLength(0)
  await clickCell(page, 3, 1)
  await page.getByRole('button', { name: 'Manter no mapa' }).click()
  const form = page.getByRole('dialog', { name: /Sobreposição no mapa/i })
  await form.getByLabel('Nome', { exact: true }).fill('Chama contínua')
  await form.getByLabel('Nota privada', { exact: true }).fill('Dura até o fim da cena.')
  await form.getByRole('button', { name: 'Salvar sobreposição' }).click()
  await expect.poll(cones).toHaveLength(1)
  await page.getByText('Sobreposições · 1', { exact: true }).click()
  const area = page.getByRole('listitem').filter({ hasText: 'Chama contínua' })
  await expect(area).toContainText('Dura até o fim da cena.')
  await area.getByRole('button', { name: 'Mover', exact: true }).click()
  await clickCell(page, 4, 3)
  await area.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(form.getByLabel('Coluna de direção')).toHaveValue('7')
  await expect(form.getByLabel('Linha de direção')).toHaveValue('4')
  await form.getByRole('button', { name: 'Cancelar' }).click()
  await area.getByRole('button', { name: 'Duplicar', exact: true }).click()
  await expect.poll(cones).toHaveLength(2)
  await page.getByRole('listitem').filter({ hasText: 'Chama contínua · Cópia' }).getByRole('button', { name: 'Remover' }).click()
  await expect.poll(cones).toHaveLength(1)

  await addMarker(page, 'Altar oculto')
  const altar = marker(page, 'Altar oculto')
  await altar.press('Shift+F10')
  await page.getByRole('menuitem', { name: 'Editar marcador' }).click()
  const markerForm = page.getByRole('dialog', { name: /Editar Marcador/i })
  await markerForm.getByLabel('Nota privada do mapa').fill('Chave sob a base.')
  await markerForm.getByText('Apresentação aos jogadores', { exact: true }).click()
  await markerForm.getByLabel('Nome público').fill('Altar')
  await markerForm.getByRole('button', { name: 'Salvar', exact: true }).click()
  await page.getByText('Nota do marcador', { exact: true }).click()
  await expect(page.getByText('Chave sob a base.', { exact: true })).toBeVisible()
  await altar.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Mostrar aos jogadores' }).click()
  await page.reload()
  await expect.poll(cones).toHaveLength(1)
  await page.getByRole('button',{name:'Cenário bloqueado'}).click()
  await altar.click()
  await page.getByText('Nota do marcador', { exact: true }).click()
  await expect(page.getByText('Chave sob a base.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Ações do marcador', exact: true }).click()
  await expect(page.getByRole('menuitem', { name: 'Ocultar dos jogadores' })).toBeVisible()
})

test('distingue inimigos vermelhos de protagonistas da mesma cor', async ({ page }) => {
  const { table, hero, encounter } = presentationFixture()
  hero.color = 'red'
  encounter.enemies[1].color = 'purple'
  encounter.enemies[0].hp = 0
  await page.evaluate(({ key, stored }) => localStorage.setItem(key, stored),
    { key: gmStorageKey, stored: gmBackup(table, false) })
  await page.reload()
  const protagonist = marker(page, 'Vera')
  const enemy = marker(page, 'Vampiro ancestral')
  const customEnemy = marker(page, 'Emboscador secreto')
  // The hero now has transparent ink over the map. The palette is still
  // shared with the marker editor and must not inherit the enemy override.
  await expect(stage(page)).toHaveAttribute('data-actor-ids',/(^|,)1(,|$)/)
  await expect(protagonist).toHaveAttribute('data-token','1')
  await expect(protagonist).toHaveCSS('--marker-tone', '#893b35')
  await expect(enemy).toHaveCSS('background-color', 'rgb(43, 32, 44)')
  await expect(enemy).toHaveCSS('border-top-style', 'dashed')
  await expect(customEnemy).toHaveCSS('background-color', 'rgb(105, 81, 120)')
})

test('desfaz a aparência e a nota do protagonista em uma Ação', async ({ page }) => {
  await page.evaluate(({ key, stored }) => localStorage.setItem(key, stored),
    { key: gmStorageKey, stored: gmBackup(presentationFixture().table, false) })
  await page.reload()
  const hero = marker(page, 'Vera')
  await expect(hero).toBeVisible({ timeout: 30000 })
  await expect(hero).toHaveAttribute('data-color', 'green')
  await hero.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Editar marcador' }).click()
  const form = page.getByRole('dialog', { name: /Editar Marcador/i })
  await selectChoice(form.getByRole('combobox', { name: 'Cor', exact: true }), 'purple')
  await form.getByLabel('Nota privada do mapa').fill('Ponto de encontro.')
  await form.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(hero).toHaveAttribute('data-color', 'purple')
  await page.getByText('Nota do marcador', { exact: true }).click()
  await expect(page.getByText('Ponto de encontro.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
  await expect(hero).toHaveAttribute('data-color', 'green')
  await expect(page.getByText('Ponto de encontro.', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Refazer', exact: true }).click()
  await expect(hero).toHaveAttribute('data-color', 'purple')
  await page.getByText('Nota do marcador', { exact: true }).click()
  await expect(page.getByText('Ponto de encontro.', { exact: true })).toBeVisible()
})

test.describe('mapa por toque', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('usa pinça em Deslocar sem alterar as coordenadas do marcador', async ({ page, context }) => {
    await openCompactMapTools(page)
    await addMarker(page, 'Entrada')
    await openCompactMapTools(page)
    await tool(page, 'Deslocar vista').click()
    await page.getByRole('button', { name: 'Restaurar zoom' }).click()
    await viewport(page).scrollIntoViewIfNeeded()
    const bounds = (await viewport(page).boundingBox())!
    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    const points = (offset: number) => [{ x: x - offset, y, id: 1 }, { x: x + offset, y, id: 2 }]
    const client = await context.newCDPSession(page)
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(35) })
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(60) })
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.getByLabel('Zoom', { exact: true })).toHaveText('171%')
    await expect(marker(page, 'Entrada')).toHaveAttribute('data-x', '0')
    await expect(marker(page, 'Entrada')).toHaveAttribute('data-y', '0')
  })
})
