// Exercise three independent cloth regions on each full assembled character.
import { strict as assert } from 'node:assert'
import { writeFileSync as write, readFileSync as read } from 'node:fs'
import { api, out, render, sheet } from '../sprite-render.mjs'
import { sha } from './archive.mjs'
const ancestry = process.argv[2]
const book = JSON.parse(read('apps/web/src/art/atlas/laurewind.json'))[ancestry]
const plates = book.plates.split('\n\n')
const data = [], panels = [], options = ['fabric','secondaryColor','trimColor']
const fields = ['opqr','ABC','DEF']
const dir = out + '/' + ancestry + '/'
for (const [j,gender] of ['masculine','feminine'].entries()) {
  const b={ancestry,gender}
  const {options:o,defaults} = api.catalog(b)
  const plate = plates[j], {x,wrists} = book.suits[j]
  const masks = fields.map(chars=>[...plate].filter(k=>chars.includes(k)).length)
  assert.ok(masks.every(n=>n>20), 'tiny material '+masks)
  let seeded=0
  for(let i=0;i<384;i++) {
    const a=api.randomAppearance(b,i)
    if(a.outfit!=='laurewind')continue
    assert.deepEqual(api.normalizeAppearance(b,JSON.parse(JSON.stringify(a))),a)
    assert.equal(new Set(options.map(f=>a[f])).size,3)
    seeded++
  }
  assert.ok(seeded>0)
  const base={...defaults,outfit:'laurewind',fabric:'teal',secondaryColor:'indigo',trimColor:'crimson',beard:'none',detail:'plain'}
  const record={gender,masks,seeded,plate:sha(plate),wrists,x,variants:0,rendered:0,minimum:[Infinity,Infinity,Infinity]}
  for(const [h,hair] of o.hair.entries())for(const [k,gear] of [{},{right:'axe',both:true},{right:'sword',left:'shield'},{right:'bow',both:true}].entries()){
    const make=patch=>render({...b,...gear,appearance:{...base,hair,...patch}})
    const original=make({}),pixels=new Uint8Array(original.length)
    const row=[original]
    for(const [i,name] of options.entries()) {
      const sample=make({[name]:'pearl'})
      let n=0
      for(let pos=0;pos<sample.length;pos++) if(sample[pos]!==original[pos]) {
        assert.ok(original[pos] && sample[pos], 'alpha '+[gender,hair,k,name,pos])
        assert.equal(pixels[pos],0,'mask overlap '+[gender,hair,k,name,pos])
        pixels[pos]=i+1
        n++
      }
      record.minimum[i]=Math.min(record.minimum[i],n)
      if(!k)assert.ok(n>8,'dye hidden '+[gender,hair,name,n])
      row.push(sample)
      record.rendered++
    }
    if(!h)panels.push(row)
    record.variants++
    if(h===0)for(const [i,name] of options.entries())for(const color of o[name]) {
      const sample=make({[name]:color})
      for(let pos=0;pos<sample.length;pos++) if(sample[pos]!==original[pos])
        assert.equal(pixels[pos],i+1,'unregistered dye '+[gender,k,name,color,pos])
      record.rendered++
    }
  }
  // Old garments never use the new palette entries.
  for(const outfit of o.outfit.filter(v=>v!=='laurewind')) {
    const old=color=>render({...b,appearance:{...base,outfit,secondaryColor:color}})
    assert.deepEqual(old('pearl'),old('coal'))
  }
  data.push(record)
}
sheet(ancestry+'/swatches',panels,2)
console.log(ancestry,data.map(d=>[d.masks,d.minimum,d.seeded]))
write(dir+'swatches.json',JSON.stringify(data,null,2)+'\n')
