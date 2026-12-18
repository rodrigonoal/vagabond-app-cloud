// Run from the repository root with Node 24, Git history and scripts/player-art installed.
// A, B and C load the published full-stack art from Git without changing the checkout.
// D is the actual game. The experiments never enter player data or the app bundle.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { extname, relative, sep } from 'node:path'
import { build } from 'esbuild'
import { PNG } from 'pngjs'

const baseline = '62dadd84664a638e22299fb95513e45e0494d6ed'
const art = 'apps/web/src/art'
const out = process.env.ART_REVIEW || 'test-results-art/wide-comparison'
const revision = new Map()
const files = execFileSync('git', ['ls-tree', '-r', '--name-only', baseline, '--', art, 'packages/domain/src/appearance.ts'])
  .toString().trimEnd().split('\n')
const blobs = execFileSync('git', ['cat-file', '--batch'], {
  input: files.map(file => baseline + ':' + file + '\n').join(''),
  maxBuffer: 64 * 1024 ** 2,
})
let cursor = 0
for (const file of files) {
  const end = blobs.indexOf(10, cursor)
  const [, type, length] = blobs.toString('utf8', cursor, end).split(' ')
  if (type !== 'blob') throw Error('Missing source — ' + file)
  cursor = end + 1 + Number(length)
  revision.set(file, blobs.toString('utf8', end + 1, cursor))
  cursor++
}

// Test a fixed percentage of the initial distance. Translate the native wrist
// and its item together. On a shared shaft, move both hands along its axis.
// C also lowers the grip to try the low pair of painted sleeves on each base.
// Deliberately do not rescue the resulting gaps. They show where one rule fails.
function experiment(source, phase) {
  const move = (from, to) => {
    if (!source.includes(from)) throw Error('Unknown fixture ' + from)
    source = source.replace(from, to)
  }
  const amount = phase === 'B' ? .10 : .25
  const rest = phase === 'C' ? 4 : 0
  move('const x = clamp(aim - dx, 1, 95 - w)',
    'const x = clamp(aim - dx, 1, 95 - w) - b.spread')
  move('const y = book ? bookGrip(anchor, h, near.y) : anchor',
    'const y = Math.min(93-h, (book ? bookGrip(anchor, h, near.y) : anchor) + ' + rest + ')')
  move('const x = clamp(target - inset - dx, outward ? 1 : 2, 94 - w)',
    'const x = clamp(target - inset - dx, outward ? 1 : 2, 94 - w) + side * b.spread')
  move('const y = book ? bookGrip(anchor, h, wrist.y) : anchor',
    'const y = Math.min(93-h, (book ? bookGrip(anchor, h, wrist.y) : anchor) + ' + rest + ')')
  move('91 - h)\n      const a: Point', '91 - h) + Math.min(' + rest + ', 2)\n      const a: Point')
  move('const closeFar = hand(rear', [
    'for (const axis of [0,1]) {',
    '  const gap = Math.round((z[axis] - a[axis]) * ' + amount + ' / 2)',
    '  a[axis] -= gap',
    '  z[axis] += gap',
    '}',
    'const closeFar = hand(rear',
  ].join('\n'))
  return source
}

async function renderer(phase) {
  const built = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: [
        "export {miniature,nativeSize} from './apps/web/src/art/miniature'",
        "export {pixels,portraitHeight} from './apps/web/src/art/pixels'",
        "export {catalog,normalizeAppearance} from '@vagabond/domain/appearance'",
      ].join('\n'),
    },
    plugins: phase === 'D' ? [] : [{
      name:'baseline',
      setup(builder) {
        builder.onLoad({filter: /./}, (args) => {
          const key = relative(process.cwd(),args.path).split(sep).join('/')
          if (!revision.has(key)) return
          let contents = revision.get(key)
          if (phase !== 'A' && key === art + '/carry.ts') contents = experiment(contents, phase)
          if (phase !== 'A' && key === art + '/pixels.ts')
            contents = contents.replace('flightWidth = 120', 'flightWidth = 144')
          return {contents,loader: extname(key) === '.txt' ? 'text' : extname(key).slice(1)}
        })
      },
    }],
    loader: {'.txt':'text'}, platform:'node', format:'esm', bundle:true, write:false,
  })
  return import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'))
}

