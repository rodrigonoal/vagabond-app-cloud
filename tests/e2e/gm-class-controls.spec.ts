import { test, expect, type Locator } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { normalizeAppearance } from '@vagabond/domain/appearance'
import { battleFixture } from '../fixtures/gm-battle'
import { selectChoice } from './selection'

test('GM can start and end Rage and assign and clear Hex from the tactical inspector', async ({page}) => {
  const { table, hero, ally } = battleFixture()
  hero.combat!.classId = 'barbarian'
  hero.combat!.sprite = { ancestry: 'orc' }
  hero.heroClass = 'Bárbaro'
  ally.combat = { ...hero.combat!, classId: 'witch', sprite: { ancestry:'goblin' } }
  ally.heroClass = 'Bruxa'
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>{
    if (!localStorage.getItem(k)) localStorage.setItem(k,v)
    localStorage.setItem('vagabond-gm-map-labels',JSON.stringify({health:true,conditions:true}))
  },[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const grid = page.locator('.gm-grid').first()
  const actor = (id:number) => grid.locator('[data-token="'+id+'"]')
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  await actor(1).click()
  await button('Entrar em Fúria').click()
  await expect(actor(1)).toHaveAttribute('data-rage','true')
  await button('Encerrar Fúria').click()
  await expect(actor(1)).not.toHaveAttribute('data-rage','true')
  await actor(7).click()
  await button('Amaldiçoar').click()
  const tools = page.locator('.gm-target-tools')
  await expect(page.getByRole('dialog',{name:'Maldição'})).toHaveCount(0)
  await actor(1).click()
  await expect(tools).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tools).toHaveCount(0)
  await expect(actor(7)).toHaveAttribute('aria-pressed','true')
  await button('Amaldiçoar').click()
  await tools.getByRole('combobox',{name:'Feitiço'}).selectOption('burn')
  await expect(actor(2)).toHaveAttribute('data-tactical-target','true')
  await actor(2).click()
  await expect(tools).toHaveCount(0)
  await expect(actor(2).locator('.gm-hex')).toBeVisible()
  await page.reload()
  await expect(actor(2).locator('.gm-hex')).toBeVisible()
  await actor(7).click()
  await button('Amaldiçoar · Goblin').click()
  await button('Encerrar Maldição').click()
  await expect(actor(2).locator('.gm-hex')).toHaveCount(0)
})

for (const action of ['Atacar', 'Conjurar', 'Aplicar dano']) {
  test(action + ' starts on the map and keeps the actor selected', async ({page}) => {
    const { table } = battleFixture()
    await page.setViewportSize({width:1550,height:1010})
    await page.addInitScript(([k,v])=> localStorage.setItem(k,v),[gmStorageKey,gmBackup(table)])
    await page.goto('/mesa-local/gm')
    const grid = page.locator('.gm-grid').first()
    const goblin = grid.locator('[data-token="2"]')
    await grid.locator('[data-token="1"]').click()
    await page.getByRole('button',{name:action,exact:true}).click()
    if (action === 'Conjurar') {
      await expect(page.locator('.gm-cast')).toHaveCount(0)
      await page.locator('.gm-spell-list button').nth(1).click()
    }
    await expect(page.locator('.gm-map-scroll[data-targeting]')).toBeVisible()
    await goblin.click()
    await expect(goblin).toHaveAttribute('data-chosen-target','true')
    if (action === 'Conjurar') await page.keyboard.press('Escape')
    await expect(page.locator('.gm-map-scroll[data-targeting]')).toHaveCount(0)
    await expect(grid.locator('[data-token="1"]')).toHaveAttribute('aria-pressed','true')
  })
}

