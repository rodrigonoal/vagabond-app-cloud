// Validate a single approved base at a time. Raw observations are collected
// before the final contour, then the actual raster is checked in both facings.
import { isMainThread, Worker, parentPort, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { api, out, renderFrame, sheet } from '../sprite-render.mjs'
import { audit } from '../pose-audit.mjs'
import { ancestryIds } from './archive.mjs'

const [id, stage = 'audit'] = process.argv.slice(2)
assert.ok(ancestryIds.includes(id))
const dir = out + '/' + id + '/'
const stride = api.nativeSize({ ancestry: id })
const inset = (stride - 96) / 2
const render = (p, east, observer) => renderFrame(p, east, observer, stride)
mkdirSync(dir, { recursive: true })
const held = [undefined, ...'sword knife axe hammer club spear staff shield gun crossbow fist whip sling instrument focus bottle bow torch lantern'.split(' ')]
const shared = 'sword hammer club axe spear staff bow crossbow gun shield instrument focus sling'.split(' ')
const kits = [
  ...held.flatMap(right => held.map(left => ({ right, left }))),
  ...shared.map(right => ({ right, both: true })),
]
// Partition a single ancestry by equipment. Six fixed shards keep hashes
// reproducible across machines without running different ancestries together.
const shards = 6
if (stage === 'full' && isMainThread) {
  const parts = []
  const pending = Array.from({length: shards}, (_,i) => i)
  async function next() {
    while (pending.length) {
      const index = pending.shift()
      const worker = new Worker(new URL(import.meta.url), { argv: [id, stage], workerData: index })
      parts[index] = await new Promise((resolve,reject) => {
        worker.once('message',resolve)
        worker.once('error',reject)
        worker.once('exit',code => { if(code) reject(Error('Worker exited with '+code)) })
      })
    }
  }
  await Promise.all(Array.from({ length: Math.min(shards, Math.max(1,availableParallelism()-2)) }, next))
  const total = { ...parts[0], errors: {} }
  for(const key of ['perFacing','paired','lights','joins']) total[key]=parts.reduce((sum,p)=>sum+p[key],0)
  total.minimumContact = Math.min(...parts.map(p=>p.minimumContact))
  total.sha256 = createHash('sha256').update(parts.map(p=>p.sha256).join('')).digest('hex')
  for(const part of parts) for(const [name,value] of Object.entries(part.errors)) {
    const row=(total.errors[name]??={count:0,examples:[]})
    row.count+=value.count
    row.examples.push(...value.examples.slice(0,4-row.examples.length))
  }
  save(total)
} else {
  validate()
}
function save(record) {
  writeFileSync(dir+stage+'.json', JSON.stringify(record,null,2)+'\n')
  console.log(id,stage,record.perFacing,record.minimumContact,JSON.stringify(record.errors))
  if(Object.keys(record.errors).length) process.exitCode = 1
}
function validate() {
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
  const body = new Uint8Array(stride * api.portraitHeight)
  let layer, key, sleeve
  const cuffs = [], emitters = [], grips = [], lightInk = new Set()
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
      const n = (y + api.headroom) * stride + x + inset
      if (litHands && layer === 'equipment') lightInk.add(n)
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
    for (const n of arm) if (body[n] || body[n+1] || body[n-1] || body[n-stride] || body[n+stride]) count++
    if (!count) issue('detached sleeve', p)
    record.minimumContact = Math.min(record.minimumContact, count)
  }
  if (p.both) {
    const side = api.stances[id].beside.includes(p.right)
    const expected = side ? 1 : 2
    if (grips.length !== expected || cuffs.length !== expected) issue('incorrect carrying arms', p)
    if (stage === 'rest') {
      // A stale left slot must never appear beside a mechanically two-handed item.
      const blocked = render({ ...p, left: 'shield' })
      if (blocked.some((ink, i) => ink !== west[i])) issue('extra off hand', p)
      const normal = render({ ...p, both: false })
      if (normal.every((ink, i) => ink === west[i])) issue('large pose indistinguishable', p)
    }
  }
  if (grips.length === 2) {
    const [[a,b],[c,d]] = grips
    if (Math.hypot(a-c,b-d) < 6) issue('merged grips', p)
    record.paired++
  }
  if (emitters.length !== Object.keys(litHands ?? {}).length) issue('light mismatch', p)
  for (const {x,y} of emitters) {
    const pos = Math.floor(x) + inset + (Math.floor(y)+api.headroom)*stride
    if (!west[pos] || !lightInk.has(pos)) issue('empty emitter', p)
  }
  const east = render(p, true, {litHands})
  for (let i=0; i<west.length; i++) {
    if (west[i] !== east[i + stride - 1 - 2*(i%stride)]) throw Error('Mirror '+JSON.stringify(p))
  }
  hash.update(west).update(east)
  record.perFacing++
  if (litHands) record.lights++
  return west
}
const pad = (rows, width) => {
  for(const row of rows) while(row.length < width) row.push(new Uint32Array(stride * api.portraitHeight))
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
    sheet(id+'/joined-'+gender, rows, 1, stride)
  }
  if (stage === 'joins') continue
  for (const [i, outfit] of o.outfit.entries()) {
    for (const [j, kit] of kits.entries()) {
      if (stage === 'rest' && !kit.both) continue
      if (!isMainThread && j%shards !== workerData) continue
      const lamps = ['right','left'].filter(k=>isLight(kit[k]))
      const cuts = stage === 'locks' ? o.hair.filter(k => api.outerLocks[id]?.[k])
        : stage === 'full' || stage === 'rest' ? o.hair : [o.hair[(j+i)%o.hair.length]]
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
  if (!isMainThread || stage === 'rest' || stage === 'locks') continue
  const spread = []
  for (let k=0;k<all.length;k+=20) spread.push(all.slice(k,k+20))
  sheet(id+'/pairs-'+gender,pad(spread,20),1,stride)
}
record.sha256 = hash.digest('hex')
if (isMainThread) save(record)
else parentPort.postMessage(record)
}
