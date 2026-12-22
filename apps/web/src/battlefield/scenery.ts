import { reliefVectors } from '@vagabond/domain/gm-relief'
import { reliefAccess } from '../sheet/GmRelief'
import { landscape } from '../sheet/GmLandscape'
import { runs } from './runs'
import { mineral } from './lighting'
import { naturalCourses } from '../sheet/GmSceneryArt'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { wallBays, wallSection } from '../sheet/GmMasonry'
import { masks, maskPixels } from '../sheet/gm-emission'
import { pixels } from '../sheet/GmCutaway'
import { sceneDepth } from '../sheet/gm-environment'
import { paint, type Plate } from './plates'
import { coversActor } from './occlusion'
import type { BattlefieldScene } from './scene'
import { stairGround, type StairFlight } from './terrain'

export function grade(shade?: string) {
  const scale = Number(shade?.match(/brightness\(([\d.]+)/)?.[1] ?? 1)
  return Math.round(255 * scale) * 0x10101
}

import { tableSupport } from '@vagabond/domain/gm-scenery-roles'

// Stained glass, lamps and hearths use the same local pixel keys as the
// authored plates. A change of pane mode replaces just the emission texture.
function illuminated(scene: BattlefieldScene, plates: Plate[], p: Plate, id: number) {
  if (p.z>2 && !p.art.startsWith('mask/')) p.receiver=id
  plates.push(p)
  if (p.art === 'furniture/yule' || p.art === 'yule') {
    if (scene.lighting?.level === 'off' || !scene.light.optical.emitters.some(e => e.carrier === id)) return
    // Key the star and the four baubles on the original 111 x 124 plate.
    plates.push({ ...p, receiver: undefined, key: p.key + '-light', art: 'mask/yule',
      z: p.z + .001, tint: 0xffffff, source: async () => {
        const img = await pixels('yule')
        const ctx = paint(img.width, img.height)
        const mask = ctx.createImageData(img.width, img.height)
        for (const [x, y, radius] of [[56, 13, 14], [77, 62, 6], [34, 81, 6], [60, 94, 6], [85, 94, 6]]) {
          for (let j = Math.max(0, y - radius); j <= y + radius; j++) for (let i = x - radius; i <= x + radius; i++) {
            const k = 4 * (j * img.width + i)
            const [r, g, b, a] = img.data.subarray(k, k + 4)
            if (a && r > 165 && r > b + 35) mask.data.set([255, g + 46, b + 14, a], k)
          }
        }
        ctx.putImageData(mask, 0, 0)
        const lit = paint(img.width, img.height)
        lit.shadowBlur = 7
        lit.shadowColor = '#ffb440'
        lit.drawImage(ctx.canvas, 0, 0)
        return lit.canvas
      } })
    return
  }
  const e = scene.light.emission.get(id)
  if (!e || !masks[p.art]) return
  const modes = mineral(scene, id) ? ['magic' as const] : ['lantern', 'sconce'].includes(p.art) ? [e.lamp] : e.panes
  if (!modes.length) return
  plates.push({
    ...p,
    receiver: undefined,
    key: p.key + '-light',
    art: 'mask/' + p.art + '/' + modes.join('-') + e.soft,
    z: p.z + 0.001,
    tint: 0xffffff,
    source: async () => {
      const img = await pixels(p.art)
      const ctx = paint(img.width, img.height)
      ctx.putImageData(new ImageData(maskPixels(p.art, modes, img.width, img.data), img.width, img.height), 0, 0)
      if (modes.every((mode) => mode === 'closed')) return ctx.canvas
      const lit = paint(img.width, img.height)
      lit.shadowBlur = ((e.soft ? 0.058 : 0.104) * img.width) / p.w
      lit.shadowColor = modes.includes('warm') ? '#ffab38c2' : '#95dfff60'
      lit.drawImage(ctx.canvas, 0, 0)
      return lit.canvas
    },
  })
}

export function structures(scene: BattlefieldScene, plates: Plate[]) {
  const {
    placement: { masonry, bar, focus, positioned },
    pitch,
    light,
  } = scene
  for (const token of positioned) {
    const piece = masonry.pieces.get(token.id)
    if (!piece) continue
    for (const point of piece.points) {
      const x = point.x + token.x,
        row = point.y + token.y
      const { wall, joins, across, along, inset, rear, exposed, deep } = wallSection(masonry, x, row)
      const end = (dy: number) => joins(0, dy) && !joins(-1, dy) && !joins(1, dy)
      const corner = across && along && (!joins(-1, 0) || !joins(1, 0) || end(-1) || end(1))
      const side =
        piece.type !== 'wall' && piece.points.length > 1 ? piece.points.some((p) => p.y > 0) : along && !across
      const key = 'wall/' + x + ',' + row
      const y = (row + 1 - light.ground.base(token, token)) * pitch
      const depth = sceneDepth(row, 1, 'object')
      const obscures = (width: number, rows: number, dx = 0) =>
        focus.some((p) => p.x + 1 > x + dx && p.x < x + dx + width && p.y < row && row - p.y <= rows)
      const shade = (dx = 0, dy = 0) => grade(light.panels.get(Math.floor(x + dx) + ',' + Math.floor(row + dy)))
      const seam = 1 / 72
      if (pitch === 1) {
        if (piece.type === 'arch' && point.y > 0) continue
        const tile = piece.type === 'wall' && wall(0, 1) ? 'cap' : piece.type
        const wide = tile === 'arch' && piece.points.some(part => part.x > 0)
        const sill = tile === 'arch' && (wide || wall(0, -1) || piece.points.some(part => part.y > 0))
        const span = wide ? 1.55 : tile === 'door' || tile === 'arch' ? 1.4 : tile === 'cap' && !wall(0, -1) ? 1.06 : 1.11
        plates.push({ key, art: `flat/${tile}/${span}/${sill}`, x: x + .5, y, z: depth,
          w: 1 + seam, h: 1 + seam, ax: .5, ay: 1, tint: shade(), source: async () => {
            const original = await pixels(tile)
            const source = paint(original.width, original.height)
            source.putImageData(original, 0, 0)
            const size = Math.round(original.width / span)
            const crop = paint(size, size)
            if (sill) crop.beginPath(), crop.rect(0, 0, size, original.height * .26), crop.clip()
            crop.drawImage(source.canvas, Math.round((size - original.width) / 2), sill ? 0 : size - original.height)
            return crop.canvas
          } })
        continue
      }
      if (piece.type !== 'wall') {
        if (point.x || point.y) continue
        const n = piece.points.length,
          open = piece.type === 'arch'
        const art =
          open && piece.doorway
            ? side
              ? 'sideLeaf'
              : piece.doorway === 'gate'
                ? 'ironGate'
                : rear
                  ? 'archNorth'
                  : 'cutSouth'
            : side || (open && !rear)
              ? 'door-side'
              : open
                ? 'arch'
                : 'oak-door'
        const w = side ? 1 : n,
          h = side ? n : 1
        const fade =
          obscures(w, 3) || (open && focus.some((p) => p.x >= x && p.x < x + w && p.y >= row && p.y < row + h))
        const z = depth + (side ? 2 * n : 0)
        const base = y + pitch * (h - 1) + seam
        const alpha = fade ? 0.31 : 1
        const leaf = art === 'door-side' && !side
        plates.push({
          key,
          receiver: token.id,
          art,
          x: x + (art === 'sideLeaf' ? 0.1 : side ? (open ? 0.05 : 0.26) : 0),
          y: base,
          z,
          w: art === 'sideLeaf' ? 0.8 : side ? (open ? 0.21 : 0.48) : leaf ? 0.29 : w,
          flip: art === 'sideLeaf' && x === 0,
          h: art === 'sideLeaf' ? h * pitch + 0.44 : art === 'cutSouth' ? 1.08 : side ? h * pitch : leaf ? 0.95 : 1.6,
          alpha,
        })
        if (open && !piece.doorway && !rear)
          for (const right of [false, true])
            plates.push({
              key: key + right,
              receiver: token.id,
              art: 'oak-post',
              x: x + (side ? 0.26 : right ? w - 0.18 : -0.32),
              y: base + (side ? h * pitch * (right ? -0.8 : 0.23) : 0),
              z,
              w: 0.52,
              h: 1.02,
              alpha,
            })
        continue
      }
      if (!exposed(0)) continue
      if (deep(0)) {
        plates.push({
          key,
          art: masonry.masonry ? 'cap' : 'wood',
          x,
          y,
          z: depth,
          w: 1 + seam,
          h: pitch + seam,
          tint: 0x684858,
        })
        continue
      }
      const first = !side && (!exposed(-1) || deep(-1))
      const z = depth + (inset && !first ? 1 : 0)
      const vertical = (dy: number) => wall(0, dy) && !joins(-1, dy) && !joins(1, dy)
      if (side && !vertical(-1)) {
        let rail = 1
        while (vertical(rail)) rail++
        const n = Math.max(1, Math.round(rail / 5))
        for (let i = 0; i < n; i++)
          plates.push({
            key: key + 'rail' + i,
            receiver: masonry.owners.get(x + ',' + Math.floor(row + ((i + .5) * rail) / n)) ?? token.id,
            art: masonry.masonry ? 'cap' : 'oak-side',
            x: x + 0.11,
            y: y + pitch * ((i * rail) / n - 1.04),
            ay: 0,
            z,
            w: 0.78,
            h: pitch * (rail / n + 0.2),
            tint: shade(0, ((i + 0.5) * rail) / n),
            alpha: obscures(1, 1) ? 0.31 : 1,
          })
      }
      if (first) {
        const { count, span, sign, image } = wallBays(masonry, x, row, bar)
        for (let i = 0; i < count; i++) {
          const dx = (i + 0.5) * span
          const owner = masonry.owners.get(Math.floor(x + dx) + ',' + row) ?? token.id
          illuminated(
            scene,
            plates,
            {
              key: key + 'bay' + i,
              art: image(i),
              x: x + i * span,
              y: y + seam,
              z,
              w: span + seam,
              h: rear ? 1.99 : 0.68,
              tint: shade(dx),
              alpha: obscures(span, rear ? 3 : 1, i * span) ? (rear ? 0.31 : 0.42) : 1,
            },
            owner,
          )
        }
        if (sign >= 0)
          plates.push({
            key: key + 'sign',
            receiver: masonry.owners.get(Math.floor(x + (sign + .5) * span) + ',' + row) ?? token.id,
            art: 'ale-sign',
            x: x + (sign + 0.5) * span,
            ax: 0.5,
            y: y - 0.73,
            w: 1.05,
            z: z + 0.01,
            tint: shade(),
          })
      }
      if (corner) {
        const junction = joins(0, -1) && joins(0, 1),
          tall = inset && !junction
        if (!masonry.masonry)
          plates.push({
            key: key + 'post',
            art: 'oak-post',
            x: x + (tall ? (joins(1, 0) ? -0.22 : 0.12) : 0.05),
            y: y + (!rear && junction ? 0.28 * pitch : seam),
            w: tall ? 1.1 : 0.9,
            h: tall ? 2.64 : rear ? 2.08 : 1.1,
            z: z + 0.02,
            tint: shade(),
            alpha: obscures(1, rear ? 3 : 2) ? (rear ? 0.31 : 0.42) : 1,
          })
        if ((bar || masonry.stoneHall) && rear)
          illuminated(
            scene,
            plates,
            { key: key + 'sconce', art: 'sconce', x: x + 0.16, y: y - 0.72, w: 0.53, z: z + 0.03 },
            token.id,
          )
      }
    }
  }
}

export function contact() {
  const ctx = paint(96, 24)
  ctx.scale(4, 1)
  const shade = ctx.createRadialGradient(12, 12, 0, 12, 12, 12)
  shade.addColorStop(0, '#251226bb')
  shade.addColorStop(0.54, '#24152971')
  shade.addColorStop(1, '#24152900')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 24, 24)
  return ctx.canvas
}

