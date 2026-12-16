import { test, expect } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { catalog } from '@vagabond/domain/appearance'
import { initialDecisions, type Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { readGmBackup, gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '@vagabond/domain/gm-table'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'

for (const ancestry of process.env.VAGABOND_ASSEMBLY?.split(',') ?? []) {
  test('equipment and GM light controls on both bases for ' + ancestry, async ({ page, context }, info) => {
    await enableGmAccount(context)
    await page.setViewportSize({ width: 1680, height: 1260 })
    const table = initialGmTable()
    const board = table.sessions[0].encounters[0]
    table.heroes = []
    Object.assign(board, {
      columns: 12, rows: 11, heroIds: [], tokens: [], enemies: [], surface: 'stone',
      lighting: {profile:'cavern',level:'atmospheric',ambient:'dark'},
    })
    const rest = !!process.env.VAGABOND_REST
    const equipment = ['greatsword','greataxe','maul','spear','staff','longbow','crossbow','greatshield','greatclub','longsword']
    let draft: Decisions = initialDecisions
    for (const [g,gender] of (['masculine','feminine'] as const).entries()) {
      const base = {ancestry,gender}
      const { options:o, defaults } = catalog(base)
      for (let j=0; j<10; j++) {
        const on = j % 2 !== 0
        const hand = j < 4 ? 'right' : 'left'
        const item = j % 4 < 2 ? 'torch-basic' : 'hooded-lantern'
        const choice = Math.floor(j/2)
        const appearance = {
          ...defaults, hair:o.hair[choice % o.hair.length],
          outfit: choice === 0 ? defaults.outfit : o.outfit[[0,4,5,6,8][choice]],
          detail:o.detail[choice%o.detail.length],
          ...(choice===4 && {secondaryColor:'copper' as const}),
          ...(ancestry==='harpy' && {wingColor:'ice' as const}),
        }
        // The narrowest supporting sleeve was on a Hobbit in a vest.
        const checkSleeve = ancestry === 'halfling' && choice === 0
        if (checkSleeve) appearance.outfit = g ? 'apron' : 'vest'
        const other = checkSleeve ? 'spear' : 'longsword'
        const state: Decisions = {
          ...initialDecisions, ...base, appearance, heroClass:'hunter',
          purchases: [item,other].map(id=>({id,quantity:1})),
          weapons: choice === 0 && !checkSleeve ? [] : [{item:other,copy:1,hand:hand==='left'?'right':'left',grip:'1h'}],
          heldLights:{[hand]:item},
        }
        if (rest) {
          const large = equipment[j]
          state.purchases = [{id:large,quantity:1}]
          state.weapons = [{item:large,copy:1,hand:'right',grip:j===9?'1h':'2h'}]
          delete state.heldLights
        }
        if (!j && !g) draft = state
        const sheet = deriveCharacter(state)
        if (rest) {
          expect(sheet.sprite.both, equipment[j]).toBe(j!==9)
          expect(sheet.sprite.left).toBeUndefined()
          expect(sheet.sprite.right).toBe(['sword','axe','hammer','spear','staff','bow','crossbow','shield','club','sword'][j])
        } else {
          expect(sheet.sprite[hand]).toBe(item === 'torch-basic' ? 'torch' : 'lantern')
          if (checkSleeve) expect(sheet.sprite.left).toBe('spear')
        }
        const id = table.heroes.length + 1
        table.heroes.push({
          id, name:'Review '+id, ancestry, heroClass:'hunter',notes:'',archived:false,
          hp:8,maxHp:8,armor:1,level:1,speed:12,saves:{fortitude:12,reflex:12,will:12},
          conditions:[],...gmHeroAppearance(),color:'blue',combat:gmHeroCombat(sheet),
        })
        board.heroIds.push(id)
        for (const [side,facing] of (['west','east'] as const).entries()) {
          if (side) {
            table.heroes.push({...table.heroes[id-1], id:id+1})
            board.heroIds.push(id+1)
          }
          board.tokens.push({
            id:board.tokens.length+1,heroId:id+side,x:1+j,y:2+side*2+g*4,name:'',facing,
            kind:'hero',color:'blue',symbol:'initials',lights:rest?[]:[{id:item,slot:hand,on}],
          })
        }
      }
    }
    expect(readGmBackup(gmBackup(table))?.heroes.length).toBe(40)
    await context.addInitScript(({key, value, draft})=>{
      localStorage.setItem(key,value)
      localStorage.setItem('vagabond-character-draft',JSON.stringify({version:2,choices:draft}))
      localStorage.setItem('vagabond-gm-map-labels',JSON.stringify({health:false,conditions:false,names:false}))
      localStorage.setItem('vagabond-gm-presentation-settings',JSON.stringify({names:false,heroHealth:false,healthBars:false}))
    },{key:gmStorageKey,value:gmBackup(table),draft})
    for (const version of ['before','after']) {
      const base = version === 'before' ? process.env.ART_PREVIEW_URL : ''
      if (!base && version === 'before') continue
      const path = (file:string) => info.outputPath(ancestry,version+'-'+file+'.png')
      await page.goto(base+'/#ficha')
      await page.getByRole('button',{name:/^(Adicionar|Editar) retrato$/}).click({timeout:26000})
      await page.getByRole('button',{name:'Editar miniatura'}).click()
      const portrait = page.locator('.look-preview canvas')
      const saved = await portrait.evaluate((c:HTMLCanvasElement)=>c.toDataURL())
      await portrait.screenshot({path:path('portrait')})
      await page.keyboard.press('Escape')
      await page.evaluate(([k,v])=> localStorage.setItem(k,v),[gmStorageKey,gmBackup(table)])
      await page.goto(base+'/#gm')
      const tokens = page.locator('.gm-grid [data-token] canvas.pixel-sprite')
      await expect(tokens).toHaveCount(40,{timeout:13000})
      await page.getByRole('button',{name:'Restaurar zoom',exact:true}).first().evaluate((el:HTMLElement)=>el.click())
      const opening = context.waitForEvent('page')
      await page.getByRole('button',{name:'Exibir aos jogadores',exact:true}).click()
      const audience = await opening
      await audience.setViewportSize({width:1550,height:1150})
      await page.getByRole('button',{name:'Diorama',exact:true}).click()
      const grid = audience.locator('.gm-grid[data-diorama]')
      await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(40)
      const raster = (list:Element[]) => Object.fromEntries(list.map(n=>[n.closest('[data-token]')?.getAttribute('data-token'),(n as HTMLCanvasElement).toDataURL()]))
      const actual = await tokens.evaluateAll(raster)
      expect(actual[1]===saved).toBe(true)
      if (version === 'after') {
        for(let i=1;i<=40;i+=4) expect(actual[i]!==actual[i+2]).toBe(true)
        await expect(grid.locator('[data-hand-x]')).toHaveCount(rest ? 0 : 20)
        await expect.poll(async()=> {
          const publicPixels=await grid.locator('canvas.pixel-sprite').evaluateAll(raster)
          return Object.keys(actual).every(id=>publicPixels[id]===actual[id])
        }).toBe(true)
      }
      await grid.screenshot({path:path('cavern')})
      await audience.close()
    }
  })
}
