import { test, expect, type Page } from '@playwright/test'
import { gmStorageKey, gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { livingFixture } from '../fixtures/gm-living'
import { savedGmTable } from './gm-workspace-navigation'
import { selectChoice } from './selection'

const record = !!process.env.GM_RECORD
const measure = record || !!process.env.GM_MEASURE
if (record) test.use({ video: 'on' })
const tempo = Number(process.env.GM_TEMPO) || 1
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
const marker = (page: Page, id = 1) => page.locator('.gm-grid [data-token="' + id + '"]')
async function load(page: Page, mode: Parameters<typeof livingFixture>[0], crowd = false) {
  const { table, encounter } = livingFixture(mode)
  if (!crowd) {
    encounter.enemies.push({ ...encounter.enemies[4], id: 10, name: 'Enguia', profileId: 'electric-eel' })
    encounter.tokens.push({
      ...encounter.tokens[6],
      id: 10,
      enemyId: 10,
      x: 9,
      y: 3,
      name: 'Enguia',
      movementMode: 'swim',
    })
  }
  if (crowd)
    for (let i = 0; i < 16; i++) {
      const id = i + 20
      encounter.enemies.push({ ...encounter.enemies[0], id, name: 'Guard ' + i })
      encounter.tokens.push({ ...encounter.tokens[2], id, enemyId: id, x: (i % 12) + 1, y: i < 12 ? 9 : 1 })
    }
  const text = gmBackup(table)
  expect(readGmBackup(text)).toBeTruthy()
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, text],
  )
  await page.setViewportSize({ width: 1550, height: 1010 })
  await page.goto('/mesa-local/gm')
  await button(page, 'Diorama').click()
  const [player] = await Promise.all([
    page.context().waitForEvent('page'),
    button(page, 'Exibir aos jogadores').click(),
  ])
  if (process.env.GM_MOBILE_REVIEW) {
    await player.setViewportSize({ width: 390, height: 690 })
    const session = await player.context().newCDPSession(player)
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  }
  for (const p of [page, player]) {
    await marker(p).waitFor()
    await p.evaluate((value) => document.documentElement.style.setProperty('--gm-tempo', String(value)), tempo)
    await p.addStyleTag({
      content: ':root {--gm-hover:' + tempo * 3.35 + 's;--gm-imbue-cycle:' + tempo * 3.8 + 's}',
    })
    await p.evaluate(() => {
      const body = document.body,
        events: string[] = []
      new MutationObserver((list) => {
        for (const row of list)
          for (const n of row.addedNodes)
            if (n instanceof HTMLElement && n.matches('.gm-projectile,.gm-wave,.gm-impact,.gm-disturbance')) {
              events.push(n.dataset.prop ?? n.dataset.shape ?? n.dataset.result ?? n.dataset.material ?? '?')
              body.dataset.playback = events.join(' ')
              if (n.matches('.gm-wave')) body.dataset.received = String(performance.timeOrigin + performance.now())
            }
      }).observe(body, { childList: true, subtree: true })
    })
  }
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const action = (id: string) => selectChoice(inspector.getByLabel('Ação para consultar'), id)
  return { player, inspector, action, form: inspector.locator('.gm-strike') }
}

