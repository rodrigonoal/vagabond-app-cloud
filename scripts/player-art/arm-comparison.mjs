import { api, render, sheet } from '../sprite-render.mjs'

// For a comparison set ART_SOURCE to an unpacked copy of the previous art directory.
const before = !!process.env.ART_SOURCE
const phase = before ? 'before' : 'final'
const base = { ancestry: 'spark-kindled', gender: 'feminine' }
const lights = { handLight: { left: 'warm', right: 'cold' }, litHands: { left: 1, right: 2 } }
const sides = [false, true]
const origins = Object.keys(api.collections)
const gear = [
  { left: before ? 'sword' : 'cards', right: 'knife' },
  { right: before ? 'sword' : 'cards', left: 'knife' },
  { left: before ? 'focus' : 'cards', right: 'knife' },
  { right: before ? 'focus' : 'cards', left: 'knife' },
  { left: before ? 'focus' : 'wand', right: before ? 'knife' : 'bottle' },
  { right: before ? 'focus' : 'wand', left: before ? 'knife' : 'bottle' },
]
sheet('accessories-' + phase, sides.map(east => gear.map(load => render({...base,...load},east))), 2)

const disputed = [
  ['spark-kindled', 'feminine', 'wraps'],
  ['goblin', 'masculine', 'habit'],
  ['goblin', 'masculine', 'laurewind'],
  ['grimalkin', 'feminine', 'light-armor'],
  ['kobold', 'feminine', 'scaleHood'],
  ['lepus', 'feminine', 'vest'],
  ['acid-kindled', 'masculine', 'dojoFoam'],
]
const examples = [{}, {left:'torch'}, {right:'torch'}, {left:'spear'}, {right:'shield',both:true}, {right:'bow',both:true}]
sheet('seams-' + phase, disputed.map(([ancestry,gender,outfit]) =>
  examples.map(load => render({ancestry,gender,appearance:{outfit},...load},false,lights).slice(96*52,96*112))
), 2)

const rows = []
for(let i=0;i<origins.length;i+=3) {
  rows.push(origins.slice(i,i+3).flatMap(ancestry =>
    ['feminine','masculine'].flatMap(gender =>
      [{left:'torch'},{right:'torch'}].map(load => render({ancestry,gender,...load},false,lights))
    )
  ))
}
sheet('lights-' + phase, rows)
