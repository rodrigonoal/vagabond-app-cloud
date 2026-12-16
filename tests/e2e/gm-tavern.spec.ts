import { expect, test } from '@playwright/test'
import { randomAppearance } from '../../packages/domain/src/appearance'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { generateGmTacticalDraft } from '../../packages/domain/src/gm-tactical-draft'
import { gmAreaCoverage } from '../../packages/domain/src/gm-area-geometry'
import { enableGmAccount } from './account-navigation'
import { selectChoice } from './selection'
import { savedGmTable } from './gm-workspace-navigation'

function party() {
  const heroes = gmRepresentativeHeroes()
  heroes.forEach((hero,i) => {
    hero.name = ['Bran','Fia','Nim'][i]
    const sprite = hero.combat!.sprite!
    if (i === 1) {
      hero.ancestry = 'Human'
      sprite.ancestry = 'human'
      sprite.gender = 'feminine'
    }
    sprite.appearance = randomAppearance(sprite,84+i)
  })
  return heroes
}

test.beforeEach(({context}) => enableGmAccount(context))
test('review five furnished taverns', async ({page},info) => {
  test.setTimeout(120000)
  const table = initialGmTable()
  table.heroes = party()
  await page.setViewportSize({width:1720,height:1180})
  for (const seed of [7,19,32,49,81]) {
    const draft = generateGmTacticalDraft({ seed, heroes:table.heroes, size:'medium', distance:'standard', mode:'full',
      layout:{environment:'tavern'}, manual:['bandit','archer','thug'].map(profileId=>({ profileId, copies:1 })) },gmAreaCoverage)
    expect(draft.status).toBe('ready')
    table.sessions[0].encounters[0] = { ...draft.board!, name:'Taverna '+seed }
    if (seed === 7) await page.goto('/')
    await page.evaluate(({key,value})=> localStorage.setItem(key,value),{key:gmStorageKey,value:gmBackup(table)})
    await page.goto('/#gm')
    await page.reload()
    const grid = page.locator('.gm-grid')
    await expect(grid).toBeVisible({ timeout: 15_000 })
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(6)
    await page.getByRole('button',{name:'Diorama',exact:true}).click()
    await page.getByRole('button',{name:'Ajustar e centralizar mapa'}).click()
    await expect(grid.locator('[data-section=rear]').first()).toBeVisible()
    await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
    const saved = await savedGmTable(page)
    expect(saved!.sessions[0].encounters[0].name).toBe('Taverna '+seed)
    await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('seed-'+seed+'.png')})
  }
})

test('publish a furnished draft through the tactical generator', async ({page}) => {
  const table = initialGmTable()
  table.heroes = party()
  await page.addInitScript(({key,value})=> localStorage.setItem(key,value),{key:gmStorageKey,value:gmBackup(table)})
  await page.setViewportSize({width:1440,height:1000})
  await page.goto('/#gm')
  await page.getByLabel('Encontros',{exact:true}).click()
  await page.getByRole('button',{name:'Gerar encontro tático'}).click()
  const dialog = page.getByRole('dialog')
  await selectChoice(dialog.getByLabel('Ambiente',{exact:true}),'tavern')
  await dialog.getByText('Semente e reprodução',{exact:true}).click()
  await dialog.getByLabel('Semente',{exact:true}).fill('19')
  await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
  await dialog.getByRole('button',{name:'Gerar prévia'}).click()
  await expect(dialog.locator('[data-prop=fireplace]')).toBeVisible({timeout:15000})
  await dialog.getByRole('button',{name:'Criar novo encontro'}).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button',{name:'Diorama',exact:true}).click()
  await expect(page.locator('.gm-grid')).toHaveAttribute('data-surface','wood')
  await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[1]?.surface).toBe('wood')
})
