import {test, expect} from '@playwright/test'
import {gmStorageKey,gmBackup,newEncounter} from '@vagabond/domain/gm-table'
import {addProfileEnemies} from '@vagabond/domain/gm-enemy-factory'
import {gmCreatureFootprint} from '@vagabond/domain/gm-size'
import {battleFixture} from '../fixtures/gm-battle'
import {selectChoice} from './selection'
import {savedGmTable} from './gm-workspace-navigation'

test('Mesa de inverno · múltiplos, agarrão, neve, braços e choque',async({page,context},info)=>{
  test.setTimeout(110000)
  page.setDefaultTimeout(9000)
  const {hero,table,encounter}=battleFixture()
  hero.hp=hero.maxHp=60
  const lineup=['duende','duende','embrulhadora','doce','rodolpho','bengala','quebra-nozes','boneco']
  let board=newEncounter(1)
  for(const key of lineup)board=addProfileEnemies(board,'titio-'+key,key,1)
  encounter.enemies=board.enemies
  encounter.columns=14
  encounter.rows=11
  encounter.weather={snow:true,fog:true}
  encounter.tokens=encounter.tokens.slice(0,1)
  const positions=[[4,3],[6,2],[5,5],[8,3],[10,5],[2,3],[3,4],[5,1]]
  board.enemies.forEach((enemy,i)=>{
    const [x,y]=positions[i]
    encounter.tokens.push({id:i+2,x,y,enemyId:enemy.id,kind:'enemy',symbol:'skull',name:enemy.name,color:'red',...gmCreatureFootprint(enemy)})
  })
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const inspector=page.getByRole('region',{name:'Participante selecionado'})
  // Select by keyboard because several figures overlap in the winter diorama.
  const select=(id:number)=>page.locator('.gm-grid button[data-token="'+id+'"]').press('Enter')
  const button=(name:string|RegExp)=>inspector.getByRole('button',{name,exact:typeof name==='string'})
  const enemies=async()=> (await savedGmTable(page))?.sessions[0].encounters[0].enemies
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const map=player.locator('.gm-public-map')
  await expect(map.locator('.gm-weather[data-snow][data-fog]')).toBeVisible()
  await select(5)
  await expect(inspector).toContainText('mínimo 1 PV')
  await button('Sob cobertura').click()
  await expect(inspector).toContainText('Sem proteção do inverno')
  await expect(player.locator('body')).not.toContainText('Sob cobertura')
  await map.screenshot({path:info.outputPath('neve.png')})
  await select(4)
  await button('Braço 3').click()
  await inspector.getByRole('button',{name:'Exceção de alcance ou alvo'}).click()
  await expect(inspector.locator('.gm-fast-attacks')).toContainText('×7')
  await select(1)
  await selectChoice(inspector.getByLabel('Ação para consultar'),'weapon-0')
  await inspector.getByRole('button',{name:'Exceção de alcance ou alvo'}).click()
  const form=inspector.locator('.gm-strike')
  await form.getByLabel('Adicionar alvo').selectOption('creature-3')
  await form.getByLabel('Mirar').selectOption('5')
  await button('Acertou').click()
  await form.getByLabel('Dano informado',{exact:true}).fill('8')
  await button(/Confirmar ataque · Continuar mesmo assim/).click()
  await expect.poll(async()=> (await enemies())?.[2].winter?.arms).toEqual([3,5])
  await select(2)
  await page.evaluate(()=>{
    const list:number[]=[]
    Object.assign(window,{latency:list})
    document.addEventListener('click',e=>{
      if(!(e.target as HTMLElement).closest('.gm-action-workflow button'))return
      const t=performance.now()
      requestAnimationFrame(()=>list.push(Math.round(performance.now()-t)))
    },true)
  })
  await inspector.locator('.gm-fast-attacks').getByText(/múltiplo/).click()
  const target=inspector.getByLabel('Alvo escolhido pelo mestre')
  await selectChoice(target,'hero-1')
  for(let i=0;i<2;i++){
    await expect(inspector).toContainText((i+1)+'/2')
    await expect(inspector.getByLabel('Valor d20 informado')).toHaveValue('')
    await button('Fracasso').click()
    await inspector.getByLabel('Dano bruto informado').fill('4')
    await button('Confirmar consequências').click()
  }
  await expect.poll(async()=> (await enemies())?.[0].lastResolution?.confirmedOutcome).toBe('fail')
  await select(3)
  await inspector.getByRole('button',{name:'Exceção de alcance ou alvo'}).click()
  await expect(inspector.locator('.gm-fast-attacks')).toContainText('×2')
  await select(8)
  await inspector.locator('.gm-fast-attacks').getByText('Agarrar').click()
  await selectChoice(target,'hero-1')
  await button('Fracasso').click()
  await button('Confirmar consequências').click()
  await expect.poll(async()=> (await savedGmTable(page))?.heroes[0].conditions).toContain('restrained')
  await select(7)
  await inspector.locator('.gm-fast-attacks').getByText('Choque').click()
  await form.getByLabel('Adicionar alvo').selectOption('hero-1')
  await form.getByLabel('Defesa',{exact:true}).fill('1')
  await form.getByLabel('Dano do Mestre').fill('5')
  const hp=(await savedGmTable(page))!.heroes[0].hp!
  await form.getByRole('button',{name:/Confirmar/}).last().click()
  await expect.poll(async()=> (await savedGmTable(page))?.heroes[0].hp).toBeLessThan(hp)
  console.log('click → frame (ms)',await page.evaluate(()=>(window as Window & {latency:number[]}).latency))
  await page.reload()
  await select(4)
  await inspector.getByRole('button',{name:'Exceção de alcance ou alvo'}).click()
  await expect(inspector.locator('.gm-fast-attacks')).toContainText('×6')
})
