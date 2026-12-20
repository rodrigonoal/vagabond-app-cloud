import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'

test('posing room fits both human guides and keeps the vest preview local to the male study',async ({page},info)=>{
  const errors:string[]=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto('/marionette.html?pose')
  await page.getByRole('button',{name:/^solo$/i}).click()
  const profile=page.getByLabel('Profile',{exact:true})
  const motion=page.getByLabel('Motion',{exact:true})
  const phase=page.getByLabel('Phase',{exact:true})
  const art=page.getByLabel('Costume art')
  const canvas=page.locator('.studio canvas[aria-label]')
  await profile.selectOption('human/masculine')
  await motion.selectOption('rest')
  const plain=await canvas.screenshot()
  await art.check()
  const west=await canvas.screenshot({path:info.outputPath('vest-rest-west.png')})
  expect(west.equals(plain)).toBe(false)
  await page.getByLabel('Gloves',{exact:true}).check()
  const gloved=await canvas.screenshot({path:info.outputPath('vest-gloved.png')})
  expect(gloved.equals(west)).toBe(false)
  await page.getByLabel('Gloves',{exact:true}).uncheck()
  expect((await canvas.screenshot()).equals(west)).toBe(true)
  await page.getByRole('button',{name:/^west$/i}).click()
  const east=await canvas.screenshot({path:info.outputPath('vest-rest-east.png')})
  expect(east.equals(west)).toBe(false)
  const outfit=page.locator('select').filter({has:page.locator('option[value="heavy-armor"]')})
  const looks=[east,west,plain]
  for(const id of ['court','heavy-armor']){
    await outfit.selectOption(id)
    for(const direction of ['east','west']){
      const frame=await canvas.screenshot({path:info.outputPath(id+'-rest-'+direction+'.png')})
      for(const previous of looks)expect(frame.equals(previous)).toBe(false)
      looks.push(frame)
      await page.getByRole('button',{name:direction==='east'?'East':'West',exact:true}).click()
    }
  }
  await outfit.selectOption('vest')
  expect((await canvas.screenshot()).equals(east)).toBe(true)
  for(const action of ['walk','punch','sword','shield','axe','staff','spear','cast','sequence']){
    await motion.selectOption(action)
    await phase.fill(action==='sequence'?'0.76':'0.52')
    await expect(art).toBeChecked()
    await expect(page.getByRole('alert')).toHaveCount(0)
    const frame=await canvas.screenshot({path:info.outputPath('vest-'+action+'.png')})
    expect(frame.equals(east)).toBe(false)
  }
  await motion.selectOption('rest')
  await page.getByRole('button',{name:/^east$/i}).click()
  expect((await canvas.screenshot()).equals(west)).toBe(true)
  await art.uncheck()
  expect((await canvas.screenshot()).equals(plain)).toBe(true)
  for(const gender of ['feminine','masculine']){
    await profile.selectOption('human/'+gender)
    if(gender==='feminine')await expect(art).toHaveCount(0)
    await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/human-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
    await expect(motion).toHaveValue('axe')
    await expect(page.getByRole('alert')).toHaveCount(0)
  }
  expect(errors).toEqual([])
})

test('posing room keeps the floor stand under the illustrated sword throughout pickup and return',async ({page})=>{
  await page.goto('/marionette.html?pose')
  const stands=await page.evaluate(async ()=>{
    const load=(name:string)=>import('/src/marionette/'+name+'.ts')
    const {PoseStage}=await load('pose-stage')
    const {HumanVest}=await load('human-vest')
    const {skeleton}=await load('body')
    const {Puppet}=await load('puppet')
    const {lookup}=await load('study-library')
    const {sampleBody}=await load('solve')
    const {profile,graph,fit}=lookup('human/masculine')
    const rig=skeleton(profile,graph,fit.proportions)
    const puppet=new Puppet(rig)
    const illustration=new HumanVest()
    const canvas=document.createElement('canvas'),stage=new PoseStage(canvas)
    stage.resize(384,252)
    const copy=document.createElement('canvas')
    copy.width=384
    copy.height=252
    const ctx=copy.getContext('2d',{willReadFrequently:true})!
    try{
      return [false,true].map(east=>[0,.14,.52,.93,1].map(phase=>{
        const pose=sampleBody(rig,{...fit,action:'sword',phase})
        stage.begin()
        stage.draw({puppet,pose,x:0,east,mounts:fit,illustration},2,'solid',false,phase,1)
        stage.finish()
        ctx.clearRect(0,0,384,252)
        ctx.drawImage(canvas,0,0,384,252)
        const x=Math.round(192+(east?-2:2)*pose.stand.x)
        // The studio's ground line is 44 px above the bottom.
        const foot=ctx.getImageData(x-8,206,16,1).data
        let filled=0
        for(let i=3;i<foot.length;i+=4)if(foot[i]===255)filled++
        return {x,filled}
      }))
    }finally{
      stage.destroy()
      illustration.dispose()
    }
  })
  expect(stands[0][0].x+stands[1][0].x).toBe(384)
  for(const series of stands)for(const sample of series){
    expect(sample.x).toBe(series[0].x)
    expect(sample.filled).toBe(16)
  }
})

