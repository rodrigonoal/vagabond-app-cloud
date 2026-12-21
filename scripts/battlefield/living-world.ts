import { chromium, type Page } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmEnvironments, type GmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmScenery, isScenery } from '@vagabond/domain/gm-scenery'
import { sceneryCatalogRevision, sceneryRole } from '@vagabond/domain/gm-scenery-roles'
import { recipeFor } from '@vagabond/domain/gm-environment-recipes'
import { tavernVersion } from '@vagabond/domain/gm-tavern-layout'
import { generateGmTacticalDraft, type GmTacticalDraftRequest } from '@vagabond/domain/gm-tactical-draft'
import { gmBackup, gmStorageKey, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'

const output = resolve(process.env.STUDY_DIR ?? '/tmp/vag-living-world')
const url = process.env.URL ?? 'http://127.0.0.1:4390'
const viewport = { width: 1720, height: 1180 }
async function captureGrid(page:Page,id:string) {
  const grid=page.locator('.gm-grid').first()
  await grid.locator('canvas[data-battlefield=ready]').waitFor()
  const bounds=await grid.boundingBox()
  const size=page.viewportSize()
  if (!bounds || !size) throw Error('Missing grid: '+id)
  const x=Math.max(0,bounds.x), y=Math.max(0,bounds.y)
  const width=Math.min(size.width,bounds.x+bounds.width)-x
  const height=Math.min(size.height,bounds.y+bounds.height)-y
  if (width<1 || height<1) throw Error('Offscreen grid: '+id)
  await page.screenshot({path:resolve(output,id+'.png'),clip:{x,y,width,height}})
  if (!await grid.locator('canvas[data-battlefield=ready]').count()) throw Error('Lost native grid: '+id)
}
const development = [32,7,19,49,81,106,11,43,67]
const holdout = process.argv.includes('--final') ? [2341,2593,2789,3001,3253]
  : process.argv.includes('--fresh') ? [1213,1459,1699,1877,2029] : [211,347,503,701,919]
const motion = process.argv.includes('--motion')
const full = process.argv.includes('--matrix')
const capture = process.argv.includes('--capture')
const unseen = process.argv.includes('--holdout')
const seeds = unseen ? holdout : development
const paired = process.argv.includes('--paired')
const smoke = process.argv.includes('--smoke')
const audit = process.argv.includes('--receivers')
const review = process.argv.includes('--review')
type Case = Pick<GmTacticalDraftRequest,'seed'|'size'|'layout'>
const weakest:Case[] = review ? JSON.parse(await readFile(resolve(output,'weakest.json'),'utf8')) : []
if (review && (!capture || full || unseen)) throw Error('Use --capture --review after --matrix in the same study directory')
if (full && unseen) throw Error('Run holdouts separately from the matrix')
if (motion && (!capture || !smoke)) throw Error('Use --capture --smoke --motion for the four continuous studies')
const families = [['tavern','dim'],['village','lit'],['tavern','dark'],['university','dim']] as const
const revision = execFileSync('git',['rev-parse','HEAD'],{ encoding:'utf8' }).trim()
const used = new Map<string,number>()
const results = []
const low: Case[]=[]
const gallery:string[]=[]
const summary=[]
await mkdir(output,{recursive:true})
const previous = new Set(process.argv.includes('--resume') ? await readdir(output) : [])
const cameras = new Map<string,unknown>()
if (review && previous.has('review.json')) {
  const saved=JSON.parse(await readFile(resolve(output,'review.json'),'utf8'))
  if (saved.revision===revision) for (const row of saved.results) cameras.set(row.id,row.camera)
}
const browser = await chromium.launch()
try {
  const scenes: [GmEnvironment,'dim'|'dark'|'lit'][] = families.map(([environment,ambient])=>[environment,ambient])
  if (full) for (const environment of gmEnvironments) {
    if (!scenes.some(([id])=>id===environment)) scenes.push([environment,'lit'])
  }
  for (const [environment,ambient] of scenes) {
    const principal = families.some(([id])=>id===environment)
    const cases=weakest.filter(entry=>entry.layout.environment===environment && entry.layout.ambient===ambient)
    const count = smoke ? 1 : full ? principal ? 108 : 6 : seeds.length+cases.length
    const start = results.length
    for (let index=0;index<count;index++) {
      const replay=cases[index-seeds.length]
      const seed = replay?.seed ?? seeds[index] ?? 1000+index
      const heroes = gmRepresentativeHeroes()
      const activity=full ? (['opening','peak','closing','empty'] as const)[Math.floor(index/4)%4] : 'peak'
      const atmosphere=full ? (['calm','lively','still'] as const)[Math.floor(index/16)%3] : 'calm'
      const occasion=environment==='university' ? 'interrupted' : environment==='tavern' && ambient==='dark' ? 'performance' : 'ordinary'
      const params: GmTacticalDraftRequest = { seed, heroes, mode:'full', distance:'standard',
        size:replay?.size ?? (full ? (['small','medium','large','veryLarge'] as const)[index%4] : 'medium'), layout:replay?.layout ?? {environment,ambient,activity,atmosphere,occasion},
        manual:['bandit','archer',seed===106?'dragon-young':'thug'].map(profileId=>({profileId,copies:1,variant:0})) }
      const id = `${environment}-${ambient}-${seed}${replay?'-weak':''}`
      const candidates: unknown[] = []
      const rejected:{index:number;reason:string}[]=[]
      let attempts=0
      const before = performance.now()
      const draft = generateGmTacticalDraft(params,gmAreaCoverage,{candidate:entry=>candidates.push(entry),
        attempt:()=>{attempts++},rejected:(index,reason)=>rejected.push({index,reason})})
      const ms = performance.now()-before
      const record = {id,ms,status:draft.status,seed,environment,ambient,size:params.size,candidates,layout:params.layout,heap:process.memoryUsage().heapUsed,
        generator:environment==='tavern'?tavernVersion:recipeFor(environment)?.version??1,catalog:sceneryCatalogRevision,locks:[],manual:params.manual,rejected,attempts}
      if (!draft.board) { results.push(record); continue }
      const board = draft.board
      if (environment==='village' || occasion==='performance') {
        const anchors=environment==='village'?['stall','toolBench']:['harp']
        if (!board.tokens.some(token=>token.scenery && anchors.includes(token.scenery) && board.relief?.some(cell=>
          cell.trim==='rise' && cell.x===token.x && cell.y===token.y))) throw Error('Missing raised work site: '+id)
      }
      for (const token of board.tokens) if (token.scenery) {
        if (!isScenery(token.scenery)) throw Error(id+': unknown asset '+token.scenery)
        used.set(token.scenery,1+(used.get(token.scenery)??0))
      }
      if (full && JSON.stringify(generateGmTacticalDraft(params,gmAreaCoverage).board)!==JSON.stringify(board)) throw Error(id+': non-deterministic')
      const table=initialGmTable()
      table.heroes=heroes
      table.sessions[0].encounters=[{...board,id:1,name:id,notes:''}]
      table.sessions[0].nextEncounterId=2
      const stored=gmBackup(table)
      if (!readGmBackup(stored)) throw Error(id+': backup rejected')
      const structure=board.tokens.filter(token=>token.symbol==='wall'||token.door||token.scenery && ['well','lectern','counter','fireplace','cottage','stall','ledger','table','footbridge','toolBench','harp'].includes(token.scenery))
        .map(token=>[token.scenery??token.symbol,token.x,token.y,token.width??1,token.height??1] as const)
      const signature=(mirror:boolean)=>structure.map(([name,x,y,width,height])=>[
        name,Math.floor(10*(mirror?board.columns-x-width/2:x+width/2)/board.columns),Math.floor(10*(y+height/2)/board.rows),width,height,
      ].join(':')).sort()
      const normal=signature(false),flipped=signature(true)
      const normalized=normal.join('|')<flipped.join('|')?normal:flipped
      const selected=capture && principal && (!full || index<seeds.length)
      const reusable=selected && cameras.has(id) && previous.has(id+'.png') && previous.has(id+'.json') &&
        (!paired || previous.has(id+'-player.png')) && (!audit || previous.has(id+'-receivers.json')) &&
        await readFile(resolve(output,id+'.json'),'utf8')===stored
      let camera=reusable?cameras.get(id):undefined
      if (selected && !reusable) {
        const page=await browser.newPage({viewport,recordVideo:motion && process.env.GM_RECORD?{dir:output,size:viewport}:undefined})
        page.on('pageerror',error=>console.error(id,error.message))
        await page.addInitScript(([key,value])=>{
          if (location.pathname==='/mesa-local/gm') localStorage.setItem(key,value)
        },[gmStorageKey,stored])
        await page.goto(url+'/mesa-local/gm')
        const grid=page.locator('.gm-grid').first()
        await grid.waitFor()
        if (await grid.getAttribute('data-diorama')===null) await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
        const canvas=grid.locator('canvas[data-battlefield=ready]:not([data-board=flat])')
        await canvas.waitFor()
        if (audit) {
          const comparisons=await canvas.evaluate(async element=>{
            type Receiver={art:string;image:HTMLCanvasElement;id:number;flip:boolean}
            const images:Receiver[]=await Reflect.get(element,'battlefieldOptics').receiverImages()
            return Promise.all(images.filter(({art})=>/^(furniture\/)?[\w-]+$/.test(art)).map(async ({art,image,id,flip})=>{
              const source=new Image()
              source.src='/environment/'+art.replace('furniture/','')+'.png'
              await source.decode()
              const {width,height}=source
              if (image.width!==width || image.height!==height) throw Error('Receiver dimensions: '+art)
              const control=document.createElement('canvas')
              control.width=width
              control.height=height
              const context=control.getContext('2d')!
              context.drawImage(source,0,0)
              const ink=context.getImageData(0,0,width,height).data
              const shaded=image.getContext('2d')!.getImageData(0,0,width,height).data
              let clear=0,changed=0,leaks=0,alphaErrors=0
              for(let offset=0;offset<ink.length;offset+=4){
                if(ink[offset+3]!==shaded[offset+3]) alphaErrors++
                if(!ink[offset+3]) {
                  clear++
                  if(shaded[offset+3]) leaks++
                } else if(ink[offset]!==shaded[offset] || ink[offset+1]!==shaded[offset+1] || ink[offset+2]!==shaded[offset+2]) changed++
              }
              return {art,id,flip,width,height,clear,changed,leaks,alphaErrors}
            }))
          })
          await writeFile(resolve(output,id+'-receivers.json'),JSON.stringify(comparisons))
          if(comparisons.some(row=>row.alphaErrors)) throw Error('Receiver alpha: '+id)
          console.log(id,'receivers',comparisons.length,'clear pixels',comparisons.reduce((total,row)=>total+row.clear,0))
        }
        camera=await grid.evaluate(element=>({cell:getComputedStyle(element).getPropertyValue('--gm-cell'),bounds:element.getBoundingClientRect().toJSON()}))
        await captureGrid(page,id)
        await writeFile(resolve(output,id+'.json'),stored)
        if (motion) {
          const trace=await canvas.evaluate(async element=>{
            const start=performance.now()
            const samples=[]
            let previous=Number(element.getAttribute('data-draws'))
            while (performance.now()-start<60000) {
              await new Promise<void>(resolve=>setTimeout(resolve,1000))
              if (!element.isConnected || document.hidden || element.getAttribute('data-battlefield')!=='ready') throw Error('Interrupted motion study')
              const count=Number(element.getAttribute('data-draws'))
              samples.push({ms:performance.now()-start,draws:count-previous})
              previous=count
            }
            return samples
          })
          await writeFile(resolve(output,id+'-motion.json'),JSON.stringify(trace))
        }
        if (paired) {
          const [player]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name:'Exibir aos jogadores',exact:true}).first().click()])
          player.on('pageerror',error=>console.error(id,error.message))
          player.on('crash',()=>console.error(id,'player crashed'))
          try {
            await captureGrid(player,id+'-player')
          } catch (error) {
            if (!player.isClosed()) await player.screenshot({path:resolve(output,id+'-failed.png')})
            throw error
          } finally { await player.close() }
        }
        const recording=page.video()
        await page.context().close()
        if (recording) {
          await recording.saveAs(resolve(output,id+'.webm'))
          await recording.delete()
        }
      }
      if (selected) {
        gallery.push(`<figure><figcaption>${id} · ${params.size} · ${params.layout.activity} · ${params.layout.atmosphere} · <a href="${id}.json">save</a></figcaption>`+
          ['',...(paired?['-player']:[])].map(suffix=>`<a href="${id}${suffix}.png"><img loading="lazy" alt="${id}${suffix}" src="${id}${suffix}.png"></a>`).join('')+'</figure>')
      }
      const residents=board.tokens.filter(token=>token.kind==='npc').length
      const density=board.tokens.filter(token=>token.scenery).length/(board.columns*board.rows)
      results.push({...record,camera,structure,normalized,diagnostics:draft.diagnostics,residents,density,climate:board.atmosphere?.climate})
    }
    const batch=results.slice(start)
    const times=batch.map(row=>row.ms).sort((first,second)=>first-second)
    const ranked=batch.flatMap(row=>'diagnostics' in row && row.diagnostics?[{...row,score:row.diagnostics.score}]:[]).sort((first,second)=>first.score-second.score)
    if (principal && full) low.push(...ranked.slice(0,3).map(({seed,size,layout})=>({seed,size,layout})))
    const similar=[]
    for(const [index,first] of ranked.entries()) {
      const keys=new Set(first.normalized)
      if(!keys.size) continue
      for(const second of ranked.slice(index+1)) {
        if(first.size!==second.size) continue
        const other=new Set(second.normalized)
        const common=[...other].filter(key=>keys.has(key)).length
        const overlap=common/(keys.size+other.size-common)
        if(overlap>=.85) similar.push([first.seed,second.seed,overlap])
      }
    }
    summary.push({environment,ambient,similar,attempts:batch.reduce((total,row)=>total+row.attempts,0),
      failures:batch.filter(row=>row.status!=='ready').map(({id,status})=>({id,status})),
      latency:[.5,.95,.99].map(percentile=>times[Math.floor(times.length*percentile)])})
    console.log(environment,ambient,batch.length,batch.filter(row=>row.status==='ready').length,'ready',times[Math.floor(times.length*.95)].toFixed(1),'ms p95')
    if (full) await writeFile(resolve(output,'weakest.json'),JSON.stringify(low,null,2))
    await writeFile(resolve(output,review?'review.json':'results.json'),JSON.stringify({revision,viewport,development,holdout,browser:browser.version(),summary,results}))
    if (gallery.length) await writeFile(resolve(output,'index.html'),`<!doctype html><meta charset="utf-8"><title>Living World</title><style>body{font:16px monospace;background:#19181c;color:#fafafa}a{color:#e3bb72}figure{margin:2em auto}img{max-width:100%;vertical-align:top}figcaption{padding:1em 0}</style>${gallery.join('\n')}`)
  }
  if (!review) {
  const page = await browser.newPage({viewport})
  await page.goto(url+'/sobre')
  const files=(await readdir('apps/web/public/environment')).filter(file=>file.endsWith('.png')).sort()
  const inventory=await page.evaluate(async names=>{
    const rows=[]
    for (const name of names) {
      const image=new Image()
      image.src='/environment/'+name
      await image.decode()
      const {width,height}=image
      const canvas=document.createElement('canvas')
      canvas.width=width
      canvas.height=height
      const context=canvas.getContext('2d')!
      context.drawImage(image,0,0)
      const pixels=context.getImageData(0,0,width,height).data
      let left=width,top=height,right=-1,bottom=-1,ink=0
      for(let row=0;row<height;row++)for(let column=0;column<width;column++)if(pixels[(row*width+column)*4+3]){
        left=Math.min(column,left);right=Math.max(column,right);top=Math.min(row,top);bottom=Math.max(row,bottom);ink++
      }
      rows.push({id:name.slice(0,-4),width,height,ink,padding:[left,top,width-right-1,height-bottom-1]})
    }
    return rows
  },files)
  const plates=inventory.map(row=>isScenery(row.id)?{...row,...sceneryRole(row.id),registration:gmScenery[row.id],uses:used.get(row.id)??0}:row)
  const missing=Object.keys(gmScenery).filter(id=>!files.includes(id+'.png'))
  const mismatch=inventory.filter(({id,width,height})=>isScenery(id)&&gmScenery[id].native.join()!==[width,height].join())
  await writeFile(resolve(output,'plates.json'),JSON.stringify({plates,missing,mismatch},null,2))
  if (process.argv.includes('--sheets')) {
    for (let index=0;index<inventory.length;index+=36) {
      await page.evaluate(async rows=>{
        const sheet=document.createElement('main')
        sheet.style.cssText='display:grid;grid-template-columns:repeat(6,max-content);gap:12px;background:#484b4e;color:white;padding:12px;width:max-content;font:14px monospace'
        document.body.replaceChildren(sheet)
        await Promise.all(rows.map(async ({id,width,height})=>{
          const item=document.createElement('div')
          const image=new Image()
          image.style.cssText='display:block;max-width:none;max-height:none;margin:auto'
          image.src='/environment/'+id+'.png'
          item.append(id+' '+width+'x'+height,image)
          sheet.append(item)
          await image.decode()
        }))
      },inventory.slice(index,index+36))
      await page.locator('main').screenshot({path:resolve(output,`plates-${index/36+1}.png`)})
    }
  }
  console.log({plates:plates.length,missing,mismatch:mismatch.map(row=>row.id),blank:inventory.filter(row=>!row.ink).length})
  }
} finally {
  await browser.close()
}