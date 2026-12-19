import { expect, test } from '@playwright/test'
import { randomAppearance } from '../../packages/domain/src/appearance'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { generateGmTacticalDraft } from '../../packages/domain/src/gm-tactical-draft'
import { gmAreaCoverage } from '../../packages/domain/src/gm-area-geometry'
import { enableGmAccount } from './account-navigation'
import { selectChoice } from './selection'
import { savedGmTable } from './gm-workspace-navigation'
import { stage } from './gm-native'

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
    const actors=draft.board!.tokens.filter(token=>token.kind==='hero'||token.kind==='enemy').map(token=>token.id).sort((left,right)=>left-right)
    expect(actors).toHaveLength(6)
    await expect(stage(page)).toHaveAttribute('data-actor-ids',actors.join(','))
    await page.getByRole('button',{name:'Diorama',exact:true}).click()
    await page.getByRole('button',{name:'Ajustar e centralizar mapa'}).click()
    await expect(stage(page)).toHaveAttribute('data-board','diorama')
    await expect.poll(()=>stage(page).evaluate(canvas=>Reflect.get(canvas,'battlefieldOptics').rearPanels)).toBeGreaterThan(0)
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
  await page.getByRole('button',{name:'Gerar encontro tático'}).click()
  const dialog = page.getByRole('dialog')
  await selectChoice(dialog.getByLabel('Ambiente',{exact:true}),'tavern')
  await dialog.getByText('Semente e reprodução',{exact:true}).click()
  await dialog.getByLabel('Semente',{exact:true}).fill('19')
  await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
  await dialog.getByRole('button',{name:'Gerar prévia'}).click()
  await expect(dialog.locator('[data-prop=fireplace]')).toBeVisible({timeout:15000})
  const positions=()=>dialog.locator('.gm-grid [data-prop=table]').evaluateAll(tables=>
    tables.map(table=>[table.getAttribute('data-token'),table.getAttribute('style')]))
  const before=await positions()
  expect(before.length).toBeGreaterThan(0)
  await dialog.getByRole('button',{name:'Reorganizar mesas'}).click()
  await expect(dialog.getByRole('button',{name:'Desfazer mudança'})).toBeVisible()
  expect(await positions()).not.toEqual(before)
  await dialog.getByRole('button',{name:'Desfazer mudança'}).click()
  await expect.poll(positions).toEqual(before)
  await dialog.getByRole('button',{name:'Criar novo encontro'}).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button',{name:'Diorama',exact:true}).click()
  await expect(page.locator('.gm-grid')).toHaveAttribute('data-surface','wood')
  await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[1]?.surface).toBe('wood')
  const saved=(await savedGmTable(page)).sessions[0].encounters[1]
  expect(saved.atmosphere?.climate).toBe('tavern')
  expect(saved.atmosphere?.intensity).toBeLessThan(32)
})
