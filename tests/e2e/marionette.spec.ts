import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { ancestries } from '@vagabond/rulebook/people'
import { catalog } from '@vagabond/domain/appearance'
import { fits } from '../../apps/web/src/marionette/fits'

const actors = ancestries.map(entry => entry.id)
test('every two-handed melee grip keeps the rear wrist fixed and fits the right hand across ancestries and facings', async ({ page }) => {
  await page.goto('/marionette.html')
  const failures = await page.evaluate(async actors => {
    const moduleAt = (path: string) => import(path)
    const { initial, portrait, loadSkin } = await moduleAt('/src/marionette/skin.ts')
    const { playerRig } = await moduleAt('/src/marionette/player.ts')
    const { grips, hafts, add, rotate, sub } = await moduleAt('/src/marionette/rig.ts')
    const props = ['axe', 'sword', 'hammer', 'club', 'spear', 'staff'] as const
    const errors: string[] = []
    for (const actor of actors) {
      const base = initial(actor)
      const skin = loadSkin(base.appearance, actor, base.gender)
      const wrist = skin.original.offHand.position
      for (const east of [false, true]) {
        for (const right of props) {
          const equipped = playerRig({ ...portrait(base.appearance, 'axe', actor), right, both: true }, east)
          const { rig, mounts } = equipped.frame('Rest', 0)
          const rear = rig.world.offHand.position
          if (rear[0] !== wrist[0] || rear[1] !== wrist[1])
            errors.push(`${actor} ${east ? 'east' : 'west'} ${right}: rear wrist moved from ${wrist} to ${rear}`)
          const span = right === 'axe' ? add(grips.axe.second, hafts[rig.axe]) : mounts.right.span
          const expected = sub(wrist, rotate(span, rig.angle))
          const actual = rig.world.hand.position
          if (right === 'spear') {
            const {image,pivot,tip} = mounts.right
            const pixels = image.getContext('2d').getImageData(0,0,image.width,image.height).data
            let first = image.width
            for (let offset=3;offset<pixels.length;offset+=4) if (pixels[offset]) first=Math.min(first,(offset-3)/4%image.width)
            const column = Math.floor(pivot[0]+tip[0]), row = Math.floor(pivot[1]+tip[1])
            if (column !== first+1 || !pixels[(row*image.width+column)*4+3]) errors.push(`${actor}: spear tip misses leading ink`)
          }
          if (Math.hypot(actual[0] - expected[0], actual[1] - expected[1]) > Math.SQRT1_2)
            errors.push(`${actor} ${east ? 'east' : 'west'} ${right}: ${actual} misses the grip at ${expected}`)
        }
      }
    }
    return errors
  }, actors)
  expect(failures).toEqual([])
})

