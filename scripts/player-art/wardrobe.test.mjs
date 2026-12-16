import { execFileSync } from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { ancestryIds, root, sha, sources } from './archive.mjs'

process.chdir(root)
const { api } = await import('../sprite-render.mjs')
const library = JSON.parse(read('apps/web/src/art/atlas/additions.json'))
const json = path => JSON.parse(read(path))
const command = (name, ...args) =>
  execFileSync(process.execPath, ['scripts/player-art/' + name + '.mjs', ...args], {cwd:root})

test('match the approved anatomy, body comparisons and browser proofs for every base', () => {
  const folder = join(sources, '../proportions')
  const controls = json(join(folder, 'controls.json'))
  assert.deepEqual(Object.keys(controls).sort(), [...ancestryIds].sort())
  for (const id of ancestryIds) {
    const dir = join(folder,id)
    const survey = json(join(dir, 'survey.json'))
    const browser = json(join(dir, 'browser.json'))
    assert.equal(browser.outfits, survey.masculine.bodies.length + survey.feminine.bodies.length)
    for (const name of ['editor','map']) assert.equal(sha(read(join(dir,name+'.png'))),browser[name])
    for (const name of ['bodies','joins']) assert.equal(sha(read(join(dir,name+'.png'))),survey.images[name])
    for (const gender of ['masculine','feminine']) {
      const {bodies, benchmark, checks} = survey[gender]
      for (const body of bodies) {
        assert.equal(body.foot,benchmark.foot)
        assert.equal(body.headHeight,benchmark.headHeight)
        const wrap = id==='acid-kindled' && gender==='masculine' && ['robe','medium-armor'].includes(body.outfit)
        if(wrap) assert.equal(body.neck[1],benchmark.neck[1]-3)
        else assert.ok(Math.abs(body.neck[1] - benchmark.neck[1]) <= 2)
        assert.ok(body.armReach.every(length=>length>0))
        assert.ok(body.soles.length)
      }
      for(const row of checks) assert.equal(row.edgeFill,0,id+' '+row.hair)
    }
  }
  execFileSync(process.execPath,['scripts/player-art/proportions.mjs','--check'],{
    cwd:root, env:{...process.env, ART_REVIEW:'test-results-art/proportions/replay'}
  })
})

test('the illustrated additions cover each body on the complete roster', () => {
  for (const index of [library, api.wardrobe]) assert.deepEqual(Object.keys(index).sort(),[...ancestryIds].sort())
})
for (const id of ancestryIds) test('wardrobe, materials, saves and review • ' + id, () => {
  const dir = join(sources, '../additions',id)
  const evidence = json(join(dir,'evidence.json'))
  const review = json(join(dir,'review.json'))
  const inspection = json(join(dir,'inspection.json'))
  const plates = json(join(dir,'plates.json'))
  const sheet = library[id]
  command('additions',id,'--check')
  assert.deepEqual(json('test-results-art/additions/'+id+'/masters.json'),evidence.masters)
  const recipe = join(sources,'../illustrated',id+'-horizon.json')
  assert.equal(sha(read(recipe,'utf8').replaceAll('\r','')),evidence.recipeDigest)
  const cells = sheet.plates.split('\n\n')
  assert.equal(new Set(cells).size, cells.length)
  const records = plates.assets.filter(a => a.page==='additions')
  assert.deepEqual(records.map(a=>a.plate),cells.map(sha))
  for (const n of [4,5]) {
    const {fabric, trim}=records[n].counts
    assert.ok(fabric && trim,'cloth and trim on new outfit '+n)
  }
  let combinations=0,outfits=0
  for (const gender of ['masculine','feminine']) {
    const base={ancestry:id,gender}
    const {options, additions}=api.catalog(base)
    assert.deepEqual(options.hair.slice(-2),additions.slice(0,2))
    options.outfit = options.outfit.filter(v=>v!=='laurewind')
    assert.equal(options.outfit.at(-1),additions[2])
    outfits+=options.outfit.length
    combinations+=options.outfit.length*options.hair.length*options.beard.length*options.detail.length*(options.hornShape?.length??1)
    const random=new Set()
    for(let i=1;i<=384;i++){
      const a=api.randomAppearance(base,i)
      random.add(a.hair)
      random.add(a.outfit)
      if(!additions.includes(a.hair)&&a.outfit!==additions[2])continue
      const copy=JSON.parse(JSON.stringify({...base,appearance:a}))
      assert.deepEqual(api.normalizeAppearance(copy),a)
    }
    for (const name of additions) assert.ok(random.has(name), name+' unavailable in shuffle')
  }
  assert.equal(review.perFacing,outfits*337)
  assert.equal(inspection.combinations,combinations)
  assert.equal(inspection.perFacing,combinations*2)
  assert.deepEqual(inspection.errors,{})
  assert.deepEqual(review.errors,{})
  const contours = json(join(dir,'contours.json'))
  assert.ok(contours.count > 0)
  assert.deepEqual(contours.residue,{})
  assert.ok(evidence.notes && evidence.colors.renders && evidence.combinations)
  if (id === 'lepus') assert.equal(evidence.tucked, 56)
  else assert.ok(evidence.preserved)
  for(const [name,hash] of Object.entries(evidence.images))assert.equal(sha(read(join(dir,name))),hash,name)
})

