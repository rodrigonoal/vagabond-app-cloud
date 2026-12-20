import { washes } from '../sheet/gm-environment'
import { pixels } from '../sheet/GmCutaway'
import { materialBorders } from '../sheet/GmMasonry'
import { GmLandscape, landscape, railStrips } from '../sheet/GmLandscape'
import { weatherMarks } from '../sheet/GmWeathering'
import { distantScenery } from '../sheet/GmSurroundings'
import { extent, marginX, marginY } from '../sheet/gm-perimeter'
import type { BattlefieldScene } from './scene'
import { paint, type Plate } from './plates'

const sources = new Map<string, Promise<string>>()
// SVG images loaded through Image.decode cannot request external resources.
// Only the bundled illustrations in the authored vector patterns are inlined.
function embedded(path: string) {
  let pending = sources.get(path)
  if (!pending) {
    pending = fetch(path).then(async (response) => {
      if (!response.ok) throw Error('Missing ground illustration ' + path)
      const blob = await response.blob()
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
      })
    })
    pending.catch(() => sources.delete(path))
    sources.set(path, pending)
  }
  return pending
}

// A vector material, never a mounted board. The layout supplies only terrain
// contours, shore gradients, erosion, hull and cut edges. Every movable
// plate, wear mark, light, grid, actor and effect remains independently keyed.
async function vectorMaterial(scene: BattlefieldScene, plan: NonNullable<ReturnType<typeof landscape>>) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const {
    columns,
    rows,
    pitch,
    surface,
    surroundings,
    placement: { masonry },
  } = scene
  const area = surroundings ? extent(columns, rows) : { x: 0, y: 0, width: columns, height: rows }
  const scale = Math.min(56, 3072 / area.width, 3072 / (area.height * pitch))
  const ctx = paint(Math.round(area.width * scale), Math.round(area.height * pitch * scale))
  const board = { surface, columns, rows, extended: !!surroundings }
  const markup = renderToStaticMarkup(
    <GmLandscape board={board} layout={masonry} plan={plan} pitch={pitch} deckOnly weather={false} />,
  )
  const files = [...new Set(markup.match(/\/environment\/[\w-]+\.png/g))]
  const data = await Promise.all(files.map(embedded))
  const xml = markup
    .slice(markup.indexOf('<svg'))
    .replace(
      /viewBox="[^"]+"/,
      'xmlns="http://www.w3.org/2000/svg" width="' +
        ctx.canvas.width +
        '" height="' +
        ctx.canvas.height +
        '" viewBox="' +
        [area.x, area.y, area.width, area.height].join(' ') +
        '"',
    )
    .replace(/\/environment\/[\w-]+\.png/g, (path) => data[files.indexOf(path)])
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    ctx.drawImage(img, 0, 0)
    return ctx.canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const landscapeEdge = '25,24,34'

function fade(w: number, h: number, outdoor: boolean) {
  const ctx = paint(w * 6, h * 6)
  for (const [horizontal, size, margin] of [
    [true, w, marginX],
    [false, h, marginY],
  ] as const) {
    const gradient = ctx.createLinearGradient(
      0,
      0,
      horizontal ? ctx.canvas.width : 0,
      horizontal ? 0 : ctx.canvas.height,
    )
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        offset = ((1 - t * 0.85) * margin) / size
      const color = 'rgba(' + landscapeEdge + ',' + (t * t * (3 - 2 * t)) ** (outdoor ? 1.38 : 1) + ')'
      gradient.addColorStop(offset, color)
      gradient.addColorStop(1 - offset, color)
    }
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }
  return ctx.canvas
}

