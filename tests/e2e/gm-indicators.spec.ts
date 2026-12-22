import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey, readGmBackup, type GmCondition, type GmEncounter } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { battleFixture } from '../fixtures/gm-battle'

test.use({hasTouch:true})

const states: GmCondition[] = ['frightened','dazed','prone','blinded','confused','restrained','burning','berserk',
  'charmed','sickened','incapacitated','unconscious','invisible','paralyzed','suffocating','vulnerable']
function fixture(surface: GmEncounter['surface'], ambient: 'dim'|'dark'|'lit') {
  const { table, encounter: b, hero } = battleFixture()
  const [actor] = b.tokens
  const [enemy] = b.enemies
  b.tokens = []
  b.enemies = []
  b.heroIds = []
  table.heroes = []
  b.columns = 17
  b.rows = 22
  b.surface = surface
  b.lighting = { profile:'dungeon', level:'atmospheric', ambient }
  b.gridStyle = { ...b.gridStyle!, visible:false }
  const groups: GmCondition[][] = [...states.map(s => [s]), ['frightened','prone'], ['charmed','burning','dazed'],
    ['confused','unconscious','vulnerable','suffocating','blinded'], ['berserk'], ['berserk'], ['berserk']]
  groups.forEach((conditions,i) => {
    const id = i+1, x = 1+i%6*3, y = 2+Math.floor(i/6)*4
    const ancestry = i === 19 ? 'orc' : i === 20 ? 'elf' : 'human'
    const witch = i < 3
    table.heroes.push({...hero, id, conditions, cloudHeroId:undefined, name:'Hero '+id, combat:{...hero.combat!,
      classId:witch?'witch':i===7?'wizard':'barbarian', hexTarget:witch?'Monster '+id:undefined,
      sprite:{ancestry,gender:i===20?'feminine':'masculine',right:'sword',left:'shield'}}})
    b.heroIds.push(id)
    b.tokens.push({...actor, id, x, y, heroId:id, publication:{visible:true,showConditions:true}})
  })
  for (const [i,profileId] of ['imp','goblin','troll','wolf','goblin'].entries()) {
    const id=i+1, name='Monster '+id
    const conditions:GmCondition[] = i===3 ? ['invisible','prone'] : ['charmed']
    b.enemies.push({...enemy,id,profileId,name,goblinRole:undefined,conditions})
    b.tokens.push({ id:50+id, enemyId:id, name, x:1+i*3, y:18, width:i===2?2:1, height:i===2?2:1, kind:'enemy',
      symbol:'skull',color:'red',publication:{visible:i!==4,showConditions:true,showHealth:true} })
  }
  return table
}
test('native condition icons stay clear of the miniature in both views', async ({page,context}) => {
  const table = fixture('wood','lit')
  table.sessions[0].encounters[0].enemies[0].conditions = ['sickened','suffocating']
  await page.setViewportSize({width:1550,height:1250})
  await page.addInitScript(([key,data]) => {
    localStorage.setItem(key,data)
    localStorage.setItem('vagabond-gm-map-labels',JSON.stringify({health:true,conditions:true}))
  },[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=3d')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player] = await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  await player.setViewportSize({width:390,height:844})
  for (const view of [page,player]) {
    const grid = view.locator('.gm-grid').first()
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const icons = grid.locator('[data-token="51"] .gm-map-conditions')
    await expect(icons.locator('svg')).toHaveCount(2)
    await expect.poll(() => icons.evaluate(async row => {
      const modulePath = '/src/battlefield/scene.ts'
      const {actorBounds} = await import(modulePath)
      const board = row.closest<HTMLElement>('.gm-grid')!
      const actor = actorBounds.get(board)?.get(51)
      if (!actor) return false
      const ink = actor.ink ?? actor
      const cell = parseFloat(board.style.getPropertyValue('--gm-cell'))
      const origin = board.getBoundingClientRect().left + board.clientLeft
      const rect = row.getBoundingClientRect()
      return rect.left >= origin + (ink.x + ink.width)*cell || rect.right <= origin + ink.x*cell
    })).toBe(true)
    await icons.tap()
    await expect(view.getByRole('tooltip').locator('strong')).toHaveCount(2)
  }
})

for (const [surface,ambient] of [['grass','lit'],['wood','lit'],['snow','lit'],['stone','lit'],['stone','dim'],['stone','dark']] as const) {
  test('battlefield indicators on '+surface+' in '+ambient, async ({page,context},info)=>{
    const data = gmBackup(fixture(surface,ambient))
    expect(readGmBackup(data)).toBeTruthy()
    await page.setViewportSize({width:1550,height:1250})
    await page.addInitScript(([k,v])=>{
      localStorage.setItem(k,v)
      localStorage.setItem('vagabond-gm-map-labels',JSON.stringify({health:true,conditions:true}))
    },[gmStorageKey,data])
    await page.goto('/mesa-local/gm?battlefield=legacy')
    await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
    const grid=page.locator('.gm-grid').first()
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(27)
    await expect(grid.locator('.gm-rage')).toHaveCount(3)
    await expect(grid.locator('[data-token="8"] .gm-rage')).toHaveCount(0)
    await expect(grid.locator('[data-token="8"] [data-condition=berserk]')).toBeVisible()
    await expect(grid.locator('[data-token="20"] [data-condition=berserk]')).toHaveCount(0)
    await expect(grid.locator('.gm-hex')).toHaveCount(3)
    await expect(grid.locator('[data-token="54"] .gm-indicators')).toHaveCount(0)
    await expect(grid.locator('[data-token="19"] .gm-map-conditions')).toHaveText('+2')
    const icons = await grid.locator('.gm-map-conditions svg').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-condition')))
    for (const id of states) expect(icons).toContain(id)
    const capture = await grid.screenshot({path:info.outputPath(surface+'-'+ambient+'.png'),animations:'disabled'})
    if (surface === 'grass') {
      // Pair the real battlefield at native zoom with a magnified key to its sixteen states.
      await grid.evaluate(async (el,{src,legend})=>{
        const sheet=document.createElement('section')
        sheet.id='comparison'
        Object.assign(sheet.style,{width:'760px',padding:'24px',background:'#151b27',color:'#f9eddb',font:'600 16px system-ui'})
        const title=document.createElement('div')
        title.textContent='Estados na mesa'
        title.style.font='600 28px Grenze,serif'
        sheet.append(title)
        const list=document.createElement('div')
        Object.assign(list.style,{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'10px',margin:'16px auto 24px'})
        for (const [id,label] of legend) {
          const item=document.createElement('div')
          Object.assign(item.style,{display:'flex',gap:'8px',alignItems:'center'})
          const icon=el.querySelector('svg[data-condition="'+id+'"]')!.cloneNode(true) as SVGElement
          icon.style.width=icon.style.height='36px'
          item.append(icon,label)
          list.append(item)
        }
        const img=new Image()
        img.src=src
        img.style.cssText='display:block;margin:auto'
        await img.decode()
        sheet.append(list,img)
        document.body.append(sheet)
      },{src:'data:image/png;base64,'+capture.toString('base64'),legend:states.map(s=>[s,statusRules[s].pt.name])})
      await page.locator('#comparison').screenshot({path:info.outputPath('comparison.png')})
      await page.locator('#comparison').evaluate(el=>el.remove())
    }
    if (surface === 'stone' && ambient === 'dark') {
      const masks = await grid.locator('.gm-rage').evaluateAll(nodes=>nodes.map(el=>{
        const c = el as HTMLCanvasElement, css=getComputedStyle(c)
        const pixels=c.getContext('2d')!.getImageData(0,0,c.width,c.height).data
        const red=[]
        for (let i=0;i<pixels.length;i+=4) if (pixels[i]===255 && pixels[i+3]===255) red.push([i/4%c.width,Math.floor(i/4/c.width)])
        return {count:red.length, shade:css.filter, aligned:c.getBoundingClientRect().width === c.previousElementSibling?.getBoundingClientRect().width}
      }))
      for (const mask of masks) {
        expect(mask.count).toBeGreaterThan(0)
        expect(mask.aligned).toBe(true)
        expect(mask.shade).not.toContain('brightness(0.')
      }
    }
    const many = grid.locator('[data-token="19"] .gm-map-conditions')
    await many.hover()
    const tip = page.getByRole('tooltip')
    await expect(tip).toContainText(statusRules.blinded.pt.text)
    await page.keyboard.press('Escape')
    await expect(tip).toHaveCount(0)
    if (surface === 'stone' && ambient === 'dark') {
      const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
      const map=player.locator('.gm-public-map')
      await expect(map.locator('.gm-hex')).toHaveCount(3)
      await expect(map.locator('.gm-rage')).toHaveCount(3)
      await expect(map.locator('[data-token="13"] .gm-indicators,[data-token="54"] .gm-indicators,[data-token="55"]')).toHaveCount(0)
      await map.screenshot({path:info.outputPath('player.png'),animations:'disabled'})
      await player.setViewportSize({width:390,height:844})
      const iconsTouch=map.locator('[data-token="19"] .gm-map-conditions')
      await iconsTouch.tap({timeout:4000})
      await expect(player.getByRole('tooltip')).toContainText(statusRules.blinded.pt.text)
      await expect(player.getByRole('tooltip').locator('strong')).toHaveCount(5)
      await player.screenshot({path:info.outputPath('tap.png')})
    }
  })
}
