// Validate a single approved base at a time. Raw observations are collected
// before the final contour, then the actual raster is checked in both facings.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { api, out, render, sheet } from '../sprite-render.mjs'
import { audit } from '../pose-audit.mjs'
import { ancestryIds } from './archive.mjs'

const [id, stage = 'audit'] = process.argv.slice(2)
assert.ok(ancestryIds.includes(id))
const dir = out + '/' + id + '/'
mkdirSync(dir, { recursive: true })
const held = [undefined, ...'sword knife axe hammer club spear staff shield gun crossbow fist whip sling instrument focus bottle bow torch lantern'.split(' ')]
const shared = 'sword hammer club axe spear staff bow crossbow gun shield instrument focus sling'.split(' ')
const kits = [
  ...held.flatMap(right => held.map(left => ({ right, left }))),
  ...shared.map(right => ({ right, both: true })),
]
const isLight = prop => prop === 'torch' || prop === 'lantern'
const hash = createHash('sha256')
const record = { id, stage, perFacing: 0, paired: 0, lights: 0, joins: 0, minimumContact: 999, errors: {} }
function issue(label, p) {
  const { appearance: a, gender, left, right, both } = p
  const group = (record.errors[label] ??= { count: 0, examples: [] })
  if (++group.count <= 4) group.examples.push([gender, a.hair, a.outfit, a.detail, left, right, both])
}
function inspect(p, litHands) {
  const check = audit(p)
  const { observer } = check
  const body = new Uint8Array(96 * api.portraitHeight)
  let layer, key, sleeve
  const cuffs = [], emitters = [], grips = []
  const west = render(p, false, {
    ...observer,
    litHands,
    emitter(i, x, y) { emitters.push({ i, x, y }) },
    layer(value) {
      observer.layer(value)
      layer = value
      if (layer === 'sleeve') {
        sleeve = []
        cuffs.push(sleeve)
      }
    },
    index(v) {
      observer.index(v)
      key = v
    },
    grips(points) {
      grips.push(...points)
      observer.grips(points)
    },
    pixel(x, y, color) {
      observer.pixel(x, y, color)
      const n = (y + api.headroom) * 96 + x
      if (layer === 'body') body[n] = 1
      if (layer === 'sleeve') {
        sleeve.push(n)
        if (key >= 55 && key <= 57 && color !== api.palette[p.appearance.skin][key - 55])
          issue('hand pigment', p)
      }
    },
  })
  for (const msg of check.finish()) issue(msg, p)
  // Either sleeve may be behind the shirt. Check the completed contact
  // surface independently of which layer was drawn first.
  for (const arm of cuffs) {
    let count = 0
    for (const n of arm) if (body[n] || body[n+1] || body[n-1] || body[n-96] || body[n+96]) count++
    if (!count) issue('detached sleeve', p)
    record.minimumContact = Math.min(record.minimumContact, count)
  }
  if (grips.length === 2) {
    const [[a,b],[c,d]] = grips
    if (Math.hypot(a-c,b-d) < 6) issue('merged grips', p)
    record.paired++
  }
  if (emitters.length !== Object.keys(litHands ?? {}).length) issue('light mismatch', p)
  for (const {x,y} of emitters) {
    if (!west[Math.floor(x) + (Math.floor(y)+api.headroom)*96]) issue('empty emitter', p)
  }
  const east = render(p, true, {litHands})
  for (let i=0; i<west.length; i++) {
    if (west[i] !== east[i + 95 - 2*(i%96)]) throw Error('Mirror '+JSON.stringify(p))
  }
  hash.update(west).update(east)
  record.perFacing++
  if (litHands) record.lights++
  return west
}
const pad = (rows, width) => {
  for(const row of rows) while(row.length < width) row.push(new Uint32Array(96 * api.portraitHeight))
  return rows
}
const contrast = (gender, i, hair, outfit) => {
  const {defaults, options: o} = api.catalog({ancestry:id, gender})
  return {
    ...defaults, hair, outfit,
    ...(i % 2 && {fabric: 'crimson', trimColor: 'ice', skin: o.skin[i % o.skin.length], dye: o.dye[i % o.dye.length]}),
    ...(o.hornShape && {hornShape:o.hornShape[i % o.hornShape.length]}),
    ...(o.tailStyle && {tailStyle:o.tailStyle[i % o.tailStyle.length]}),
    ...(o.wingColor && {wingColor:i%2 ? 'ice':defaults.dye}),
  }
}
for (const gender of ['masculine', 'feminine']) {
  const b = { ancestry: id, gender }
  const {options: o, defaults: d} = api.catalog(b)
  const rows = [], all = []
  if (stage === 'audit' || stage === 'joins') {
    for (const [j,hair] of o.hair.entries()) {
      const row = []
      for (const [i,outfit] of o.outfit.entries()) {
        row.push(render({...b, appearance:{...d, hair, outfit}}))
        for (const hornShape of o.hornShape ?? [undefined])
          for (const beard of o.beard)
            for (const detail of o.detail)
              for (const pose of id === 'harpy' ? [{}, {right:'staff',both:true}] : [{}]) {
                const appearance = {...contrast(gender,i+j,hair,outfit), beard, detail, ...(hornShape && {hornShape})}
                inspect({...b, appearance, ...pose})
                record.joins++
              }
      }
      rows.push(row)
    }
    sheet(id+'/joined-'+gender, rows)
  }
  if (stage === 'joins') continue
  for (const [i, outfit] of o.outfit.entries()) {
    for (const [j, kit] of kits.entries()) {
      const lamps = ['right','left'].filter(k=>isLight(kit[k]))
      const cuts = stage === 'full' ? o.hair : [o.hair[(j+i)%o.hair.length]]
      for (const [h,hair] of cuts.entries()) {
        const appearance = contrast(gender,i+j+h,hair,outfit)
        const p = {...b, appearance, ...kit}
        const unlit = inspect(p)
        if (!h && i === j % o.outfit.length) all[j] = unlit
        for (let mask = 1; mask < (1 << lamps.length); mask++) {
          const litHands = Object.fromEntries(lamps.flatMap((hand,k)=>mask & (1<<k) ? [[hand,k]] : []))
          const lit = inspect(p,litHands)
          if (!lit.some((color,n)=>color !== unlit[n])) issue('invisible change of light',p)
        }
      }
    }
  }
  const spread = []
  for (let k=0;k<all.length;k+=20) spread.push(all.slice(k,k+20))
  sheet(id+'/pairs-'+gender,pad(spread,20))
}
record.sha256 = hash.digest('hex')
writeFileSync(dir+stage+'.json', JSON.stringify(record,null,2)+'\n')
console.log(id,stage,record.perFacing,record.minimumContact,JSON.stringify(record.errors))
if(Object.keys(record.errors).length) process.exitCode = 1