test('posing room isolates registered vest pigments, hands and the original face',async ({page})=>{
  await page.goto('/marionette.html?pose')
  const report=await page.evaluate(async ()=>{
    const path='/src/marionette/human-vest.ts'
    const {vestReference,HumanVest}=await import(path)
    const original='/src/art/miniature.ts',brush='/src/art/pixels.ts'
    const {miniature}=await import(original)
    const {pixels}=await import(brush)
    const originalFace=document.createElement('canvas')
    originalFace.width=96
    originalFace.height=120
    const ctx=originalFace.getContext('2d')!
    const b=pixels(ctx)
    miniature(b,{ancestry:'human',gender:'masculine',appearance:vestReference})
    b.finish()
    const colors=(appearance:typeof vestReference)=>{
      const skin=new HumanVest(appearance)
      const {frames,atlas}=skin.art
      const map=skin.batch.mesh.material.map
      const paint=map.image.getContext('2d')
      const parts:Record<string,string>={}
      let faceErrors=0,collar=0
      for(const [key,f] of Object.entries(frames) as [string,{x:number;y:number;width:number;height:number}][]){
        const rgba=paint.getImageData(f.x,f.y,f.width,f.height).data
        parts[key]=Array.from(rgba).join(',')
        if(key==='head' && appearance===vestReference){
          const control=ctx.getImageData(0,0,f.width,f.height).data
          for(let i=0;i<rgba.length;i+=4){
            if(!rgba[i+3])continue
            if(!rgba.slice(i,i+4).every((v:number,c:number)=>v===control[i+c])){
              // The isolated head receives its own one-pixel exterior ink
              // where the old composed head met the collar.
              if(i>=71*f.width*4 && rgba[i]===36 && rgba[i+1]===28 && rgba[i+2]===50)collar++
              else faceErrors++
            }
          }
        }
      }
      const size=atlas.size
      let released=0
      for(const resource of [map,skin.batch.mesh.geometry,skin.batch.mesh.material]){
        resource.addEventListener('dispose',()=>released++)
      }
      skin.dispose()
      return {parts,faceErrors,collar,size,released}
    }
    const base=colors(vestReference)
    const delta=(key:string,value:string)=>{
      const changed=colors({...vestReference,[key]:value})
      return Object.keys(base.parts).filter(k=>base.parts[k]!==changed.parts[k])
    }
    const fabrics=['court','heavy-armor'].map(outfit=>{
      const current={...vestReference,outfit}
      const original=colors(current)
      const changes=(value:Record<string,string>)=>{
        const other=colors({...current,...value})
        return Object.keys(original.parts).filter(k=>original.parts[k]!==other.parts[k]).sort()
      }
      return {head:original.parts.head===base.parts.head,cloth:changes({fabric:'pearl'}),trim:changes({trimColor:'crimson'}),
        metal:original.parts.torso===colors({...current,skin:'ebony',fabric:'pearl',trimColor:'crimson'}).parts.torso}
    })
    return {fabrics,faceErrors:base.faceErrors,collar:base.collar,released:base.released,size:base.size,
      skin:delta('skin','ebony'),trim:delta('trimColor','crimson'),cloth:delta('fabric','pearl'),eyes:delta('eyes','azure')}
  })
  expect(report.fabrics).toEqual([
    {head:true,cloth:['belt','leftSleeve','rightSleeve','torso'],trim:['belt','torso'],metal:false},
    {head:true,cloth:['belt','leftSleeve','rightSleeve'],trim:['belt','leftSleeve','rightSleeve'],metal:true},
  ])
  expect(report.faceErrors).toBe(0)
  expect(report.collar).toBe(29)
  expect(report.released).toBe(3)
  expect(report.size).toBe(256)
  expect(report.eyes).toEqual(['head'])
  expect(report.skin.sort()).toEqual(['head','leftFist','leftForearm','leftGrip','leftOpen','pinch','punch','reach','rightFist','rightForearm','rightGrip','rightOpen'])
  expect(report.trim.sort()).toEqual(['belt','leftSleeve','rightSleeve','torso'])
  expect(report.cloth.sort()).toEqual(['leftSleeve','rightSleeve','torso'])
})

test('posing room compares profiles, mirrors and restores the edited skeleton', async ({page},info)=>{
  test.setTimeout(100_000)
  const errors:string[] = []
  page.on('pageerror',err=>errors.push(err.message))
  await page.setViewportSize({width:1480,height:940})
  await page.goto('/marionette.html?pose')
  const stage = page.locator('.studio')
  const control = (name:string)=>page.getByRole('button',{name:new RegExp('^'+name+'$','i')})
  await expect(page.locator('.roster button')).toHaveCount(11)
  const lineup = await stage.screenshot({path:info.outputPath('lineup.png')})
  await control('West').click()
  expect((await stage.screenshot()).equals(lineup)).toBe(false)
  await control('East').click()
  await control('Pair').click()
  await page.getByLabel('Profile').selectOption('short-slender')
  await expect(page.locator('.roster button')).toHaveCount(2)
  await stage.screenshot({path:info.outputPath('short.png')})
  await control('Solo').click()
  await page.getByLabel('Profile').selectOption('standard')
  await page.getByLabel('Motion').selectOption('rest')
  await page.getByLabel('Human reference').check()
  await page.getByLabel('Joints',{exact:true}).check()
  await stage.screenshot({path:info.outputPath('human.png')})
  const box = (await stage.boundingBox())!
  const scale = (box.height-74)/116
  const x = box.x+box.width/2-22.5*scale
  const y = box.y+box.height-44-22.5*scale
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x-100,y-20,{steps:4})
  await page.mouse.up()
  await expect(page.getByRole('alert')).toContainText('rightWrist')
  await control('Undo').click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  const span = page.locator('.sliders label').filter({hasText:'span'}).locator('input')
  await span.press('ArrowRight')
  await expect(span).toHaveValue('1.01')
  await control('Save').click()
  await page.reload()
  await control('Reload').click()
  await expect(span).toHaveValue('1.01')
  const download = page.waitForEvent('download')
  await control('Export').click()
  const file = await download
  await control('Reset profile').click()
  await expect(span).toHaveValue('1')
  await page.locator('input[accept=".json"]').setInputFiles((await file.path())!)
  await expect(span).toHaveValue('1.01')
  await control('Play').click()
  await expect(page.locator('output')).not.toContainText('28.0%')
  await control('Pause').click()
  await page.setViewportSize({width:390,height:844})
  await control('Solo').click()
  await expect(stage).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  expect(errors).toEqual([])
})