test('Rage stays visible on a copper Draken with GM labels off and respects private conditions',async({page,context})=>{
  const {table,hero,encounter}=battleFixture()
  hero.level=1
  hero.combat!.classId='barbarian'
  hero.combat!.attacks=[{names:['Lança','Spear'],damage:'d6',range:5,difficulty:11,crit:20}]
  hero.combat!.sprite={ancestry:'draken',left:'spear',right:'spear',
    appearance:normalizeAppearance({ancestry:'draken'},{hair:'crest',hornShape:'ram',hornColor:'azure',dye:'ginger',skin:'copper',outfit:'vest',fabric:'azure'})}
  encounter.tokens[0].publication={visible:true,showConditions:false}
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>{
    if(!localStorage.getItem(k))localStorage.setItem(k,v)
    localStorage.setItem('vagabond-gm-map-labels',JSON.stringify({conditions:false}))
  },[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const button=(name:string)=>page.getByRole('button',{name,exact:true}).first()
  await button('Diorama').click()
  const actor=page.locator('.gm-grid [data-token="1"]').first()
  await actor.click()
  // Native maps draw the aura on the shared stage, independent of the marker hitbox.
  const redPixels = async (marker: Locator) => {
    const png = await marker.screenshot()
    return marker.evaluate(async (_, encoded) => {
      const frame = new Image()
      frame.src = 'data:image/png;base64,' + encoded
      await frame.decode()
      const canvas = document.createElement('canvas')
      canvas.width = frame.width
      canvas.height = frame.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(frame, 0, 0)
      const pixels = ctx.getImageData(0, 0, frame.width, frame.height).data
      let red = 0
      for (let i=0; i<pixels.length; i+=4) {
        if (pixels[i]>170 && pixels[i]>2*pixels[i+1] && pixels[i]>2*pixels[i+2]) red++
      }
      return red
    }, png.toString('base64'))
  }
  const [player]=await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()])
  const mirror=player.locator('.gm-public-map [data-token="1"]')
  const views = [page, player]
  for (const view of views) await expect(view.locator('.gm-grid canvas[data-battlefield=ready]')).toHaveAttribute('data-actor-ids', /(^|,)1(,|$)/)
  // Copper scales change the red pixel count when the head lifts. Compare
  // both snapshots at rest, leaving gesture playback enabled for the attack.
  await Promise.all(views.map(view => view.emulateMedia({reducedMotion:'reduce'})))
  for (const marker of [actor, mirror]) await expect(marker).not.toHaveAttribute('data-idle-pose', /.+/)
  const resting=await redPixels(actor)
  const visible=await redPixels(mirror)
  await button('Entrar em Fúria').click()
  await expect(actor).toHaveAttribute('data-rage','true')
  await expect.poll(() => redPixels(actor)).toBeGreaterThan(resting + 5)
  await expect(page.locator('.gm-inspector-identity .gm-rage')).toBeVisible()
  await expect(page.locator('[data-participant="hero-1"] .gm-rage')).toBeVisible()
  expect(await redPixels(mirror)).toBeLessThanOrEqual(visible + 5)
  await Promise.all(views.map(view => view.emulateMedia({reducedMotion:'no-preference'})))
  const inspector=page.getByRole('region',{name:'Participante selecionado'})
  await selectChoice(inspector.getByLabel('Ação para consultar'),'weapon-0')
  const form=inspector.locator('.gm-strike')
  await form.getByLabel('Adicionar alvo').selectOption('creature-1')
  await button('Acertou').click()
  await form.getByLabel('Dano informado',{exact:true}).fill('4')
  await page.evaluate(() => document.documentElement.style.setProperty('--gm-tempo','3'))
  await player.evaluate(() => document.documentElement.style.setProperty('--gm-tempo','3'))
  await button('Confirmar ataque').click()
  await Promise.all(views.map(async view => {
    await expect(view.locator('.gm-grid [data-token="1"]')).toHaveAttribute('data-gesture', /.+/)
    await expect(view.locator('.gm-grid canvas[data-battlefield=ready]')).toHaveAttribute('data-effects','true')
  }))
  await button('Tática').click()
  await expect(actor).toHaveAttribute('data-rage','true')
  await button('Encerrar Fúria').click()
  await expect(actor).not.toHaveAttribute('data-rage')
  await expect(page.locator('.gm-rage')).toHaveCount(0)
})

test('GM reverts from a flying wild shape with ordinary ground movement',async ({page})=>{
  const { table,hero }=battleFixture()
  hero.heroClass='Druida'
  hero.level=10
  hero.combat!.classId='druid'
  hero.combat!.spells=['polymorph']
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const actor=page.locator('.gm-grid .gm-marker[data-token="1"]')
  await actor.click()
  for (const form of ['bat-giant','original']) {
    await page.getByRole('button',{name:'Mudar de forma'}).click()
    const dialog=page.getByRole('dialog',{name:'Mudar de forma'})
    await selectChoice(dialog.getByRole('combobox',{name:'Forma da fera'}),form)
    await expect(dialog.getByText(/Manter as Ações/)).toHaveCount(0)
    await dialog.getByRole('button',{name:form==='original'?'Voltar à forma original':'Assumir forma'}).click()
    await expect(actor.locator('.form-smoke')).toHaveCount(0)
    if(form==='original') await expect(actor).not.toHaveAttribute('data-airborne','true')
    else await expect(actor).toHaveAttribute('data-airborne','true')
  }
})

test('Draken can prepare, cancel and discharge a breath from the GM inspector', async ({page}) => {
  const { table, hero } = battleFixture()
  hero.ancestry = 'Draconato'
  hero.combat!.halfDamageType = 'cold'
  await page.setViewportSize({width:1550, height:1010})
  await page.addInitScript(([k,v]) => {
    if (!localStorage.getItem(k)) localStorage.setItem(k,v)
  }, [gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const inspector = page.getByRole('region',{name:'Participante selecionado'})
  const button = (name:string) => inspector.getByRole('button',{name,exact:true})
  const actor = page.locator('.gm-grid [data-token="1"]').first()
  await actor.click()
  await button('Preparar sopro').click()
  await button('Disparar sopro').click()
  await expect(inspector.getByText('Cone de 6 metros · Ação ou pular o Movimento')).toBeVisible()
  const form = inspector.locator('.gm-strike')
  await expect(form.getByText('2d6!',{exact:true})).toBeVisible()
  await form.getByRole('button',{name:'Cancelar',exact:true}).click()
  await button('Disparar sopro').click()
  await form.getByLabel('Adicionar alvo').selectOption('creature-1')
  await button('Acertou').click()
  await form.getByLabel('Dano informado',{exact:true}).fill('5')
  await button('Confirmar ataque').click()
  await expect(button('Preparar sopro')).toBeVisible()
})