export function terrainLayers(scene: BattlefieldScene, plates: Plate[]) {
  const {
    columns,
    rows,
    pitch,
    surface,
    surroundings: kind,
    placement: { masonry: layout },
  } = scene
  const board = { surface, columns, rows, extended: !!kind }
  const plan = landscape(layout, board)
  if (!plan?.rail)
    materialBorders(layout, board).forEach(({ art, x, y, w, h }, i) => {
      plates.push({ key: 'join' + i, art, x, y: y * pitch, z: -4, w, h: h * pitch, ay: 0 })
    })
  if (!plan || !surface) {
    for (const [key, art] of layout.materials) {
      const [x, y] = key.split(',').map(Number)
      // Preserve the global tile phase when painting disconnected patches
      // on boards without organic contour geometry.
      plates.push({
        key: 'paving/' + key,
        art: ['tile', art, x % 4, y % 4].join('/'),
        x,
        y: y * pitch,
        z: -10,
        w: 1.003,
        h: pitch + 0.003,
        ay: 0,
        source: async () => {
          const data = await pixels(art),
            ctx = paint(Math.ceil(data.width / 4), Math.ceil(data.height / 4))
          ctx.putImageData(data, -Math.floor(((x % 4) * data.width) / 4), -Math.floor(((y % 4) * data.height) / 4))
          ctx.fillStyle = washes[art]
          ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
          return ctx.canvas
        },
      })
    }
    return false
  }
  const area = kind ? extent(columns, rows) : { x: 0, y: 0, width: columns, height: rows }
  const key = JSON.stringify([
    board,
    pitch,
    layout.cutaway,
    [...layout.materials],
    [...layout.decks.keys()],
    [...layout.karst],
    layout.props.get('gangway'),
    !!plan.rail,
  ])
  const base = { x: area.x, y: area.y * pitch, w: area.width, h: area.height * pitch, ay: 0 }
  plates.push({ ...base, key: 'land', art: 'land/' + key, z: -12, source: () => vectorMaterial(scene, plan) })
  if (plan.rail) {
    const vertical = plan.vertical
    const strips = railStrips(plan.rail, layout.props.get('gangway')?.x)
    strips.forEach(({ x, y, height, slope, texture, offset, reflection }, i) => {
      const skew = Math.atan(vertical ? slope / pitch : slope * pitch)
      const u = x - 0.025,
        v = y + offset - 0.025 * slope + (reflection ? height : 0)
      plates.push({
        key: 'rail/' + i,
        art: texture,
        x: vertical ? v : u,
        y: (vertical ? rows - u : v) * pitch,
        w: (1.05 * (vertical ? pitch : 1)) / Math.cos(skew),
        h: height * (vertical ? 1 : pitch) * (reflection ? -1 : 1),
        skew,
        angle: vertical ? -90 : 0,
        ay: 0,
        z: reflection ? -8 : texture === 'gunwale' ? -4.1 : -4.2,
        alpha: reflection,
      })
    })
  }
  for (const { key, id, x, y, w, alpha, n } of weatherMarks({ layout, base: plan.base, columns, rows }).marks) {
    if (layout.karst.has(Math.floor(x) + ',' + Math.floor(y))) continue
    plates.push({
      key: 'wear/' + key,
      art: id,
      x,
      y: y * pitch,
      z: -9,
      w,
      h: w * 0.58 * pitch,
      ax: 0.5,
      ay: 0.28 / 0.58,
      alpha,
      flip: !(n & 1),
    })
  }
  if (kind) {
    const outside = distantScenery({
      columns,
      rows,
      pitch,
      surface,
      kind,
      tokens: scene.exterior,
      lighting: scene.lighting,
    })
    if (kind === 'desert') {
      const dunes = outside
        .filter((p) => p.id === 'cactus' && (p.x < -2 || p.x > columns + 1 || p.y < -2 || p.y > rows + 1))
        .slice(0, 3)
      dunes.forEach((p, i) =>
        plates.push({
          key: 'dune/' + i,
          art: 'dune',
          x: p.x + p.width / 2,
          y: (p.y + p.height - 0.1) * pitch,
          w: p.width * 2.7,
          h: p.height * pitch,
          z: -8.5,
          ax: 0.5,
          ay: 0.5,
          source: () => {
            const ctx = paint(160, 80)
            ctx.translate(80, 40)
            ctx.scale(80, 80)
            ctx.fillStyle = '#ad583430'
            ctx.fill(new Path2D('M-1 .08 Q-.4 -.1 .18 -.42 Q.43 -.22 1 0 Q.12 .26 -1 .08'))
            ctx.fillStyle = '#ffebb473'
            ctx.fill(new Path2D('M-1 .08 Q-.4 -.1 .18 -.42 L.3 -.35 Q-.14 -.03 -1 .08'))
            return ctx.canvas
          },
        }),
      )
    }
    for (const [i, p] of outside.entries()) {
      const { x, y, width: w, height: h } = p
      const distance = Math.hypot(
        Math.max(0, -x - w / 2, x + w / 2 - columns),
        pitch * Math.max(0, -y - h / 2, y + h / 2 - rows),
      )
      plates.push({
        key: 'apron/' + i,
        art: p.id,
        x,
        y: y * pitch,
        z: -8,
        w,
        h: h * pitch,
        ay: 0,
        alpha: kind === 'cavern' ? 1 : 1 - 0.26 * Math.min(1, distance / 5),
      })
    }
    plates.push({
      ...base,
      // Cover the projected lower edge of the recessed floor beneath the paint.
      h: base.h + 0.15,
      key: 'fade',
      art: ['fade', columns, rows, kind].join('/'),
      z: 2,
      smooth: true,
      source: () => fade(area.width, area.height, kind !== 'cavern'),
    })
  }
  return true
}
