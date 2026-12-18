import { useEffect, useMemo, useRef, useState } from 'react'
import { catalog } from '@vagabond/domain/appearance'
import { ArrowLeft, FlipHorizontal2, TriangleAlert } from 'lucide-react'
import { miniature } from '../art/miniature'
import { pixels } from '../art/pixels'
import { headOffset } from './fits'
import { clips, type Actor, type Loadout, type Motion } from './motion'
import { pose, sub } from './rig'
import { height, initial, inset, loadSkin, pilots, portrait, projectPose, render, top, width, type Gender, type Project } from './skin'

const gestures = {
  sword: 'Slash', guard: 'Slash', dual: 'Thrust', axe: 'Great axe', bow: 'Bow', crossbow: 'Crossbow',
  gun: 'Firearm', knife: 'Throw', torch: 'Cast', empty: 'Punch',
} satisfies Record<Loadout, Motion>
const phases = ['Idle', 'Hold', 'Windup', 'Contact', 'Recovery']
const actors = Object.keys(pilots) as Actor[]

function regions(frame: Uint32Array, transparent: boolean) {
  const occupied = Uint8Array.from(frame, color => Number((color === 0) === transparent))
  const pending: number[] = []
  const groups: number[][] = []
  for (let start = 0; start < occupied.length; start++) {
    if (!occupied[start]) continue
    const group: number[] = []
    groups.push(group)
    pending.push(start)
    occupied[start] = 0
    while (pending.length) {
      const index = pending.pop()!, column = index % width
      group.push(index)
      for (let row = index - width; row <= index + width; row += width) {
        for (let next = row - Number(column > 0); next <= row + Number(column < width - 1); next++) {
          if (!occupied[next] || (transparent && row !== index && next !== row)) continue
          occupied[next] = 0
          pending.push(next)
        }
      }
    }
  }
  return groups
}

export function islands(frame: Uint32Array) {
  return regions(frame, false).length
}

export function gameFrame(context: CanvasRenderingContext2D, project: Project, gear: Loadout, east: boolean) {
  const brush = pixels(context, undefined, { top })
  const [shift, drop] = headOffset[project.actor] ?? [0, 0]
  let head = false
  miniature({ ...brush, layer(name) {
    head = name !== 'body' && name !== 'equipment' && name !== 'sleeve'
  }, box(left, row, wide, high, color) {
    brush.box(left + (head ? shift : 0), row + (head ? drop : 0), wide, high, color)
  } }, portrait(project.appearance, gear, project.actor, project.gender))
  brush.finish(east)
  return new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
}

export function hollowGrip(frame: Uint32Array, original: Uint32Array, equipped: Uint32Array, idle: ReturnType<typeof pose>, east: boolean, minimum = 24) {
  const wrists = [idle.sockets.primary, idle.sockets.secondary]
  return regions(frame, true).some(group => {
    if (group.length < minimum || group[0] === 0) return false
    let missing = 0
    for (const index of group) {
      if (!original[index] || !equipped[index]) continue
      const column = (east ? width - 1 - index % width : index % width) - inset
      const row = Math.floor(index / width) - top
      if (wrists.some(([left, vertical]) => Math.abs(column - left) <= 8 && Math.abs(row - vertical) <= 7)) missing++
    }
    return missing >= minimum
  })
}

type Props = {
  projects: Project[]
  images: Map<string, HTMLImageElement>
  gear: Loadout
  action: Motion
  east: boolean
  face: (east: boolean) => void
  close: () => void
  inspect: (project: Project, motion: Motion, gear: Loadout, time: number) => void
}