for (const actor of actors) test(`${actor} arms reconstruct the idle and move only the exposed parts`, async ({ page }) => {
  await page.goto('/marionette.html')
  await page.locator('canvas.cell').waitFor()
  await page.getByLabel('Ancestry').selectOption(actor)
  if (actor === 'orc') await page.getByLabel('Gender').selectOption('feminine')
  await page.locator('section select').first().selectOption('Great axe')
  await expect(page.locator('output')).toHaveText('0 ms')
  const covered = actor === 'halfling' || Object.hasOwn(fits, actor)
  const result = await page.evaluate(async ({ actor, covered }) => {
    const moduleAt = (path: string) => import(path)
    const { initial, loadSkin, render, portrait, width, height, top, inset } = await moduleAt('/src/marionette/skin.ts')
    const { pose } = await moduleAt('/src/marionette/rig.ts')
    const { pixels } = await moduleAt('/src/art/pixels.ts')
    const { miniature } = await moduleAt('/src/art/miniature.ts')
    const project = initial(actor), skin = loadSkin(project.appearance, actor)
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    const context = canvas.getContext('2d')!
    const hold = pose(project.skeleton, 'Great axe', 'axe', 0, 'snapped', false, actor)
    render(context, project, skin, new Map(), hold, 'axe', 'Great axe', 'snapped', false, false, false, 'hand', false)
    const selected = document.querySelector<HTMLCanvasElement>('canvas.cell')!.toDataURL() === canvas.toDataURL()
    const brush = pixels(context, undefined, { top })
    const [shift, drop] = actor === 'grimalkin' ? [1, 5] : actor === 'lepus' ? [-1, -3] : [0, 0]
    let body = false
    miniature({ ...brush, layer(name: string) { body = name === 'body' },
      box(left: number, row: number, wide: number, high: number, color: string) {
        brush.box(left + (body ? 0 : shift), row + (body ? 0 : drop), wide, high, color)
      } }, portrait(project.appearance, 'empty', actor))
    const idle = pose(project.skeleton, 'Rest', 'empty', 0, 'snapped', false, actor)
    function frame(east: boolean) {
      render(context, project, skin, new Map(), idle, 'empty', 'Rest', 'snapped', east, false, false, 'hand', false)
      return canvas.toDataURL()
    }
    const matching = [false, true].map(east => {
      brush.finish(east)
      const reference = canvas.toDataURL()
      return reference === frame(east)
    })
    const baseline = frame(false)
    const stationary = ['shoulder', 'elbow', 'hand', 'offShoulder', 'offElbow', 'offHand'].filter(name => {
      idle.world[name].angle = 40
      const unchanged = frame(false) === baseline
      idle.world[name].angle = 0
      return unchanged
    })
    if (covered) {
      const strike = pose(project.skeleton, 'Thrust', 'dual', .52, 'snapped', false, actor)
      const thrust = () => {
        render(context, project, skin, new Map(), strike, 'dual', 'Thrust', 'snapped', false, false, false, 'hand', false)
        return canvas.toDataURL()
      }
      const armed = thrust()
      const painted = new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
      for (const name of ['shoulder', 'elbow', 'offShoulder', 'offElbow']) project.slots[name].hidden = true
      const withoutArms = thrust()
      if (actor === 'halfling' && withoutArms !== armed) throw Error('Covered arm displaced the mantle')
      const base = new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
      if (base.some((pixel, index) => pixel && pixel !== painted[index])) throw Error('Sleeve overwrote costume artwork')
      if (actor === 'acid-kindled') {
        for (let row = 68; row <= 75; row++) for (const column of [28, 29, 30, 65, 66, 67]) {
          if (!base[(row + top) * width + column + inset]) throw Error(`Exposed coat at ${column},${row}`)
        }
      }
    }
    if (drop) {
      const { clips } = await moduleAt('/src/marionette/motion.ts')
      const layer = (name: string, rig: typeof idle) => {
        for (const slot of project.order) project.slots[slot].hidden = slot !== name
        render(context, project, skin, new Map(), rig, 'empty', 'Rest', 'snapped', false, false, false, 'head', false)
        return new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
      }
      const outfit = layer('outfit', idle)
      for (const motion of Object.keys(clips)) for (const [time] of clips[motion].keys) {
        const head = layer('head', pose(project.skeleton, motion, 'empty', time, 'snapped', false, actor))
        let contact = 0
        for (let index = 0; index < head.length; index++) if (head[index] && outfit[index]) contact++
        if (contact < 90) throw Error(`${actor} collar lost contact in ${motion} at ${time}: ${contact} pixels`)
      }
    }
    return { selected, matching, stationary }
  }, { actor, covered })
  expect(result).toEqual({ selected: true, matching: [true, true], stationary: covered ? ['shoulder', 'offShoulder'] : [] })
})