function aperture(p: Plate, focus: BattlefieldScene['placement']['focus'], pitch: number, h: number, canopy: boolean) {
  const { w, x, y, flip } = p,
    art = p.art.replace('furniture/', '')
  p.silhouette = art
  const holes = focus
    .map((a) => [a.x + 0.5 - x, y - (a.y + 0.91) * pitch])
    .filter(([dx, dy]) => Math.abs(dx) < w / 2 + 0.24 && dy > 0 && dy <= h + 0.12)
  if (holes.length) {
    const ordinary = p.source
    p.art = 'opening/' + art + '/' + flip + JSON.stringify(holes)
    p.source = async () => {
      const img = await pixels(art),
        ctx = paint(img.width, img.height)
      if (ordinary) ctx.drawImage(await ordinary(), 0, 0)
      else ctx.putImageData(img, 0, 0)
      ctx.globalCompositeOperation = 'destination-in'
      ctx.scale(img.width / w, img.height / h)
      for (const [dx, dy] of holes) {
        if (!coversActor(p, img, h, x + dx, y - dy, .54, .86)) continue
        const cx = (flip ? 1 - (p.ax ?? 0) : (p.ax ?? 0)) * w + (flip ? -dx : dx),
          cy = (p.ay ?? 1) * h - dy - 0.33
        const fade = ctx.createRadialGradient(cx, cy, 0, cx, cy, 0.78)
        fade.addColorStop(0.32, '#0003')
        fade.addColorStop(0.67, '#0009')
        fade.addColorStop(1, '#000')
        ctx.fillStyle = fade
        ctx.fillRect(0, 0, w, h)
        if (canopy) {
          ctx.save()
          ctx.translate(cx, cy + 0.33)
          ctx.scale(0.92, 0.45)
          const opening = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
          opening.addColorStop(0.44, '#0000')
          opening.addColorStop(0.75, '#0006')
          opening.addColorStop(1, '#000')
          ctx.fillStyle = opening
          ctx.fillRect(-w * 2, -h * 3, w * 4, h * 6)
          ctx.restore()
        }
      }
      return ctx.canvas
    }
  }
}

