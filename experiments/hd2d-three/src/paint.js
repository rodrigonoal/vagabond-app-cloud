import { adventurer } from '../../../apps/web/src/art/adventurer'
import { nativeSize } from '../../../apps/web/src/art/miniature'
import { creature, creatureCanvas } from '../../../apps/web/src/art/creatures'
import { pixels, portraitHeight, headroom } from '../../../apps/web/src/art/pixels'
const plates = new Map([
  ['ogre', '/miniatures/ogre.webp'],
  ['alligator-crocodile', '/miniatures/alligator-crocodile.webp'],
])
function canvasOf(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export async function composePixels(actor, east) {
  let canvas, bounds, emitter, weaponMask, weapon
  if (plates.has(actor.profile)) {
    const img = new Image()
    img.src = plates.get(actor.profile)
    await img.decode()
    canvas = canvasOf(img.width, img.height)
    const ctx = canvas.getContext('2d', { willReadFrequently:true })
    if (east) ctx.setTransform(-1,0,0,1,img.width,0)
    ctx.drawImage(img,0,0)
    bounds = {left:2, top:2, right:img.width-2, bottom:img.height-2}
  } else {
    const [width,height] = actor.portrait ? [nativeSize(actor.portrait),portraitHeight] : creatureCanvas(actor.profile)
    canvas = canvasOf(width,height)
    const brush = pixels(canvas.getContext('2d', { willReadFrequently:true }))
    const mirror = x => east ? width - 1 - x : x
    const luminous = canvasOf(width,height)
    const glow = luminous.getContext('2d')
    const stamp = (x,y,color) => {
      glow.fillStyle=color
      glow.fillRect(mirror(x+brush.inset),y+brush.rise,1,1)
    }
    if (actor.portrait) {
      adventurer({
        ...brush,
        litHands: actor.portrait.left==='torch' ? {left:0} : undefined,
        handLight: actor.portrait.left==='torch' ? {left:'warm'} : undefined,
        emitter: (_source,x,y) => { emitter = [mirror(x+brush.inset),y+brush.rise] },
        luminous: (_source,x,y) => stamp(x,y,'#fff0b0'),
        weapon: actor.imbue ? (plate,x,y,_tx,_ty,pigment) => {
          if (plate.item==='sword' && pigment > 1) {
            stamp(x,y,'#8dcfff')
            const point=[mirror(x+brush.inset),y+brush.rise]
            if(!weapon || point[1]<weapon[1]) weapon=point
          }
        } : undefined,
      }, actor.portrait)
    } else creature(brush, actor.profile)
    bounds = brush.finish(east)
    if (emitter || actor.imbue) weaponMask = luminous
  }
  if(weaponMask) {
    const glow=weaponMask.getContext('2d')
    glow.globalCompositeOperation='destination-in'
    glow.drawImage(canvas,0,0)
    glow.globalCompositeOperation='source-over'
    glow.globalAlpha=.27
    glow.drawImage(canvas,0,0)
  }
  return { canvas, bounds, emitter, weapon, weaponMask, grounded:canvas.height===portraitHeight && !plates.has(actor.profile) }
}
