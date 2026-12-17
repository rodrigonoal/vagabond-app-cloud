import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { battleFixture } from '../fixtures/gm-battle'
import { selectChoice } from './selection'

test('GM can start and end Rage and assign and clear Hex from the tactical inspector', async ({page}) => {
  const { table, hero, ally } = battleFixture()
  hero.combat!.classId = 'barbarian'
  hero.combat!.sprite = { ancestry: 'orc' }
  hero.heroClass = 'Bárbaro'
  ally.combat = { ...hero.combat!, classId: 'witch', sprite: { ancestry:'goblin' } }
  ally.heroClass = 'Bruxa'
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>{
    if (!localStorage.getItem(k)) localStorage.setItem(k,v)
    localStorage.setItem('vagabond-gm-map-labels',JSON.stringify({health:true,conditions:true}))
  },[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const grid = page.locator('.gm-grid').first()
  const actor = (id:number) => grid.locator('[data-token="'+id+'"]')
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  await actor(1).click()
  await button('Entrar em Fúria').click()
  await expect(actor(1).locator('.gm-rage')).toBeVisible()
  await button('Encerrar Fúria').click()
  await expect(actor(1).locator('.gm-rage')).toHaveCount(0)
  await actor(7).click()
  await button('Amaldiçoar').click()
  const dialog = page.getByRole('dialog',{name:'Maldição'})
  await dialog.getByRole('combobox').selectOption('burn')
  await dialog.getByRole('button',{name:'Goblin',exact:true}).click()
  await expect(actor(2).locator('.gm-hex')).toBeVisible()
  await page.reload()
  await expect(actor(2).locator('.gm-hex')).toBeVisible()
  await actor(7).click()
  await button('Amaldiçoar · Goblin').click()
  await button('Encerrar Maldição').click()
  await expect(actor(2).locator('.gm-hex')).toHaveCount(0)
})

test('GM reverts from a flying wild shape with ordinary ground movement',async ({page})=>{
  const { table,hero }=battleFixture()
  hero.heroClass='Druida'
  hero.level=10
  hero.combat!.classId='druid'
  hero.combat!.spells=['polymorph']
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const actor=page.locator('.gm-grid .gm-marker[data-token="1"]')
  await actor.click()
  for (const form of ['bat-giant','original']) {
    await page.getByRole('button',{name:'Mudar de forma'}).click()
    const dialog=page.getByRole('dialog',{name:'Mudar de forma'})
    await selectChoice(dialog.getByRole('combobox',{name:'Forma da fera'}),form)
    await expect(dialog.getByText(/Manter as Ações/)).toHaveCount(0)
    await dialog.getByRole('button',{name:form==='original'?'Voltar à forma original':'Assumir forma'}).click()
    await expect(actor.locator('.form-smoke')).toHaveCount(0)
    if(form==='original') await expect(actor).not.toHaveAttribute('data-airborne','true')
    else await expect(actor).toHaveAttribute('data-airborne','true')
  }
})
