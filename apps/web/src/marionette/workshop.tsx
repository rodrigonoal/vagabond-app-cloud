import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowUp, Download, FlipHorizontal2, GalleryHorizontalEnd, Pause, Play, RotateCcw, Undo2, Upload } from 'lucide-react'
import { catalog, normalizeAppearance, palette } from '@vagabond/domain/appearance'
import type { Gesture } from '@vagabond/domain/gm-combat-effect'
import { registerGesture } from '../art/gesture'
import { idleFrame, watchAnatomy } from '../art/idle-frames'
import { idleProfile } from '../art/idle-profile'
import { miniature, nativeSize } from '../art/miniature'
import { pixels, portraitHeight } from '../art/pixels'
import { impactPose } from '../sheet/gm-impact-pose'
import { performGesture } from '../sheet/gm-gesture'
import { clips, type Loadout, type Motion, type Point, type Sampling } from './motion'
import { bind, grips, human, joints, rotate, sub, type Joint } from './rig'
import { height, initial, inset, layers, loadSkin, pilotGender, pilots, portrait, projectPose, render, top, width, type Gender, type Layer, type Project } from './skin'
import './workshop.css'
import { Review } from './review'
import { PosingRoom } from './posing'

const actions: Partial<Record<Motion, Gesture>> = { Slash: 'swing', Thrust: 'swing', 'Great axe': 'two', Punch: 'fist',
  Block: 'bash', Bow: 'bow', Crossbow: 'bolt', Firearm: 'bullet', Cast: 'cast', Throw: 'throw' }