// Soften the ink at the boundary of wet ground while keeping the painted highlights.
async function wetGround(art: string) {
  const img = await pixels(art)
  const ctx = paint(img.width, img.height)
  const copy = ctx.createImageData(img.width, img.height)
  copy.data.set(img.data)
  for (let i = 0; i < copy.data.length; i += 4) {
    const bright = copy.data[i + 1] / 255
    copy.data[i + 3] *= .12 + .64 * bright * bright
  }
  ctx.putImageData(copy, 0, 0)
  return ctx.canvas
}

async function floatingHull() {
  const img = await pixels('skiff')
  const ctx = paint(img.width, img.height)
  ctx.putImageData(img, 0, 0)
  const water = paint(img.width, img.height + 12)
  water.translate(0, img.height + 10)
  water.scale(1, -.36)
  water.globalAlpha = .23
  water.drawImage(ctx.canvas, 0, 0)
  water.resetTransform()
  water.globalAlpha = 1
  water.drawImage(ctx.canvas, 0, 0)
  // Refract the lower planks along a broken waterline, keeping the gunwale crisp.
  const scan = water.getImageData(0, 0, img.width, water.canvas.height)
  for (let y = 36; y < scan.height; y++) {
    const cutoff = 41 + Math.round(1.6 * Math.sin(y * .9))
    const shift = Math.round(Math.sin(y * 2.4) * 2)
    for (let x = 0; x < scan.width; x++) {
      const i = (y * scan.width + x) * 4
      const edge = cutoff + Math.sin(x * .23) * 1.4
      scan.data[i + 3] *= Math.max(.18, Math.min(1, (edge + 4 - y) / 8))
      if (Math.abs(y - edge) < 1 && scan.data[i + 3] && Math.sin(x * .32) > -.3)
        scan.data.set([145, 211, 221, 175], i)
    }
    water.clearRect(0, y, scan.width, 1)
    water.putImageData(scan, y > cutoff ? shift : 0, 0, 0, y, scan.width, 1)
  }
  return water.canvas
}