for (const gender of ['masculine', 'feminine'] as const) test(`${gender} wardrobe preserves the idle and fits the moving arms`, async ({ page }) => {
  const wardrobe = actors.flatMap(actor => catalog({ ancestry: actor, gender }).options.outfit.map(outfit => ({ actor, gender, outfit })))
  await page.goto('/marionette.html')
  const failures = await page.evaluate(async wardrobe => {
    const moduleAt = (path: string) => import(path)
    const { initial, loadSkin, render, projectPose, width, height } = await moduleAt('/src/marionette/skin.ts')
    const { clips } = await moduleAt('/src/marionette/motion.ts')
    const { islands, gameFrame, hollowGrip } = await moduleAt('/src/marionette/review.tsx')
    const context = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true })!
    const errors: string[] = []
    for (const { actor, gender, outfit } of wardrobe) {
      const project = initial(actor, gender, outfit), skin = loadSkin(project.appearance, actor, gender)
      const label = `${actor} ${outfit}`
      for (const name of ['knuckles', 'offKnuckles', 'compactHand', 'compactOffHand']) {
        const { image, pivot } = skin.pieces[name]
        const ink = new Uint32Array(image.getContext('2d').getImageData(0, 0, image.width, image.height).data.buffer)
        const columns: number[] = [], rows: number[] = []
        ink.forEach((pixel, index) => {
          if (!pixel) return
          columns.push(index % image.width)
          rows.push(Math.floor(index / image.width))
        })
        const center = (values: number[]) => (Math.min(...values) + Math.max(...values) + 1) / 2
        if (columns.length < (name.startsWith('compact') ? 9 : 24)) errors.push(`${label}: incomplete ${name}`)
        if (!ink[pivot[1] * image.width + pivot[0]] || Math.hypot(center(columns) - pivot[0], center(rows) - pivot[1]) > 2.5)
          errors.push(`${label}: off-center ${name}`)
        context.clearRect(0, 0, width, height)
        context.drawImage(image, 0, 0)
        if (islands(new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)) !== 1)
          errors.push(`${label}: split ${name}`)
      }
      for (const motion of ['Great axe', 'Bow', 'Crossbow', 'Firearm']) {
        for (let step = 0; step <= 20; step++) {
          const { sockets } = projectPose(project, motion, clips[motion].gear, step / 20, 'smooth')
          if (Math.hypot(sockets.primary[0] - sockets.secondary[0], sockets.primary[1] - sockets.secondary[1]) < 1 ||
            Math.hypot(sockets.support[0] - sockets.secondary[0], sockets.support[1] - sockets.secondary[1]) > .001) {
            errors.push(`${label}: lost ${motion} grip`)
            break
          }
        }
      }
      for (const east of [false, true]) {
        const source = gameFrame(context, project, 'empty', east)
        const frame = (motion: string, gear: string, time = .52) => {
          const rig = projectPose(project, motion, gear, time, 'snapped')
          render(context, project, skin, new Map(), rig, gear, motion, 'snapped', east, false, false, 'hand', false)
          return new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
        }
        if (frame('Rest', 'empty').some((pixel, index) => pixel !== source[index])) errors.push(`${label}: idle ${east}`)
        const baseline = islands(source)
        for (const motion of ['Cast', 'Punch', 'Throw']) {
          for (const time of [.28, .52, .75]) {
            if (islands(frame(motion, clips[motion].gear, time)) > baseline) {
              errors.push(`${label}: detached ${motion} ${time} ${east}`)
              break
            }
          }
        }
        const strike = frame('Thrust', 'dual')
        if (islands(strike) > islands(source)) errors.push(`${label}: detached strike ${east}`)
        const idle = projectPose(project, 'Rest', 'empty', 0, 'snapped')
        if (hollowGrip(strike, source, source, idle, east, 48)) errors.push(`${label}: open wrist at contact ${east}`)
        const axe = frame('Great axe', 'axe', 0)
        if (islands(axe) > islands(source)) errors.push(`${label}: detached axe hold ${east}`)
        if (hollowGrip(axe, source, gameFrame(context, project, 'axe', east), idle, east, 24))
          errors.push(`${label}: open axe wrist ${east}`)
      }
    }
    return errors
  }, wardrobe)
  expect(failures).toEqual([])
})

