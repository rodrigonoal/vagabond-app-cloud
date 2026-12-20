import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { ChevronFirst, ChevronLeft, ChevronRight, Download, FlipHorizontal2, Pause, Play, RotateCcw, Undo2 } from 'lucide-react'
import { dimensions, skeleton, type Coordinate, type Dimensions } from './body'
import { extras, readMounts } from './volumes'
import { cast, entries, shared, startingPose, type Fit } from './study-library'
import { actions, repeats, sampleBody, usesStance, type Action } from './solve'
import { sampleSequence, sequenceSeconds } from './sequence'
import { Puppet } from './puppet'
import { HumanVest, supportsVest, vestReference, costumes, type Costume } from './human-vest'
import { PoseStage, type Display } from './pose-stage'
import { readProxies } from './proxy-bindings'
import originals from '../../../../docs/marionette/originals/index.json'
import { miniature } from '../art/miniature'
import { pixels } from '../art/pixels'
import './posing.css'

type Edit = Fit & { svg?:string }
function parseParts(entry: typeof entries[number], svg:string) {
  const { graph, profile, fluid } = entry
  if(entry.fit)return readProxies(svg,skeleton(profile,graph,entry.fit.proportions),entry.name.replace('/','-'))
  const type = fluid ?? (graph==='biped' ? '' : graph)
  return readProxies(svg,skeleton(profile,graph),type ? type+'-'+profile : profile)
}
type Document = { version:1; studies: Record<string,Edit> }
function initial(): Document {
  return {version:1,studies:Object.fromEntries(shared.map(e=>[e.name,startingPose(e)]))}
}
const optionalSliders = ['chestShift','neckShift','skullShift','chinShift','wristLift','elbowMin','elbowMax']
function range(key:string) {
  if(['eyeShift','chestShift','neckShift','skullShift','chinShift'].includes(key))return [-12,12]
  if(key==='elbowMin')return [2,60]
  if(key==='elbowMax')return [130,170]
  if(key==='wristLift')return [0,5]
  if(key==='foot'||key==='hand')return [.5,1.6]
  return [.5,1.5]
}
const storage = 'marionette/posing/1'
const pretty = (name:string) => name.replaceAll('-',' ').replace('/',' ')
function read(text:string): Document {
  const value = JSON.parse(text)
  const base = initial()
  if (value.version !== 1) throw Error('Unsupported file version')
  for (const entry of entries) {
    const {name} = entry
    // Each family has its own optional slot. Old projects contain the
    // eleven shared controls only and remain byte-compatible on export.
    if(entry.fit){
      if(value.studies[name]===undefined)continue
      base.studies[name]={proportions:{...dimensions[entry.profile]},targets:{}}
    }
    const {proportions,targets,svg,extras:parts} = value.studies[name]
    const {armAction,heavy}=value.studies[name]
    if(heavy!==undefined){
      if(typeof heavy!=='boolean')throw Error('Invalid stopping motion')
      base.studies[name].heavy=heavy
    }
    if (armAction!==undefined) {
      if(!actions.includes(armAction))throw Error('Unknown motion')
      base.studies[name].armAction=armAction
    }
    const mounts=readMounts(value.studies[name])
    if(mounts.liquid && (entry.graph!=='biped' || entry.fluid))throw Error('Liquid legs require a biped')
    Object.assign(base.studies[name],mounts)
    if (parts !== undefined) {
      if (!Array.isArray(parts) || !parts.every(id=>extras.includes(id))) throw Error('Invalid attachment')
      base.studies[name].extras = [...new Set(parts)]
    }
    if (svg !== undefined) {
      if (typeof svg !== 'string') throw Error('Invalid proxy data')
      parseParts(entry,svg)
      base.studies[name].svg = svg
    }
    for (const key of [...Object.keys(dimensions.standard),...optionalSliders] as (keyof Dimensions)[]) {
      // Files saved before facial calibration used uniform head scaling.
      if (proportions[key]===undefined && ['neckLength','skullWidth','eyeShift','skullHeight','eyeLine',...optionalSliders].includes(key)) continue
      const n = proportions[key]
      const [min,max]=range(key)
      if (!Number.isFinite(n) || n<min || n>max) throw Error('Invalid proportions')
      base.studies[name].proportions[key] = n
    }
    for (const [id,point] of Object.entries(targets)) {
      if (!/^rightGrip$|^(left|right)(Wrist|Sole|Knee)$|^(fore|hind)(left|right)(Hoof|Knee)$/.test(id) || !Array.isArray(point)
        || point.length !== 3 || !point.every(n=>Number.isFinite(n) && Math.abs(n)<1000)) throw Error('Invalid target')
      base.studies[name].targets[id] = point as Coordinate
    }
  }
  return base
}