const phases = ['A','B','C','D']
const renderers = await Promise.all(phases.map(renderer))
const width = 144
const height = Math.max(...renderers.map(r => r.portraitHeight))
const layouts = [
  ['axes',{left:'axe',right:'axe'}],
  ['guard',{left:'shield',right:'sword'}],
  ['hammer',{left:'hammer',right:'sword'}],
  ['poles',{left:'staff',right:'spear'}],
  ['lights',{left:'torch',right:'lantern'}],
  ['reverse',{left:'lantern',right:'torch'}],
  ['greatshield',{right:'shield',both:true}],
  ['bow',{right:'bow',both:true}],
  ['crossbow',{right:'crossbow',both:true}],
  ['gun',{right:'gun',both:true}],
  ['greataxe',{right:'axe',both:true}],
  ['spear',{right:'spear',both:true}],
  ['greatsword',{right:'sword',both:true}],
  ['cards',{left:'cards',right:'knife'}],
  ['fists',{left:'fist',right:'fist'}],
  ['reverseGuard',{left:'sword',right:'shield'}],
  ['reversePoles',{left:'spear',right:'staff'}],
  ['revolver',{left:'gun',right:'crossbow'}],
  ['wand',{left:'bottle',right:'wand'}],
  ['whip',{left:'club',right:'whip'}],
  ['sling',{left:'sling',right:'instrument'}],
  ['book',{left:'focus',right:'knife'}],
  ['maul',{right:'hammer',both:true}],
  ['staff',{right:'staff',both:true}],
  ['club',{right:'club',both:true}],
  ['instrument',{right:'instrument',both:true}],
]
const pairs = execFileSync('git',['show',baseline+':docs/sprite-studies/production/review/matrix-final/pairs.txt'])
  .toString().trim().split(/\r?\n/)
const layoutKey = p => p.both ? '2h.'+p.right : (p.left || '-')+'.'+(p.right || '-')
const hands = p => p.both ? [p.right] : [p.left, p.right]
if (!layouts.every(([,p])=>pairs.includes(layoutKey(p)))) throw Error('Invalid hand assignment')
if (new Set(layouts.flatMap(([,p])=>hands(p))).size !== 21) throw Error('Missing prop')
if (!pairs.filter(key=>key.startsWith('2h.')).every(key=>layouts.some(([,p])=>key===layoutKey(p))))
  throw Error('Missing two-handed weapon')
const metric = ['width','gripSpan','minContact','hiddenWeaponPixels','outside','beyondLeft','beyondRight','bottom']
const lines = [['ancestry','gender','case','version',...metric]]
const ids = Object.keys(JSON.parse(revision.get(art + '/atlas/arms.json')))
const selected = process.argv.slice(2)
if (selected.some(id => !ids.includes(id))) throw Error('Unknown ancestry')
const colors = new Map()
function render(p, index, initial) {
  const phase = phases[index]
  const api = renderers[index]
  const w = phase === 'B' || phase === 'C' ? width : api.nativeSize(p)
  if (w > width || (width-w)%2) throw Error('Comparison window too narrow')
  const h = api.portraitHeight
  const image = new Uint32Array(width * height)
  const grips = [], sleeves = [], torso = new Set()
  let layer, hiddenWeaponPixels = 0, outside = 0
  const brush = api.pixels({
    canvas: {width:w, height:h},
    clearRect() { image.fill(0) },
    fillRect(x,y) {
      if (!colors.has(this.fillStyle)) colors.set(this.fillStyle, parseInt(this.fillStyle.slice(1),16))
      image[(y+height-h)*width + x + (width-w)/2] = colors.get(this.fillStyle)
    },
  }, (x,y) => {
    const key = y * 512 + x
    if (layer === 'body') torso.add(key)
    if (layer === 'sleeve') sleeves.at(-1).push(key)
    if (layer === 'sleeve' || layer === 'equipment')
      if (x < -(w-96)/2 || x >= 96+(w-96)/2 || y < 96-h || y >= 96) outside++
  })
  const spread = Math.round((initial?.reach ?? 0) * (phase === 'B' ? .10 : .25) / 2)
  api.miniature({
    ...brush, spread,
    litHands: {left:1,right:2}, handLight: {left:'warm',right:'cold'},
    layer(name){ layer = name; if(name === 'sleeve') sleeves.push([]) },
    grips(points){ grips.push(...points) },
    weapon(){},
    concealedWeapon(){ hiddenWeaponPixels++ },
  }, p)
  const box = brush.finish(false)
  const west = image.slice()
  brush.finish(true)
  for (let k=0;k<image.length;k++) {
    if (image[k] !== west[k + width - 1 - 2*(k%width)]) throw Error('Bad facing in '+JSON.stringify(p))
  }
  const contact = sleeves.filter(s=>s.length).map(s=>s.filter(k=>[k,k+1,k-1,k+512,k-512].some(x=>torso.has(x))).length)
  const gripSpan = grips.length > 1 ? Math.abs(grips[0][0]-grips[1][0]) : ''
  const reach = grips.length === 1 ? 2*Math.abs(grips[0][0]-48) : gripSpan
  const minContact = contact.length ? Math.min(...contact) : ''
  const beyondLeft = Math.max(0,(w-96)/2 - box.left)
  const beyondRight = Math.max(0,box.right - (w+96)/2)
  if (phase === 'D' && (minContact === 0 || outside))
    console.warn(JSON.stringify({p,minContact,outside,w,box}))
  return {west,width:box.right-box.left,gripSpan,reach,minContact,hiddenWeaponPixels,outside,beyondLeft,beyondRight,bottom:box.bottom-h}
}