test('weapon adjustments carry the hands and knuckles with the hilt', async ({ page }) => {
  await page.goto('/marionette.html')
  const mismatches = await page.evaluate(async actors => {
    const moduleAt = (path: string) => import(path)
    const { initial, loadSkin, render, width, height } = await moduleAt('/src/marionette/skin.ts')
    const { pose, axeFit } = await moduleAt('/src/marionette/rig.ts')
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    const context = canvas.getContext('2d')!
    const transforms = new Map<CanvasImageSource, DOMMatrix>()
    context.drawImage = (image: CanvasImageSource, left: number, row: number) => {
      transforms.set(image, context.getTransform().translate(left, row))
    }
    const failures: string[] = []
    const { axeHold } = await moduleAt('/src/marionette/motion.ts')
    for (const actor of actors) {
      const project = initial(actor), skin = loadSkin(project.appearance, actor)
      function silhouette(image: HTMLCanvasElement) {
        const { width, height } = image
        const data = image.getContext('2d')!.getImageData(0, 0, width, height).data
        const columns = new Set<number>(), rows = new Set<number>()
        let area = 0
        for (let offset = 3; offset < data.length; offset += 4) {
          if (!data[offset]) continue
          const index = (offset - 3) / 4
          columns.add(index % width)
          rows.add(Math.floor(index / width))
          area++
        }
        return { area, wide: columns.size, high: rows.size }
      }
      for (const [small, full] of [['compactHand', 'knuckles'], ['compactOffHand', 'offKnuckles']]) {
        const { wide, high, area } = silhouette(skin.pieces[small].image)
        const original = silhouette(skin.pieces[full].image)
        if (area >= original.area || area < original.area * .4 || Math.abs(wide - high) > 1 || area >= wide * high)
          failures.push(`${actor} ${small} silhouette`)
      }
      project.slots.weapon.rotation = 23
      project.slots.weapon.pivot = [2, -3]
      for (const [gear, motion] of Object.entries({ axe: 'Great axe', sword: 'Slash', bow: 'Bow', crossbow: 'Crossbow', gun: 'Firearm' })) for (const east of [false, true]) {
        const rig = pose(project.skeleton, motion, gear, .4, 'snapped', false, actor)
        transforms.clear()
        render(context, project, skin, new Map(), rig, gear, motion, 'snapped', east, false, false, 'hand', false)
        const weapon = transforms.get([...transforms.keys()].find(image =>
          !Object.values<{ image: CanvasImageSource; outline?: CanvasImageSource }>(skin.pieces)
            .some(part => image === part.image || image === part.outline))!)!
        const names = gear === 'axe' ? ['hand', 'knuckles', 'offHand', 'offKnuckles'] :
          gear === 'sword' ? ['hand', 'knuckles'] : ['compactHand', 'compactOffHand']
        const upright = actor === 'golem' || actor === 'water-kindled' ? -90 : 0
        const forward = ['golem', 'water-kindled', 'acid-kindled'].includes(actor) ? 180 : 0
        for (const name of names) {
          const part = skin.pieces[name], hand = transforms.get(part.image)!
          if (name.startsWith('compact')) {
            const socket = name === 'compactHand' ? rig.sockets.primary : rig.sockets.support
            const offset = new DOMPoint(socket[0] - rig.sockets.primary[0], socket[1] - rig.sockets.primary[1])
              .matrixTransform(new DOMMatrix().rotate(-rig.angle))
            const pivot = new DOMPoint(...project.slots.weapon.pivot)
            const origin = new DOMMatrix().translate(east ? width - 48 : 48, 32).scale(east ? -1 : 1, 1)
              .translate(...rig.sockets.primary).rotate(rig.angle + project.slots.weapon.rotation)
            const expected = new DOMPoint(offset.x - pivot.x, offset.y - pivot.y).matrixTransform(origin)
            const actual = new DOMPoint(...part.pivot).matrixTransform(hand)
            const angle = name === 'compactOffHand' ? 0 : gear === 'bow' ? upright : forward
            const grip = weapon.rotate(angle)
            if (Math.hypot(actual.x - expected.x, actual.y - expected.y, hand.c - grip.c, hand.d - grip.d) > .001)
              failures.push(`${actor} ${gear} ${name}`)
            continue
          }
          const point = new DOMPoint(part.pivot[0], part.pivot[1]).matrixTransform(hand).matrixTransform(weapon.inverse())
          const off = name.startsWith('off')
          const fit = axeFit[actor]
          const primary = fit === 'longAxe' ? [35.5, 46.5] : [39.5, 46.5]
          const secondary = fit === 'longAxe' ? [82.5, 68.5] : fit === 'shortAxe' ? [74.5, 63.5] : fit === 'narrowAxe' ? [65.5, 58.5] : [77.5, 64.5]
          const [left, row] = gear === 'sword' ? [27.5, 63.5] : off ? secondary : primary
          const expected = weapon.rotate(gear === 'axe' ? -axeHold[actor].blade : 19)
          if (!off) expected.rotateSelf(gear === 'axe' ? forward : upright)
          if (Math.hypot(point.x - left, point.y - row, hand.c - expected.c, hand.d - expected.d) > .001)
            failures.push(`${actor} ${gear} ${name}`)
        }
      }
    }
    return failures
  }, actors)
  expect(mismatches).toEqual([])
})