type OriginalId = keyof typeof originals.sheets
const originalUrls=import.meta.glob<string>('../../../../docs/marionette/originals/*.png',{query:'?url',import:'default',eager:true})
const originalIds=Object.keys(originals.sheets) as OriginalId[]

function Underlay({scale,east,id,outfit}:{outfit:Costume;scale:number;east:boolean;id?:OriginalId}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const width=id?originals.sheets[id].width:96
  useLayoutEffect(()=>{
    const context = ref.current!.getContext('2d')!
    context.clearRect(0,0,width,120)
    if(id){
      const sheet=originals.sheets[id]
      const row=sheet.variants.findIndex(([key,name])=>key==='outfit' && name===outfit)
      const image=new Image()
      image.onload=()=>context.drawImage(image,east?sheet.width:0,Math.max(0,row)*sheet.height,
        sheet.width,sheet.height,0,0,sheet.width,sheet.height)
      image.src=originalUrls['../../../../docs/marionette/originals/'+sheet.file]
      return ()=>{image.onload=null}
    }
    const brush = pixels(context)
    miniature(brush,{ancestry:'human',gender:'masculine',appearance:{
      trimColor:'jade',skin:'sand',hair:'bare',dye:'copper',eyes:'teal',beard:'none',detail:'plain',outfit:'vest',fabric:'teal',
    }})
    brush.finish(east)
  },[east,id,width,outfit])
  return <canvas aria-label={id?pretty(id)+' original reference':'Human vest reference'} ref={ref} width={width} height={120} style={{
    width:scale*width,height:scale*120,left:'50%',bottom:44-scale*4,transform:'translateX(-50%)',imageRendering:'pixelated',
  }}/>
}

