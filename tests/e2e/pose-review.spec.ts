import { expect, test } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { initialDecisions, type Decisions } from '../../packages/domain/src/choices'
import { catalog } from '../../packages/domain/src/appearance'
import { deriveCharacter } from '../../packages/domain/src/character'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmHeroCombat } from '../../packages/domain/src/gm-hero-combat'

for (const ancestry of process.env.VAGABOND_POSE_REVIEW?.split(',') ?? []) {
  test('equipped portraits agree with both GM facings for ' + ancestry, async ({ page, context }, info) => {
    await enableGmAccount(context)
    await page.setViewportSize({ width: 1550, height: 1100 })
    const table = initialGmTable()
    const board = table.sessions[0].encounters[0]
    table.heroes = []
    board.enemies = []
    board.heroIds = []
    board.tokens = []
    const reference = process.env.VAGABOND_ATTACHMENT_REVIEW
    const campaign = !!process.env.VAGABOND_LAUREWIND
    const expanded = !!process.env.VAGABOND_ADDITION_REVIEW
    const saved: string[] = []
    const prototype = ancestry === 'harpy' && !!process.env.VAGABOND_PERCH
    const polish = !!process.env.VAGABOND_POLISH
    const poses = ['', 'longsword', 'longsword/shield', 'greatsword', 'longbow', 'staff', 'torch-basic', 'hooded-lantern', 'crossbow']
    if (polish && ancestry === 'harpy') poses.splice(0, poses.length, 'staff','', 'longsword', 'longsword/shield','greatsword','longbow','torch-basic','hooded-lantern','crossbow')
    if (prototype || polish) { board.columns = 11; board.rows = 10 }
    const looks = polish && ancestry !== 'harpy' ? Array.from({length: 18}, (_, i) =>
      i === 6 || i === 7 ? 'longsword/shield' : i === 16 || i === 17 ? 'staff' : '') : prototype || polish ? poses.flatMap((kit) => [kit, kit]) : reference
      ? (Array(6).fill('') as string[])
      : [
          'longsword/shield',
          'longbow',
          'greataxe',
          'dagger/handgun',
          'greatshield',
          'crossbow',
          'staff',
          'spear',
        ]
    if (expanded) looks.fill('', 0, 4)
    const cuff = !!process.env.VAGABOND_CUFF && (ancestry === 'goblin' || ancestry === 'grimalkin')
    for (const [i, kit] of looks.entries()) {
      const gender = reference || i % 2 ? ('feminine' as const) : ('masculine' as const)
      const base = { ancestry, gender }
      const { defaults, options, additions } = catalog(base)
      const items = kit ? kit.split('/') : []
      const choices: Decisions = {
        ...initialDecisions,
        ...base,
        heroClass: 'hunter',
        appearance: reference
          ? {
              ...defaults,
              hair: options.hair[Number(reference.split(',')[Math.floor(i / 3)])],
              hornShape: options.hornShape![i % 3],
              hornColor: 'ice',
              skin: 'rose',
              dye: 'coal',
              eyes: 'sun',
              detail: 'rings',
              outfit: 'heavy-armor',
              fabric: 'moss',
              trimColor: 'jade',
            }
          : {
              ...defaults,
              ...(ancestry === 'acid-kindled'
                ? { skin: options.skin[(i + 5) % options.skin.length], detail: 'spots' }
                : {}),
              ...(ancestry === 'kobold' ? { skin: i % 4 < 2 ? 'rose' : 'bronze', detail: 'spots' } : {}),
              ...(ancestry === 'grimalkin' ? { skin: 'stone', detail: 'spots' } : {}),
              outfit: ancestry === 'halfling' && i === 1 ? 'scarf' : options.outfit[i % options.outfit.length],
              hair: options.hair[(['harpy', 'acid-kindled', 'kobold', 'grimalkin'].includes(ancestry) ? Math.floor(i / 2) : i) % options.hair.length],
            },
        purchases: items.map((id) => ({ id, quantity: 1 })),
        weapons: items.map((item, k) => ({
          item,
          copy: 1,
          hand: k ? 'left' : 'right',
          grip: items.length === 2 || item === 'staff' ? '1h' : '2h',
        })),
      }
      if (cuff) choices.appearance = {
        ...defaults, hair: additions![0], outfit: ancestry === 'grimalkin' ? 'laurewind' : additions![2],
        fabric: 'rose', trimColor: 'ice',
      }
      if (polish) {
        const order = [4,0,1,2,3,5,6,7,8]
        const slot = Math.floor(i / 2)
        choices.appearance = {
          ...defaults,
          outfit: options.outfit[ancestry === 'harpy' ? order[slot] : slot],
          hair: options.hair[slot % options.hair.length],
          ...(ancestry === 'harpy' && { hair: defaults.hair }),
          ...(ancestry === 'changeling' && {
            hair: options.hair[(i % 2 ? [0,2,1,3,4,5,0,2,4] : [1,3,0,2,4,5,1,3,5])[slot]],
          }),
          ...(ancestry === 'dwarf' && {
            outfit: options.outfit[[8,7,0,8,1,2,6,3,7][slot]],
            hair: slot < 3 ? defaults.hair : options.hair[slot % options.hair.length],
          }),
          ...(ancestry === 'goblin' && !i && { hair: 'cowl', outfit: 'habit' }),
          ...(ancestry === 'goblin' && i === 2 && { hair: 'hood', outfit: 'habit', fabric: 'teal' }),
          ...(ancestry === 'centaur' && { hair: defaults.hair, dye: 'copper', outfit: options.outfit[[4,6,0,5,3,7,8,2,1][slot]] }),
        }
        if (kit === 'longsword') choices.weapons[0].grip = '1h'
        if (kit === 'staff' && i === 0) choices.weapons[0].grip = '2h'
        if (kit === 'torch-basic' || kit === 'hooded-lantern') {
          choices.heldLights = { right: kit }
          choices.weapons = []
        }
      }
      if (prototype) {
        choices.appearance = { ...defaults, outfit: 'laurewind' }
        if (kit === 'longsword') choices.weapons[0].grip = '1h'
        if (kit === 'staff') choices.weapons[0].grip = '2h'
        if (kit === 'torch-basic' || kit === 'hooded-lantern') {
          choices.heldLights = { right: kit }
          choices.weapons = []
        }
      }
      if (expanded && additions) {
        const replace = (ancestry === 'goblin' || ancestry === 'fiend') && i >= 4 && !(i % 2)
        choices.appearance = {
          ...defaults,
          hair: replace ? 'crest' : additions[Math.floor(i / 2) % 2],
          outfit: ancestry === 'spark-kindled' && i % 4 === 3 ? 'traveler' : additions[2],
          ...(options.hornShape && { hornShape: options.hornShape[(i >> 1) % 3] }),
          ...(i >= 4 && { trimColor: 'ice', fabric: 'crimson', detail: options.detail[1] }),
          ...(ancestry === 'spark-kindled' && i === 1 && {
            eyes: 'sun', dye: 'copper', skin: 'honey', fabric: 'walnut', trimColor: 'copper',
            detail: 'weathered',
          }),
        }
      }
      if (campaign) choices.appearance = {
        ...defaults,
        outfit: 'laurewind',
        hair: options.hair[(i+2) % options.hair.length],
        fabric: 'teal',
        secondaryColor: 'copper',
        trimColor: 'ice',
      }
      const sheet = deriveCharacter(choices)
      if (prototype) expect(sheet.sprite.right).toBe([undefined, 'sword', 'sword', 'sword', 'bow', 'staff', 'torch', 'lantern', 'crossbow'][Math.floor(i / 2)])
      if (kit) expect(sheet.sprite.right).toBeTruthy()
      if (items.length === 2) expect(sheet.sprite.left).toBeTruthy()
      // Reload the actual draft for each loadout, preserving the editor's
      // unsaved preview, save and reopen checks before entering the GM Desk.
      if (!i) {
        await page.goto('/#ficha')
        page.setDefaultTimeout(11000)
      }
      await page.evaluate(
        (state) =>
          localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: state })),
        {
          ...choices,
          appearance: {
            ...choices.appearance,
            ...(campaign && i < 2 && { outfit: options.outfit[0], fabric:'rose', secondaryColor:'indigo',trimColor:'coal' }),
            hair: options.hair.find((h) => h !== choices.appearance!.hair),
          },
        },
      )
      await page.reload()
      const editor = page.locator('.look-editor')
      const open = async () => {
        await page.getByRole('button', { name: /^(Adicionar|Editar) retrato$/ }).click()
        await page.getByRole('button', { name: 'Editar miniatura' }).click()
      }
      await open()
      const portrait = editor.locator('.look-preview canvas')
      const pixels = () => portrait.evaluate((c: HTMLCanvasElement) => c.toDataURL())
      await editor
        .locator('button:has([data-crop="hair"])')
        .nth(options.hair.indexOf(choices.appearance!.hair!))
        .click()
      if (reference) await editor.getByRole('tab', { name: 'Detalhes', exact: true }).click()
      if (i < (polish ? 4 : 2)) {
        await editor.getByRole('tab', { name: 'Roupa', exact: true }).click()
        const outfits = editor.locator('[data-field="outfit"] button')
        await expect(outfits).toHaveCount(options.outfit.length)
        const labels = await outfits.evaluateAll(buttons => buttons.map(button => button.getAttribute('title')))
        expect(labels.slice(-3)).toEqual(['Armadura leve', 'Armadura média', 'Armadura pesada'])
        if (polish) await editor.screenshot({path: info.outputPath(ancestry,'picker-'+i+'.png')})
        if (campaign) {
          await outfits.nth(labels.findIndex(v=>v?.startsWith('Laurewind'))).click()
          for (const field of ['fabric','secondaryColor','trimColor'] as const) {
            const start = await pixels()
            const index = options[field].findIndex(v => v === choices.appearance![field])
            const chip = editor.locator('[data-field="'+field+'"] button').nth(index)
            await chip.click()
            await expect(chip).toHaveAttribute('aria-pressed','true')
            expect((await pixels()) !== start).toBe(true)
          }
          await editor.screenshot({path: info.outputPath(ancestry,'dyes-'+i+'.png')})
        }
        await editor.getByRole('tab', { name: reference ? 'Detalhes' : 'Cabeça', exact: true }).click()
      }
      const image = await pixels()
      saved.push(image)
      const file = (name: string) => info.outputPath(ancestry, name + '.png')
      await portrait.screenshot({ path: file('portrait-' + i) })
      if (i < 2 || reference) await editor.screenshot({ path: file('editor-' + i) })
      await page.getByRole('button', { name: 'Salvar retrato' }).click()
      await expect(editor).toHaveCount(0)
      await expect
        .poll(() =>
          page
            .locator('.character-portrait-display canvas')
            .evaluate((c: HTMLCanvasElement, expected) => c.toDataURL() === expected, image),
        )
        .toBe(true)
      if (i === 0) {
        if (campaign) await page.reload()
        await open()
        expect(await pixels()).toEqual(image)
        await page.keyboard.press('Escape')
        await expect(editor).toHaveCount(0)
      }
      for (const [side, facing] of (['west', 'east'] as const).entries()) {
        const id = board.heroIds.length + 1
        table.heroes.push({
          id,
          name: 'Review ' + id,
          ancestry,
          heroClass: 'hunter',
          notes: '',
          archived: false,
          hp: 6,
          maxHp: 8,
          armor: 1,
          level: 1,
          speed: 12,
          saves: { fortitude: 12, reflex: 13, will: 15 },
          conditions: [],
          ...gmHeroAppearance(),
          color: 'blue',
          combat: gmHeroCombat(sheet),
        })
        board.heroIds.push(id)
        board.tokens.push({
          id,
          heroId: id,
          x: 1 + (prototype || polish ? Math.floor(i / 2) : i),
          y: 2 + (polish && ancestry !== 'goblin' ? side + (i % 2) * 3 : prototype || polish ? side * 2 + (i % 2) * 4 : side),
          name: '',
          facing,
          kind: 'hero',
          color: 'blue',
          symbol: 'initials',
        })
      }
    }
    await page.evaluate(
      ({ key, value }) => {
        localStorage.setItem(key, value)
        localStorage.setItem('vagabond-gm-presentation-settings', JSON.stringify({
          names: false, heroHealth: false, healthBars: false,
        }))
        localStorage.setItem(
          'vagabond-gm-map-labels',
          JSON.stringify({ health: false, conditions: false, names: false }),
        )
      },
      { key: gmStorageKey, value: gmBackup(table) },
    )
    await page.goto('/#gm')
    const grid = page.locator('.gm-grid')
    const canvases = grid.locator('canvas.pixel-sprite')
    await expect(canvases).toHaveCount(saved.length * 2, { timeout: 15000 })
    await page
      .getByRole('button', { name: 'Restaurar zoom', exact: true })
      .first()
      .evaluate((e: HTMLElement) => e.click())
    await grid.screenshot({ path: info.outputPath(ancestry, 'gm.png') })
    if (prototype || polish) {
      const expected = await canvases.evaluateAll((list: HTMLCanvasElement[]) => list.map(c => c.toDataURL()).sort())
      const opening = context.waitForEvent('page')
      await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
      const audience = await opening
      const grid = audience.locator('.gm-grid')
      const sprites = grid.locator('canvas.pixel-sprite')
      for (const display of ['tactical', 'diorama']) {
        if (display === 'diorama') await page.getByRole('button', { name: 'Diorama', exact: true }).click()
        await expect(sprites).toHaveCount(expected.length)
        await expect.poll(() => sprites.evaluateAll((list: HTMLCanvasElement[], matches) =>
          list.map(c => c.toDataURL()).sort().every((url, i) => matches[i] === url), expected)).toBe(true)
        await grid.screenshot({path: info.outputPath(ancestry, display + '.png')})
      }
    }
    const result = await canvases.evaluateAll((sprites: HTMLCanvasElement[]) =>
      sprites.map((canvas) => {
        const id = Number(canvas.closest('[data-token]')!.getAttribute('data-token'))
        const copy = document.createElement('canvas')
        copy.width = canvas.width
        copy.height = canvas.height
        const ctx = copy.getContext('2d')!
        if (id % 2 === 0) ctx.setTransform(-1, 0, 0, 1, copy.width, 0)
        ctx.drawImage(canvas, 0, 0)
        return { id, data: copy.toDataURL() }
      }),
    )
    for (const { id, data } of result)
      expect(data === saved[Math.floor((id - 1) / 2)], ancestry + ' token ' + id).toBe(true)
  })
}