// Compare the resting ground line with that of the same torso under load.
function addCell(picture,image,col,row) {
  for (let i=0;i<image.length;i++) {
    const offset = (row*height + Math.floor(i/width))*picture.width + col*width + i%width
    picture.data.writeUInt32BE(image[i] ? image[i]*256+255 : 0, 4*offset)
  }
}

const tones = [
  ['base','crimson','lime','teal'],
  ['base','pearl','coal','coal'],
  ['base','coal','ice','pearl'],
  ['base','teal','teal','teal'],
  ['light-armor','indigo','crimson','sun'],
  ['medium-armor','rust','pearl','indigo'],
  ['heavy-armor','coal','gold','crimson'],
]
const paletteRows = [['ancestry','gender','outfit','fabric','trimColor','secondaryColor','case',...metric]]
const colorCases = ['unarmed','axes','guard','gun','greataxe']
function colorsStudy(base) {
  const {catalog,normalizeAppearance} = renderers[3]
  const {defaults} = catalog(base)
  const picture = new PNG({width:width*colorCases.length,height:height*tones.length})
  for (const [j,[name,fabric,trimColor,secondaryColor]] of tones.entries()) {
    const outfit = name==='base' ? defaults.outfit : name
    const appearance = normalizeAppearance(base,{...defaults,outfit,fabric,trimColor,secondaryColor})
    for (const [key,value] of Object.entries({outfit,fabric,trimColor,secondaryColor}))
      if (appearance[key] !== value) throw Error('Invalid palette '+key+' '+value)
    for (const [i,layout] of colorCases.entries()) {
      const props = layout==='unarmed' ? {} : layouts.find(([key])=>key===layout)[1]
      const result = render({...base,appearance,...props},3)
      paletteRows.push([base.ancestry,base.gender,outfit,fabric,trimColor,secondaryColor,layout,...metric.map(k=>result[k])])
      addCell(picture,result.west,i,j)
    }
  }
  writeFileSync(out+'/'+base.ancestry+'-'+base.gender+'-colors.png',PNG.sync.write(picture, {deflateStrategy:0}))
}

mkdirSync(out,{recursive:true})
const genders = ['masculine','feminine']
for (const ancestry of ids) {
  if (selected.length && !selected.includes(ancestry)) continue
  for (const gender of genders) {
    const picture = new PNG({width:width*5,height:height*layouts.length})
    const base = {ancestry,gender}
    const idle = render(base,3)
    colorsStudy(base)
    lines.push([ancestry,gender,'unarmed','D',...metric.map(k=>idle[k])])
    for (const [j,[name,gear]] of layouts.entries()) {
      addCell(picture,idle.west,0,j)
      let initial
      for (const [i,phase] of phases.entries()) {
        const result = render({...base,...gear},i,initial)
        initial ??= result
        lines.push([ancestry,gender,name,phase,...metric.map(k=>result[k])])
        addCell(picture,result.west,i+1,j)
        if (phase==='D' && name==='fists' && !result.west.every((rgb,k)=>idle.west[k]===rgb))
          throw Error('Brawl stance moved '+ancestry+' '+gender)
      }
    }
    writeFileSync(out+'/'+ancestry+'-'+gender+'.png', PNG.sync.write(picture, {deflateStrategy:0}))
  }
  console.log(ancestry)
}
if (!selected.length) {
  writeFileSync(out+'/measurements.csv',lines.map(row=>row.join(',')).join('\n')+'\n')
  writeFileSync(out+'/colors.csv',paletteRows.map(row=>row.join(',')).join('\n')+'\n')
  writeFileSync(out+'/labels.js','const review = '+JSON.stringify({ids,genders,layouts,width,height,tones,colorCases})+'\n')
}