export function PosingRoom() {
  const [project,setProject] = useState(initial)
  const [history,setHistory] = useState<Document[]>([])
  const [focus,select] = useState('standard')
  const [layout,setLayout] = useState<'lineup'|'cast'|'pair'|'solo'>('lineup')
  const [against,compare] = useState('short-standard')
  const [alternate,setAlternate] = useState('standard')
  const [playing,play] = useState(false)
  const [phase,seek] = useState(.28)
  const [motion,choose] = useState<Action|'sequence'>('sword')
  const sequence = motion==='sequence'
  const action = sequence ? 'rest' : motion
  const [east,flip] = useState(false)
  const [display,setDisplay] = useState<Display>('solid')
  const [gloves,wearGloves] = useState(false)
  const [outfit,dress]=useState<Costume>('vest')
  const [illustrated,showVest] = useState(false)
  const canPaint=focus==='human/masculine' && supportsVest(action) && (layout==='solo'||layout==='pair') && display==='solid'
  const vest=useRef<HumanVest|null>(null)
  useLayoutEffect(()=>{
    if(!illustrated)return
    const skin=new HumanVest({...vestReference,outfit},false,gloves)
    vest.current=skin
    return ()=>{skin.dispose();vest.current=null}
  },[illustrated,gloves,outfit])
  const [joints,showJoints] = useState(false)
  const [labels,showLabels] = useState(false)
  const [underlay,reference] = useState(false)
  const [original,chooseOriginal]=useState<OriginalId|''>('')
  const autoOriginal=originalIds.find(id=>id===focus)
  const referenceId=original||autoOriginal
  const [onion,trace] = useState(false)
  const [reach,showReach] = useState(false)
  const [axes,showAxes] = useState(false)
  const [anatomy,setAnatomy] = useState(false)
  const [grid,showGrid] = useState(false)
  const [zoom,setZoom] = useState(1)
  const [message,setMessage] = useState('')
  const [box,resize] = useState([900,480])
  const surface = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<PoseStage | null>(null)
  const names = useRef<HTMLDivElement>(null)
  const drag = useRef<string>('')
  const [faults,report] = useState('')
  const models = useMemo(()=>entries.map(entry=>{
    const {name,profile,graph} = entry
    const study:Edit = project.studies[name] ?? startingPose(entry)
    const rig = skeleton(profile,graph,study.proportions)
    const {svg} = study
    return {...entry,study,puppet:new Puppet(rig),proxies:svg ? parseParts(entry,svg) : undefined}
  }),[project])
  const selected = models.find(m=>m.name===focus)!
  const edit=selected.study
  const group=layout==='lineup'||layout==='cast'
  const visible = layout==='solo' ? [selected] : layout==='pair' ? [selected,models.find(m=>m.name===against)!]
    : layout==='cast' ? cast.map(name=>models.find(m=>m.name===name)!) : models.filter(model=>!model.fit)
  const [width,height] = box
  // A grounded blade projects beyond the actor while it approaches
  // the stand. Reserve room for it between adjoining silhouettes.
  const slot = sequence && group ? 166 : 108
  const scale = Math.min((height-74)/116,width/(visible.length*slot+52))*(group?1:zoom)
  const origin = (i:number) => (i-(visible.length-1)/2)*(width-52*scale)/visible.length
  const changes = Object.entries(edit.proportions).filter(([key,value])=>value!==(selected.fit?.proportions??dimensions[selected.profile])[key as keyof Dimensions])

  function remember() { setHistory(old=>[...old.slice(-39),project]) }
  function change(update:Partial<Edit>) {
    setProject(old=>({...old,studies:{...old.studies,[focus]:{...(old.studies[focus]??edit),...update}}}))
  }
  function load(text:string) {
    try {
      const next = read(text)
      remember()
      setProject(next)
      setMessage('Restored')
    } catch { setMessage('Invalid or missing study') }
  }
  useLayoutEffect(()=>{
    const view = stage.current = new PoseStage(canvas.current!)
    const observer = new ResizeObserver(([entry])=>resize([Math.round(entry.contentRect.width),Math.round(entry.contentRect.height)]))
    observer.observe(surface.current!)
    return ()=>{ observer.disconnect();view.destroy();stage.current=null }
  },[])
  useLayoutEffect(()=>stage.current!.resize(width,height),[width,height])
  // Preserve the usual pivot speed when releasing a crossed stance.
  const turnDuration=edit.wisps ? 8000 : 5400
  const loop=!sequence && repeats(action)
  useEffect(()=>{ if (!loop && phase===1) play(false) },[loop,phase])
  useEffect(()=>{
    if (!playing) return
    let frame = 0, last = performance.now()
    const tick = (now:number) => {
      const delta = Math.min(80,now-last)
      last = now
      const duration = sequence?sequenceSeconds*1000:action==='walk'?900:action==='turn'?turnDuration:2700
      seek(t=>!loop?Math.min(1,t+delta/duration):(t+delta/duration)%1)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[playing,action,sequence,loop,turnDuration])
  useLayoutEffect(()=>{
    const view = stage.current!
    const errors: string[] = []
    const marks: HTMLElement[] = []
    view.begin()
    view.reach = reach
    view.axes = axes
    visible.forEach(({name,puppet,fluid,proxies,study},index)=>{
      const x = origin(index)
      const parts = study.extras
      const {targets,armAction,heavy} = study
      const sample = (time:number)=>sequence ? sampleSequence(puppet.definition,time,study)
        : sampleBody(puppet.definition,{action,phase:time,targets,armAction,heavy,grips:study.grips,liquid:study.liquid,shieldDrop:study.shieldDrop,hairEdge:study.hairEdge,bowNeck:study.bowNeck,bolts:study.bolts,crystals:study.crystals,wisps:study.wisps,crest:study.crest,horns:study.horns,ears:study.ears,earRadii:study.earRadii,muzzle:study.muzzle})
      const earlier=Math.max(0,phase-(sequence?.03:.085))
      if (onion) view.draw({puppet,pose:sample(earlier),east,x,fluid,extras:parts,mounts:study,heavy},scale,display,false,earlier,.16)
      const pose = sample(phase)
      if (pose.failures.length) errors.push(pretty(name)+' · '+pose.failures.join(', '))
      const illustration=illustrated && canPaint && index===0 ? vest.current??undefined : undefined
      const projected = view.draw({puppet,pose,illustration,east,x,fluid,proxies,extras:parts,mounts:study,heavy},scale,display,joints,phase,underlay && layout==='solo' ? .48 : 1)
      if (labels && layout==='solo') {
        for (const [id,point] of Object.entries(projected)) {
          if (!/Shoulder|Elbow|Wrist|Grip|Sole|Hoof|sternum|neck|pelvis|crown|Knee/.test(id)) continue
          const label = document.createElement('span')
          label.textContent = id
          label.style.left = width/2+point.x+'px'
          label.style.bottom = point.y+'px'
          if (point.x<0) label.style.transform='translateX(-100%)'
          marks.push(label)
        }
      }
    })
    names.current!.replaceChildren(...marks)
    view.finish()
    report(errors.join(' / '))
  })

  function move(event:PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return
    const box = event.currentTarget.getBoundingClientRect()
    const old = selected.puppet.socket(drag.current)
    const target: Coordinate = [(event.clientX-box.left-width/2)*(east?-1:1)/scale,(box.bottom-44-event.clientY)/scale,old.z/scale]
    if (anatomy) {
      const chest = selected.puppet.socket('rightShoulder').lerp(selected.puppet.socket('leftShoulder'),.5)
      const span = Math.min(1.5, Math.max(.5, Math.abs(target[0]-chest.x*(east?-1:1)/scale)*2/31))
      change({proportions:{...edit.proportions,span:Math.round(span*100)/100}})
    } else {
      const arm=/Wrist|Grip/.test(drag.current)
      const targets={...edit.targets}
      if(arm && edit.armAction && edit.armAction!==action) {
        for(const id of ['leftWrist','rightWrist','rightGrip'])delete targets[id]
      }
      targets[drag.current]=target
      change({targets,armAction:arm?action:edit.armAction})
    }
  }
  function down(event:PointerEvent<HTMLCanvasElement>) {
    if (layout!=='solo' || (sequence || action==='flight' && (selected.graph==='wing' || !!edit.wisps)) && !anatomy) return
    const box = event.currentTarget.getBoundingClientRect()
    let nearest = 16
    drag.current = ''
    for (const name of selected.puppet.bones.keys()) {
      const tool = action === 'axe' || action === 'spear' || action === 'bow'
      if (anatomy ? !name.endsWith('Shoulder') :
        !(usesStance(action) && /Sole|Hoof|Knee/.test(name)) && !(tool ? name==='rightGrip' : name.endsWith('Wrist'))) continue
      const point = selected.puppet.socket(name)
      const dist = Math.hypot(event.clientX-box.left-width/2-point.x,box.bottom-event.clientY-point.y)
      if (dist<nearest) { nearest=dist; drag.current=name }
    }
    if (drag.current) {
      play(false)
      remember()
      event.currentTarget.setPointerCapture(event.pointerId)
    }
  }
  const jump = (value:number) => {play(false);seek(Math.min(1,Math.max(0,value)))}
  const menu = entries.map(({name})=><option key={name} value={name}>{pretty(name)}</option>)
  function save() {
    try { localStorage.setItem(storage,JSON.stringify(project)); setMessage('Saved locally') }
    catch { setMessage('Storage unavailable') }
  }
  function download() {
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}))
    link.download='marionette-study-v1.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  return <main className="posing">
    <header>
      <h1>Marionette</h1><a href="/marionette.html">Workshop</a>
      <span className="grow"/>
      <small role="status">{message}</small>
      <button onClick={save}>Save</button>
      <button onClick={()=>load(localStorage.getItem(storage)??'')}>Reload</button>
      <label className="file">Import<input type="file" accept=".json" onChange={async event=>{
        const file=event.target.files?.[0]
        if (file) load(await file.text())
      }}/></label>
      <label className="file">Fit SVG<input type="file" accept=".svg" onChange={async event=>{
        const file=event.target.files?.[0]
        event.target.value=''
        if (!file) return
        try {
          const svg = await file.text()
          parseParts(selected,svg)
          remember()
          change({svg})
          choose('axe')
          jump(.28)
          setLayout('solo')
          setMessage('Three parts fitted')
        } catch { setMessage('Use the matching parts SVG') }
      }}/></label>
      <button onClick={download}><Download/>Export</button>
    </header>
    <nav>
      {(['lineup','cast','pair','solo'] as const).map(item=><button key={item} aria-pressed={layout===item} onClick={()=>{
        setLayout(item)
        setZoom(1)
        if(item==='cast'){
          if(!cast.includes(focus))select('standard')
          choose('sequence')
          jump(0)
        }else if(item==='lineup' && selected.fit)select('standard')
      }}>{item}</button>)}
      <select aria-label="Profile" value={focus} onChange={e=>{
        const next=e.target.value
        select(next)
        if(group && !visible.some(model=>model.name===next))setLayout('solo')
      }}>{menu}</select>
      {layout==='pair' && <select aria-label="Compare" value={against} onChange={e=>compare(e.target.value)}>{menu}</select>}
      <button aria-pressed={east} onClick={()=>flip(!east)}><FlipHorizontal2/>{east?'East':'West'}</button>
      <span className="grow"/>
      {canPaint && <label><input type="checkbox" checked={illustrated} onChange={e=>showVest(e.target.checked)}/>Costume art</label>}
      {canPaint && illustrated && <label>Outfit<select value={outfit} onChange={e=>dress(e.target.value as Costume)}>{costumes.map(id=><option key={id} value={id}>{pretty(id)}</option>)}</select></label>}
      {canPaint && illustrated && <label><input type="checkbox" checked={gloves} onChange={e=>wearGloves(e.target.checked)}/>Gloves</label>}
      <select aria-label="View" value={display} onChange={e=>setDisplay(e.target.value as Display)}>
        <option value="solid">Solid</option><option value="joints">Bones</option><option value="silhouette">Silhouette</option>
      </select>
      <label>Zoom<input type="range" min=".5" max="2" step=".05" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label>
    </nav>
    <div className="stage-scroll"><div className="studio" data-layout={group?'lineup':layout} ref={surface} style={{width:group?Math.max(1,zoom)*100+'%':undefined,backgroundSize:grid?scale+'px '+scale+'px':undefined}} data-grid={grid}>
      {underlay && layout==='solo' && <Underlay outfit={canPaint && illustrated && referenceId===focus?outfit:'vest'} scale={scale} east={east} id={referenceId}/>}
      <canvas ref={canvas} aria-label="3D mannequin stage" onPointerDown={down} onPointerMove={move}
        onLostPointerCapture={()=>drag.current=''}/>
      <div className="joint-labels" ref={names}/>
      <div className="roster" style={{paddingInline:26*scale}}>{visible.map(({name},i)=><button key={i} aria-pressed={focus===name}
        onClick={()=>{select(name);setLayout('solo');setZoom(1)}}>{layout==='cast' && name==='standard'?'human':pretty(name)}</button>)}</div>
    </div></div>
    <nav>
      <select aria-label="Motion" value={motion} onChange={e=>choose(e.target.value as typeof motion)}>
        {actions.map(a=><option key={a}>{a}</option>)}
        <option value="sequence">walk + sword</option>
      </select>
      <button aria-label="Replay" onClick={()=>{seek(0);play(true)}}><ChevronFirst/></button>
      <button aria-label="Previous frame" onClick={()=>jump(phase-1/60)}><ChevronLeft/></button>
      <button aria-label={playing?'Pause':'Play'} onClick={()=>{if(phase===1)seek(0);play(!playing)}}>{playing?<Pause/>:<Play/>}</button>
      <button aria-label="Next frame" onClick={()=>jump(phase+1/60)}><ChevronRight/></button>
      <input className="grow" aria-label="Phase" type="range" min={0} max={1} step=".001" value={phase} onChange={e=>jump(+e.target.value)}/>
      <output>{(phase*100).toFixed(1)}% · {scale.toFixed(2)}×</output>
    </nav>
    <nav>
      <label><input type="checkbox" checked={joints} onChange={()=>showJoints(!joints)}/>Joints</label>
      <label><input type="checkbox" checked={reach} onChange={()=>showReach(!reach)}/>Reach</label>
      <label><input type="checkbox" checked={axes} onChange={()=>showAxes(!axes)}/>Axes</label>
      <label><input type="checkbox" checked={onion} onChange={()=>trace(!onion)}/>Onion skin</label>
      <label><input type="checkbox" checked={grid} onChange={()=>showGrid(!grid)}/>Pixel grid</label>
      <label><input type="checkbox" checked={labels} disabled={layout!=='solo'} onChange={()=>showLabels(!labels)}/>Joint names</label>
      <label><input type="checkbox" checked={underlay} disabled={layout!=='solo'} onChange={()=>reference(!underlay)}/>{referenceId?'Original reference':'Human reference'}</label>
      {layout==='solo' && underlay && <select aria-label="Reference body" value={original}
        onChange={event=>chooseOriginal(event.target.value as OriginalId|'')}>
        <option value="">Auto ({autoOriginal?pretty(autoOriginal):'human vest'})</option>
        {originalIds.map(id=><option key={id} value={id}>{pretty(id)}</option>)}
      </select>}
      <span className="grow"/>
      <button disabled={!history.length} onClick={()=>{setProject(history.at(-1)!);setHistory(history.slice(0,-1))}}><Undo2/>Undo</button>
      <button onClick={()=>{remember();change({extras:[],liquid:undefined,shieldDrop:undefined,hairEdge:undefined,bowNeck:undefined,bolts:undefined,crystals:undefined,wisps:undefined,crest:undefined,horns:undefined,ears:undefined,earRadii:undefined,tail:undefined,rigidTip:undefined,muzzle:undefined,heavy:undefined,svg:undefined,armAction:undefined,...startingPose(selected)});jump(0)}}><RotateCcw/>Reset profile</button>
    </nav>
    {faults && <div role="alert">Unreachable · {faults}</div>}
    <details>
      <summary>Attachment volumes ({edit.extras?.length ?? 0})</summary>
      <nav>{extras.map(id=>{
        const parts = edit.extras ?? []
        const disabled = (id==='hock'||id==='tail') && selected.graph==='centaur'
        return <label key={id}><input type="checkbox" disabled={disabled} checked={parts.includes(id)}
          onChange={event=>{
            remember()
            change({extras:event.target.checked ? [...parts,id] : parts.filter(item=>item!==id)})
          }}/>{pretty(id)}</label>
      })}</nav>
    </details>
    {layout==='solo' && <details>
      <summary>Shape change</summary>
      <nav>
        <select aria-label="Alternate shape" value={alternate} onChange={event=>setAlternate(event.target.value)}>{menu}</select>
        <button disabled={focus===alternate} onClick={()=>{
          // Swap the whole posed model at the same clock phase. A wing,
          // hoof or fluid outline must never be copied into another rig.
          setAlternate(focus)
          select(alternate)
        }}>Swap shape</button>
      </nav>
    </details>}
    <fieldset><legend>Rest anatomy · {pretty(focus)}</legend>
      <div className="sliders">{Object.entries(edit.proportions).map(([id,value])=>
        <label key={id}>{id} <strong>{value.toFixed(2)}</strong>
          <input type="range" min={range(id)[0]} max={range(id)[1]} step=".01" value={value}
            onPointerDown={remember} onKeyDown={e=>{if(!e.repeat)remember()}}
            onChange={e=>change({proportions:{...edit.proportions,[id]:+e.target.value}})}/>
        </label>)}</div>
      <div>{changes.length ? changes.map(([key,value])=>key+' '+((selected.fit?.proportions??dimensions[selected.profile])[key as keyof Dimensions]??0).toFixed(2)+' → '+value).join(' · ') : 'Original proportions'}</div>
    </fieldset>
    <nav>
      <button aria-pressed={!anatomy} onClick={()=>setAnatomy(false)}>Pose</button>
      <button aria-pressed={anatomy} onClick={()=>setAnatomy(true)}>Anatomy</button>
      {layout !== 'solo' ? 'Select a mannequin to edit.' : anatomy ? 'Drag either shoulder to adjust the span.' :
        sequence ? 'Edit the individual poses to change this sequence.' :
        action==='flight' && edit.wisps ? 'Air lift uses the original resting contacts. Edit them at rest.' :
        action==='flight' && selected.graph==='wing' ? 'Flight follows the shoulder. Edit the landing pose at rest.' :
        selected.graph==='centaur' && (action==='walk' || action==='stop') ? 'Steps follow the hoof spacing from Rest.' :
        !usesStance(action) ? 'Steps and flight release foot and knee targets. Drag wrists to pose the arms.' :
        'Drag wrists, feet, knee bend guides or the main grip of a two-handed weapon.'}
      <span className="grow"/>
      {edit.armAction && <span>Arm targets - {edit.armAction}</span>}
      <button onClick={()=>{remember();change({targets:{},armAction:undefined})}}>Release targets ({Object.keys(edit.targets).length})</button>
    </nav>
  </main>
}