const looksFor = ({ actor, gender }: Project) => catalog({ ancestry: actor, gender }).options
const images = new Map<string, HTMLImageElement>()
async function decodeImage(source: string) {
  if (images.has(source)) return
  if (!source.startsWith('data:image/png;base64,') || source.length > 500000) throw Error('Use a native PNG below 360 KB.')
  const image = new Image()
  image.src = source
  await image.decode()
  if (image.width > width || image.height > height) throw Error('Part exceeds the native cell.')
  images.set(source, image)
}
const validPoint = (point: Point) => Array.isArray(point) && point.length === 2 && point.every(value => Number.isFinite(value) && Math.abs(value) <= 192)
async function readProject(file: File) {
  if (file.size > 20000000) throw Error('Project too large.')
  const project: Project = JSON.parse(await file.text())
  if (project.actor === undefined) project.actor = 'human'
  if (project.version !== 1 || !Array.isArray(project.order) || project.order.length !== layers.length ||
    !layers.every(name => project.order.includes(name)) || !Object.hasOwn(pilots, project.actor))
    throw Error('Invalid workshop project.')
  if (project.gender === undefined) project.gender = pilotGender(project.actor)
  if (project.gender !== 'masculine' && project.gender !== 'feminine') throw Error('Invalid gender.')
  for (const name of joints) {
    const bone = project.skeleton[name]
    if (bone.parent !== human[name].parent || !validPoint(bone.local) || !Number.isFinite(bone.rotation)) throw Error('Invalid bone: ' + name)
  }
  for (const name of layers) {
    const part = project.slots[name]
    if (!validPoint(part.pivot) || !Number.isFinite(part.rotation) || typeof part.hidden !== 'boolean') throw Error('Invalid part: ' + name)
    for (const source of [part.png, ...Object.values(part.keys)]) if (source) await decodeImage(source)
  }
  if (!looksFor(project).outfit.includes(project.appearance.outfit)) throw Error('Unsupported outfit for this body.')
  project.appearance = normalizeAppearance(portrait(project.appearance, 'empty', project.actor, project.gender))
  return project
}
function download(project: Project) {
  const link = document.createElement('a')
  link.download = `marionette-${project.actor}.json`
  link.href = URL.createObjectURL(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function Workshop() {
  const [review, showReview] = useState(() => new URLSearchParams(location.search).has('review'))
  const [project, setProject] = useState(() => initial())
  const projects = useRef<Project[]>([])
  const looks = looksFor(project)
  const [history, setHistory] = useState<Project[]>([])
  const [motion, setMotion] = useState<Motion>('Slash')
  const [gear, setGear] = useState<Loadout>('guard')
  const [mode, setMode] = useState<Sampling>('snapped')
  const [playing, play] = useState(false), [speed, setSpeed] = useState(1)
  const [setup, setSetup] = useState(false), [bones, showBones] = useState(false), [sockets, showSockets] = useState(false)
  const [east, face] = useState(false), [zoom, scale] = useState(3)
  const [joint, selectJoint] = useState<Joint>('shoulder'), [layer, selectLayer] = useState<Layer>('hand')
  const [error, setError] = useState('')
  const progress = useRef(0), stage = useRef<HTMLCanvasElement>(null), reference = useRef<HTMLDivElement>(null)
  const scrub = useRef<HTMLInputElement>(null), clock = useRef<HTMLOutputElement>(null)
  const redraw = useRef(() => {})
  const drag = useRef<{ name: Joint; start: Point; base: Project } | null>(null)
  const clip = clips[motion], slot = project.slots[layer], bone = project.skeleton[joint]
  function remember() {
    projects.current = [project, ...projects.current.filter(saved => saved.actor !== project.actor || saved.gender !== project.gender ||
      saved.appearance.outfit !== project.appearance.outfit)]
  }
  function save(next: Project) {
    if (next.actor !== project.actor || next.gender !== project.gender || next.appearance.outfit !== project.appearance.outfit) {
      remember()
      progress.current = 0
      setSetup(false)
    }
    setHistory(previous => [...previous.slice(-29), project])
    setProject(next)
    setError('')
  }
  function switchFit(actor: Project['actor'], gender: Gender, outfit?: Project['appearance']['outfit']) {
    const saved = projects.current.find(item => item.actor === actor && item.gender === gender && (!outfit || item.appearance.outfit === outfit))
    const next = saved ?? initial(actor, gender, outfit)
    if (!saved && outfit) next.appearance = { ...project.appearance, outfit }
    save(next)
  }
  function edit(change: (next: Project) => void) {
    const next = structuredClone(project)
    change(next)
    save(next)
  }
  function position(event: PointerEvent<HTMLCanvasElement>): Point {
    const box = event.currentTarget.getBoundingClientRect()
    const horizontal = (event.clientX - box.left) / box.width
    return [(east ? 1 - horizontal : horizontal) * width - inset, (event.clientY - box.top) / box.height * height - top]
  }
  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!bones) return
    const start = position(event)
    const { world } = projectPose(project, motion, gear, progress.current, mode, setup)
    const distance = (name: Joint) => Math.hypot(...sub(world[name].position, start))
    const name = [...joints].sort((first, second) => distance(first) - distance(second))[0]
    if (distance(name) > 5) return
    play(false)
    selectJoint(name)
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { name, start, base: project }
  }
  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return
    const { name, start, base } = drag.current
    const next = structuredClone(base)
    const part = next.skeleton[name], parent = part.parent as Joint | null
    const delta = rotate(sub(position(event), start), parent ? -bind(base.skeleton)[parent].angle : 0)
    part.local = [0, 1].map(axis => Math.max(-96, Math.min(96, part.local[axis] + Math.round(delta[axis])))) as Point
    setProject(next)
  }
  function end() {
    const base = drag.current?.base
    if (base && base !== project) setHistory(previous => [...previous.slice(-29), base])
    drag.current = null
  }
  function reorder(direction: number) {
    edit(next => {
      const index = next.order.indexOf(layer)
      next.order.splice(index, 1)
      next.order.splice(index + direction, 0, layer)
    })
  }
  async function upload(file: File, kind: 'project' | 'png' | 'key') {
    try {
      if (kind === 'project') return save(await readProject(file))
      if (file.size > 370000) throw Error('Use a native PNG below 360 KB.')
      const reader = new FileReader()
      const source = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      await decodeImage(source)
      edit(next => {
        if (kind === 'key') next.slots[layer].keys[motion] = source
        else next.slots[layer].png = source
      })
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Invalid file.') }
  }
  useEffect(() => {
    if (review) return
    const marker = reference.current!, canvas = stage.current!, context = canvas.getContext('2d')!
    const look = portrait(project.appearance, gear, project.actor, project.gender), skin = loadSkin(project.appearance, project.actor, project.gender)
    const before = document.createElement('canvas')
    before.className = 'pixel-sprite'
    before.width = nativeSize(look)
    before.height = portraitHeight
    before.dataset.mirrored = String(east)
    before.dataset.grounded = 'true'
    before.style.width = `${before.width / width * 100}%`
    const referenceContext = before.getContext('2d')!
    const { brush, anatomy } = watchAnatomy(pixels(referenceContext), before.width, before.height, east, false)
    miniature(brush, look)
    brush.finish(east)
    const base = motion === 'Breathe' ? referenceContext.getImageData(0, 0, before.width, before.height) : undefined
    const breath = base && idleFrame(base, idleProfile(project.actor, false, true), true, false, anatomy)
    registerGesture(before, { portrait: look, east })
    marker.replaceChildren(before)
    const gesture = actions[motion]
    marker.style.setProperty('--gm-tempo', String(1 / speed))
    function original() {
      if (!gesture) return
      const target = impactPose(marker, marker.getBoundingClientRect(), 'untyped')
      performGesture(marker, target, { attacker: 1, targets: [], damageType: 'untyped', gesture, result: 'contact' })
    }
    function paint() {
      const time = progress.current
      if (base && breath) referenceContext.putImageData(time < .32 ? breath : base, 0, 0)
      const rig = projectPose(project, motion, gear, time, mode, setup)
      render(context, project, skin, images, rig, gear, motion, mode, east, bones, sockets, joint, !setup && time >= .52 && time < .64)
      scrub.current!.value = String(time)
      const cue = clip.events.find(([at]) => time >= at && time < at + .12)
      clock.current!.value = `${Math.round(time * clip.duration)} ms${cue ? ' / ' + cue[1] : ''}`
    }
    redraw.current = paint
    paint()
    let last = performance.now(), frame = 0
    function tick(now: number) {
      const previous = progress.current
      const time = previous + Math.min(100, now - last) * speed / clip.duration
      last = now
      if (previous < .28 && time >= .28) original()
      for (const [at, event] of clip.events) if (previous < at && time >= at || at === 0 && time >= 1) {
        const { sockets } = projectPose(project, motion, gear, at, mode)
        canvas.dispatchEvent(new CustomEvent('marionette', { detail: { event, motion, sockets } }))
      }
      progress.current = time % 1
      paint()
      frame = requestAnimationFrame(tick)
    }
    if (playing) frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); registerGesture(before); marker.replaceChildren(); delete marker.dataset.gesture }
  }, [project, motion, gear, mode, playing, speed, setup, east, zoom, bones, sockets, joint, clip, review])
  const dimensions = mode === 'smooth' ? zoom : 1
  function numeric(label: string, value: number, apply: (next: Project, value: number) => void) {
    return <label>{label}<input type="number" min="-180" max="180" value={value} onChange={event => {
      const amount = event.currentTarget.valueAsNumber
      if (Number.isFinite(amount) && Math.abs(amount) <= 180) edit(next => apply(next, amount))
    }} /></label>
  }
  function fileInput(kind: 'project' | 'png' | 'key', title: string) {
    return <label className="file" title={title}><Upload size={15}/>{title}<input type="file" aria-label={title} accept={kind === 'project' ? '.json' : 'image/png'} onChange={event => {
      const file = event.target.files?.[0]
      if (file) void upload(file, kind)
      event.target.value = ''
    }}/></label>
  }
  if (review) return <Review projects={[project, ...projects.current]} images={images} gear={gear} action={motion} east={east} face={face}
    close={() => showReview(false)} inspect={(next, action, equipment, time) => {
      if (next !== project) save(next)
      setMotion(action); setGear(equipment); setMode('snapped'); setSetup(false); showBones(false); showSockets(false)
      progress.current = time
      showReview(false)
      window.scrollTo(0, 0)
    }}/>
  return <main>
    <header><h1>Marionette</h1><a style={{color:'var(--mint)'}} href="?pose">Posing room</a><select aria-label="Ancestry" value={project.actor} onChange={event => {
      const actor = event.target.value as Project['actor']
      switchFit(actor, project.gender)
    }}>{Object.entries(pilots).map(([actor, pilot]) => <option key={actor} value={actor}>{pilot.label}</option>)}</select>
      <select aria-label="Gender" value={project.gender} onChange={event => switchFit(project.actor, event.target.value as Gender)}>
        <option value="masculine">Male</option><option value="feminine">Female</option>
      </select><span className="grow"/>
      <button onClick={() => { play(false); showReview(true) }}><GalleryHorizontalEnd/>Review</button>
      <button title="Undo" disabled={!history.length} onClick={() => {
        remember()
        setProject(history.at(-1)!); setHistory(history.slice(0, -1))
      }}><Undo2/></button>
      <button title="Reset project" onClick={() => save(initial(project.actor, project.gender, project.appearance.outfit))}><RotateCcw/></button>
      {fileInput('project', 'Import')}<button onClick={() => download(project)}><Download/>Export</button>
    </header>
    {error && <p role="alert">{error}</p>}
    <div className="workspace"><section>
      <nav>{(['smooth', 'snapped', 'keys'] as const).map((value, index) => <button key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>{['A · Smooth', 'B · Pixel', 'C · Key poses'][index]}</button>)}
        <span className="grow"/>{[1, 2, 3, 4].map(value => <button key={value} aria-pressed={zoom === value} onClick={() => scale(value)}>{value}×</button>)}
        <button title="Face east" aria-pressed={east} onClick={() => face(!east)}><FlipHorizontal2/></button>
      </nav>
      <div className="views" style={{ '--span': width * zoom + 'px' } as React.CSSProperties}>
        <figure><figcaption>Original</figcaption><div ref={reference} className="cell" data-kind="hero" data-token="1"/></figure>
        <figure><figcaption>Rig <small>Fit reference</small></figcaption><canvas ref={stage} className="cell" aria-label={`${pilots[project.actor].label} rig`} width={width * dimensions} height={height * dimensions}
          onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}/></figure>
      </div>
      <nav><label>Motion<select value={motion} onChange={event => {
        const next = event.target.value as Motion
        setMotion(next); setGear(clips[next].gear); setSetup(false); progress.current = 0
      }}>{Object.keys(clips).map(name => <option key={name}>{name}</option>)}</select></label>
        <label>Equipment<select value={gear} onChange={event => { progress.current = 0; setGear(event.target.value as Loadout) }}>{Object.keys(grips).map(name => <option key={name}>{name}</option>)}</select></label>
        <span className="grow"/><label><input type="checkbox" checked={bones} onChange={() => showBones(!bones)}/>Bones</label>
        <label><input type="checkbox" checked={sockets} onChange={() => showSockets(!sockets)}/>Sockets</label>
        <label><input type="checkbox" checked={setup} onChange={() => { play(false); setSetup(!setup); showBones(true) }}/>Bind pose</label>
      </nav>
      <nav><button title={playing ? 'Pause' : 'Play'} onClick={() => { setSetup(false); play(!playing) }}>{playing ? <Pause/> : <Play/>}</button>
        <input className="grow" type="range" aria-label="Time" ref={scrub} min="0" max="1" step="0.001" onChange={event => {
          play(false); setSetup(false); progress.current = event.target.valueAsNumber; redraw.current()
        }}/><output ref={clock}/><select aria-label="Speed" value={speed} onChange={event => setSpeed(Number(event.target.value))}>
          {[.25, .5, 1].map(value => <option key={value} value={value}>{value}×</option>)}</select></nav>
    </section><aside>
      <fieldset><legend>Appearance</legend>
        {(['hair', 'outfit'] as const).map(key => <label key={key}>{key}<select aria-label={key} value={project.appearance[key]} onChange={event => {
          if (key === 'outfit') switchFit(project.actor, project.gender, event.target.value as Project['appearance']['outfit'])
          else edit(next => { next.appearance.hair = event.target.value as Project['appearance']['hair'] })
        }}>{looks[key].map(name => <option key={name}>{name}</option>)}</select></label>)}
        {(['fabric', 'trimColor', 'dye'] as const).map(key => <div className="colors" key={key}>{key === 'trimColor' ? 'Trim' : key}
          {(key === 'dye' ? ['umber','copper','sun','coal','pearl','jade'] as const : ['teal','crimson','moss','indigo','gold','coal'] as const).map(color =>
            <button title={key + ' ' + color} key={color} style={{ background: palette[color][1] }} aria-pressed={project.appearance[key] === color} onClick={() => edit(next => { next.appearance[key] = color })}/>)}</div>)}
      </fieldset>
      <fieldset><legend>Joint</legend><select aria-label="Joint" value={joint} onChange={event => selectJoint(event.target.value as Joint)}>{joints.map(name => <option key={name}>{name}</option>)}</select>
        <div className="coords">{numeric('X', bone.local[0], (next, value) => next.skeleton[joint].local[0] = value)}{numeric('Y', bone.local[1], (next, value) => next.skeleton[joint].local[1] = value)}{numeric('Angle', bone.rotation, (next, value) => next.skeleton[joint].rotation = value)}</div>
      </fieldset>
      <fieldset><legend>Attachment</legend><select aria-label="Layer" value={layer} onChange={event => selectLayer(event.target.value as Layer)}>{project.order.map(name => <option key={name}>{name}</option>)}</select>
        <nav><label><input type="checkbox" checked={!slot.hidden} onChange={() => edit(next => { next.slots[layer].hidden = !slot.hidden })}/>Visible</label><span className="grow"/>
          <button title="Bring forward" disabled={project.order.at(-1) === layer} onClick={() => reorder(1)}><ArrowUp/></button>
          <button title="Send backward" disabled={project.order[0] === layer} onClick={() => reorder(-1)}><ArrowDown/></button></nav>
        <div className="coords">{numeric('Pivot X', slot.pivot[0], (next, value) => next.slots[layer].pivot[0] = value)}{numeric('Pivot Y', slot.pivot[1], (next, value) => next.slots[layer].pivot[1] = value)}{numeric('Angle', slot.rotation, (next, value) => next.slots[layer].rotation = value)}</div>
        <nav>{fileInput('png', 'Part PNG')}{fileInput('key', 'Key PNG')}<button title="Clear part and current motion override" disabled={!slot.png && !slot.keys[motion]} onClick={() => edit(next => { delete next.slots[layer].png; delete next.slots[layer].keys[motion] })}><RotateCcw/></button></nav>
      </fieldset>
    </aside></div>
  </main>
}

if (import.meta.env.DEV) createRoot(document.getElementById('workshop')!).render(new URLSearchParams(location.search).has('pose') ? <PosingRoom/> : <Workshop/>)