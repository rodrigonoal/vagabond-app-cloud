import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync as read } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { root, ancestryIds, sha } from './archive.mjs'
process.chdir(root)
const { api } = await import('../sprite-render.mjs')
const json = file => JSON.parse(read(file))
const book = json('apps/web/src/art/atlas/laurewind.json')
const base = 'docs/sprite-studies/production/'
test('a Laurewind outfit for every playable ancestry', () => {
  assert.deepEqual(Object.keys(book).sort(),[...ancestryIds].sort())
  const entries = ancestryIds.map(id=>json(base+'laurewind/'+id+'/evidence.json'))
  const count = key => new Set(entries.map(e=>e[key])).size
  assert.equal(count('god'),6)
  assert.equal(count('feature'),21)
  assert.equal(count('why'),21)
  assert.equal(new Set(entries.flatMap(e=>Object.values(e.masters).map(a=>a[0]))).size, entries.reduce((n,e)=>n+Object.keys(e.masters).length,0))
})
for (const id of Object.keys(book)) test('Laurewind • '+id, () => {
  const dir=base+'laurewind/'+id+'/'
  const e=json(dir+'evidence.json')
  assert.equal(e.id,id)
  assert.ok(e.notes && e.why)
  for(const [name,digest] of Object.entries(e.images)) assert.equal(sha(read(dir+name)),digest,id+' '+name)
  assert.equal(sha(read(base+'illustrated/'+id+'-laurewind.json','utf8').replaceAll('\r','')), e.recipeDigest)
  const survey=json(dir+'survey.json')
  const browser=json(dir+'browser.json')
  assert.equal(browser.outfits,survey.masculine.bodies.length+survey.feminine.bodies.length)
  for (const [file,digest] of Object.entries(survey.images))
    assert.equal(e.images[file+'.png'],digest)
  for (const name of ['editor','map']) assert.equal(e.images[name+'.png'],browser[name])
  const counts=json(dir+'swatches.json')
  const poses=json(dir+'review.json')
  const inspected=json(dir+'inspection.json')
  let combinations=0
  for(const [j,gender] of ['masculine','feminine'].entries()) {
    const {options,defaults}=api.catalog({ancestry:id,gender})
    assert.equal(options.outfit.filter(v=>v==='laurewind').length,1)
    assert.notEqual(defaults.outfit,'laurewind')
    const {bodies,benchmark:b,checks}=survey[gender]
    const outfit=bodies.find(q=>q.outfit==='laurewind')
    assert.ok(outfit && outfit.foot===b.foot && outfit.headHeight===b.headHeight)
    assert.equal(bodies.length,options.outfit.length)
    assert.ok(Math.abs(outfit.neck[1]-b.neck[1])<=2 && outfit.soles.length)
    for(const c of checks) assert.equal(c.edgeFill,0,id+' '+c.hair)
    combinations+=options.hair.length*options.detail.length*options.beard.length*(options.hornShape?.length??1)
    assert.equal(sha(book[id].plates.split('\n\n')[j]), counts[j].plate)
    assert.ok(counts[j].seeded>0 && counts[j].masks.every(n=>n>20))
  }
  assert.equal(poses.perFacing,674)
  assert.equal(inspected.combinations,combinations)
  assert.deepEqual(poses.errors,{})
  assert.deepEqual(inspected.errors,{})
  assert.deepEqual(json(dir+'contours.json').residue,{})
  execFileSync(process.execPath,['scripts/player-art/laurewind.mjs',id,'--check'])
  assert.deepEqual(json('test-results-art/laurewind/'+id+'/masters.json'),e.masters)
})

test('the raised workshop sleeve reveals a continuous tail in the selected skin', async () => {
  const {render} = await import('../sprite-render.mjs')
  for(const gender of ['masculine','feminine']){
    const b={ancestry:'kobold',gender}
    const {options,defaults}=api.catalog(b)
    for (const skin of options.skin) for(const gear of [{},{right:'knife'},{left:'knife'},{both:true,right:'bow'}]){
      const appearance={...defaults,outfit:'laurewind',skin}
      const colors=api.palette[skin].map(key=>key.toLowerCase())
      let body=false,slot,tail=0
      const points=new Set()
      render({...b,...gear,appearance},false,{
        layer(v){body=v==='body'},
        index(v){slot=v},
        pixel(x,y,color){
          if(!body)return
          points.add(96*y+x)
          if(slot<62||slot>64)return
          assert.equal(color.toLowerCase(),colors[slot-62])
          tail++
        },
      })
      assert.ok(tail>120)
      const reach=[...points].slice(0,1)
      for(const q of reach){
        for(const d of [1,-1,96,-96])if(points.delete(q+d))reach.push(q+d)
      }
      assert.equal(points.size,0,gender+' '+JSON.stringify(gear))
    }
  }
})

test('the Harpy collar and extended talon keep their spacing when the wing opens', () => {
  const { bodies } = json('apps/web/src/art/atlas/harpy-poses.json')
  for (const [outfit, { plates, socket }] of Object.entries(bodies)) {
    const cells = plates.split('\n\n').map(s => s.split('\n'))
    for (const i of [0, 1]) {
      // The central collar belongs to the torso. Exclude the raised wing.
      const height = n => cells[n].length - cells[n].findIndex(row =>
        /[^.]/.test(row.slice(socket[n] - 2, socket[n] + 8)))
      assert.ok(Math.abs(height(i) - height(i + 2)) <= 1, outfit + ' ' + i)
      assert.ok(cells[i][0].length > cells[i + 2][0].length)
    }
  }
})

