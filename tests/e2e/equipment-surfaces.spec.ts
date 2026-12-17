import { expect, test, type Locator, type Page } from '@playwright/test'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable, newEncounter } from '@vagabond/domain/gm-table'
import { beginLeagueBattle } from '../../apps/web/src/ruinous-league/combat-round'
import { advancedPlayClass } from '../fixtures/class-play'

const loadouts = [
  ['tarot-cards', 'dagger'],
  ['dagger', 'torch-basic'],
  ['caestus', 'caestus'],
  ['torch-basic', 'katar'],
] as const

const props = [
  { left: 'cards', right: 'knife' },
  { left: 'knife', right: 'torch' },
  { left: 'fist', right: 'fist' },
  { left: 'torch', right: 'knife' },
] as const

function choicesFor(index: number): Decisions {
  const pair = loadouts[index]
  const choices: Decisions = {
    ...advancedPlayClass('wizard', 1),
    name: ['Oráculo', 'Luz', 'Briga', 'Katar'][index],
    ancestry: 'spark-kindled', gender: 'feminine', resistance: '',
    perks: { initial: { id: 'cardistry' } },
    purchases: [...new Set(pair)].map(id => ({ id, quantity: pair.filter(item => item === id).length })),
    heldLights: {}, weapons: [],
  }
  for (const [i, hand] of (['left', 'right'] as const).entries()) {
    const item = pair[i]
    if (item === 'torch-basic') choices.heldLights![hand] = item
    else choices.weapons.push({ item, copy: i === 1 && item === pair[0] ? 2 : 1, grip: '1h', hand })
  }
  return choices
}

function party() {
  const table = initialGmTable()
  const board = newEncounter(1, 'Pátio')
  table.sessions[0].encounters = [board]
  table.heroes = []
  board.columns = 10
  board.rows = 7
  board.surface = 'stone'
  const heroes = loadouts.flatMap((_, i) => (['west', 'east'] as const).map((facing, j) => {
    const id = 2 * i + j + 1
    const choices = choicesFor(i)
    choices.name += ' ' + (j + 1)
    const sheet = deriveCharacter(choices)
    expect(sheet.issues.filter(issue => issue.severity === 'error')).toEqual([])
    expect(sheet.sprite).toMatchObject(props[i])
    const { combat } = gmSharedSheetContext(sheet, choices.tracking, choices)
    table.heroes.push({
      id, name: choices.name, ancestry: 'Raijin', heroClass: 'Mago',
      notes: '', archived: false, hp: 4, maxHp: 4, armor: 0, level: 1, speed: 10,
      saves: { fortitude: 12, reflex: 13, will: 15 }, conditions: [], ...gmHeroAppearance(), combat,
    })
    board.heroIds.push(id)
    board.tokens.push({ id, heroId: id, x: 1 + 2 * i, y: 2 + j * 2, name: choices.name,
      facing, kind: 'hero', color: 'blue', symbol: 'initials', publication: { visible: true } })
    return { id, choices }
  }))
  const gm = gmBackup(table)
  board.enemies.push({ id: 1, name: 'Sentinela', profileId: 'archer', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] })
  board.tokens.push({ id: 9, name: 'Sentinela', enemyId: 1, x: 8, y: 3, kind: 'enemy', color: 'red', symbol: 'skull' })
  const battle = beginLeagueBattle(board, heroes, 21)
  expect(battle).toBeDefined()
  return { gm, league: JSON.stringify({ version: 1, heroes, elapsedShifts: 2, distanceFromTown: 8, battle }) }
}

const native = (canvas: Locator) => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL())