test('resting equipment adds no detached ink or large empty cuffs in either facing', async ({ page }) => {
  await page.goto('/marionette.html')
  const failures = await page.evaluate(async actors => {
    const moduleAt = (path: string) => import(path)
    const { initial, loadSkin, render, width, height, inset, top } = await moduleAt('/src/marionette/skin.ts')
    const { pose, grips } = await moduleAt('/src/marionette/rig.ts')
    const { islands, hollowGrip, gameFrame } = await moduleAt('/src/marionette/review.tsx')
    const context = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true })!
    const errors: string[] = []
    for (const actor of actors) {
      const project = initial(actor), skin = loadSkin(project.appearance, actor)
      const idle = pose(project.skeleton, 'Rest', 'empty', 0, 'snapped', false, actor)
      for (const east of [false, true]) {
        function frame(gear: string) {
          const rig = pose(project.skeleton, 'Rest', gear, 0, 'snapped', false, actor)
          render(context, project, skin, new Map(), rig, gear, 'Rest', 'snapped', east, false, false, 'hand', false)
          return new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
        }
        const original = frame('empty'), baseline = islands(original)
        if (actor === 'golem' && !east) {
          const damaged = original.slice()
          const [left, row] = idle.sockets.primary
          for (let offset = -4; offset < 4; offset++) {
            const start = (row + top + offset) * width + inset + left - 4
            damaged.fill(0, start, start + 8)
          }
          if (!hollowGrip(damaged, original, original, idle, east, 64)) errors.push('Undetected missing stone fist')
          damaged[width + 1] = 0xffffffff
          if (islands(damaged) <= baseline) errors.push('Undetected detached ink')
        }
        for (const gear of Object.keys(grips)) {
          const held = frame(gear)
          const label = `${actor} ${gear} ${east ? 'east' : 'west'}`
          if (islands(held) > baseline) errors.push(`${label}: detached ink`)
          const equipped = gameFrame(context, project, gear, east)
          if (hollowGrip(held, original, equipped, idle, east, 64)) errors.push(`${label}: missing cuff`)
          if (gear !== 'sword' && gear !== 'axe') continue
          const { sockets } = pose(project.skeleton, 'Rest', gear, 0, 'snapped', false, actor)
          for (const name of gear === 'axe' ? ['knuckles', 'offKnuckles'] : ['knuckles']) {
            const { image, pivot } = skin.pieces[name]
            const source = new Uint32Array(image.getContext('2d').getImageData(0, 0, image.width, image.height).data.buffer)
            const [left, row] = name === 'knuckles' ? sockets.primary : sockets.support
            let missing = 0
            source.forEach((color, index) => {
              if (!color) return
              const sourceColumn = index % image.width - pivot[0]
              const sourceRow = Math.floor(index / image.width) - pivot[1]
              const turned = ['golem', 'water-kindled', 'acid-kindled'].includes(actor) && gear === 'axe' && name === 'knuckles'
              const upright = gear === 'sword' && (actor === 'golem' || actor === 'water-kindled')
              const horizontal = (turned ? -sourceColumn - 1 : upright ? sourceRow : sourceColumn) + Math.round(left) + inset
              const vertical = (turned ? -sourceRow - 1 : upright ? -sourceColumn - 1 : sourceRow) + Math.round(row) + top
              if (held[vertical * width + (east ? width - 1 - horizontal : horizontal)] !== color) missing++
            })
            if (missing) errors.push(`${label}: ${name} lost ${missing} pixels`)
          }
        }
      }
    }
    return errors
  }, actors)
  expect(failures).toEqual([])
})

