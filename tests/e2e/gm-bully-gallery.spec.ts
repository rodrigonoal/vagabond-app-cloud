import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { board, bullyTable } from '../fixtures/gm-bully'
import { changeGrapple } from '@vagabond/domain/gm-grapple'

const pairs = [
  ['human', 'goblin'], ['orc', 'human'], ['dwarf', 'goblin'], ['human', 'human'],
  ['draken', 'skeleton'], ['orc', 'green-slime'], ['human','wolf'], ['orc','knight'],
  ['human','snake-cobra'], ['dwarf','harpy'], ['halfling','imp'], ['fiend','bat'],
] as const

for (const pose of ['club', 'front', 'standing', 'hand']) test('static '+pose+' silhouettes at gameplay zoom, both facings', async ({page},info) => {
  if (pose === 'front') {
    test.skip(process.env.VAGABOND_TEST_PREVIEW === '1', 'Alternate grip study uses the Vite source module')
    await page.route(/gm-attachments\.ts(\?|$)/, async route => {
      const response = await route.fetch()
      await route.fulfill({ response, body: (await response.text()).replace(/const defaultCarry = ["']club["']/, 'const defaultCarry = "front"') })
    })
  }
  const standing = pose === 'standing' || pose === 'hand'
  if (pose === 'standing') {
    test.skip(process.env.VAGABOND_TEST_PREVIEW === '1', 'Uses the Vite source module for a grip comparison')
    await page.route(/gm-attachments\.ts(\?|$)/, async route => {
      const response = await route.fetch()
      await route.fulfill({ response, body: (await response.text()).replace('const standingGrip = true', 'const standingGrip = false') })
    })
  }
  let table = bullyTable()
  const b = board(table)
  const [hero] = table.heroes, [enemy] = b.enemies
  const [carrier, held] = b.tokens
  b.tokens = []
  b.enemies = []
  b.heroIds = []
  table.heroes = []
  b.columns = 18
  b.rows = 17
  b.gridStyle = { ...b.gridStyle!, visible:false }
  for (let i=0; i<24; i++) {
    const [ancestry, profileId] = pairs[i%12]
    const id = i+1, x = i%6*3+1, y = Math.floor(i/6)*4+2
    table.heroes.push({...hero, id, cloudHeroId:undefined, name:ancestry, combat:{...hero.combat!,size:ancestry==='halfling'?0:1,
      sprite:{...hero.combat!.sprite!, ancestry, armor: i%2 ? 'heavy':'medium',right:'axe',both:true,left:undefined}}})
    b.heroIds.push(id)
    b.tokens.push({...carrier, id:2*id, heroId:id, x,y, facing:i>=12?'east':'west'})
    if (profileId === 'human') {
      const other = 100+id
      b.heroIds.push(other)
      table.heroes.push({...hero, id:other, cloudHeroId:undefined, name:'Prisoner', combat:{...hero.combat!, perks:[],sprite:{...hero.combat!.sprite!, ancestry:'human',gender:'feminine',armor:'heavy',left:undefined,both:true,right:'spear'}}})
      b.tokens.push({...carrier,id:2*id+1,heroId:other,x:x+(standing && i<12 ? -1 : 1),y})
      continue
    }
    b.enemies.push({...enemy,id,profileId, goblinRole:undefined, name:profileId})
    b.tokens.push({...held,id:2*id+1,enemyId:id,x:x+(standing && i<12 ? -1 : 1),y,name:profileId})
  }
  for(const id of b.heroIds.filter(id=>id<100)) for(const mode of ['grapple','wield'] as const)
    if (!standing || mode === 'grapple') table=changeGrapple(table,1,1,{mode,by:2*id,target:2*id+1})
  await page.setViewportSize({width:1550,height:1100})
  await page.addInitScript(([k, v]) => localStorage.setItem(k,v), [gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click({timeout:15000})
  const grid=page.locator('.gm-grid').first()
  if (standing) {
    await expect(grid.locator('[data-grappled-by][style*="transform: translate"]')).toHaveCount(24)
    await page.addStyleTag({content:'.gm-grid .gm-marker-caption, .gm-grid .gm-map-conditions {visibility:hidden!important}'})
    await expect(grid.locator('[data-grappling]')).toHaveCount(pose === 'hand' ? 24 : 0)
    await grid.evaluate(async el=>Promise.all(el.getAnimations({subtree:true}).filter(a=>a.id==='gm-grapple').map(a=>a.finished)))
    await grid.screenshot({path:info.outputPath(pose + '.png')})
    if (pose === 'standing') {
      await page.addStyleTag({content:'.gm-marker canvas.pixel-sprite {transform-origin:center bottom; rotate:-5deg} .gm-marker canvas.pixel-sprite[data-mirrored=true] {rotate:5deg}'})
      await grid.screenshot({path:info.outputPath('lean.png')})
    }
    return
  }
  await expect(grid.locator('[data-held-by][style*="--hold-left"]')).toHaveCount(24)
  await expect(grid.locator('[data-carry='+pose+'] canvas[data-mirrored=true]')).toHaveCount(12)
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(48)
  await page.addStyleTag({content:'.gm-grid .gm-marker-caption, .gm-grid .gm-map-conditions {visibility:hidden!important}'})
  await expect(grid.locator('.gm-carry-grip')).toHaveCount(24)
  await expect(grid.locator('canvas[data-prone]')).toHaveCount(0)
  await expect(grid.locator('[data-remains]')).toHaveCount(0)
  await grid.screenshot({path:info.outputPath(pose + '-default.png')})
  for (const percent of pose === 'club' ? [100, 80, 70, 60] : [70]) {
    const scale = await page.addStyleTag({ content: '.gm-grid .gm-marker[data-held-by] {--carry-scale:' + percent/100 + '}' })
    await grid.screenshot({path:info.outputPath(pose + percent + '.png')})
    await scale.evaluate(el => el.remove())
  }
})