for (const mode of ['torch', 'dual', 'return', 'bow'] as const)
  test('confirmed ' + mode + ' release', async ({ page }, info) => {
    test.setTimeout(80000)
    const { player, inspector, action, form } = await load(page, mode)
    const hand = mode === 'dual' ? 'left' : 'right'
    if (mode !== 'bow')
      await expect(marker(player).locator('[data-imbued-hand=' + hand + ']')).toHaveAttribute('data-element', 'fire')
    await marker(page).click()
    await action(mode === 'bow' ? 'weapon-0' : 'throw-0')
    await form.getByLabel('Adicionar alvo').selectOption('creature-1')
    const miss = mode === 'torch'
    await form.getByRole('button', { name: miss ? 'Errou' : 'Acertou', exact: true }).click()
    if (!miss) await form.getByLabel('Dano informado', { exact: true }).fill('4')
    await player.screenshot({ path: info.outputPath('before.png') })
    await form.getByRole('button', { name: 'Confirmar ataque' }).click()
    if (record) {
      await player.waitForTimeout(210 * tempo)
      await player.screenshot({ path: info.outputPath('flight.png') })
      await player.waitForTimeout(1100 * tempo)
    }
    for (const p of [page, player]) {
      await expect(p.locator('body')).toHaveAttribute(
        'data-playback',
        (mode === 'bow' ? 'arrow ' : 'knife ') + (miss ? 'miss' : 'damage'),
      )
      await expect(p.locator('.gm-projectile')).toHaveCount(0)
      await expect(marker(p).locator('[data-imbued-hand]')).toHaveCount(mode === 'dual' || mode === 'return' ? 1 : 0)
    }
    await player.screenshot({ path: info.outputPath('after.png') })
    if (mode === 'dual') {
      await expect.poll(async () => (await savedGmTable(page))?.heroes[0].combat?.released).toEqual(['dagger-1'])
      await player.reload()
      await expect(marker(player).locator('[data-imbued-hand=right]')).toBeVisible()
      await expect(player.locator('.gm-projectile')).toHaveCount(0)
      await button(page, 'Desfazer').click()
      await expect(marker(player).locator('[data-imbued-hand]')).toHaveCount(2)
      await inspector.getByRole('button', { name: 'Equipar', exact: true }).click()
      await page.getByLabel(/Encerrar imbuimento.*burn/).check()
      await button(page, 'Aplicar na mesa').click()
      await expect(marker(player).locator('[data-imbued-hand=left]')).toHaveCount(0)
      await expect(marker(player).locator('[data-imbued-hand=right]')).toBeVisible()
      await player.screenshot({ path: info.outputPath('expired.png') })
    }
  })

test('empty fire, occupied cone, aura and wall are visual only', async ({ page }, info) => {
  test.setTimeout(80000)
  const { player } = await load(page, 'dual', true)
  const grid = page.locator('.gm-grid')
  const tool = (name: string) =>
    page.getByRole('group', { name: 'Ferramentas do mapa' }).getByRole('button', { name, exact: true }).click()
  const cell = async (x: number, y: number) => {
    const box = (await grid.boundingBox())!
    await page.mouse.click(box.x + ((x + 0.5) * box.width) / 14, box.y + ((y + 0.5) * box.height) / 10)
  }
  const events: string[] = []
  const initial = await savedGmTable(page)
  if (measure)
    await player.evaluate(() => {
      const measurements: number[] = []
      let previous = 0
      const sample = (t: number) => {
        if (document.querySelector('.gm-wave')) {
          if (previous) measurements.push(t - previous)
          previous = t
        } else previous = 0
        if (measurements.length < 1500) requestAnimationFrame(sample)
      }
      Object.assign(window, { measurements })
      requestAnimationFrame(sample)
    })
  const play = async (shape: string) => {
    await page.evaluate(() => {
      document.addEventListener(
        'click',
        () => {
          document.body.dataset.started = String(performance.timeOrigin + performance.now())
        },
        { capture: true, once: true },
      )
    })
    const start = Date.now()
    const done = player.waitForSelector('.gm-wave[data-shape=' + shape + ']')
    await grid.page().locator('.gm-field-controls').getByRole('button', { name: 'Reproduzir efeito' }).click()
    await done
    events.push(shape)
    const elapsed = Date.now() - start
    const received = Number(await player.locator('body').getAttribute('data-received'))
    const sent = Number(await page.locator('body').getAttribute('data-started'))
    console.log(shape, 'click-to-public bound', elapsed, 'DOM event to public wave', Math.round(received - sent))
    for (const p of [page, player]) await expect(p.locator('body')).toHaveAttribute('data-playback', events.join(' '))
    if (measure) {
      await player.waitForTimeout(230 * tempo)
      if (record) await player.screenshot({ path: info.outputPath(shape + '.png') })
      await player.waitForTimeout(868 * tempo)
    }
  }
  await tool('Esfera')
  await cell(12, 5)
  await button(page, 'Ocultar área').click()
  await expect(player.locator('.gm-public-shape')).toHaveCount(0)
  await play('sphere')
  await button(page, 'Exibir área').click()
  await expect(player.locator('.gm-public-shape')).toBeVisible()
  await tool('Cone')
  await cell(4, 4)
  await cell(9, 4)
  await page.getByLabel('Efeito visual').selectOption('cold')
  const guides = [page, player].map((p) => p.locator('.gm-map-area[data-tool=cone]').first())
  for (const guide of guides) await expect(guide).toHaveCSS('opacity', '1')
  await play('cone')
  if (!measure) {
    for (const guide of guides) await expect(guide).toHaveCSS('opacity', '0')
    for (const guide of guides) await expect(guide).toHaveCSS('opacity', '1')
  }
  await tool('Aura')
  await cell(5, 4)
  await page.getByLabel('Efeito visual').selectOption('acid')
  await play('aura')
  await tool('Linha')
  await cell(2, 5)
  await cell(11, 4)
  await page.getByLabel('Efeito visual').selectOption('shock')
  await play('line')
  await page.getByLabel('Muralha', { exact: true }).check()
  await play('wall')
  await expect.poll(async () => await savedGmTable(page)).toEqual(initial)
  if (measure)
    console.log(
      'Wave recording',
      await player.evaluate(() => {
        const ms = (window as Window & { measurements: number[] }).measurements.sort((a, b) => a - b)
        const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
        return { count: ms.length, p50: ms[Math.floor(ms.length * 0.5)], p95: ms[Math.floor(ms.length * 0.95)], heap }
      }),
    )
  for (const p of [page, player]) await p.emulateMedia({ reducedMotion: 'reduce' })
  await expect(player.locator('.gm-wave')).toHaveCount(0)
  await button(page, 'Reproduzir efeito').click()
  await page.waitForTimeout(170)
  await expect(player.locator('body')).toHaveAttribute('data-playback', events.join(' '))
})