test('review flags a hidden outfit and opens the exact mirrored strike on desktop and phone', async ({ page }, info) => {
  await page.goto('/marionette.html')
  await page.getByLabel('Layer', { exact: true }).selectOption('outfit')
  await page.getByLabel('Visible').uncheck()
  await page.getByRole('button', { name: 'Review' }).click()
  await expect(page.locator('[data-frame]')).toHaveCount(actors.length * 5)
  await page.getByLabel('Flagged only').check()
  await expect(page.getByText('Idle differs from original')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Halfling' })).toBeHidden()
  await page.getByLabel('Flagged only').uncheck()
  await page.getByTitle('Face east').click()
  await page.getByLabel('Motion').selectOption('Cast')
  await expect(page.getByLabel('Equipment')).toHaveValue('empty')
  await page.getByLabel('Equipment').selectOption('dual')
  const strike = page.locator('[data-frame="halfling-3"]')
  for (const width of [1536, 390]) {
    await page.setViewportSize({ width, height: 850 })
    await strike.scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    await page.screenshot({ path: info.outputPath(`review-${width}.png`) })
  }
  const expected = await strike.evaluate((element: HTMLCanvasElement) => element.toDataURL())
  await strike.click()
  await expect(page.getByLabel('Ancestry')).toHaveValue('halfling')
  await expect(page.locator('output')).toHaveText('208 ms / contact')
  expect(await page.locator('canvas.cell').evaluate((element: HTMLCanvasElement) => element.toDataURL())).toBe(expected)
})

test('Review opens a female outfit at contact and keeps separate rig edits', async ({ page }) => {
  await page.goto('/marionette.html?review')
  await page.getByLabel('Gender').selectOption('feminine')
  await page.getByLabel('Ancestry').selectOption('elf')
  await page.getByLabel('Equipment').selectOption('dual')
  const outfits = catalog({ ancestry: 'elf', gender: 'feminine' }).options.outfit
  await expect(page.locator('[data-frame]')).toHaveCount(outfits.length * 5)
  const strike = page.locator('[data-frame="elf-mantle-3"]')
  const expected = await strike.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  await strike.click()
  await expect(page.getByLabel('Gender')).toHaveValue('feminine')
  await expect(page.getByLabel('outfit', { exact: true })).toHaveValue('mantle')
  await expect(page.locator('output')).toHaveText('208 ms / contact')
  expect(await page.locator('canvas.cell').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).toBe(expected)
  await page.getByTitle('fabric crimson').click()
  await page.getByLabel('outfit', { exact: true }).selectOption('light-armor')
  await page.getByTitle('fabric teal').click()
  await page.getByLabel('Gender').selectOption('masculine')
  await page.getByLabel('Gender').selectOption('feminine')
  await expect(page.getByTitle('fabric teal')).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('outfit', { exact: true }).selectOption('mantle')
  await expect(page.getByTitle('fabric crimson')).toHaveAttribute('aria-pressed', 'true')
})

test('Human workshop edits and round-trips a mirrored bind pose', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 1536, height: 860 })
  await page.goto('/marionette.html')
  const canvas = page.locator('canvas.cell')
  await page.getByLabel('Bind pose').check()
  await page.getByTitle('Face east').click()
  const box = (await canvas.boundingBox())!
  const left = box.x + box.width * (1 - 79 / 192), top = box.y + box.height * 92 / 128
  await page.mouse.move(left, top)
  await page.mouse.down()
  await page.mouse.move(left - box.width / 96, top)
  await page.mouse.up()
  const horizontal = page.getByRole('spinbutton', { name: 'X', exact: true })
  await expect(horizontal).toHaveValue('-13')
  await page.getByTitle('Undo').click()
  await expect(horizontal).toHaveValue('-15')
  await page.getByLabel('Layer', { exact: true }).selectOption('weapon')
  await page.getByTitle('Bring forward').click()
  await page.getByLabel('Visible').uncheck()
  const pending = page.waitForEvent('download')
  await page.getByText('Export', { exact: true }).click()
  const file = await (await pending).path()
  const data = JSON.parse(await readFile(file, 'utf8'))
  expect(data.order.indexOf('weapon')).toBeGreaterThan(data.order.indexOf('support'))
  await page.getByTitle('Reset project').click()
  await expect(page.getByLabel('Visible')).toBeChecked()
  await page.getByLabel('Import', { exact: true }).setInputFiles(file)
  await expect(page.getByLabel('Visible')).not.toBeChecked()
  expect(errors).toEqual([])
})

test('Human previews play, scrub and fit at desktop and phone sizes', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/marionette.html')
  const canvas = page.locator('canvas.cell')
  const pixels = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
  for (const width of [1536, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(canvas).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    expect(await canvas.evaluate((element: HTMLCanvasElement) => {
      const parent = element.parentElement!.getBoundingClientRect(), box = element.getBoundingClientRect()
      const data = element.getContext('2d')!.getImageData(0, 0, element.width, element.height).data
      let count = 0
      for (let offset = 3; offset < data.length; offset += 4) if (data[offset]) {
        const left = box.left + (Math.floor(offset / 4) % element.width) * box.width / element.width
        if (left < parent.left || left >= parent.right) return false
        count++
      }
      return count > 1000
    })).toBe(true)
    await page.screenshot({ path: info.outputPath(`workshop-${width}.png`), fullPage: true })
  }
  await page.getByLabel('Bones').uncheck()
  for (const name of ['A · Smooth', 'B · Pixel', 'C · Key poses']) {
    await page.getByText(name, { exact: true }).click()
    const before = await pixels()
    await page.getByTitle('Play', { exact: true }).click()
    await expect(page.locator('[data-gesture]')).toHaveCount(1)
    await expect.poll(pixels).not.toBe(before)
    await page.getByTitle('Pause').click()
    await page.getByRole('slider').press('Home')
    await expect(page.locator('output')).toHaveText('0 ms')
  }
  expect(errors).toEqual([])
})
