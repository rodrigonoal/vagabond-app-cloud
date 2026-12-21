import { appearance, examples, harpy, performanceFor } from './benchmarks'
import { paintPose } from './draw'
import type { Cue } from './overlay'
import reference from './reference.png'

const select = (name: string) => document.querySelector<HTMLSelectElement>('#' + name)!
const example = select('example'), facing = select('facing'), action = select('action')
const scale = select('scale'), speed = select('speed')
const slider = document.querySelector('input')!
const button = document.querySelector<HTMLButtonElement>('#play')!
const difference = document.querySelector('output')!
const canvases = [...document.querySelectorAll('canvas')]
const [original, composed] = canvases.map(c => c.getContext('2d', { willReadFrequently: true })!)
const frozen = new Image()
frozen.src = reference
await frozen.decode()
const labels = examples.map(({ base }) => {
  const ancestry = base.ancestry[0].toUpperCase() + base.ancestry.slice(1)
  return ancestry + ' · ' + (base.right === 'shortsword' ? 'Shortsword + Spellbook' : 'Spellbook')
})
const offsets: number[] = []
let offset = 0
for (const [i, sample] of examples.entries()) {
  if (!sample.archived) example.add(new Option(labels[i], String(i)))
  offsets.push(offset)
  offset += sample.binding.placements.length
}

// Hold only the selected performance and cache its rendered pixels on
// first use. Neither the gallery nor playback builds the whole wardrobe.
let active = -1
const rasters = new Map<number, ImageData>()
let performanceSheet: ReturnType<typeof performanceFor>
function compare(index: number, pose: number, east: boolean) {
  const sample = examples[index]
  const slot = offsets[index] + pose
  original.setTransform(east ? -1 : 1, 0, 0, 1, east ? 192 : 0, 0)
  original.clearRect(0, 0, 192, 120)
  original.drawImage(frozen, slot % 8 * 192, Math.floor(slot / 8) * 120, 192, 120, 0, 0, 192, 120)
  if (active !== index) {
    rasters.clear()
    performanceSheet = performanceFor(sample)
    active = index
  }
  const key = pose * 2 + Number(east)
  let raster = rasters.get(key)
  if (raster) composed.putImageData(raster, 0, 0)
  else {
    paintPose(composed, appearance(sample), performanceSheet.frames[pose], east, harpy)
    raster = composed.getImageData(0, 0, 192, 120)
    rasters.set(key, raster)
  }
  const a = new Uint32Array(original.getImageData(0, 0, 192, 120).data.buffer)
  const b = new Uint32Array(raster.data.buffer)
  let changed = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) changed++
  return changed
}

let cues: Record<string, Cue>
let cue: Cue
let previous = -1
let playing = false
let start = 0
let playback = 0
function show(ms: number) {
  slider.valueAsNumber = ms
  const i = cue.timeline.findLastIndex(([at]) => ms >= Math.round(at * cue.duration))
  document.querySelector('#time')!.textContent = 'Pose ' + (i + 1) + ' / ' + cue.timeline.length + ' · ' + ms + ' / ' + cue.duration + ' ms'
  if (previous === i) return
  previous = i
  const changed = compare(Number(example.value), cue.timeline[i][1], facing.selectedIndex === 1)
  difference.value = changed + ' pixels changed'
  difference.dataset.error = String(changed !== 0)
}
function tick(now: number) {
  if (!playing) return
  show(Math.floor(Math.max(0, now - start) * Number(speed.value)) % cue.duration)
  playback = requestAnimationFrame(tick)
}
function pause() {
  cancelAnimationFrame(playback)
  playing = false
  button.textContent = 'Play'
}
function selectCue() {
  pause()
  previous = -1
  cue = cues[action.value]
  slider.max = String(cue.duration - 1)
  document.querySelector('#event')!.textContent = cue.event.length ?
    String(cue.event[1]) + ' at ' + Math.round(Number(cue.event[0]) * cue.duration) + ' ms' : 'Reaction'
  show(0)
}
function choose() {
  const sheet = performanceFor(examples[Number(example.value)])
  cues = { [sheet.motion]: sheet, ...sheet.moves, ...sheet.responses }
  action.replaceChildren(...Object.keys(cues).map(k => new Option(k)))
  action.value = 'Cast'
  selectCue()
}
function resize() {
  for (const canvas of canvases) canvas.style.width = 192 * Number(scale.value) + 'px'
}
function step(n: number) {
  pause()
  const i = (previous + n + cue.timeline.length) % cue.timeline.length
  show(Math.round(cue.timeline[i][0] * cue.duration))
}
example.onchange = choose
action.onchange = selectCue
facing.onchange = () => { previous = -1; show(slider.valueAsNumber) }
scale.onchange = resize
slider.oninput = () => { pause(); show(slider.valueAsNumber) }
speed.onchange = () => { start = performance.now() - slider.valueAsNumber / Number(speed.value) }
button.onclick = () => {
  if (playing) return pause()
  playing = true
  button.textContent = 'Pause'
  start = performance.now() - slider.valueAsNumber / Number(speed.value)
  playback = requestAnimationFrame(tick)
}
document.querySelector('#prev')!.addEventListener('click', () => step(-1))
document.querySelector('#next')!.addEventListener('click', () => step(1))
document.querySelector('#verify')!.addEventListener('click', () => {
  pause()
  const report = document.querySelector<HTMLOutputElement>('#report')!
  let count = 0
  const errors = []
  for (const [index, entry] of examples.entries()) {
    for (let i = 0; i < entry.binding.placements.length; i++) for (const east of [false, true]) {
      const changed = compare(index, i, east)
      if (changed) errors.push(labels[index] + (entry.archived ? ' (archived)' : '') + ' frame ' + i + (east ? ' east' : ' west') + ' (' + changed + ')')
      count++
    }
  }
  report.dataset.error = String(!!errors.length)
  report.value = errors.length ? errors.join(', ') : count + ' renders · 0 pixels changed'
  previous = -1
  show(slider.valueAsNumber)
})
resize()
choose()