test('moving pulse, hovering flight and immune fire feedback', async ({ page }, info) => {
  test.setTimeout(80000)
  const { player, action, form, inspector } = await load(page, 'torch')
  await marker(page).click()
  await action('spell-burn')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  await selectChoice(inspector.getByLabel('Método de entrega'), 'aura')
  await inspector.getByRole('button', { name: 'Reproduzir efeito' }).click()
  await marker(page).press('ArrowRight')
  await expect(marker(player)).toHaveAttribute('data-x', '3')
  await expect(player.locator('[data-aura="1"]')).toHaveCSS('translate', /px/)
  await player.screenshot({ path: info.outputPath('moving.png') })
  await selectChoice(inspector.getByLabel('Método de entrega'), 'sphere')
  await inspector.getByRole('button', { name: 'Medir centro da área' }).click()
  await marker(page, 3).click()
  await form.getByLabel('Modo').selectOption('both')
  for (const id of [1, 2]) await form.getByLabel('Adicionar alvo').selectOption('creature-' + id)
  await form.getByLabel('Conjuração', { exact: true }).fill('14')
  await form.getByLabel('Dano informado', { exact: true }).fill('6')
  await form.getByRole('button', { name: 'Confirmar magia' }).click()
  await expect(player.locator('.gm-wave[data-shape=sphere]')).toBeVisible()
  await expect(player.locator('.gm-impact[data-result=immune]')).toBeVisible()
  await player.waitForTimeout(300 * tempo)
  await player.screenshot({ path: info.outputPath('immune.png') })
  await expect(player.locator('body')).toHaveAttribute('data-playback', /sphere damage immune$/)
  await marker(page, 6).click()
  await marker(page, 6).press('ArrowRight')
  await expect(marker(player, 6)).toHaveAttribute('data-airborne', 'true')
  await expect(marker(player, 6)).toHaveAttribute('data-x', '11')
  await player.screenshot({ path: info.outputPath('harpy.png') })
  await marker(page, 10).click()
  await marker(page, 10).press('ArrowRight')
  await expect(marker(player, 10)).toHaveAttribute('data-x', '10')
  await expect(marker(player, 10)).toHaveAttribute('data-immersed', /.*/)
  await expect(player.locator('body')).toHaveAttribute('data-playback', /water$/)
  await player.waitForTimeout(202 * tempo)
  await player.screenshot({ path: info.outputPath('wake.png') })
  const below = await marker(player, 10).evaluate((el) => {
    const ink = el.querySelector('canvas.pixel-sprite')!.getBoundingClientRect()
    const margin = parseFloat(getComputedStyle(el).getPropertyValue('--ink-margin')) / 100
    const sink = parseFloat(getComputedStyle(el.querySelector('canvas.pixel-sprite')!).translate.split(' ')[1])
    return ink.bottom - margin * ink.height - sink - el.getBoundingClientRect().bottom
  })
  expect(below).toBeLessThan(1)
  await expect(player.locator('.gm-disturbance')).toHaveCount(0)
})

