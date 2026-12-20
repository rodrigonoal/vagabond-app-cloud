import { marginX, marginY } from '../sheet/gm-perimeter'
import { fixturePosition } from '../sheet/gm-light-model'
import { grades, lightLayout, shadowLayout } from '../sheet/GmLighting'
import { shadowLamps, surfaceField, surfaceSamples } from '../sheet/gm-surface-light'
import { pixels } from '../sheet/GmCutaway'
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

const furniturePixels = new Map<string, ImageData>()
let furnitureBytes = 0

async function receiverPixels(art: string, source: Plate['source']) {
  if (!source) return pixels(art)
  const cached = furniturePixels.get(art)
  if (cached) {
    furniturePixels.delete(art)
    furniturePixels.set(art, cached)
    return cached
  }
  const canvas = await source()
  const image = canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height)
  const budget = 2 * 1024 * 1024
  if (art.startsWith('furniture/') && image.data.byteLength <= budget && !furniturePixels.has(art)) {
    while (furnitureBytes + image.data.byteLength > budget) {
      const [oldest, previous] = furniturePixels.entries().next().value!
      furnitureBytes -= previous.data.byteLength
      furniturePixels.delete(oldest)
    }
    furniturePixels.set(art, image)
    furnitureBytes += image.data.byteLength
  }
  return image
}

async function lightWheel(image: ImageData, wheel: number[]) {
  const {width, height, data} = image
  if (width !== 94 || height !== 81) return
  const ink = (await pixels('cart')).data
  const navy = (index: number) => ink[index] === 16 && ink[index+1] === 21 && ink[index+2] === 47
  for (let row = 46; row <= 72; row++) for (let column = 52; column <= 78; column++) {
    if ((column-65)**2 + (row-59)**2 >= 14**2) continue
    const pixel = (row*width+column)*4
    if (!data[pixel+3] || !navy(pixel) || !navy(pixel+4) || !navy(pixel+width*4)) continue
    const edge = !navy(pixel-4) || !navy(pixel-width*4) || !navy(pixel-width*8)
    const strength = (edge ? 1.9 : .12) * Math.min(1, (73-row)/15)
    const position = (column-52)/13
    const stop = Math.min(1, Math.floor(position))
    for (let component = 0; component < 3; component++) {
      const offset = stop*3+component
      data[pixel+component] += strength*(wheel[offset]+(wheel[offset+3]-wheel[offset])*(position-stop))
    }
  }
}

