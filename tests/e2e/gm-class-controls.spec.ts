import { test, expect } from '@playwright/test'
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
  await expect(actor(1).locator('.gm-rage')).toBeVisible()
  await button('Encerrar Fúria').click()
  await expect(actor(1).locator('.gm-rage')).toHaveCount(0)
  await actor(7).click()
  await button('Amaldiçoar').click()
  const dialog = page.getByRole('dialog',{name:'Maldição'})
  await dialog.getByRole('combobox').selectOption('burn')
  await dialog.getByRole('button',{name:'Goblin',exact:true}).click()
  await expect(actor(2).locator('.gm-hex')).toBeVisible()
  await page.reload()
  await expect(actor(2).locator('.gm-hex')).toBeVisible()
  await actor(7).click()
  await button('Amaldiçoar · Goblin').click()
  await button('Encerrar Maldição').click()
  await expect(actor(2).locator('.gm-hex')).toHaveCount(0)
})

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
  const sprite=actor.locator('.pixel-sprite')
  const width=async()=>sprite.evaluate(el=>el.getBoundingClientRect().width)
  const resting=await width()
  const [player]=await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()])
  await button('Entrar em Fúria').click()
  const aura=actor.locator('.gm-rage')
  await expect(aura).toBeVisible()
  expect(await width()/resting).toBeCloseTo(1.05)
  expect(await aura.evaluate((canvas:HTMLCanvasElement)=>{
    const data=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data
    return data.some((value,i)=>i%4===0 && value===255 && data[i+1]>200 && data[i+3]===255)
  })).toBe(true)
  await expect(page.locator('.gm-inspector-identity .gm-rage')).toBeVisible()
  await expect(page.locator('[data-participant="hero-1"] .gm-rage')).toBeVisible()
  await expect(player.locator('.gm-public-map [data-token="1"] .pixel-sprite')).toBeVisible()
  await expect(player.locator('.gm-public-map .gm-rage')).toHaveCount(0)
  const inspector=page.getByRole('region',{name:'Participante selecionado'})
  await selectChoice(inspector.getByLabel('Ação para consultar'),'weapon-0')
  const form=inspector.locator('.gm-strike')
  await form.getByLabel('Adicionar alvo').selectOption('creature-1')
  await button('Acertou').click()
  await form.getByLabel('Dano informado',{exact:true}).fill('4')
  const observe=()=>new Promise<string[]>(resolve=>{
    const seen=new Set<string>()
    const observer=new MutationObserver(records=>{
      for(const row of records)for(const el of row.addedNodes)
        if(el instanceof HTMLElement && el.matches('.gm-gesture-arm,.gm-gesture-rim,.gm-impact'))seen.add(el.classList[0])
    })
    observer.observe(document.body,{subtree:true,childList:true})
    setTimeout(()=>{observer.disconnect();resolve([...seen])},2200)
  })
  const [gm,publicView]=await Promise.all([page.evaluate(observe),player.evaluate(observe),button('Confirmar ataque').click()])
  expect(gm).toEqual(expect.arrayContaining(['gm-gesture-arm','gm-gesture-rim','gm-impact']))
  expect(publicView).toEqual(expect.arrayContaining(['gm-gesture-arm','gm-impact']))
  expect(publicView).not.toContain('gm-gesture-rim')
  await button('Tática').click()
  await expect(aura).toBeVisible()
  await button('Encerrar Fúria').click()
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
