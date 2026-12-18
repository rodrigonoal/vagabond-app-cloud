import { expect,test,type Page } from '@playwright/test'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { battleFixture } from '../fixtures/gm-battle'
import { savedGmTable } from './gm-workspace-navigation'
import { expectChoice, selectChoice, selectionOptions } from './selection'

async function encounter(page:Page,profileId:string, distance=1, hp=40) {
  const {table,hero,ally,encounter:board}=battleFixture()
  hero.hp=hero.maxHp=hp
  hero.armor=1
  ally.conditions=[]
  board.enemies=board.enemies.slice(0,1)
  Object.assign(board.enemies[0],{profileId,name:'Fera',goblinRole:undefined})
  board.tokens=board.tokens.slice(0,3)
  Object.assign(board.tokens[1],{x:10,y:3})
  Object.assign(board.tokens[2],{x:3+distance,y:3})
  expect(readGmBackup(gmBackup(table))).toBeTruthy()
  page.setDefaultTimeout(12000)
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data)
  },[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const actor = page.locator('.gm-grid button[data-token="2"]')
  await actor.click()
  page.setDefaultTimeout(7500)
  const panel = page.getByRole('region',{name:'Participante selecionado'})
  const hit = panel.getByRole('button',{name:'Fracasso',exact:true})
  const commit = panel.getByRole('button',{name:'Confirmar consequências'})
  const combo = panel.locator('.gm-fast-attacks button').filter({hasText:/×/}).first()
  const target = panel.getByLabel('Alvo escolhido pelo mestre')
  return {actor,panel,hit,commit,combo,target}
}

test('printed claw, claw, bite sequence waits for each defense, persists and undoes one hit',async({page,context},info)=>{
  test.setTimeout(80000)
  const {actor,panel,hit,commit,combo,target}=await encounter(page,'troll')
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores',exact:true}).click()])
  const mirror=player.locator('.gm-public-marker[data-token="1"]')
  await combo.click()
  await expect(panel).toContainText('1/3')
  await expectChoice(target,'hero-1')
  const options=await selectionOptions(target)
  await expect(options).toHaveCount(2)
  await expect(options.filter({hasText:'Lia'})).toHaveCount(0)
  await page.keyboard.press('Escape')
  const checkHp=async(hp:number)=>{
    await expect.poll(async()=> (await savedGmTable(page))?.heroes[0].hp).toBe(hp)
    await expect(mirror).toContainText(hp+'/40')
  }
  await checkHp(40)
  await expect(commit).toHaveCount(0)
  await hit.click()
  await expect(panel.getByLabel('Dano bruto informado')).toHaveValue('3')
  await checkHp(40)
  await panel.screenshot({path:info.outputPath('claw.png')})
  await commit.click()
  await checkHp(38)
  await expect(panel).toContainText('2/3')
  await expectChoice(target,'hero-1')
  await expect(commit).toHaveCount(0)
  await page.reload()
  await actor.click()
  await expect(panel).toContainText('2/3')
  await panel.getByLabel('Valor d20 informado').fill('19')
  await commit.click()
  await expect(panel).toContainText('3/3')
  await expect(panel.getByLabel('Valor d20 informado')).toHaveValue('')
  await hit.click()
  await expect(panel.getByLabel('Dano bruto informado')).toHaveValue('5')
  await commit.click()
  await checkHp(34)
  await expect(panel.locator('.gm-resolution-target')).toHaveCount(0)
  await page.getByRole('button',{name:'Desfazer',exact:true}).click()
  await checkHp(38)
  await expect(panel).toContainText('3/3')
})

test('a branching combo asks only for the branch and then prepares the first attack',async({page})=>{
  const {panel,target}=await encounter(page,'dragon-turtle')
  await panel.getByRole('button',{name:/Ataque rápido · Combo/}).click()
  const branches=panel.locator('.gm-fast-attacks .gm-button')
  await expect(branches).toHaveCount(2)
  await branches.last().click()
  await expect(panel).toContainText('1/3')
  await expectChoice(target,'hero-1')
  await expect(panel.getByLabel('Valor d20 informado')).toHaveValue('')
})