for (const [id, filePart, gender, cut] of [
  ['fiend','crest','masculine','crest'],
  ['goblin','crest','masculine','crest'],
  ['fiend','braid','feminine','braids']
]) test('registration changes for '+id+' '+filePart, async () => {
  const { render } = await import('../sprite-render.mjs')
  const file = 'docs/registration/cases/'+id+'.json'
  const original = json(join(sources,'../additions',id,filePart+'-cases.json'))
  const active = json(file)
  const inputs = JSON.parse(gunzipSync(read(file+'.gz')))
  assert.equal(sha(JSON.stringify(inputs)),original.inputSha256)
  assert.equal(active.inputSha256,original.inputSha256)
  for(const [name,items] of Object.entries(inputs)) {
    for(const [n,p] of items.entries()) {
      const was = original.selection[name]?.[n]
      assert.equal(!!was,p.gender===gender && p.appearance.hair===cut)
      if (!was) continue
      const now = sha(Buffer.concat([Buffer.from(render(p).buffer),Buffer.from(render(p,true).buffer)])).slice(0,20)
      assert.notEqual(was,now)
      assert.equal(now,active.selection[name][n])
    }
  }
})

for (const [ancestry, shade] of [['acid-kindled',1], ['grimalkin',0], ['kobold',2]])
test('new spots stay on the same illustrated plane on every skin • '+ancestry, async () => {
  const { render } = await import('../sprite-render.mjs')
  for (const gender of ['masculine','feminine']) {
    const base = {ancestry, gender}
    const { defaults, options, additions } = api.catalog(base)
    for (const hair of additions.slice(0,2)) {
      let footprint
      for (const skin of options.skin) {
        const sample = detail => render({...base, appearance:{...defaults, skin, hair, detail}})
        const plain = sample('plain'), spots = sample('spots'), changed = []
        for (let i=0; i<plain.length; i++) {
          if (plain[i]===spots[i]) continue
          assert.equal(plain[i],parseInt(api.palette[skin][shade].slice(1),16))
          changed.push(i)
        }
        if (ancestry==='acid-kindled') assert.equal(changed.length,16)
        else assert.ok(changed.length>=20)
        footprint ??= changed
        assert.deepEqual(changed,footprint)
      }
    }
  }
})

test('only the painted outer sliver of each Lepus tail can clear the hip', () => {
  const tiles = name => read('apps/web/src/art/atlas/'+name+'.txt','utf8').trim().replaceAll('\r','').split('\n\n')
  const plates = [...tiles('lepus').slice(8,16),...tiles('armored').slice(54,60),...library.lepus.plates.split('\n\n').slice(4)]
  const registrations = json(join(sources,'../illustrated/lepus-tails.json'))
  assert.equal(plates.length,16)
  for(const [i,tile] of plates.entries()) {
    const [,top,...edge] = registrations[i].registration
    const rows = tile.split('\n')
    const visible = edge.map((x,j)=>rows[top+j].slice(x).replace(/[^G-K]/g,'').length)
    assert.ok(visible.some(n=>n>0) && Math.max(...visible) <= (i<8?3:2), i+' '+visible)
  }
})

test('the Lepus inner ear pattern leaves the collar, cuffs and cream muzzle untouched', async () => {
  const { render } = await import('../sprite-render.mjs')
  const base = {ancestry:'lepus',gender:'masculine'}
  const { defaults, options } = api.catalog(base)
  for(const outfit of options.outfit) {
    for(const east of [false,true]) {
      const sample = detail => render({...base,appearance:{...defaults, hair:'lopEars',outfit,detail}},east)
      const plain = sample('plain'), patterned = sample('spots')
      const changed = plain.filter((color,i)=>color!==patterned[i])
      assert.equal(changed.length,164,outfit)
      assert.ok(changed.every(color=>color===0xf6b576),outfit)
    }
  }
})

