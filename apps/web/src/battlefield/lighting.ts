import { marginX, marginY } from '../sheet/gm-perimeter'
import { fixturePosition } from '../sheet/gm-light-model'
import { grades, lightLayout, shadowLayout } from '../sheet/GmLighting'
import { shadowLamps, surfaceField } from '../sheet/gm-surface-light'
import { density, paintLightFilm, type Film } from '../sheet/gm-light-film'
import { paint, type Plate } from './plates'
import type { BattlefieldScene } from './scene'

// An uncontrolled mineral can catch and scatter ambient light. Explicit
// fixture controls and the public projection take precedence over this accent.
export function mineral(scene: BattlefieldScene, id: number) {
  const actor = scene.light.actors.find((a) => a.id === id)
  if (!actor || !scene.lighting || scene.lighting.level === 'off' || actor.controlled || actor.windowLight === false)
    return
  if (actor.scenery !== 'amethyst' && actor.scenery !== 'crystal') return
  return { id, ...fixturePosition(actor), radius: 1.84, color: actor.scenery === 'crystal' ? '#69ddfa' : '#c999ff' }
}

export function lightPlates(scene: BattlefieldScene, plates: Plate[]) {
  const { light, lighting, surface, columns, rows, pitch, panes } = scene
  if (!lighting) return
  const { actors, optical: field, ground } = light
  const { windows, blooms, smooth } = lightLayout(light, lighting, panes)
  const cold = new Set<number>()
  field.emitters.forEach((emitter, index) => {
    const host = actors.find(actor => actor.id === emitter.carrier)
    if (['monolith', 'crystal', 'amethyst', 'stormShard', 'orrery', 'starOwl'].includes(host?.scenery ?? '') ||
      ['moon', 'torch-frigidflame', 'moonlit-blade'].includes(emitter.source.id)) cold.add(index)
  })
  const minerals = actors.flatMap(actor =>
    actor.scenery === 'amethyst' || actor.scenery === 'crystal' ? (mineral(scene, actor.id) ?? []) : [],
  )
  const film: Film = { field, ground, lighting, surface, columns, rows, actors, cold, offsets: light.offsets,
    lights: light.lights, windows, decorations: [...blooms, ...minerals] }
  const lamps = lighting.dim?.length || (lighting.ambient ?? 'lit') !== 'lit' ? shadowLamps(surfaceField(film)) : []
  const sun =
    (lighting.ambient ?? 'lit') === 'lit' &&
    !lighting.dim?.length &&
    ['desert', 'forest', 'snow', 'jungle', 'swamp', 'station'].includes(lighting.profile)
  if (lighting.level !== 'off')
    for (const cast of shadowLayout({ data: light, contacts: scene.contacts, lamps, sun, soft: lighting.level === 'soft' })) {
      if (!cast?.source) continue
      const { x, y, length, radius, source, a, opacity } = cast
      const theta = (source.angle * Math.PI) / 180
      const tilt = Math.atan2(Math.sin(theta) * pitch, Math.cos(theta))
      const stretch = Math.hypot(Math.cos(theta), Math.sin(theta) * pitch)
      plates.push({
        key: 'cast' + a.id,
        art: 'cast' + lighting.profile,
        source: () => {
          const ctx = paint(96, 96)
          const gradient = ctx.createRadialGradient(17, 48, 1, 48, 48, 48)
          const color = grades[lighting.profile][2]
          gradient.addColorStop(0, color + 'ef')
          gradient.addColorStop(0.44, color + '8f')
          gradient.addColorStop(1, color + '00')
          ctx.fillStyle = gradient
          ctx.fillRect(0, 0, 96, 96)
          return ctx.canvas
        },
        x,
        y: y * pitch,
        ax: 0.065,
        ay: 0.5,
        z: -1,
        w: length * stretch,
        h: (2 * radius * pitch) / stretch,
        angle: (tilt * 180) / Math.PI,
        alpha: opacity * source.opacity,
        smooth: true,
      })
    }
  return { film, smooth: smooth || minerals.length > 0, extended: !!scene.surroundings }
}

export function renderLight(film: Film, smooth: boolean, extended = false) {
  const { lighting, field, columns, rows } = film
  const mx = extended ? marginX : 0,
    my = extended ? marginY : 0
  const w = (columns + mx * 2) * density,
    h = (rows + my * 2) * density
  const ctx = paint(w, h)
  if (lighting.level !== 'off') {
    const [warm, cool] = grades[lighting.profile]
    const sky = ctx.createLinearGradient(
      mx * density,
      my * density,
      (mx + columns * 0.55) * density,
      (my + rows) * density,
    )
    sky.addColorStop(0, warm + '8f')
    sky.addColorStop(0.66, cool + '7a')
    sky.addColorStop(1, cool + 'd1')
    ctx.globalAlpha = (lighting.level === 'soft' ? 0.68 : 1) * (lighting.profile === 'cavern' ? 0.54 : 0.38)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = 1
  }
  if (smooth) {
    const local = paint(w, h)
    const image = local.createImageData(w, h)
    paintLightFilm(film, image.data, mx, my)
    local.putImageData(image, 0, 0)
    ctx.drawImage(local.canvas, 0, 0)
  } else {
    if (extended && lighting.ambient && lighting.ambient !== 'lit') {
      ctx.fillStyle = lighting.ambient === 'dark' ? '#090d2a96' : '#20244434'
      ctx.beginPath()
      ctx.rect(0, 0, w, h)
      ctx.rect(mx * density, my * density, columns * density, rows * density)
      ctx.fill('evenodd')
    }
    field.cells.forEach(({ condition }, i) => {
      if (condition === 'lit') return
      ctx.fillStyle = condition === 'dark' ? '#090d2a96' : '#20244434'
      ctx.fillRect((mx + (i % columns)) * density, (my + Math.floor(i / columns)) * density, density, density)
    })
  }
  return ctx.canvas
}