test('Raijin maintains hand assignments in the portrait editor, play sheet, GM, projection and League', async ({ page, context }, info) => {
  test.setTimeout(240_000)
  const { gm, league } = party()
  const previews: string[] = []
  await page.setViewportSize({ width: 1600, height: 1100 })
  const shot = async (target: Locator, name: string) => {
    await target.screenshot({path: info.outputPath(name + '.png'), animations: 'disabled'})
  }
  for (const [i] of loadouts.entries()) {
    const sheet = await context.newPage()
    await sheet.setViewportSize({ width: 1400, height: 940 })
    await sheet.addInitScript(choices => {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({version: 2, choices}))
    }, choicesFor(i))
    await sheet.goto('/mesa-local/ficha')
    await sheet.locator('.character-portrait-button').click()
    await sheet.getByRole('button', {name: 'Editar miniatura'}).click()
    const preview = sheet.locator('.look-preview canvas')
    await expect(preview).toBeVisible()
    previews.push(await native(preview))
    await shot(sheet.locator('.look-stage'), 'editor-' + i + '-west')
    await sheet.getByRole('button', {name:'Inverter prévia'}).click()
    await expect.poll(() => native(preview)).not.toBe(previews.at(-1))
    previews.push(await native(preview))
    const flipped = await preview.evaluate((current: HTMLCanvasElement) => {
      const copy = document.createElement('canvas')
      copy.width = current.width
      copy.height = current.height
      const ctx = copy.getContext('2d')!
      ctx.setTransform(-1, 0, 0, 1, copy.width, 0)
      ctx.drawImage(current, 0, 0)
      return copy.toDataURL()
    })
    expect(flipped === previews[2 * i], 'editor facing ' + i).toBe(true)
    await shot(sheet.locator('.look-stage'), 'editor-' + i + '-east')
    await sheet.keyboard.press('Escape')
    await expect(preview).toHaveCount(0)
    await sheet.getByRole('button', {name:'Jogar', exact:true}).click()
    await expect(sheet.locator('#habilidades-jogo')).toBeVisible()
    const portrait = sheet.locator('.character-portrait-display')
    expect(await native(portrait.locator('canvas')) === previews[2 * i], 'play ' + i).toBe(true)
    await shot(portrait, 'play-' + i)
    await sheet.close()
  }
  const mapPixels: string[] = []
  const silhouette = (canvas: Locator) => canvas.evaluate((el: HTMLCanvasElement) => {
    const data = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data
    let shape = ''
    for (let i = 3; i < data.length; i += 4) shape += data[i] ? '1' : '0'
    return shape
  })
  const board = async (view: Page, name: 'gm' | 'player' | 'league') => {
    const grid = view.locator('.gm-grid')
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(name === 'league' ? 9 : 8, {timeout: 20_000})
    await shot(grid, name)
    for (const [i, expected] of previews.entries()) {
      const canvas = grid.locator('[data-token="' + (i + 1) + '"] canvas.pixel-sprite')
      const data = await native(canvas)
      // The torch flame is visible on the three maps. Portraits use the unlit prop.
      const torch = loadouts[Math.floor(i / 2)].some(item => item === 'torch-basic')
      // Lighting can change RGB with map scale, without changing the outline.
      const comparable = torch ? await silhouette(canvas) : data
      if (name === 'gm') {
        mapPixels.push(comparable)
        expect(data === expected, 'GM token ' + (i + 1)).toBe(!torch)
      } else {
        expect(comparable === mapPixels[i], name + ' token ' + (i + 1)).toBe(true)
      }
    }
  }
  await page.addInitScript(({key, gm, league}) => {
    localStorage.setItem(key, gm)
    localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({health: false,names: false,conditions: false}))
    localStorage.setItem('vagabond-ruinous-league', league)
  }, {key:gmStorageKey, gm, league})
  await page.goto('/mesa-local/gm')
  await page.getByRole('button', {name:'Diorama', exact:true}).first().click()
  await board(page, 'gm')
  const opened = context.waitForEvent('page')
  await page.getByRole('button', {name:'Exibir aos jogadores'}).click()
  const player = await opened
  await player.setViewportSize({width:1400,height:950})
  await board(player,'player')
  await player.close()
  await page.goto('/liga-ruinosa/index.html')
  await board(page,'league')
})