test('the cowl and overskirt cannot tint either Harpy talon', async () => {
  const { render } = await import('../sprite-render.mjs')
  const sky = json('apps/web/src/art/atlas/harpy-poses.json').bodies.sky
  for (const [i, expected] of [67, 67, 131, 131].entries()) {
    const base = {ancestry:'harpy', gender: i % 2 ? 'feminine' : 'masculine'}
    const { defaults, additions } = api.catalog(base)
    const plate = sky.plates.split('\n\n')[i].split('\n')
    const toeLine = i < 2 ? 82 : 91
    const talons = plate.slice(-14).flatMap((row,y)=>[...row].flatMap((key,x)=>
      'DEF'.includes(key) ? [[x-sky.socket[i],y+toeLine-14,'DEF'.indexOf(key)+13]] : []))
    assert.equal(talons.length,expected)
    for (const trimColor of ['ice','rose','indigo']) {
      const appearance = {...defaults, hair:additions[0], outfit:additions[2], trimColor}
      let layer, pigment, origin
      const gold = []
      const grid = render({...base, appearance, ...(i >= 2 && {right:'sword'})}, false, {
        pose(p) { origin = p.neck[0] },
        layer(name) { layer = name },
        index(key) { pigment = key },
        pixel(x,y) {
          if (layer === 'body' && y >= toeLine - 14 && pigment >= 13 && pigment <= 15)
            gold.push([x-origin,y,pigment])
        },
      })
      assert.deepEqual(gold,talons)
      for (const [x,y,t] of talons)
        assert.equal(grid[(y+api.headroom)*96+x+origin], [0xce691a,0xf99c2d,0xffd460][t-13])
    }
  }
})

test('both new Orc underbites keep two ivory tusks on the seam of a broad jaw', () => {
  const tiles = library.orc.plates.split('\n\n')
  for (const i of [2,3]) {
    const rows = tiles[i].split('\n')
    const { mouth: [x,y] } = library.orc.heads[i]
    const seam = rows[y].slice(x-11,x+14)
    assert.match(seam, /[IJK]{3,}0{9,14}[IJK]{3,}/)
    // The four kindred heads retain a wide chin below the tusks.
    for (let dy=3;dy<=5;dy++) assert.match(rows[y+dy], /[tuv]{21,}/)
  }
})

test('Draken tail and spines remain independent under relaxed and occupied hands', async () => {
  const { render } = await import('../sprite-render.mjs')
  for (const gender of ['masculine','feminine']) {
    const base = {ancestry:'draken', gender}
    const { defaults, options, additions:[first, second, outfit] } = api.catalog(base)
    for (const hair of [first,second]) for (const hornShape of options.hornShape)
    for (const gear of [{},{left:'knife'},{both:true,right:'bow'}]) {
      const sample = patch => render({...base,...gear,appearance:{...defaults, hair, outfit, hornShape,
        tailStyle:'spined', tailColor:'jade', spineColor:'sun', ...patch}})
      const normal = sample({})
      const tail = sample({tailColor:'ice'}), spikes = sample({spineColor:'ice'})
      const hidden = sample({tailStyle:'tailless'})
      assert.deepEqual(hidden,sample({tailStyle:'tailless', tailColor:'plum', spineColor:'ice'}))
      const scaleMask = normal.filter((v,i)=>v!==tail[i])
      const spikeMask = normal.filter((v,i)=>v!==spikes[i])
      assert.ok(scaleMask.length > 100 && spikeMask.length > 20)
      assert.ok(normal.every((v,i)=>v===tail[i] || v===spikes[i]))
    }
  }
})

test('the cloth exposed by lifting the Centaur arm stays fabric on all eighteen garments', async () => {
  const {render} = await import('../sprite-render.mjs')
  const plate = read('apps/web/src/art/atlas/centaur.txt','utf8').trim().split(/\r?\n\r?\n/)[16]
  const underfold = [...plate].filter(k => k !== '.' && k !== '\n')
  assert.ok(underfold.includes('o'))
  for(const gender of ['masculine','feminine']){
    const base={ancestry:'centaur',gender}
    const {defaults,options}=api.catalog(base)
    for(const outfit of options.outfit) for(const trimColor of ['crimson','ice']) {
      const appearance={...defaults,outfit,trimColor,fabric:'teal'}
      let body, key, seen=0
      render({...base,appearance,left:'torch'},false,{
        layer(v){ body=v==='body' },
        index(v){ key=v },
        pixel(x,y,color) {
          if (!body || seen >= underfold.length) return
          if (underfold[seen++] === 'o') {
            assert.equal(key,50,gender+' '+outfit+' '+trimColor)
            assert.equal(color,api.palette.teal[0])
          }
        },
      })
      // The entire lining is the first coat layer, including the parts
      // the tunic subsequently covers.
      assert.equal(seen,underfold.length)
    }
  }
})

test('both Centaur cuts keep the short rounded chin and lifted corner of the smile', () => {
  const tiles = library.centaur.plates.split('\n\n')
  for (const i of [2,3]) {
    const rows = tiles[i].split('\n')
    const { mouth: [x,y], eye: [ex,ey], neck: [,chin] } = library.centaur.heads[i]
    assert.equal(rows[ey][ex], 's')
    assert.ok(ey + 6 <= y && y <= ey + 7)
    assert.equal(rows[y].slice(x-1,x+2), '000')
    assert.equal(rows[y-1][x+2], '0')
    const cheeks = rows.slice(y+1,chin).map(row => row.match(/[tuv]/g).length)
    assert.equal(cheeks.length,4)
    assert.ok(cheeks.every((n,j) => !j || n < cheeks[j-1]))
    assert.ok(cheeks[3]<=5)
  }
})