export function Review({ projects, images, gear, action, east, face, close, inspect }: Props) {
  const [equipment, select] = useState(gear)
  const [motion, animate] = useState(action)
  const [gender, chooseGender] = useState(projects[0].gender)
  const [ancestry, chooseAncestry] = useState<Actor | ''>('')
  const rows = useMemo(() => {
    function row(actor: Actor, outfit?: Project['appearance']['outfit']) {
      const project = projects.find(item => item.actor === actor && item.gender === gender && (!outfit || item.appearance.outfit === outfit))
        ?? initial(actor, gender, outfit)
      const key = outfit ? `${actor}-${outfit}` : actor
      const label = outfit ? `${pilots[actor].label} · ${outfit}` : pilots[actor].label
      return { key, label, project }
    }
    return ancestry ? catalog({ ancestry, gender }).options.outfit.map(outfit => row(ancestry, outfit)) : actors.map(actor => row(actor))
  }, [ancestry, gender, projects])
  const [flagged, filter] = useState(false)
  const [warnings, report] = useState<Record<string, string>>({})
  const grid = useRef<HTMLDivElement>(null)
  const times = [0, 0, motion === 'Great axe' ? .4 : .28, .52, .75]
  useEffect(() => {
    const issues: Record<string, string> = {}
    const reference = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true })!
    const read = (context: CanvasRenderingContext2D) => new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
    for (const { key: id, project } of rows) {
      const skin = loadSkin(project.appearance, project.actor, project.gender)
      const original = gameFrame(reference, project, 'empty', east), baseline = islands(original)
      const equipped = gameFrame(reference, project, equipment, east)
      const idle = projectPose(project, 'Rest', 'empty', 0, 'snapped')
      times.forEach((time, index) => {
        const key = `${id}-${index}`
        const context = grid.current!.querySelector<HTMLCanvasElement>(`[data-frame="${key}"]`)!.getContext('2d')!
        const action = index < 2 ? 'Rest' : motion
        const rig = index ? projectPose(project, action, equipment, time, 'snapped') : idle
        render(context, project, skin, images, rig, index ? equipment : 'empty', action, 'snapped', east, false, false, 'hand', false)
        const frame = read(context)
        if (!index && frame.some((color, offset) => color !== original[offset])) issues[key] = 'Idle differs from original'
        else if (islands(frame) > baseline)
          issues[key] = 'Detached pixels'
        else if (index && hollowGrip(frame, original, equipped, idle, east)) issues[key] = 'Wrist gap'
        else if (index === 1 && equipment === 'axe' && Math.hypot(...sub(rig.sockets.secondary, idle.sockets.secondary)) > 1)
          issues[key] = 'Lower wrist moved'
      })
    }
    report(issues)
  }, [equipment, east, rows, images, motion])
  return <main className="review">
    <header><button title="Back to rig" onClick={close}><ArrowLeft/></button><h1>Pose review</h1>
      <label>Gender<select value={gender} onChange={event => chooseGender(event.target.value as Gender)}>
        <option value="masculine">Male</option><option value="feminine">Female</option>
      </select></label>
      <label>Ancestry<select value={ancestry} onChange={event => chooseAncestry(event.target.value as Actor | '')}>
        <option value="">All ancestries</option>
        {actors.map(actor => <option key={actor} value={actor}>{pilots[actor].label}</option>)}
      </select></label>
      <label>Equipment<select value={equipment} onChange={event => {
        const next = event.target.value as Loadout
        select(next); animate(gestures[next])
      }}>
        {Object.keys(gestures).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Motion<select value={motion} onChange={event => {
        const next = event.target.value as Motion
        animate(next); select(clips[next].gear)
      }}>{Object.keys(clips).map(name => <option key={name}>{name}</option>)}</select></label>
      <button title="Face east" aria-pressed={east} onClick={() => face(!east)}><FlipHorizontal2/></button>
      <label><input type="checkbox" checked={flagged} onChange={() => filter(!flagged)}/>Flagged only</label>
      <strong role="status">{rows.length} {ancestry ? 'outfits' : 'ancestries'} · {Object.keys(warnings).length} flagged frames</strong>
    </header>
    {flagged && !Object.keys(warnings).length && <p>No flagged frames.</p>}
    <div ref={grid}>{rows.map(({ key, label, project }) => {
      const issues = phases.map((_, index) => warnings[`${key}-${index}`])
      return <section key={key} aria-label={label} hidden={flagged && !issues.some(Boolean)}>
        <h2>{label}</h2>
        <div className="strip">{phases.map((phase, index) => {
          const time = times[index], action = index < 2 ? 'Rest' : motion
          const caption = index > 1 && !clips[motion].events.length ? `${Math.round(time * 100)}%` : phase
          const title = `${label} · ${caption} · ${Math.round(clips[action].duration * time)} ms`
          return <button key={phase} title={title} aria-label={title} onClick={() => inspect(project, action, index ? equipment : 'empty', time)}>
            <canvas data-frame={`${key}-${index}`} width={width} height={height}/>
            <span>{caption}</span>{issues[index] && <strong><TriangleAlert/>{issues[index]}</strong>}
          </button>
        })}</div>
      </section>
    })}</div>
  </main>
}