test('Lyria sees Lobo 2 selected for the dagger and still reports the attack roll',async({page},info)=>{
  const {table,hero,encounter:board}=battleFixture()
  hero.name='Lyria Laurewind'
  hero.combat!.attacks=[{names:['Adaga','Dagger'],damage:'d4',range:5,thrown:true}]
  board.enemies=board.enemies.slice(0,2)
  board.tokens=board.tokens.filter(t=>t.heroId===hero.id || (t.enemyId??99)<=2)
  board.enemies.forEach((wolf,i)=>{
    Object.assign(wolf,{profileId:'wolf',name:i?'Lobo 2':'Lobo',goblinRole:undefined})
    Object.assign(board.tokens[i+1],{x:i?4:2,y:i?3:0,name:wolf.name})
  })
  expect(readGmBackup(gmBackup(table))).toBeTruthy()
  await page.setViewportSize({width:1687,height:879})
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  await page.locator('.gm-grid button[data-token="1"]').press('Enter')
  const panel=page.getByRole('region',{name:'Participante selecionado'})
  await panel.getByRole('button',{name:'Atacar',exact:true}).click()
  const target=panel.getByLabel('Adicionar alvo')
  await expect(target).toHaveValue('creature-2')
  await expect(target.locator('option')).toHaveCount(1)
  await expect(target.locator('option:checked')).toHaveText('Lobo 2')
  await expect(page.locator('.gm-grid button[data-token="3"]')).toHaveAttribute('data-chosen-target','true')
  await expect(panel.getByRole('button',{name:'Acertou',exact:true})).toBeVisible()
  await expect(panel.getByRole('button',{name:/Confirmar ataque/})).toBeDisabled()
  await panel.screenshot({path:info.outputPath('dagger.png')})
  await panel.locator('.gm-strike').getByRole('button',{name:'Cancelar',exact:true}).click()
  await selectChoice(panel.getByLabel('Ação para consultar'),'weapon-0')
  await expect(target).toHaveValue('creature-2')
  await selectChoice(panel.getByLabel('Ação para consultar'),'throw-0')
  await expect(target).toHaveValue('')
  await expect(target.locator('option')).toHaveCount(3)
})

test('the hero weapon menu filters by reach and leaves the attack roll to the player',async({page})=>{
  const {panel}=await encounter(page,'troll',3)
  await page.locator('.gm-grid button[data-token="1"]').click()
  const actions=panel.getByLabel('Ação para consultar')
  const options=await selectionOptions(actions)
  await expect(options.and(page.locator('[data-option-id="weapon-0"]'))).toHaveCount(0)
  await page.keyboard.press('Escape')
  await panel.getByRole('button',{name:'Exceção de alcance ou alvo'}).click()
  await selectChoice(actions,'weapon-0')
  await panel.getByLabel('Adicionar alvo').selectOption('creature-1')
  await expect(panel.getByRole('button',{name:'Acertou',exact:true})).toBeVisible()
  await expect(panel.getByRole('button',{name:/Confirmar ataque/})).not.toBeEnabled()
})

test('filters short attacks and targets, keeps the explicit GM override',async({page})=>{
  const {panel,target}=await encounter(page,'troll',2)
  await expect(panel.locator('.gm-fast-attacks button')).toHaveCount(1)
  await panel.locator('.gm-fast-attacks button').click()
  await expectChoice(target,'hero-1')
  await panel.getByRole('button',{name:'Exceção de alcance ou alvo'}).click()
  await selectChoice(target,'hero-2')
  await expect(panel).toContainText('fora do alcance')
  await panel.getByRole('button',{name:'Descartar resolução'}).click()
  await expect(panel.locator('.gm-fast-attacks button')).toHaveCount(1)
})

test('a defeated target cannot receive the next attack',async({page})=>{
  const {panel,hit,commit,combo}=await encounter(page,'troll',1,2)
  await combo.click()
  await hit.click()
  await commit.click()
  await expect(panel).toContainText('2/3')
  await expect(panel).toContainText('Nenhum alvo ao alcance')
  await expect(hit).toHaveCount(0)
  await panel.getByRole('button',{name:'Descartar resolução'}).click()
  await expect(panel.locator('.gm-fast-attacks button')).toHaveCount(0)
})

test('bear bite needs no new defense after two hits on the same target',async({page})=>{
  const {panel,hit,commit,combo}=await encounter(page,'bear')
  await combo.click()
  for(let n=0;n<2;n++){
    await hit.click()
    await commit.click()
  }
  await expect(panel).toContainText('3/3')
  await expect(panel).toContainText('acerta automaticamente')
  await expect(panel.getByLabel('Valor d20 informado')).toHaveCount(0)
  await expect(commit).toBeEnabled()
})
