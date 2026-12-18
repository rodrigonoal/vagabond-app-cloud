import { test, expect, type Locator } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { battleFixture } from '../fixtures/gm-battle'

test('Small creatures share the cell size but not the painted scale of Medium actors', async ({page,context}, info) => {
  const { table, hero, encounter } = battleFixture()
  hero.combat!.sprite = { ancestry: 'human' }
  encounter.columns = 9
  encounter.rows = 7
  encounter.tokens = [{...encounter.tokens[0], x: 4, y: 3, publication:{visible:true}}]
  encounter.enemies = ['frog-toad','frog-toad-giant'].map((profileId,i) => {
    const id = i+1, name = i ? 'Sapo gigante' : 'Sapo'
    encounter.tokens.push({ id:id+1, enemyId:id, name, x:i ? 6 : 2, y:3, kind:'enemy', color:'red', symbol:'skull', publication:{visible:true} })
    return {...encounter.enemies[0], id, name, profileId, goblinRole:undefined}
  })
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const check = async (grid:Locator, name:string) => {
    await expect(grid.locator('canvas[data-profile="frog-toad"]')).toHaveAttribute('data-art',/frog/)
    await expect(grid.locator('canvas[data-profile="frog-toad-giant"]')).toHaveAttribute('data-art',/frog/)
    const widths = await grid.evaluate(el=>[1,2,3].map(id=>{
      const button = el.querySelector('[data-token="'+id+'"]')!
      return { cell:button.getBoundingClientRect().width, art:button.querySelector('canvas.pixel-sprite')!.getBoundingClientRect().width }
    }))
    const [hero, small, giant] = widths
    expect(small.cell).toBeCloseTo(giant.cell, 1)
    expect(small.art).toBeGreaterThan(0)
    expect(small.art).toBeLessThan(giant.art*.65)
    expect(small.art).toBeLessThan(hero.art*.65)
    await grid.screenshot({path:info.outputPath(name+'.png'),animations:'disabled'})
  }
  const gm = page.locator('.gm-grid').first()
  for (const mode of ['Tática','Diorama']) {
    await page.getByRole('button',{name:mode,exact:true}).first().click()
    await check(gm,mode)
  }
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  await check(player.locator('.gm-public-map'),'public')
})
