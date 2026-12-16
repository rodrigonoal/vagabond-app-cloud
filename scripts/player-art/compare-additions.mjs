import { api, out, render, sheet } from '../sprite-render.mjs'
import { ancestryIds } from './archive.mjs'
import assert from 'node:assert/strict'
import { writeFileSync as write } from 'node:fs'

const ancestry = process.argv[2]
assert.ok(ancestryIds.includes(ancestry))
const baseline = process.env.ART_BASELINE ?? out + '/start'
process.env.ART_SOURCE = baseline + '/apps/web/src/art'
process.env.ART_APPEARANCE = baseline + '/packages/domain/src/appearance.ts'
const before = await import('../sprite-render.mjs?additions')
const tails = new Map()
const rows = []
let preserved = 0, tucked = 0
const dir = ancestry + '/'
for (const gender of ['masculine','feminine']) {
  const b = { ancestry, gender }
  const { defaults, options: o, additions: [cut, second, outfit] } = api.catalog(b)
  const { options: old, defaults: d } = before.api.catalog(b)
  assert.deepEqual(d, defaults)
  assert.deepEqual(o.hair, [...old.hair, cut, second])
  assert.deepEqual(o.outfit, [...old.outfit, outfit, 'laurewind'])
  for (const a of [o.hair, o.outfit]) assert.equal(a.length,new Set(a).size)
  const dress = patch => ({ ...b, appearance:{...defaults, ...patch} })
  const replacement = ['fiend','goblin'].includes(ancestry) && gender === 'masculine'
  for (const hair of old.hair) for (const outfit of old.outfit) {
    for (const beard of old.beard) for (const hornShape of old.hornShape ?? [undefined]) {
      const p = dress({hair,outfit,beard,...(hornShape && {hornShape})})
      assert.deepEqual(api.normalizeAppearance(p),before.api.normalizeAppearance(p))
      if (replacement && hair === 'crest') continue
      if (ancestry === 'spark-kindled' && gender === 'feminine' && outfit === 'traveler') {
        assert.notDeepEqual(render(p), before.render(p))
        continue
      }
      const saved=before.render(p)
      if (ancestry==='lepus') {
        const grid=render(p), changes=[]
        for (let i=0;i<grid.length;i++) if (grid[i]!==saved[i]) {
          const x=i%96,y=Math.floor(i/96)-api.headroom
          assert.ok(x>=52 && x<=75 && y>=72 && y<=84, 'outside the hip')
          changes.push([x,y,saved[i],grid[i]])
        }
        assert.ok(changes.length>0)
        const key=gender+outfit
        if(tails.has(key)) assert.deepEqual(tails.get(key),changes)
        else tails.set(key,changes)
        tucked++
        continue
      }
      if (ancestry==='fiend' && gender==='feminine' && hair==='braids' && render(p).some((x,i)=>x!==saved[i])) {
        tucked++
        continue
      }
      assert.ok(render(p).every((x,i)=>x===saved[i]),'legacy mismatch '+JSON.stringify(p))
      preserved++
    }
  }
  for(const east of [false,true]) {
    const row = []
    const pair = (first, next) => row.push(before.render(dress(first),east),render(dress(next),east))
    pair({},{})
    pair({},{hair:cut, beard:'none', detail:'plain'})
    pair({},{hair:second, beard:'none', detail:'plain'})
    pair({},{outfit})
    if(ancestry === 'spark-kindled' && gender === 'feminine') pair({outfit:'traveler'},{outfit:'traveler'})
    if (ancestry==='fiend' && gender==='feminine') {
      for (const hornShape of o.hornShape) {
        const a={hair:'braids',hornShape,outfit:'coat',dye:'pearl',skin:'honey'}
        pair(a,a)
      }
    }
    if(replacement) pair({hair:'crest',beard:'none'},{hair:'crest',beard:'none'})
    rows.push(row)
    const gear=[{}, {right:'sword',left:'shield'}, {right:'bow',both:true},{right:'axe',both:true}]
    const contrast=[]
    for(const hair of [cut,second])for (const [j, kit] of gear.entries()) {
      const a = {hair, outfit, skin:j%2?o.skin[0]:o.skin.at(-1),dye:j%2?o.dye[0]:o.dye.at(-1),
        beard:o.beard[j%o.beard.length],detail:o.detail[j%o.detail.length],fabric:j%2?'crimson':'teal',
        trimColor:j%2?'ice':'rose',...(o.hornShape && {hornShape:o.hornShape[j%3]})}
      contrast.push(render({...dress(a), ...kit},east))
    }
    rows.push(contrast)
  }
}
const width=Math.max(...rows.map(r=>r.length))
for(const row of rows)while(row.length<width)row.push(new Uint32Array(96*api.portraitHeight))
sheet(dir+'comparison',rows)
if(ancestry==='fiend'||ancestry==='goblin'){
  const b={ancestry,gender:'masculine'}
  const {defaults,options:o}=api.catalog(b)
  const controls=[]
  for(const hornShape of o.hornShape ?? [undefined]){
    for (const east of [false,true]) {
      const row=[]
      for(const hair of ['crest', o.hair[0]])for(const right of [undefined,'staff']){
        const appearance={...defaults, hair, ...(hornShape && {hornShape}),dye:'coal',eyes:'sun',detail:'plain',beard:'none',outfit:'medium-armor'}
        const p={...b,right,appearance}
        row.push(before.render(p,east),render(p,east))
      }
      controls.push(row)
    }
  }
  sheet(dir+'crest',controls,2)
}
if(ancestry==='spark-kindled') {
  const base={ancestry,gender:'feminine'}
  const a={...api.catalog(base).defaults, hair:'windswept',outfit:'wraps',eyes:'sun',dye:'copper',skin:'honey',fabric:'walnut',trimColor:'copper',detail:'weathered'}
  const samples=[{}, {detail:'plain'}, {detail:'eyepatch'}, {outfit:'scarf'}, {outfit:'medium-armor'}]
  sheet(dir+'storm',[false,true].map(e=>samples.map(t=>render({...base,appearance:{...a,...t}},e))),3)
}
write(out+'/'+dir+'preserved.json',JSON.stringify({baseline:'d1ce7509',preserved,...(tucked && {tucked})})+'\n')
console.log(ancestry,preserved,'previous looks unchanged')