test('resolving a drawn sphere opens a review before the only damage commit', async ({ page }) => {
  const { player, form } = await load(page, 'torch')
  const initial = await savedGmTable(page)
  await marker(page).click()
  await page
    .getByRole('group', { name: 'Ferramentas do mapa' })
    .getByRole('button', { name: 'Esfera', exact: true })
    .click()
  const box = (await page.locator('.gm-grid').boundingBox())!
  await page.mouse.click(box.x + (8.5 * box.width) / 14, box.y + (4.5 * box.height) / 10)
  await button(page, 'Resolver efeito').click()
  await expect(form).toContainText('Goblin')
  await form.getByLabel('Dano informado', { exact: true }).fill('5')
  expect(await savedGmTable(page)).toEqual(initial)
  await form.getByRole('button', { name: 'Confirmar dano' }).click()
  await expect(player.locator('body')).toHaveAttribute('data-playback', /sphere damage/)
  await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[0].enemies[0].hp).toBeLessThan(9)
  await button(page, 'Desfazer').click()
  await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[0].enemies[0].hp).toBe(9)
})

test('atlas na apresentação · áreas livres e ocupadas',async({page},info)=>{
  test.skip(!process.env.GM_ATLAS,'Revisão visual completa da apresentação')
  test.setTimeout(280000)
  const {player}=await load(page,'dual')
  const grid=page.locator('.gm-grid')
  const cell=async(x:number,y:number)=>{
    const box=(await grid.boundingBox())!
    await page.mouse.click(box.x+(x+.5)*box.width/14,box.y+(y+.5)*box.height/10)
  }
  const kinds=['fire','shock','cold','acid','poison','magic','slash','blunt','pierce']
  for(const occupied of [true,false]){
    const samples:string[]=[]
    for(const shape of ['Esfera','Cone','Linha','Muralha','Aura']){
      if(shape==='Muralha')await page.getByLabel('Muralha',{exact:true}).check()
      else {
        await page.getByRole('group',{name:'Ferramentas do mapa'}).getByRole('button',{name:shape,exact:true}).click()
        await cell(shape==='Linha'||shape==='Cone'?2:occupied?5:10,occupied?4:8)
        if(shape==='Linha'||shape==='Cone')await cell(10,occupied?4:8)
      }
      for(const type of kinds){
        await page.getByLabel('Efeito visual').selectOption(type)
        const wait=player.evaluate(({type})=>new Promise<string>(resolve=>{
          const observer=new MutationObserver(records=>{
            for(const r of records)for(const item of r.addedNodes)if(item instanceof HTMLCanvasElement&&item.classList.contains('gm-wave')&&item.dataset.hit===type){
              observer.disconnect()
              setTimeout(()=>resolve(item.toDataURL()),type==='shock'?244:322)
            }
          })
          observer.observe(document.body,{subtree:true,childList:true})
        }),{type})
        await page.locator('.gm-field-controls').getByRole('button',{name:'Reproduzir efeito'}).click()
        const result=await wait
        expect(result.length).toBeGreaterThan(450)
        samples.push(result)
      }
    }
    const proof=await page.context().newPage()
    await proof.setViewportSize({width:1350,height:670})
    await proof.setContent('<style>body{margin:0;background:#3a424e;color:white;font:14px sans-serif;text-align:center}section{display:grid;grid-template-columns:repeat(9,150px)}img{width:150px;height:110px;object-fit:contain;display:block}</style><section>'+samples.map((url,i)=>'<div>'+kinds[i%9]+' · '+['esfera','cone','linha','muralha','aura'][Math.floor(i/9)]+'<img src="'+url+'"></div>').join('')+'</section>')
    await proof.screenshot({path:info.outputPath(occupied?'ocupada.png':'livre.png')})
    await proof.close()
  }
})
