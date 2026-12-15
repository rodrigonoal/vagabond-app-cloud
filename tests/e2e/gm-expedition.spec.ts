import { recipeIds, environmentRecipes } from '../../packages/domain/src/gm-environment-recipes'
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

for (const environment of recipeIds) {
  const recipe = environmentRecipes[environment]
  test(`play and edit ${environment}`, async ({page},info) => {
    test.setTimeout(180000)
    const table = initialGmTable()
    table.heroes = party()
    await page.setViewportSize({width:1720,height:1180})
    for (const seed of [7,19,49,81,106,recipe.benchmark]) {
      const draft = generateGmTacticalDraft({ seed, heroes:table.heroes, size:'medium', distance:'standard', mode:'full',
        layout:{environment}, manual:['bandit','archer',seed===106?'dragon-young':'thug'].map(profileId=>({ profileId, copies:1 })) },gmAreaCoverage)
      expect(draft.status,environment+' '+seed).toBe('ready')
      table.sessions[0].encounters[0] = { ...draft.board!, name:environment+' '+seed }
      if (seed === 7) await page.goto('/')
      await page.evaluate(({key,value})=> localStorage.setItem(key,value),{key:gmStorageKey,value:gmBackup(table)})
      if (seed === 7) await page.goto('/#gm')
      await page.reload()
      const grid = page.locator('.gm-grid')
      await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(6)
      await page.getByRole('button',{name:'Diorama',exact:true}).click()
      await page.getByRole('button',{name:'Ajustar e centralizar mapa'}).click()
      await expect(grid).toHaveAttribute('data-surface',recipe.ground)
      await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
      await page.locator('.gm-map-scroll').screenshot({path:info.outputPath(environment+'-'+seed+'.png')})
    }
    const grid = page.locator('.gm-grid')
    const actor = grid.locator('[data-kind=hero]').first()
    await actor.click()
    await expect(grid.locator('[data-tactical=movement]').first()).toBeVisible()
    const prop = grid.locator('[data-prop="'+recipe.required[0]+'"]').first()
    await prop.press('Shift+F10')
    await page.getByRole('menuitem',{name:'Editar marcador'}).click()
    const dialog = page.getByRole('dialog')
    const mirror = dialog.getByRole('checkbox',{name:'Espelhar'})
    const before = await mirror.isChecked()
    await mirror.setChecked(!before)
    await dialog.getByRole('button',{name:'Salvar',exact:true}).click()
    await page.getByRole('group',{name:'Ferramentas do mapa'}).getByRole('button',{name:'Esfera',exact:true}).click()
    const box = (await grid.boundingBox())!
    await page.mouse.click(box.x+box.width*.5,box.y+box.height*.51)
    await expect(grid.locator('.gm-shape-sphere').first()).toBeVisible()
    await page.getByRole('button',{name:'Manter no mapa',exact:true}).click()
    await page.getByRole('button',{name:'Salvar sobreposição',exact:true}).click()
    await page.reload()
    await expect(grid.locator('.gm-saved-shape .gm-shape-sphere, .gm-saved-shape.gm-shape-sphere')).toBeVisible()
    const board = (await savedGmTable(page))!.sessions[0].encounters[0]
    expect(board.tokens.find(t=>t.scenery===recipe.required[0])?.mirrored).toBe(!before)
  })
  test(`publish ${environment} through the tactical generator`, async ({page}) => {
    const table = initialGmTable()
    table.heroes = party()
    await page.addInitScript(({key,value})=> localStorage.setItem(key,value),{key:gmStorageKey,value:gmBackup(table)})
    await page.setViewportSize({width:1440,height:1000})
    await page.goto('/#gm')
    await page.getByLabel('Encontros',{exact:true}).click()
    await page.getByRole('button',{name:'Gerar encontro tático'}).click()
    const dialog = page.getByRole('dialog')
    await selectChoice(dialog.getByLabel('Ambiente',{exact:true}),environment)
    await dialog.getByText('Semente e reprodução',{exact:true}).click()
    await dialog.getByLabel('Semente',{exact:true}).fill('19')
    await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
    await dialog.getByRole('button',{name:'Gerar prévia'}).click()
    await expect(dialog.locator('[data-prop="'+recipe.required[0]+'"]').first()).toBeVisible({timeout:30000})
    await dialog.getByRole('button',{name:'Criar novo encontro'}).click()
    await expect(dialog).toBeHidden()
    await page.getByRole('button',{name:'Diorama',exact:true}).click()
    await expect(page.locator('.gm-grid')).toHaveAttribute('data-surface',recipe.ground)
    await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[1]?.surface).toBe(recipe.ground)
  })
}
