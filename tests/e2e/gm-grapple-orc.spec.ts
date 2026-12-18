import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { changeGrapple } from '@vagabond/domain/gm-grapple'
import { board, bullyTable } from '../fixtures/gm-bully'

test('Orc holding Goblin against the chest in both directions', async ({page},info) => {
  const table = bullyTable(), b = board(table)
  const [hero] = table.heroes, [enemy] = b.enemies
  const [orc, goblin] = b.tokens
  b.tokens = []
  b.enemies = []
  b.heroIds = []
  b.columns = 9
  b.rows = 8
  b.gridStyle = { ...b.gridStyle!, visible:false }
  table.heroes = []
  let state = table
  for (let i=0; i<6; i++) {
    const id=i+1, x=1+i%3*3, y=i<3?2:5
    b.heroIds.push(id)
    table.heroes.push({...hero,id,cloudHeroId:undefined,name:'Orc',combat:{...hero.combat!,
      sprite:{...hero.combat!.sprite!,ancestry:'orc',armor:'heavy',right:'axe',both:true,left:undefined}}})
    b.enemies.push({...enemy,id,profileId:'goblin',name:'Goblin',goblinRole:undefined})
    b.tokens.push({...orc,id:2*id,heroId:id,x,y,facing:i>=3?'east':'west'},
      {...goblin,id:2*id+1,enemyId:id,x:x+(i<3?-1:1),y,name:'Goblin'})
  }
  for(const id of b.heroIds) state = changeGrapple(state,1,1,{mode:'grapple',by:2*id,target:2*id+1})
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k, v]) => localStorage.setItem(k,v), [gmStorageKey,gmBackup(state)])
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded',()=>{
    const style = document.createElement('style')
    style.textContent = [2,4,6,8,10,12].map((id,i)=>'.gm-marker[data-token="'+id+'"]{--torso-overlap:'+ [.5,.65,.8][i%3]+'}').join('')
    document.head.append(style)
  }))
  await page.goto('/mesa-local/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const grid = page.locator('.gm-grid').first()
  await page.addStyleTag({content:'.gm-grid .gm-marker-caption, .gm-grid .gm-map-conditions {visibility:hidden!important}'})
  await expect(grid.locator('[data-grappled-by] canvas.pixel-sprite[data-profile=goblin]')).toHaveCount(6)
  await expect(grid.locator('[data-grappled-by][style*="transform: translate"]')).toHaveCount(6)
  await grid.evaluate(async el=>Promise.all(el.getAnimations({subtree:true}).filter(a=>a.id==='gm-grapple').map(a=>a.finished)))
  await expect(grid.locator('[data-grappling] canvas.pixel-sprite:visible')).toHaveCount(6)
  await expect(grid.locator('.gm-grapple-arm')).toHaveCount(0)
  await grid.screenshot({path:info.outputPath('orc.png')})
  const width = await grid.locator('[data-token="3"] .pixel-sprite').evaluate(el=>getComputedStyle(el).width)
  for(const id of b.heroIds) state = changeGrapple(state,1,1,{mode:'wield',by:2*id,target:2*id+1})
  await page.addInitScript(([k, v]) => localStorage.setItem(k,v), [gmStorageKey,gmBackup(state)])
  await page.reload()
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  await expect(grid.locator('[data-held-by][style*="--hold-angle"]')).toHaveCount(6)
  await expect(grid.locator('.gm-carry-grip')).toHaveCount(0)
  await expect(grid.locator('[data-token="3"] .pixel-sprite')).toHaveCSS('width',width)
  await expect(grid.locator('[data-token="3"]')).toHaveCSS('--anatomy-scale','0.9')
  await page.addStyleTag({content:'.gm-grid .gm-marker-caption, .gm-grid .gm-map-conditions {visibility:hidden!important}'})
  await grid.screenshot({path:info.outputPath('shield.png')})
})
