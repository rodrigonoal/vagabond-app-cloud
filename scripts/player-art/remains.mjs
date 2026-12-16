// Offline conversion of illustrated monster sheet cells. Never executed in the browser.
import { PNG } from 'pngjs'
import { readFileSync, writeFileSync } from 'node:fs'

pack('impacts', 40, 40, [['impacts', 3, 3]])
pack('remains', 80, 48, [
  ['prototype', 2, 2],
  ['families', 4, 4, [[0,323,622,913,1254],[0,325,626,905,1254],[0,331,619,905,1254],[0,303,618,925,1254]]],
  ['special', 4, 3],
  ['mythic', 4, 4],
  ['distinct', 4, 3],
])

function pack(name, width, height, sources) {
const count = sources.reduce((n, [, cols, rows]) => n + cols * rows, 0)
const atlas = new PNG({width, height: count * height})
let slot = 0
for (const [sheet, cols, rows, cuts] of sources) {
  const img = PNG.sync.read(readFileSync('docs/sprite-studies/production/combat/' + sheet + '.png'))
  const {data, width:w, height:h} = img
  for (let cell = 0; cell < cols * rows; cell++, slot++) {
    const col = cell % cols, row = Math.floor(cell / cols)
    const x0 = cuts?.[row][col] ?? Math.round(col * w / cols), y0 = Math.round(row * h / rows)
    const x1 = cuts?.[row][col+1] ?? Math.round((col + 1) * w / cols), y1 = Math.round((row + 1) * h / rows)
    let left=x1, top=y1, right=x0, bottom=y0
    for (let y=y0; y<y1; y++) for (let x=x0; x<x1; x++) {
      if (data[4*(y*w+x)+3] < 180) continue
      left=Math.min(x,left); top=Math.min(y,top); right=Math.max(x,right); bottom=Math.max(y,bottom)
    }
    if (left<=x0 || right>=x1-1 || top<=y0 || bottom>=y1-1 || right<=left) throw Error('Check margins: '+sheet+' '+cell)
    const scale=Math.min(width/(right-left+1),height/(bottom-top+1))
    const dx=Math.round((width-(right-left+1)*scale)/2), dy=Math.round((height-(bottom-top+1)*scale)/(name==="impacts"?2:1))
    const bins = Array.from({length: width*height},()=>[0,0,0,0,0])
    for(let y=top; y<=bottom; y++) for(let x=left; x<=right; x++) {
      const px=dx+Math.floor((x-left)*scale), py=dy+Math.floor((y-top)*scale)
      if(px>=width || py>=height) continue
      const bin=bins[py*width+px], i=4*(y*w+x)
      bin[4]++
      if(data[i+3]<170) continue
      for(let j=0;j<3;j++) bin[j]+=data[i+j]
      bin[3]++
    }
    bins.forEach(([r,g,b,n,total],i)=>{
      if(n && n>=.36*total) atlas.data.set([r,g,b].map(c=>Math.min(255,Math.round(c/n/8)*8)).concat(255),4*(slot*width*height+i))
    })
  }
}
const output='apps/web/src/assets/'+name+'.png'
const result=PNG.sync.write(atlas)
if(process.argv.includes('--check')) {
  if(!readFileSync(output).equals(result)) throw Error('Repack the illustrated remains')
} else writeFileSync(output,result)
}
