// Compare the native-scale source and composited head before integration.
import { look, poses } from './pack.mjs'
import { alphabet } from '../../../../../../scripts/player-art/indices.mjs'
import { fileURLToPath } from 'node:url'

process.env.ART_REVIEW = fileURLToPath(new URL('.',import.meta.url))
const {sheet, api} = await import('../../../../../../scripts/sprite-render.mjs')
const {fixed, palette} = api
const {skin,fabric,trimColor} = look.appearance
const cloth = palette[fabric]
const colors = [...fixed, cloth[0],cloth[1],cloth[1],cloth[2],'',...palette[skin]]
const width = 120
function preview(frame, head, front) {
  const values = new Uint32Array(width * api.portraitHeight)
  const brush = api.pixels({
    canvas: {width, height: api.portraitHeight}, clearRect() {},
    fillRect(x,y) { values[y*width+x] = parseInt(this.fillStyle.slice(1),16) },
  })
  const paint = (x,y) => {
    const key = frame.rows[y-frame.y][x-frame.x]
    const idx = (alphabet+'{}?<>:;,').indexOf(key)
    const color = colors[idx] ?? palette[trimColor][idx-73]
    if (color) brush.box(x,y,1,1,color)
  }
  frame.rows.forEach((row,v)=>[...row].forEach((_,u)=>paint(frame.x+u,frame.y+v)))
  if (head) api.miniature(brush,look,false,true)
  if (front) for (const [y,x1,x2] of [...frame.front, ...frame.fingers]) for(let x=x1;x<=x2;x++) paint(x,y)
  brush.finish(false)
  return values
}
function page(file,head,front,k) {
  const tiles = Object.values(poses).map(p=>preview(p,head,front))
  sheet(file,[tiles.slice(0,4),tiles.slice(4)],k,width)
}
page('isolated',false,false,2)
page('native',true,true,1)
page('enlarged',true,true,3)
