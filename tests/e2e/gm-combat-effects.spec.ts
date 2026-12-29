import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'
import { selectChoice } from './selection'
import { expectMapMiniature } from './gm-workspace-navigation'
import { enableGmAccount } from './account-navigation'

if (process.env.GM_RECORD) test.use({ video:'on' })

test('keeps confirmed remains and sends only transient public impacts', async ({ context, page }, info) => {
  test.setTimeout(100000)
  await enableGmAccount(context)
  const { table, encounter, creature } = presentationFixture()
  delete encounter.underlay
  encounter.surface = 'stone'
  encounter.overlays = []
  encounter.lighting = { level:'atmospheric', ambient:'dim', profile:'dungeon',
    points:[{ x:4,y:3,light:{ id:'fixture',on:true,squares:6,color:'#ffb043',appearance:'orb' } }] }
  encounter.relief = [{ x:5,y:4,material:'stone',level:1,rim:'climb',walkable:true }]
  encounter.tokens[1].y = 1
  Object.assign(creature,{ hp:0, profileId:'skeleton' })
  for (const [i,profileId] of ['bandit','skeleton','ghost','wolf','wolf','skeleton'].entries()) {
    const id = i+3
    encounter.enemies.push({ ...creature, name: profileId+i, id, profileId,
      ...(i<4 ? { remains:'natural' as const } : { hp:3 }) })
    encounter.tokens.push({ id:id+5, name:profileId+i, enemyId:id, x:1+(i%4)*2, y:i<4?4:6, kind:'enemy',symbol:'skull',color:'red' })
  }
  const save = gmBackup(table)
  expect(readGmBackup(save)).toBeTruthy()
  await page.addInitScript(([key,value]) => { if (!localStorage.getItem(key)) localStorage.setItem(key,value) }, [gmStorageKey, save])
  await page.setViewportSize({width:1550,height:1010})
  await page.goto('/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player] = await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const map = player.locator('.gm-public-map')
  await map.waitFor()
  const stage = map.locator('canvas[data-battlefield=ready]')
  await expect(map.locator('[data-fallen]')).toHaveCount(4)
  await expect(map.locator('[data-token="3"]')).toHaveCount(0)
  const publicEnemy = map.locator('[data-token="2"]')
  await expect(publicEnemy).not.toHaveAttribute('data-fallen')
  await expectMapMiniature(publicEnemy)
  await page.locator('.gm-grid [data-token="2"]').click()
  const inspector = page.getByRole('region',{name:'Participante selecionado'})
  await inspector.getByRole('tab',{name:'Gerenciar'}).click()
  const confirm = inspector.getByRole('button',{name:'Confirmar morte'})
  await confirm.click()
  await expect(publicEnemy).toHaveAttribute('data-fallen','bones')
  await expect(publicEnemy.locator('.gm-public-health')).toHaveCount(0)
  await expect(publicEnemy).not.toHaveAttribute('data-facing', /.+/)
  await expect(page.locator('.gm-grid [data-fallen]')).toHaveCount(5)
  for (const [style, plate] of [['fire','ash'],['cold','ice'],['acid','acid'],['natural','bones']]) {
    await selectChoice(inspector.getByRole('combobox', { name: 'Restos' }), style)
    await expect(publicEnemy).toHaveAttribute('data-fallen', plate)
    await expectMapMiniature(publicEnemy)
  }
  await player.reload()
  await expect(map.locator('[data-fallen]')).toHaveCount(5,{timeout:20000})
  await map.screenshot({path:info.outputPath('remains.png')})
  await inspector.getByRole('button',{name:'Restaurar miniatura'}).click()
  await expect(publicEnemy).not.toHaveAttribute('data-fallen')
  await expectMapMiniature(publicEnemy)
  await page.locator('summary[aria-label="Visibilidade da apresentação"]').click()
  const picker = page.locator('.gm-impact-picker')
  await picker.locator('summary').click()
  await expect(picker).not.toContainText('Emboscador')
  await picker.getByRole('checkbox',{name:/wolf4/}).check()
  await picker.getByRole('checkbox',{name:/skeleton5/}).check()
  const send = picker.getByRole('button',{name:'Exibir efeito'})
  const tempo=Number(process.env.GM_TEMPO)||1
  if(process.env.GM_TEMPO)await player.evaluate(value => document.documentElement.style.setProperty('--gm-tempo',String(value)),tempo)
  const result = picker.getByLabel('Resultado')
  await player.evaluate(() => {
    const log: string[] = []
    document.addEventListener('battlefield-impact', event => {
      const { damageType, result, targets } = (event as CustomEvent).detail
      for (const id of targets) log.push([damageType, result, id].join('/'))
      document.body.dataset.events = log.join(' ')
    }, true)
  })
  const hits=['slash','blunt','pierce','fire','acid','shock','cold','poison','magic']
  const outcomes=['damage','miss','resist','weak','immune','absorb']
  for (const [index,type] of (process.env.GM_RECORD?[...hits,...outcomes.map(()=>'magic')]:hits).entries()) {
    const outcome = process.env.GM_RECORD ? (index<hits.length?'damage':outcomes[index-hits.length]) : outcomes[index%6]
    await picker.getByLabel('Tipo de dano').selectOption(type)
    await result.selectOption(outcome)
    await send.click()
    await expect(stage).toHaveAttribute('data-effects','true')
    if (process.env.COMBAT_REVIEW) await map.screenshot({path: info.outputPath(type+'.png')})
    if(process.env.GM_RECORD)await player.waitForTimeout(1040*tempo)
    await expect(player.locator('body')).toHaveAttribute('data-events', new RegExp(type+'/'+outcome+'/12 '+type+'/'+outcome+'/13'))
  }
  await expect(stage).not.toHaveAttribute('data-effects','true')
  await page.getByLabel('Efeitos de combate').uncheck()
  await expect(picker).toHaveCount(0)
  await player.reload()
  await expect(stage).toBeVisible()
  await expect(stage).not.toHaveAttribute('data-effects','true')
  await expect(map.locator('[data-fallen]')).toHaveCount(4)
  await page.reload()
  await expect(page.locator('.gm-grid [data-fallen]')).toHaveCount(4,{timeout:20000})
})

test('renders 96 remains under multiple lights and eight concurrent impacts at three zooms', async ({ context, page }, info) => {
  test.setTimeout(90000)
  await enableGmAccount(context)
  const { table, encounter, creature } = presentationFixture()
  delete encounter.underlay
  encounter.surface = 'planks'
  encounter.overlays = []
  encounter.columns = 19
  encounter.rows = 15
  encounter.lighting = { level:'atmospheric', ambient:'dim', profile:'dungeon',
    points:[4,9,14].map(x => ({x, y:6, light:{ id:'fixture',on:true,squares:6,color:x===9?'#63bbff':'#ffb043',appearance:'orb' }})) }
  encounter.enemies = []
  encounter.tokens = encounter.tokens.slice(0,1)
  const ids = ['wolf','skeleton','ghost','dragon-elder','owl','zombie','golem-iron','spider-giant',
    'elemental-fire','elemental-water','treant','green-slime','zombie-dragon','hydra','unicorn','tarrasque']
  for (let i=0;i<104;i++) {
    const id = i+2
    encounter.enemies.push({ ...creature, name:'Actor '+id, id, profileId:ids[i%ids.length], conditions:[],
      ...(i<96 ? { hp:0,remains:'natural' as const } : { hp:4 }) })
    encounter.tokens.push({ id,name:'',enemyId:id,x:i<96?i%16+1:(i-96)*2+1,y:i<96?Math.floor(i/16)*2+2:7,
      kind:'enemy',symbol:'skull',color:'red',publication:{ visible:true,showName:i>=96 } })
  }
  const value = gmBackup(table)
  expect(readGmBackup(value)).toBeTruthy()
  await page.addInitScript(([k,v])=> localStorage.setItem(k,v),[gmStorageKey,value])
  await page.setViewportSize({width:1550,height:1010})
  await page.goto('/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player] = await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const map = player.locator('.gm-public-map')
  await expect(map.locator('[data-fallen]')).toHaveCount(96,{timeout:15000})
  const stage = map.locator('canvas[data-battlefield=ready]')
  await expect.poll(async () => (await stage.getAttribute('data-actor-ids'))?.split(',').length).toBe(105)
  await expectMapMiniature(map.locator('[data-token="98"]'))
  await page.locator('summary[aria-label="Visibilidade da apresentação"]').click()
  const picker = page.locator('.gm-impact-picker')
  await picker.locator('summary').click()
  const targets = picker.getByRole('checkbox')
  await expect(targets).toHaveCount(8)
  for(const checkbox of await targets.all()) await checkbox.check()
  const send = picker.getByRole('button',{name:'Exibir efeito'})
  const samples = []
  for (const zoom of [0,1,2]) {
    if (zoom) await player.getByRole('button',{name:'Aumentar zoom',exact:true}).click()
    if (process.env.COMBAT_REVIEW) await map.screenshot({path:info.outputPath('crowd-'+zoom+'.png')})
    for (let i=0;i<8;i++) {
      // Measure the first rendered effects frame for this specific public event.
      await map.evaluate(board => {
        delete document.body.dataset.paint
        board.addEventListener('battlefield-impact', event => {
          const { targets } = (event as CustomEvent).detail
          if (targets.length !== 8 || new Set(targets).size !== 8 || targets.some((id:number) => id < 98 || id > 105)) return
          const canvas = board.querySelector('canvas[data-battlefield=ready]')!
          const observer = new MutationObserver(() => {
            if (!canvas.hasAttribute('data-effects')) return
            observer.disconnect()
            document.body.dataset.paint = String(performance.timeOrigin + performance.now())
          })
          observer.observe(canvas, { attributes:true, attributeFilter:['data-draws'] })
        }, { once:true })
      })
      const start = await send.evaluate(button => {
        const time = performance.timeOrigin + performance.now()
        button.click()
        return time
      })
      await player.waitForFunction(() => document.body.dataset.paint,undefined,{timeout:3000})
      samples.push(await player.evaluate(() => Number(document.body.dataset.paint)) - start)
    }
    await expect(stage).not.toHaveAttribute('data-effects','true')
  }
  samples.sort((a,b) => a-b)
  console.log('Eight public targets, 24 samples (ms)', { median:samples[11],p95:samples[22],max:samples[23] })
  await player.emulateMedia({reducedMotion:'reduce'})
  await send.click()
  await expect(stage).not.toHaveAttribute('data-effects','true')
})
