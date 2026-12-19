import { copyFileSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const [captures, storm, report, destination, ...additional] = process.argv.slice(2)
if (!destination) throw Error('Expected Playwright output, Storm image, Storm JSON, output directory')
const output = resolve(destination)
mkdirSync(output, { recursive: true })
const images = new Map()
for (const directory of [captures, ...additional]) {
  for (const path of globSync('*/*.png', { cwd: directory })) images.set(path.split('/').at(-1).slice(0,-4), join(directory,path))
}
function capture(name) {
  if (!images.has(name)) throw Error(`Missing ${name} capture`)
  copyFileSync(images.get(name), join(output, `${name}.png`))
  return `${name}.png`
}
const [run] = JSON.parse(readFileSync(report, 'utf8'))
if (run.replay !== 'storm' || run.actors !== 60 || !run.pointerMs.n) throw Error('Expected measured Storm input')
copyFileSync(storm, join(output, 'storm.png'))
const phases = [65, 115, 195, 360, 530, 1050]
const route = images.has('cart-approach') ? ['before','approach','step','after'] : ['before','step','after']
const cues = ['bell','tremor','debris','surge','extinguish','portal','butterflies','embers','shockwave']
const shots = [
  { title: 'Torch & cart', note: route.length === 4 ? 'Player / before, 25%, 75%, after' : 'Player view / before, crossing, after', frames: route.map(time => [capture(`cart-${time}`)]) },
  ...(images.has('wheel-player-0.5') ? [{ title:'Cart wheel', note:'GM / Player / 25%, 50%, 75% / first-click selection at 75%',
    frames:[.25,.5,.75].map(phase=>['gm','player'].map(view=>capture(`wheel-${view}-${phase}`))) }] : []),
  ...cues.filter(cue => cue === 'bell' || images.has(`${cue}-0`)).map(cue => ({
    title: `Sugarfall / ${cue}`, note: 'GM / Player on Low / 530 ms', frames: [[capture(`${cue}-0`),capture(`${cue}-1`)]],
  })),
  ...['burn','zap','raise','ward','portal','frostburn'].map(spell => ({
    title: spell[0].toUpperCase()+spell.slice(1), note: 'Fixed-clock replay / GM and player',
    frames: phases.map(time => [0,1].map(view => capture(`${spell}-${view}-${time}`))),
  })),
  { title: 'Missile', note: 'Committed receipt / three bolts', frames: [[capture('three-bolts')]] },
  ...(images.has('split-contact') ? [{ title: 'Split Missile', note: 'GM form / player view / 192 ms and 336 ms', frames: [[capture('split-missile')],[capture('split-contact')]] }] : []),
  ...(images.has('life-focus') ? [{ title: 'League / Life', note: '390 px / active focus and restored revival', frames: [[capture('life-focus')],[capture('life-settled')]] }] : []),
  { title: 'Storm', note: `Public replay / ${run.actors} actors / ${run.lights} lights / ${run.seconds}s run / pointer to submission p95 ${run.pointerMs.p95} ms`, frames: [['storm.png']] },
]
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vagabond | Table review</title><style>
*{box-sizing:border-box}body{margin:0;background:#181b1a;color:#faf3dd;font:16px Optima,serif}header,footer{display:flex;align-items:center;gap:1rem;flex-wrap:wrap;padding:1rem 3%}header{border-bottom:1px solid #535d54}h1{font-size:1.2rem;margin:0 auto 0 0}select,input{font:inherit;accent-color:#ffa552}select{background:#252c29;color:inherit;border:1px solid #7c8f80;padding:.4rem}main{display:flex;align-items:center;gap:4px;justify-content:center;min-height:60vh}a{flex:1;min-width:0}img{width:100%;max-height:78vh;object-fit:contain;display:block}footer{color:#a7d5c2}input[type=range]{flex:1;min-width:140px}body:has(#mono:checked) img{filter:grayscale(1)}@media(max-width:760px){main{flex-direction:column;min-height:0}a{width:100%}}
</style><header><h1>Vagabond / Table review</h1><select aria-label="Scene"></select><label><input id="mono" type="checkbox"> Monochrome</label></header>
<main></main><footer><span></span><input type="range" min="0" aria-label="Frame"><output></output></footer>
<script>
const shots=${JSON.stringify(shots).replaceAll('<','\\u003c')}, phases=${JSON.stringify(phases)}
const select=document.querySelector('select'), frame=document.querySelector('[type=range]')
shots.forEach((shot,index)=>select.add(new Option(shot.title,index)))
function paint(){
  const shot=shots[select.selectedIndex], index=Number(frame.value)
  document.querySelector('span').textContent=shot.note
  document.querySelector('output').textContent=shot.frames.length===6?phases[index]+' ms':(index+1)+' / '+shot.frames.length
  document.querySelector('main').replaceChildren(...shot.frames[index].map((source,view)=>{
    const link=document.createElement('a'),image=new Image()
    image.alt=shot.title+' / '+(shot.frames[index].length===2 && !view?'GM':'Player')+' / '+(index+1)
    link.href=image.src=source;link.append(image);return link
  }))
}
function pick(){const length=shots[select.selectedIndex].frames.length;frame.max=length-1;frame.value=Math.floor(length/2);frame.hidden=length===1;paint()}
select.onchange=pick;frame.oninput=paint;pick()
</script></html>`
writeFileSync(join(output, 'index.html'), html)
console.log(output, shots.length, 'scenes')