export function furnishings(scene: BattlefieldScene, plates: Plate[], stairs: StairFlight[]) {
  const {
    placement: { bar, positioned, variants, focus },
    columns,
    rows,
    pitch,
    light,
  } = scene
  const accessGround = stairGround(light.ground)
  const rail = scene.placement.masonry.props.has('hull') && landscape(scene.placement.masonry, scene)?.rail
  if (bar)
    plates.push({
      key: 'rug',
      art: bar.x < columns / 2 ? 'rug-wine' : 'rug-teal',
      ax: 0.5,
      ay: 0.5,
      x: columns / 2,
      y: rows * 0.54 * pitch,
      z: -7,
      w: Math.min(columns * 0.28, 5),
      h: Math.min(rows * 0.36, 5) * pitch,
      alpha: 0.71,
      tint: 0xede8e4,
    })
  for (const token of positioned) {
    const { id, scenery, width = 1, height = 1 } = token
    if (!scenery) continue
    if (rail && (scenery === 'hull' || scenery === 'gunwale')) continue
    if (scenery === 'basalt' && scene.placement.masonry.karst.has(token.x + ',' + token.y)) continue
    const base = gmScenery[scenery],
      variant = variants.get(id)
    const art = variant?.name ?? scenery
    const w = variant?.width ?? (base.bed ? Math.max(width + 0.25, base.width) : base.width)
    const h = variant?.height ?? base.height
    const prow =
      rail && scenery === 'prow' && scene.placement.masonry.materials.get(token.x + width + ',' + token.y) === 'sea'
    const x = token.x + width / 2 + (prow ? 0.54 : (variant?.offset ?? 0))
    const row = token.y - light.ground.base(token, token)
    const y = prow
      ? (row + height + 1.29) * pitch
      : scenery === 'ledge' && height > 1
        ? (row + 1) * pitch - 0.1
        : (row + height * 0.91) * pitch
    const key = 'prop' + id
    const z = sceneDepth(row, height, 'object')
    const flip = variant?.mirrored ?? token.mirrored
    if (runs(scene, plates, token, row, z)) continue
    if (scenery === 'footbridge' && height === 2 && width > 1) {
      plates.push({key,art:'deck/footbridge/'+width,x,ax:.5,y:(row+height+.12)*pitch,
        w:width+.24,h:(height+.24)*pitch,z:-4,flip,source:async()=>{
          const image=await pixels(scenery)
          const source=paint(image.width,image.height)
          source.putImageData(image,0,0)
          const rail=21
          const inner=image.width-2*rail
          const deck=paint(image.width+(width-1)*inner*3,image.height)
          deck.drawImage(source.canvas,0,0,rail,image.height,0,0,rail,image.height)
          for (let column=rail;column<deck.canvas.width-rail;column+=inner)
            deck.drawImage(source.canvas,rail,0,inner,image.height,column,0,inner,image.height)
          deck.drawImage(source.canvas,image.width-rail,0,rail,image.height,deck.canvas.width-rail,0,rail,image.height)
          return deck.canvas
        }})
      continue
    }
    if (base.layer === 'face' || base.layer === 'span') {
      const side = base.layer === 'span'
      plates.push({
        key,
        art,
        x: token.x - width * 0.01,
        y: (row + height * (side ? 0.19 : -0.25)) * pitch,
        ay: 0,
        w: width * 1.02,
        h: height * pitch * (side ? 0.82 : 1.08),
        z: -4,
        flip,
      })
      continue
    }
    const courses = naturalCourses(scenery, token.x, token.y, width, height, token.y - row, scene.surface === 'grass')
    if (courses) {
      courses.forEach(({ plate, center, front, wide, rise, phase, grove }, i) => {
        const part: Plate = {
          key: key + '/' + i,
          art: plate,
          x: token.x + center,
          y: front * pitch,
          ax: 0.5,
          w: wide,
          h: rise,
          z: sceneDepth(front, 0, 'object'),
          receiver: id,
          flip: !!(phase % 2),
          tint: grade(light.shades.get(id)),
        }
        aperture(part, focus, pitch, rise, grove)
        plates.push(part)
      })
      continue
    }
    if (scenery === 'skiff') {
      const span = Math.min(width, base.width)
      const waterline = (row + height * .63) * pitch
      plates.push({ key: key + 'wake', art: 'contact', source: contact, smooth: true, x, y: waterline,
        w: span * 1.07, h: .38, z: -4, ax: .5, ay: .5, alpha: .56 })
      plates.push({ key, art: 'floating/skiff', source: floatingHull, x, y: waterline,
        ax: .5, ay: 41 / 67, w: span, h: span * 67 / 122, z: -3, flip })
      continue
    }
    if (base.layer === 'floor' || scenery === 'stairs' || scenery === 'stoneSteps') {
      const steps = scenery === 'stairs' || scenery === 'stoneSteps'
      if (steps && light.ground.relief?.some(cell =>
        cell.x >= token.x - 1 && cell.x <= token.x + width && cell.y >= token.y - 1 && cell.y <= token.y + height &&
        reliefVectors.some(([dx, dy], i) => {
          const inside = (x: number, y: number) => x >= token.x && x < token.x + width && y >= token.y && y < token.y + height
          return (inside(cell.x, cell.y) || inside(cell.x + dx, cell.y + dy)) && reliefAccess(accessGround, cell, dx, dy, i)
        }))) continue
      // Older boards also marked level stone passages at the map edge with
      // snowy stairs. Preserve the editable marker but show a flat threshold.
      const levelExit = scenery === 'stoneSteps' && !token.facing && pitch < 1 && scene.surface === 'stone'
        && (token.x === 0 || token.x + width === scene.columns) && light.ground.relief?.length
        && !light.ground.relief.some(cell => cell.x >= token.x - 1 && cell.x <= token.x + width &&
          cell.y >= token.y - 1 && cell.y <= token.y + height)
      if (steps && !levelExit) {
        const side = token.facing === 'east' || token.facing === 'west' || (!token.facing && width > height)
        const bottom = (token.y - row) * pitch
        stairs.push({x:token.x + width / 2, y:token.y + height / 2,
          dx:side ? flip ? 1 : -1 : 0, dy:side ? 0 : token.facing === 'north' ? -1 : 1,
          width:(side ? height : width) * .94, run:(side ? width : height) * .88,
          top:bottom + .34, bottom, wood:scenery === 'stairs'})
        continue
      }
      const wet = scenery === 'puddle' || scenery === 'slush' || scenery === 'ruts'
      const span = Math.min(width, steps ? ((height * pitch + 0.1) * w) / h : w)
      plates.push({
        key,
        art: levelExit ? 'scree' : wet ? 'wet/' + art : art,
        source: wet ? () => wetGround(art) : undefined,
        x,
        y: (row + height / 2) * pitch,
        w: span,
        h: levelExit ? span * pitch * gmScenery.scree.native[1] / gmScenery.scree.native[0] : ((span * h) / w) * pitch,
        ax: 0.5,
        ay: 0.5,
        z: -4,
        flip,
      })
      continue
    }
    const slope = prow ? (-20 * Math.PI) / 180 : 0
    const p: Plate = {
      key,
      art,
      x,
      y,
      w: w / Math.cos(slope),
      h: variant || prow ? h : w * base.native[1] / base.native[0],
      skew: slope,
      ax: base.anchor[0],
      ay: base.anchor[1],
      z,
      flip,
      tint: grade(light.shades.get(id)),
    }
    // The diorama uses a quieter secondary palette for seating and tables.
    // Normalize once at the original resolution before any pixel magnification.
    if (
      pitch !== 1 && !['chest', 'cabinet', 'toolBench', 'retort', 'ledger', 'openTrunk', 'washstand'].includes(scenery) &&
      !masks[art]
    ) {
      p.art = 'furniture/' + art
      p.source = async () => {
        const img = await pixels(art),
          ctx = paint(img.width, img.height)
        const copy = ctx.createImageData(img.width, img.height)
        for (let i = 0; i < copy.data.length; i += 4) {
          const luma = img.data[i] * 0.213 + img.data[i + 1] * 0.715 + img.data[i + 2] * 0.072
          for (let c = 0; c < 3; c++) copy.data[i + c] = (0.81 * img.data[i + c] + 0.19 * luma) * 0.91 + 11.475
          copy.data[i + 3] = img.data[i + 3]
        }
        ctx.putImageData(copy, 0, 0)
        return ctx.canvas
      }
    }
    const low = scenery === 'table' || scenery === 'counter' || scenery === 'bench'
    if (low) p.silhouette = art
    else aperture(p, focus, pitch, h, scenery === 'oak' || scenery === 'pine')
    if (!prow)
      plates.push({
        key: key + 'foot',
        art: 'contact',
        source: contact,
        x,
        y,
        w: variant ? w * 0.91 : base.contact,
        h: 0.14,
        ax: 0.5,
        ay: 0.5,
        z: 1,
        smooth: true,
      })
    illuminated(scene, plates, p, id)
    if (variant?.name==='table' && scene.lighting?.profile==='tavern' && pitch!==1 &&
      light.actors.some(actor=>actor.id===id && !(actor.controlled ?? actor.lights!==undefined))) {
      const detailX=x+(flip?-1:1)*tableSupport.detailOffset
      const detailY=y-tableSupport.top
      plates.push({key:key+'-setting-shadow',art:'contact',source:contact,x:detailX,y:detailY,
        ax:.5,ay:.5,w:tableSupport.detailWidth,h:.08,z:z+.01,smooth:true})
      plates.push({key:key+'-setting',art:'lantern',x:detailX,y:detailY,ax:.5,flip,
        glow:{id,x:detailX+(flip?-1:1)*.19,y:token.y+height*.5,lift:tableSupport.top+.16,radius:1.85,color:'#ffb548'},
        w:tableSupport.detailWidth,h:tableSupport.detailWidth*28/42,z:z+.02})
    }
    if (variant?.clutter)
      illuminated(
        scene,
        plates,
        {
          key: key + 'detail',
          art: 'lantern',
          x: token.x + width * 0.42,
          y: (row + height) * pitch - 0.855,
          w: 0.62,
          h: 0.62 * 28 / 42,
          z: z + 1,
        },
        id,
      )
  }
}