function shadeReceivers(field:ReturnType<typeof surfaceField>, scene:BattlefieldScene, plates:Plate[]) {
  const actors=new Map(scene.light.actors.map(actor=>[actor.id,actor]))
  const side=5
  const channel=(value:number)=>Math.max(0,Math.min(255,Math.round(value)))
  for (const [index,plate] of plates.entries()) {
    if (plate.receiver===undefined) continue
    const actor=actors.get(plate.receiver)
    if (!actor) continue
    const height=plate.h
    const {sample,uniform}=surfaceSamples(field,actor,height ? {
      x:plate.x-(plate.ax??0)*plate.w,
      y:(plate.y-(plate.ay??1)*height)/scene.pitch,
      width:plate.w, height, mirrored:plate.flip,
    } : undefined)
    if (uniform) {
      const [red,green,blue]=sample(.5,.5)
      plate.tint=channel(red)*65536+channel(green)*256+channel(blue)
      continue
    }
    const mesh=new Uint16Array(side*side*3)
    for (let row=0;row<side;row++) for (let column=0;column<side;column++) {
      const rgb=sample(column/(side-1),row/(side-1))
      for (let component=0;component<3;component++) mesh[(row*side+column)*3+component]=Math.round(rgb[component]/4)*4
    }
    const {art,source}=plate
    const wheel = actor.scenery === 'cart' ? [52,65,78].flatMap(column =>
      sample(column/94,59/81,true).map(value => Math.round(value/4)*4)) : []
    const shaded = {...plate,tint:0xffffff,art:art+'/receiver/'+String.fromCharCode(...mesh,...wheel)}
    plates[index]=shaded
    shaded.source=async()=>{
      const original=await receiverPixels(art,source)
      const {width,height}=original
      const ctx=paint(width,height)
      const image=source && !art.startsWith('furniture/') ? original : new ImageData(original.data.slice(),width,height)
      const data=image.data
      for (let row=0;row<height;row++) {
        const down=(row+.5)*(side-1)/height, top=Math.floor(down), dy=down-top
        for (let col=0;col<width;col++) {
          const pixel=(row*width+col)*4
          if (!data[pixel+3]) continue
          const across=(col+.5)*(side-1)/width, left=Math.floor(across), dx=across-left
          const snow=data[pixel+2]>195 && data[pixel+1]>175 && data[pixel+2]>=data[pixel]
          const metal=!snow && data[pixel+2]>100 && Math.abs(data[pixel]-data[pixel+2])<21
          const response=snow ? .71 : metal ? 1.16 : 1
          for (let component=0;component<3;component++) {
            const start=(top*side+left)*3+component, below=start+side*3
            const upper=mesh[start]+dx*(mesh[start+3]-mesh[start])
            const lower=mesh[below]+dx*(mesh[below+3]-mesh[below])
            data[pixel+component]*=1+response*((upper+(lower-upper)*dy)/255-1)
          }
        }
      }
      if (wheel.some(Boolean)) await lightWheel(image,wheel)
      ctx.putImageData(image,0,0)
      return ctx.canvas
    }
  }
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
  const tabletop = new Set<number>()
  if (lighting.level!=='off') for (const plate of plates) if (plate.glow) {
    film.decorations.push(plate.glow)
    tabletop.add(plate.glow.id)
  }
  const receivers = surfaceField(film)
  if (pitch!==1 && lighting.level!=='off') shadeReceivers(receivers,scene,plates)
  const lamps = lighting.dim?.length || (lighting.ambient ?? 'lit') !== 'lit'
    ? shadowLamps(receivers).filter(lamp=>!tabletop.has(lamp.id)) : []
  const casts = import.meta.env.DEV ? new Map<number,{from?:number;angle:number;length:number}>() : undefined
  const sun =
    (lighting.ambient ?? 'lit') === 'lit' &&
    !lighting.dim?.length &&
    ['desert', 'forest', 'snow', 'jungle', 'swamp', 'station'].includes(lighting.profile)
  if (lighting.level !== 'off' && (pitch === 1 || casts))
    for (const cast of shadowLayout({ data: light, contacts: scene.contacts, lamps, sun, soft: lighting.level === 'soft' })) {
      if (!cast?.source) continue
      const { x, y, length, radius, source, a, opacity } = cast
      const theta = (source.angle * Math.PI) / 180
      const tilt = Math.atan2(Math.sin(theta) * pitch, Math.cos(theta))
      const stretch = Math.hypot(Math.cos(theta), Math.sin(theta) * pitch)
      casts?.set(a.id,{from:source.id,angle:tilt,length:length*stretch})
      if (pitch < 1) continue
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
  const localLight = field.emitters.length > 0 || film.decorations.length > 0
  return { film, receivers, casts, smooth: smooth || (lighting.level !== 'off' && !scene.hex && localLight), extended: !!scene.surroundings }
}

export function renderLight(film: Film, smooth: boolean, extended = false, raster?: Uint8ClampedArray<ArrayBuffer>) {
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
    const image = raster ? new ImageData(raster,w,h) : local.createImageData(w, h)
    if (!raster) paintLightFilm(film, image.data, mx, my)
    if (import.meta.env.DEV) Object.assign(ctx.canvas,{lightPass:(x:number,y:number)=>
      image.data[4*(Math.floor((y+my)*density)*w+Math.floor((x+mx)*density))+3]})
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