test('posing room reimports the published grip guides and rejects the wrong body', async ({page},info)=>{
  await page.goto('/marionette.html?pose')
  const file = page.locator('input[accept=".svg"]')
  const stage = page.locator('.studio')
  await file.setInputFiles('docs/marionette/guides/broad-parts.svg')
  await expect(page.getByText('Use the matching parts SVG')).toBeVisible()
  for (const profile of ['standard','broad','short-broad','very-slender','harpy']) {
    const id = profile==='harpy' ? 'wing-standard' : profile
    await page.getByLabel('Profile').selectOption(profile)
    await page.getByRole('button',{name:/^reset profile$/i}).click()
    await file.setInputFiles('docs/marionette/guides/'+id+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
    await expect(page.getByLabel('Motion')).toHaveValue('axe')
    await expect(page.getByRole('alert')).toHaveCount(0)
    await stage.screenshot({path:info.outputPath(id+'.png')})
    await page.getByRole('button',{name:/^undo$/i}).click()
  }
})

test('posing room restores attachment volumes without changing body dimensions',async ({page},info)=>{
  await page.goto('/marionette.html?pose')
  await page.getByRole('button',{name:/^solo$/i}).click()
  await page.getByLabel('Profile').selectOption('short-broad')
  await page.getByLabel('Motion').selectOption('axe')
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  const stage=page.locator('.studio')
  const sliders=()=>page.locator('.sliders input').evaluateAll(nodes=>nodes.map(node=>(node as HTMLInputElement).value))
  const before=await sliders()
  const bare=await stage.screenshot()
  for (const part of ['beard','hood','collar','cloak','pauldron','plates']) {
    await page.getByLabel(part,{exact:true}).check()
  }
  const dressed=await stage.screenshot({path:info.outputPath('armor.png')})
  expect(dressed.equals(bare)).toBe(false)
  expect(await sliders()).toEqual(before)
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('button',{name:/^reset profile$/i}).click()
  await expect(page.getByLabel('beard',{exact:true})).not.toBeChecked()
  await page.getByRole('button',{name:'Reload',exact:true}).click()
  await expect(page.getByLabel('beard',{exact:true})).toBeChecked()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('posing room restores earlier head ratios and preserves independent knee guides',async ({page},info)=>{
  await page.goto('/marionette.html?pose')
  await page.getByRole('button',{name:/^solo$/i}).click()
  await page.getByLabel('Motion').selectOption('rest')
  const profile=page.getByLabel('Profile')
  const file=page.locator('input[accept=".json"]')
  const value=(name:string)=>page.locator('.sliders label').filter({hasText:name}).locator('input')
  await profile.selectOption('slender')
  await file.setInputFiles('docs/marionette/comparisons/human/b4a72839/feminine-lift-3.75.json')
  await expect(page.getByText('Release targets (2)')).toBeVisible()
  for (const id of ['eyeLine','skullHeight','skullWidth','neckLength'])await expect(value(id)).toHaveValue('1')
  await expect(value('eyeShift')).toHaveValue('0')
  await profile.selectOption('very-slender')
  await file.setInputFiles('docs/marionette/comparisons/elf/feminine-study.json')
  await expect(page.getByText('Release targets (6)')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  const stage=page.locator('.studio')
  const west=await stage.screenshot({path:info.outputPath('elf-west.png')})
  await page.getByRole('button',{name:/^west$/i}).click()
  expect((await stage.screenshot({path:info.outputPath('elf-east.png')})).equals(west)).toBe(false)
  const download=page.waitForEvent('download')
  await page.getByRole('button',{name:'Export',exact:true}).click()
  const data=await download
  await page.getByRole('button',{name:/^reset profile$/i}).click()
  await expect(page.getByText('Release targets (0)')).toBeVisible()
  await file.setInputFiles((await data.path())!)
  await expect(page.getByText('Release targets (6)')).toBeVisible()
  await page.getByRole('button',{name:/^east$/i}).click()
  expect((await stage.screenshot()).equals(west)).toBe(true)
  await page.getByLabel('Motion').selectOption('sequence')
  const scrub=page.getByLabel('Phase',{exact:true})
  const frames=[]
  for(const time of ['0','0.19','0.76','0.08','0.48','1']){
    await scrub.fill(time)
    await expect(page.getByRole('alert')).toHaveCount(0)
    frames.push(await stage.screenshot({path:info.outputPath('step-'+time+'.png')}))
  }
  // The actor returns to rest beside the stand after approaching it.
  expect(frames[0].equals(frames[5])).toBe(false)
  expect(frames[0].equals(frames[1])).toBe(false)
  expect(frames[1].equals(frames[2])).toBe(false)
  expect(frames[3].equals(frames[4])).toBe(false)
  await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/elf-feminine-parts.svg')
  await expect(page.getByText('Three parts fitted')).toBeVisible()
  await expect(page.getByLabel('Motion')).toHaveValue('axe')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('posing room fits dwarf guides to their calibrated stance with optional beard',async ({page},info)=>{
  await page.goto('/marionette.html?pose')
  await page.getByRole('button',{name:/^solo$/i}).click()
  const capture=page.locator('.studio')
  for(const [gender,profile] of [['feminine','short-standard'],['masculine','short-broad']]){
    await page.getByLabel('Profile').selectOption(profile)
    await page.locator('input[accept=".json"]').setInputFiles('docs/marionette/comparisons/dwarf/'+gender+'-study.json')
    await expect(page.getByText('Release targets (4)')).toBeVisible()
    await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/dwarf-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
    await page.getByLabel('Phase',{exact:true}).fill('0.52')
    if(gender==='masculine'){
      await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
      await page.getByLabel('beard',{exact:true}).check()
    }
    await expect(page.getByRole('alert')).toHaveCount(0)
    const west=await capture.screenshot({path:info.outputPath(gender+'-west.png')})
    await page.getByRole('button',{name:/^west$/i}).click()
    expect((await capture.screenshot({path:info.outputPath(gender+'-east.png')})).equals(west)).toBe(false)
    await page.getByRole('button',{name:/^east$/i}).click()
  }
})

test('posing room compares the cast and keeps fitted studies independent',async ({page},info)=>{
  await page.setViewportSize({width:1480,height:940})
  await page.goto('/marionette.html?pose')
  const click=(name:string)=>page.getByRole('button',{name:new RegExp('^'+name+'$','i')}).click()
  const profile=page.getByLabel('Profile')
  const span=page.locator('.sliders label').filter({hasText:'span'}).locator('input')
  const roster=page.locator('.roster button')
  const stage=page.locator('.studio')
  await click('Cast')
  await expect(roster).toHaveCount(6)
  await expect(page.getByLabel('Motion')).toHaveValue('sequence')
  for(const time of ['0','0.19','0.76']){
    await page.getByLabel('Phase',{exact:true}).fill(time)
    await expect(page.getByRole('alert')).toHaveCount(0)
    await stage.screenshot({path:info.outputPath('cast-'+time+'.png')})
  }
  await click('West')
  await stage.screenshot({path:info.outputPath('cast-east.png')})
  await roster.nth(2).click()
  await expect(profile).toHaveValue('orc/masculine')
  await expect(span).toHaveValue('1.3')
  await click('Pair')
  await page.getByLabel('Compare').selectOption('broad')
  await expect(roster).toHaveCount(2)
  await span.press('ArrowLeft')
  await expect(span).toHaveValue('1.29')
  await click('Save')
  await page.reload()
  await click('Reload')
  await profile.selectOption('orc/masculine')
  await expect(roster).toHaveCount(1)
  await expect(span).toHaveValue('1.29')
  await profile.selectOption('broad')
  await expect(span).toHaveValue('1.22')
  await profile.selectOption('orc/feminine')
  await expect(span).toHaveValue('1.22')
  await profile.selectOption('orc/masculine')
  await click('Reset profile')
  await expect(span).toHaveValue('1.3')
  await expect(page.getByText('Release targets (4)')).toBeVisible()
  await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/orc-masculine-parts.svg')
  await expect(page.getByText('Three parts fitted')).toBeVisible()
  await page.setViewportSize({width:390,height:844})
  await click('Cast')
  await roster.last().click()
  await expect(profile).toHaveValue('centaur/masculine')
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('posing room restores fitted harpy wings, imported equipment and landing',async ({page},info)=>{
  await page.setViewportSize({width:1360,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const motion=page.getByLabel('Motion')
  const scrub=page.getByLabel('Phase',{exact:true})
  const stage=page.locator('.studio')
  const parts=page.locator('input[accept=".svg"]')
  for(const gender of ['feminine','masculine']){
    await profile.selectOption('harpy/'+gender)
    await page.locator('input[accept=".json"]').setInputFiles('docs/marionette/comparisons/harpy/'+gender+'-study.json')
    await expect(page.getByText('Release targets (4)')).toBeVisible()
    await parts.setInputFiles('docs/marionette/guides/harpy-'+(gender==='feminine'?'masculine':'feminine')+'-parts.svg')
    await expect(page.getByText('Use the matching parts SVG')).toBeVisible()
    await parts.setInputFiles('docs/marionette/guides/harpy-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
    const equipped=await stage.screenshot()
    for(const direction of ['west','east']){
      await motion.selectOption('flight')
      await scrub.fill('0')
      const rest=await stage.screenshot()
      for(const phase of ['0.13','0.47','0.6','0.72','0.92']){
        await scrub.fill(phase)
        await expect(page.getByRole('alert')).toHaveCount(0)
        const frame=await stage.screenshot({path:info.outputPath(gender+'-'+direction+'-'+phase+'.png')})
        expect(frame.equals(rest)).toBe(false)
      }
      await scrub.fill('1')
      expect((await stage.screenshot()).equals(rest)).toBe(true)
      await page.getByRole('button',{name:new RegExp('^'+direction+'$','i')}).click()
    }
    await motion.selectOption('axe')
    await scrub.fill('0.28')
    expect((await stage.screenshot()).equals(equipped)).toBe(true)
  }
})

test('posing room compares the centaur source trot with a planted guard and brace',async ({page},info)=>{
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const motion=page.getByLabel('Motion')
  const stage=page.locator('.studio')
  const scrub=page.getByLabel('Phase',{exact:true})
  const project=page.locator('input[accept=".json"]')
  for(const gender of ['feminine','masculine']){
    await profile.selectOption('centaur/'+gender)
    await motion.selectOption('rest')
    const guard=await stage.screenshot()
    const prefix='docs/marionette/comparisons/centaur/'+gender
    await project.setInputFiles(prefix+'-trot.json')
    await expect(page.getByText('Release targets (7)')).toBeVisible()
    const trot=await stage.screenshot({path:info.outputPath(gender+'-trot.png')})
    expect(trot.equals(guard)).toBe(false)
    await project.setInputFiles(prefix+'-study.json')
    await expect(page.getByText('Release targets (6)')).toBeVisible()
    expect((await stage.screenshot()).equals(guard)).toBe(true)
    for(const direction of ['west','east']){
      for(const [action,time] of [['brace','0.5'],['sword','0.7'],['bow','0.61'],['staff','0.52'],['cast','0.52']]){
        await motion.selectOption(action)
        await scrub.fill(time)
        await expect(page.getByRole('alert')).toHaveCount(0)
        const pose=await stage.screenshot({path:info.outputPath(gender+'-'+action+'-'+direction+'.png')})
        expect(pose.equals(guard)).toBe(false)
      }
      await page.getByRole('button',{name:new RegExp('^'+direction+'$','i')}).click()
    }
    await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/centaur-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
  }
})

test('posing room keeps both halfling grips independent of the shared short profile',async ({page},info)=>{
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const click=(name:string)=>page.getByRole('button',{name:new RegExp('^'+name+'$','i')}).click()
  const stage=page.locator('.studio')
  for(const gender of ['feminine','masculine']){
    await profile.selectOption('halfling/'+gender)
    await click('Pair')
    await page.getByLabel('Compare').selectOption('short-slender')
    await page.getByLabel('Motion').selectOption('walk')
    await page.getByLabel('Phase',{exact:true}).fill('0.25')
    await expect(page.getByRole('alert')).toHaveCount(0)
    await stage.screenshot({path:info.outputPath(gender+'-walk-pair.png')})
    await click('Solo')
    await expect(profile).toHaveValue('halfling/'+gender)
    await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/halfling-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
    for(const [action,time] of [['shield','0.54'],['sword','0.8'],['staff','0.52'],['dual','0.52']]){
      await page.getByLabel('Motion').selectOption(action)
      await page.getByLabel('Phase',{exact:true}).fill(time)
      await expect(page.getByRole('alert')).toHaveCount(0)
      await stage.screenshot({path:info.outputPath(gender+'-'+action+'.png')})
    }
  }
})

for(const [family,profileName,label] of [['goblin','short-slender','ears'],['lepus','short-standard','long ears']]){
test('posing room restores fitted '+family+' ears and keeps the source foot separate from the guard',async ({page},info)=>{
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const stage=page.locator('.studio')
  const project=page.locator('input[accept=".json"]')
  const ears=page.getByLabel(label,{exact:true})
  const press=(name:string)=>page.getByRole('button',{name:new RegExp('^'+name+'$','i')}).click()
  await press('Solo')
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  for(const gender of ['feminine','masculine']){
    await profile.selectOption(family+'/'+gender)
    await page.getByLabel('Motion').selectOption('staff')
    await page.getByLabel('Phase',{exact:true}).fill('0.52')
    await expect(ears).toBeChecked()
    const fitted=await stage.screenshot({path:info.outputPath(family+'-'+gender+'-ears.png')})
    await ears.uncheck()
    expect((await stage.screenshot()).equals(fitted)).toBe(false)
    await ears.check()
    await press('Save')
    await press('Reset profile')
    await press('Reload')
    await page.getByLabel('Phase',{exact:true}).fill('0.52')
    await expect(ears).toBeChecked()
    expect((await stage.screenshot()).equals(fitted)).toBe(true)
    await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/'+family+'-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  }
  await profile.selectOption(profileName)
  await page.getByLabel('Motion').selectOption('rest')
  const prefix='docs/marionette/comparisons/'+family+'/feminine-'
  await project.setInputFiles(prefix+'reference-stance.json')
  await expect(ears).toBeChecked()
  const source=await stage.screenshot()
  await project.setInputFiles(prefix+'study.json')
  await expect(ears).toBeChecked()
  expect((await stage.screenshot()).equals(source)).toBe(false)
  const guard=await stage.screenshot()
  await press('Save')
  const malformed=await page.evaluate(()=>JSON.parse(localStorage.getItem('marionette/posing/1')!))
  malformed.studies[profileName].ears[0]=[0,0,0,0]
  await project.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(malformed))})
  await expect(page.getByText('Invalid or missing study')).toBeVisible()
  expect((await stage.screenshot()).equals(guard)).toBe(true)
})
}

for (const family of ['kobold','grimalkin','ratman']) {
test('posing room preserves '+family+' head offsets and tail axes on a fresh import',async ({page},info)=>{
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const stage=page.locator('.studio')
  const picker=page.locator('input[accept=".json"]')
  const motion=page.getByLabel('Motion')
  const scrub=page.getByLabel('Phase',{exact:true})
  const press=(name:string)=>page.getByRole('button',{name:new RegExp('^'+name+'$','i')}).click()
  await press('Solo')
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  for(const gender of ['feminine','masculine']){
    await profile.selectOption(family+'/'+gender)
    await motion.selectOption(family==='kobold'?'bow':family==='ratman'?'staff':'crouch')
    await scrub.fill(family==='kobold'?'0.675':'0.5')
    await expect(page.getByLabel('muzzle',{exact:true})).toBeChecked()
    await expect(page.getByLabel('tail',{exact:true})).toBeChecked()
    // The fitted and shared slots have different roster labels.
    const style='.roster { visibility:hidden }'
    const fitted=await stage.screenshot({style,path:info.outputPath(family+'-'+gender+'-action.png')})
    if(family!=='kobold')await expect(page.getByLabel('ears',{exact:true})).toBeChecked()
    const parent=family==='ratman'?(gender==='feminine'?'short-slender':'short-standard'):
      family==='kobold'?'short-standard':gender==='feminine'?'slender':'standard'
    await profile.selectOption(parent)
    await picker.setInputFiles('docs/marionette/comparisons/'+family+'/'+gender+'-study.json')
    await expect(page.getByText('Restored',{exact:true})).toBeVisible()
    await expect(page.getByLabel('tail',{exact:true})).toBeChecked()
    expect((await stage.screenshot({style})).equals(fitted)).toBe(true)
    await press('West')
    for(const time of ['0','0.59','0.63','0.675','0.78','1']){
      await scrub.fill(time)
      await expect(page.getByRole('alert')).toHaveCount(0)
    }
    await press('East')
    await profile.selectOption(family+'/'+gender)
    await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/'+family+'-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
  }
})
}

for(const family of ['draken','fiend']){
test('posing room imports '+family+' horns and retains the tail setting in both facings',async ({page},info)=>{
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const stage=page.locator('.studio')
  const picker=page.locator('input[accept=".json"]')
  const tail=page.getByLabel('tail',{exact:true})
  const press=(name:string)=>page.getByRole('button',{name:new RegExp('^'+name+'$','i')}).click()
  const style='.roster { visibility:hidden }'
  await press('Solo')
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  for(const gender of ['feminine','masculine']){
    const prefix='docs/marionette/comparisons/'+family+'/'+gender
    const tailVisible=family==='fiend'||gender==='masculine'
    await profile.selectOption(family+'/'+gender)
    await page.getByLabel('Motion').selectOption('staff')
    await page.getByLabel('Phase',{exact:true}).fill('0.52')
    await expect(page.getByLabel('horns',{exact:true})).toBeChecked()
    await expect(page.getByLabel('muzzle',{exact:true})).not.toBeChecked()
    await expect(tail).toBeChecked({checked:tailVisible})
    const fitted=await stage.screenshot({style,path:info.outputPath(family+'-'+gender+'-staff.png')})
    await profile.selectOption(family==='fiend' && gender==='feminine'?'slender':'standard')
    await picker.setInputFiles(prefix+'-study.json')
    await expect(page.getByText('Restored',{exact:true})).toBeVisible()
    expect((await stage.screenshot({style})).equals(fitted)).toBe(true)
    await tail.click()
    expect((await stage.screenshot({style})).equals(fitted)).toBe(false)
    const alternates=family==='draken'?['ram',gender==='feminine'?'forked':'curved']:
      ['swept',gender==='feminine'?'upright':'ram']
    for(const shape of alternates){
      await picker.setInputFiles(prefix+'-horns-'+shape+'.json')
      await expect(tail).toBeChecked({checked:tailVisible})
      await press('West')
      await expect(page.getByRole('alert')).toHaveCount(0)
      await press('East')
      expect((await stage.screenshot({style})).equals(fitted)).toBe(false)
    }
    await profile.selectOption(family+'/'+gender)
    await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/'+family+'-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
  }
})
}

for(const family of ['acid-kindled','water-kindled']){
  test('posing room restores '+family+' leg contacts, rebound and matching guide',async ({page},info)=>{
    test.setTimeout(120_000)
    await page.setViewportSize({width:1420,height:940})
    await page.goto('/marionette.html?pose')
    const profile=page.getByLabel('Profile')
    const motion=page.getByLabel('Motion')
    const phase=page.getByLabel('Phase',{exact:true})
    const picker=page.locator('input[accept=".json"]')
    const stage=page.locator('.studio')
    const style='.roster { visibility:hidden }'
    await page.getByRole('button',{name:/^solo$/i}).click()
    for(const gender of ['feminine','masculine']){
      const prefix='docs/marionette/comparisons/'+family+'/'+gender
      const source=JSON.parse(readFileSync(prefix+'-source.json','utf8'))
      await profile.selectOption(family+'/'+gender)
      await motion.selectOption('crouch')
      await phase.fill('0.5')
      const compressed=await stage.screenshot({style})
      const invalid=JSON.parse(readFileSync(prefix+'-study.json','utf8'))
      invalid.studies.centaur.liquid=invalid.studies.standard.liquid
      await picker.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))})
      await expect(page.getByText('Invalid or missing study',{exact:true})).toBeVisible()
      expect((await stage.screenshot({style})).equals(compressed)).toBe(true)
      await phase.fill('0.75')
      expect((await stage.screenshot({style})).equals(compressed)).toBe(false)
      await profile.selectOption('standard')
      await picker.setInputFiles(prefix+'-study.json')
      await expect(page.getByText('Restored',{exact:true})).toBeVisible()
      await phase.fill('0.5')
      expect((await stage.screenshot({style})).equals(compressed)).toBe(true)
      await motion.selectOption('restrained')
      const frozen=await stage.screenshot({style})
      await phase.fill('0.95')
      expect((await stage.screenshot({style})).equals(frozen)).toBe(true)
      await motion.selectOption('bow')
      await phase.fill('0.61')
      for(const name of Object.keys(source.gel)){
        const suffix=name===source.cleanest.hair?'-study':'-gel-'+name
        await picker.setInputFiles(prefix+suffix+'.json')
        await expect(page.getByText('Restored',{exact:true})).toBeVisible()
        for(const side of ['West','East']){
          await page.getByRole('button',{name:side,exact:true}).click()
          await expect(page.getByRole('alert')).toHaveCount(0)
          await stage.screenshot({style,path:info.outputPath(family+'-'+gender+'-'+name+'-'+side+'.png')})
        }
      }
      await profile.selectOption(family+'/'+gender)
      await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/'+family+'-'+gender+'-parts.svg')
      await expect(page.getByText('Three parts fitted',{exact:true})).toBeVisible()
      await motion.selectOption('stop')
      await phase.fill('0.16')
      await expect(page.getByRole('alert')).toHaveCount(0)
      await stage.screenshot({style,path:info.outputPath(family+'-'+gender+'-armor.png')})
    }
  })
}

test('posing room restores spark-kindled bolts and settles before the last frame',async ({page},info)=>{
  test.setTimeout(100_000)
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const motion=page.getByLabel('Motion')
  const phase=page.getByLabel('Phase',{exact:true})
  const bolts=page.getByLabel('wisp',{exact:true})
  const picker=page.locator('input[accept=".json"]')
  const stage=page.locator('.studio')
  const style='.roster { visibility:hidden }'
  await page.getByRole('button',{name:/^solo$/i}).click()
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  for(const gender of ['feminine','masculine']){
    const prefix='docs/marionette/comparisons/spark-kindled/'+gender
    const source=JSON.parse(readFileSync(prefix+'-source.json','utf8'))
    await profile.selectOption('spark-kindled/'+gender)
    await motion.selectOption('punch')
    await phase.fill('0.52')
    const hit=await stage.screenshot({style})
    await phase.fill('0.82')
    const guard=await stage.screenshot({style})
    expect(hit.equals(guard)).toBe(false)
    await phase.fill('1')
    expect((await stage.screenshot({style})).equals(guard)).toBe(true)
    await profile.selectOption('slender')
    await picker.setInputFiles(prefix+'-study.json')
    await expect(bolts).toBeChecked()
    await phase.fill('0.52')
    expect((await stage.screenshot({style})).equals(hit)).toBe(true)
    await motion.selectOption('staff')
    for(const name of Object.keys(source.bolts)){
      const suffix=name===source.cleanest.hair?'-study':'-bolts-'+name
      await picker.setInputFiles(prefix+suffix+'.json')
      await expect(page.getByText('Restored',{exact:true})).toBeVisible()
      await expect(bolts).toBeChecked()
      for(const side of ['West','East']){
        await page.getByRole('button',{name:side,exact:true}).click()
        await expect(page.getByRole('alert')).toHaveCount(0)
        const full=await stage.screenshot({style,path:info.outputPath('spark-'+gender+'-'+name+'-'+side+'.png')})
        await bolts.click()
        expect((await stage.screenshot({style})).equals(full)).toBe(false)
        await bolts.click()
      }
    }
  }
})

test('posing room restores each frost-kindled crystal set, mantle clearance and planted stop',async ({page},info)=>{
  test.setTimeout(100_000)
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const motion=page.getByLabel('Motion')
  const phase=page.getByLabel('Phase',{exact:true})
  const crystals=page.getByLabel('crystals',{exact:true})
  const picker=page.locator('input[accept=".json"]')
  const stage=page.locator('.studio')
  const style='.roster { visibility:hidden }'
  await page.getByRole('button',{name:/^solo$/i}).click()
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  for(const gender of ['feminine','masculine']){
    const prefix='docs/marionette/comparisons/frost-kindled/'+gender
    const source=JSON.parse(readFileSync(prefix+'-source.json','utf8'))
    await profile.selectOption('frost-kindled/'+gender)
    await motion.selectOption('stop')
    await phase.fill('0.58')
    const frozen=await stage.screenshot({style})
    await phase.fill('1')
    expect((await stage.screenshot({style})).equals(frozen)).toBe(true)
    await profile.selectOption('standard')
    await picker.setInputFiles(prefix+'-study.json')
    await expect(crystals).toBeChecked()
    expect((await stage.screenshot({style})).equals(frozen)).toBe(true)
    await motion.selectOption('bow')
    await phase.fill('0.61')
    for(const name of Object.keys(source.crystals)){
      const suffix=name===source.cleanest.hair?'-study':'-crystals-'+name
      await picker.setInputFiles(prefix+suffix+'.json')
      await expect(page.getByText('Restored',{exact:true})).toBeVisible()
      await expect(crystals).toBeChecked()
      for(const side of ['West','East']){
        await page.getByRole('button',{name:side,exact:true}).click()
        await expect(page.getByRole('alert')).toHaveCount(0)
        const full=await stage.screenshot({style,path:info.outputPath('ice-'+gender+'-'+name+'-'+side+'.png')})
        await crystals.click()
        expect((await stage.screenshot({style})).equals(full)).toBe(false)
        await crystals.click()
      }
    }
    await page.getByLabel('cloak',{exact:true}).click()
    await page.getByLabel('collar',{exact:true}).click()
    await motion.selectOption('shield')
    await phase.fill('0.54')
    await expect(page.getByRole('alert')).toHaveCount(0)
    await stage.screenshot({style,path:info.outputPath('ice-'+gender+'-mantle.png')})
  }
})

test('posing room restores air-kindled wisps and single-foot landings in either facing',async ({page},info)=>{
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const phase=page.getByLabel('Phase',{exact:true})
  const wisp=page.getByLabel('wisp',{exact:true})
  const stage=page.locator('.studio')
  const style='.roster { visibility:hidden }'
  const press=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.getByRole('button',{name:/^solo$/i}).click()
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  for(const gender of ['feminine','masculine']){
    await profile.selectOption('air-kindled/'+gender)
    await page.getByLabel('Motion').selectOption('flight')
    await phase.fill('0.53')
    const fitted=await stage.screenshot({style})
    await profile.selectOption(gender==='feminine'?'very-slender':'slender')
    await page.locator('input[accept=".json"]').setInputFiles('docs/marionette/comparisons/air-kindled/'+gender+'-study.json')
    await expect(wisp).toBeChecked()
    expect((await stage.screenshot({style})).equals(fitted)).toBe(true)
    await press('Save')
    await wisp.click()
    expect((await stage.screenshot({style})).equals(fitted)).toBe(false)
    await press('Reload')
    await expect(wisp).toBeChecked()
    expect((await stage.screenshot({style})).equals(fitted)).toBe(true)
    for(const direction of ['West','East']){
      await press(direction)
      await phase.fill('0')
      const ground=await stage.screenshot({style})
      for(const t of ['0.25','0.53','0.88']){
        await phase.fill(t)
        await expect(page.getByRole('alert')).toHaveCount(0)
        const shot=await stage.screenshot({style,path:info.outputPath('air-'+gender+'-'+direction+'-'+t+'.png')})
        expect(shot.equals(ground)).toBe(false)
      }
      await phase.fill('1')
      expect((await stage.screenshot({style})).equals(ground)).toBe(true)
    }
  }
})

test('posing room restores flame crests and reproduces either facing after scrubbing',async ({page},info)=>{
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const phase=page.getByLabel('Phase',{exact:true})
  const crest=page.getByLabel('crest',{exact:true})
  const stage=page.locator('.studio')
  const style='.roster { visibility:hidden }'
  await page.getByRole('button',{name:/^solo$/i}).click()
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  for(const gender of ['feminine','masculine']){
    await profile.selectOption('flame-kindled/'+gender)
    await page.getByLabel('Motion').selectOption('staff')
    await phase.fill('0.52')
    await expect(crest).toBeChecked()
    const fitted=await stage.screenshot({style})
    await profile.selectOption(gender==='feminine'?'slender':'standard')
    await page.locator('input[accept=".json"]').setInputFiles('docs/marionette/comparisons/flame-kindled/'+gender+'-study.json')
    await expect(page.getByText('Restored',{exact:true})).toBeVisible()
    expect((await stage.screenshot({style})).equals(fitted)).toBe(true)
    await page.getByLabel('Motion').selectOption('turn')
    for(const side of ['West','East']){
      await page.getByRole('button',{name:side,exact:true}).click()
      await phase.fill('0.24')
      const target=await stage.screenshot({style,path:info.outputPath('flame-'+gender+'-'+side+'.png')})
      await phase.fill('0.61')
      expect((await stage.screenshot({style})).equals(target)).toBe(false)
      await phase.fill('0.24')
      expect((await stage.screenshot({style})).equals(target)).toBe(true)
      await crest.click()
      expect((await stage.screenshot({style})).equals(target)).toBe(false)
      await crest.click()
      await expect(page.getByRole('alert')).toHaveCount(0)
    }
  }
})

test('posing room swaps changeling endpoints across anatomies without retaining the other rig',async ({page},info)=>{
  test.setTimeout(90000)
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const alternate=page.getByLabel('Alternate shape')
  const stage=page.locator('.studio')
  const swap=page.getByRole('button',{name:'Swap shape'})
  const phase=page.getByLabel('Phase',{exact:true})
  const press=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.getByRole('button',{name:/^solo$/i}).click()
  await page.locator('summary').filter({hasText:'Shape change'}).click()
  await page.getByLabel('Motion').selectOption('sword')
  await phase.fill('0.54')
  const style='.roster { visibility:hidden }'
  for(const gender of ['feminine','masculine']){
    const source='changeling/'+gender
    await profile.selectOption(source)
    const facing=gender==='feminine'?'West':'East'
    const original=await stage.screenshot({style,path:info.outputPath(source.replace('/','-')+'.png')})
    for(const target of ['standard','harpy/feminine','centaur/masculine','water']){
      await alternate.selectOption(target)
      await swap.click()
      await expect(profile).toHaveValue(target)
      await expect(alternate).toHaveValue(source)
      await expect(phase).toHaveValue('0.54')
      await expect(page.getByRole('alert')).toHaveCount(0)
      const changed=await stage.screenshot({style,path:info.outputPath(source.replace('/','-')+'-as-'+target.replace('/','-')+'.png')})
      expect(changed.equals(original)).toBe(false)
      await swap.click()
      await expect(profile).toHaveValue(source)
      expect((await stage.screenshot({style})).equals(original)).toBe(true)
      await profile.selectOption(target)
      expect((await stage.screenshot({style})).equals(changed)).toBe(true)
      await profile.selectOption(source)
    }
    await press(facing)
  }
})

test('posing room loads every archived reference at native dimensions in both facings',async ({page},info)=>{
  test.setTimeout(120000)
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  await page.getByLabel('Profile').selectOption('kobold/feminine')
  await page.getByLabel('Motion').selectOption('rest')
  await page.getByLabel('Original reference',{exact:true}).check()
  const menu=page.getByLabel('Reference body')
  await expect(menu.locator('option')).toHaveCount(45)
  const canvas=page.locator('canvas[aria-label$="original reference"]')
  const painted=()=>canvas.evaluate(node=>{
    const ref=node as HTMLCanvasElement
    const pixels=ref.getContext('2d')!.getImageData(0,0,ref.width,ref.height).data
    return pixels.some((channel,i)=>i%4===3 && channel>0)?ref.toDataURL():''
  })
  await expect(canvas).toHaveAttribute('aria-label','kobold feminine original reference')
  await expect.poll(painted).not.toBe('')
  await page.locator('.studio').screenshot({path:info.outputPath('kobold-underlay.png')})
  const ids=await menu.locator('option').evaluateAll(nodes=>nodes.map(node=>(node as HTMLOptionElement).value).filter(Boolean))
  const originals=JSON.parse(readFileSync('docs/marionette/originals/index.json','utf8'))
  const west=new Map<string,string>()
  for(const direction of ['west','east']){
    for(const id of ids){
      await menu.selectOption(id)
      await expect(canvas).toHaveAttribute('aria-label',id.replaceAll('-',' ').replace('/',' ')+' original reference')
      await expect.poll(painted).not.toBe('')
      const expected=originals.sheets[id]
      expect(await canvas.evaluate(node=>{
        const ref=node as HTMLCanvasElement
        return [ref.width,ref.height]
      })).toEqual([expected.width,expected.height])
      const pixels=await painted()
      if(direction==='west')west.set(id,pixels)
      else expect(pixels===west.get(id)).toBe(false)
    }
    await page.getByRole('button',{name:new RegExp('^'+direction+'$','i')}).click()
  }
  await menu.selectOption('')
  await expect(canvas).toHaveAttribute('aria-label','kobold feminine original reference')
  await expect.poll(async()=>await painted()===west.get('kobold/feminine')).toBe(true)
})

test('posing room retains golem hinges, plates and heavy stops across both profiles',async ({page},info)=>{
  await page.setViewportSize({width:1420,height:940})
  await page.goto('/marionette.html?pose')
  const profile=page.getByLabel('Profile')
  const stage=page.locator('.studio')
  const press=(name:string)=>page.getByRole('button',{name:new RegExp('^'+name+'$','i')}).click()
  const slider=(name:string)=>page.locator('.sliders label').filter({hasText:new RegExp('^'+name)}).locator('input')
  await press('Solo')
  await page.locator('summary').filter({hasText:'Attachment volumes'}).click()
  for(const gender of ['feminine','masculine']){
    await profile.selectOption('golem/'+gender)
    await expect(slider('elbowMin')).toHaveValue('30')
    await expect(slider('elbowMax')).toHaveValue('162')
    await expect(slider('hand')).toHaveValue(gender==='feminine'?'1.26':'1.55')
    await expect(page.getByLabel('plates',{exact:true})).toBeChecked()
    await page.getByLabel('Motion').selectOption('turn')
    await page.getByLabel('Phase',{exact:true}).fill('0.24')
    const before=await stage.screenshot({path:info.outputPath(gender+'-plates.png')})
    await page.getByLabel('plates',{exact:true}).uncheck()
    expect((await stage.screenshot()).equals(before)).toBe(false)
    await page.getByLabel('plates',{exact:true}).check()
    await press('Save')
    await press('Reload')
    expect((await stage.screenshot()).equals(before)).toBe(true)
    for(const [action,time] of [['stop','0.79'],['punch','0.52'],['axe','0'],['spear','0.52'],['sword','0.84']]){
      await page.getByLabel('Motion').selectOption(action)
      await page.getByLabel('Phase',{exact:true}).fill(time)
      await expect(page.getByRole('alert')).toHaveCount(0)
    }
    await page.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/golem-'+gender+'-parts.svg')
    await expect(page.getByText('Three parts fitted')).toBeVisible()
    await profile.selectOption('broad')
    await expect(slider('elbowMin')).toHaveCount(0)
  }
})