test('the flight reference set remains intact',()=>{
  const dir=base+'flight/harpy/'
  for(const [name,hash] of Object.entries(json(dir+'evidence.json').images))
    assert.equal(sha(read(dir+name)),hash)
  for(const gender of ['masculine','feminine']){
    const page=json(dir+'bank-'+gender+'.json')
    assert.deepEqual(page.errors,{})
    assert.equal(page.colors.length,6)
    assert.equal(page.perFacing,page.outfits*page.heads*337*6)
    assert.ok(Math.min(...page.minWing)>=30 && page.minClaw>=20)
  }
})

test('all outfits, both Harpy postures, fitted heads and the whole talon mask',async()=>{
  const {render}=await import('../sprite-render.mjs')
  const dir=base+'perch/harpy/'
  const archive=json(dir+'evidence.json')
  const wardrobe=json('apps/web/src/art/atlas/harpy-poses.json')
  for(const [name,hash] of Object.entries(archive.images))
    assert.equal(sha(read(dir+name)),hash,name)
  execFileSync(process.execPath,['scripts/player-art/harpy-poses.mjs','--check'])
  assert.deepEqual(json('test-results-art/perch/masters.json'),archive.masters)
  execFileSync(process.execPath,['scripts/player-art/face-review.mjs','harpy','--verify','--planted'],{env:{...process.env,ART_REVIEW:'test-results-art/perch/check'}})
  for(const [sex,gender] of ['masculine','feminine'].entries()){
    const b={ancestry:'harpy',gender}
    const {defaults,options:o,additions}=api.catalog(b)
    const page=json(dir+'bank-'+gender+'.json')
    assert.deepEqual(page.errors,{})
    assert.equal(page.colors.length,6)
    assert.equal(page.perFacing,o.outfit.length*o.hair.length*413*6)
    assert.ok(Math.min(...page.minWing)>=30 && page.minClaw>=20)
    for(const outfit of o.outfit){
      const suit=wardrobe.bodies[outfit===additions[2]?'sky':outfit]
      assert.equal(suit.plates.split('\n\n').length,4)
      for(const hair of o.hair)for(const trimColor of ['jade','ice']){
        const appearance={...defaults,trimColor,hair,outfit}
        const heads=[]
        for (const [j,kit] of [{},{right:'sword'},{left:'lantern'},{right:'bow',both:true}].entries()){
          let layer,pigment,nx
          const gold=[],face=[]
          const i=sex+(j?2:0),floor=j?91:82
          const tile=suit.plates.split('\n\n')[i].split('\n')
          const start=floor-tile.length
          render({...b,...kit,appearance},false,{
            pose(p){nx=p.neck[0];assert.equal(p.foot,91)},
            layer(v){layer=v},index(n){pigment=n},pixel(x,y){
              if(layer==='head')face.push([x,y,pigment])
              if(layer==='body'&&y>=floor-14&&pigment>=13&&pigment<=15)gold.push([x,y,pigment])
            }
          })
          const toes=tile.flatMap((row,y)=>[...row].flatMap((key,x)=>
            y+start>=floor-14&&'DEF'.includes(key)?[[x+nx-suit.socket[i],y+start,'DEF'.indexOf(key)+13]]:[]))
          assert.ok(toes.length>=35,[gender,outfit,hair,kit.right,toes.length].join(' '))
          assert.deepEqual(gold,toes)
          const shape=face.map(([x,y,p])=>[x-nx,y+(j?0:9),p])
          heads.push(sha(JSON.stringify(shape)))
        }
        assert.notEqual(heads[0],heads[1])
        assert.equal(new Set(heads.slice(1)).size,1)
      }
    }
  }
})

test('lifting either Fiend sleeve preserves the skin tone of the whole tail and reveals the cloak lining',async()=>{
  const {render}=await import('../sprite-render.mjs')
  for(const [j,gender] of ['masculine','feminine'].entries()){
    const b={ancestry:'fiend',gender}
    const {defaults,options:o}=api.catalog(b)
    const plate=book.fiend.plates.split('\n\n')[j]
    const tail=[...plate].filter(k=>'!@#'.includes(k)).length
    assert.ok(tail>=120)
    for(const skin of o.skin)for(const gear of [{},{right:'sword'},{left:'shield'},{right:'bow',both:true}]){
      let layer,pigment
      const points=new Set()
      const appearance={...defaults,skin,outfit:'laurewind',secondaryColor:'copper'}
      let colored=0
      render({...b,...gear,appearance},false,{
        layer(v){layer=v},index(n){pigment=n},pixel(x,y,c){
          if(layer!=='body')return
          points.add(96*y+x)
          if(pigment<62||pigment>64)return
          assert.equal(c,api.palette[skin][pigment-62])
          colored++
        }
      })
      assert.equal(colored,tail)
      // No detached wrist outline inside the curl of the tail.
      if(gear.left||gear.both){
        const {x,right}=book.fiend.suits[j],rows=plate.split('\n')
        for(let n=1;n<right.length;n++){
          const y=right[0]+n-1
          const row=rows[y]
          const tip=row.search(/[!@#]/)
          if(tip<0)continue
          let edge=tip
          while(row[edge-1]==='0')edge--
          for(let col=right[n];col<edge;col++)
            assert.ok(!points.has(96*(y+91-rows.length)+x+col),'cuff ink '+[gender,col,y])
        }
      }
      const [x,y]=book.fiend.suits[j].wrists
      if(gear.right)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)
        assert.ok(points.has((y+dy)*96+x+dx),'open cloak '+[gender,x+dx,y+dy])
    }
  }
})
