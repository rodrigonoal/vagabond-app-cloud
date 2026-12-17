// Additional illustrated masters for the table. Use the same offline packer and
// staging convention as illustrated.mjs, without character material overrides.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { extract, palette } from './index-atlas.mjs'
import { root, sha } from './archive.mjs'

const source = join(root, 'docs/sprite-studies/production/environment/illustrated')
const stage = join(root, 'test-results-art/candidates/environment')
const installed = join(root, 'apps/web/public/environment')
const mode = process.argv[2]
const out = mode === '--install' ? installed : stage
mkdirSync(out, { recursive: true })
const manifest = {}
function save(name, bytes) {
  if (mode === '--check' && !readFileSync(join(installed, name)).equals(bytes))
    throw Error('Outdated plate ' + name)
  writeFileSync(join(out, name), bytes)
}
function master(sheet) {
  const bytes = readFileSync(join(source, sheet + '.png'))
  const brief = readFileSync(join(source, sheet + '.md'), 'utf8').replaceAll('\r','')
  manifest[sheet] = { source: sha(bytes), prompt: sha(brief), plates: {} }
  return bytes
}
function plate(sheet, name, png) {
  const bytes = PNG.sync.write(png)
  manifest[sheet].plates[name] = { width: png.width, height: png.height, sha: sha(bytes) }
  save(name + '.png', bytes)
}

// Sample isolated opaque swatches at their logical resolution. Feather only
// the outer four pixels into their opposite partners for an exact wrap.
function surfaces(sheet, names, columns) {
  const original = PNG.sync.read(master(sheet))
  const w = original.width / columns, h = original.height / (names.length / columns)
  const side = 96
  names.forEach((name, i) => {
    const png = new PNG({ width: side, height: side })
    const { data } = png
    const size = Math.floor(Math.min(w, h)) - 12
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      const col = Math.floor((i % columns + .5) * w + ((x + .5) / side - .5) * size)
      const row = Math.floor((Math.floor(i / columns) + .5) * h + ((y + .5) / side - .5) * size)
      const from = (row * original.width + col) * 4
      if (original.data[from+3] !== 255) throw Error('Transparent ground ' + name)
      original.data.copy(data, (y * side + x) * 4, from, from + 4)
    }
    // Compress the street’s value range beneath small figures. Retain the snow highlights.
    if (name === 'frost') for (let i=0;i<data.length;i+=4) {
      const gain = data[i] > 193 ? .74 : .43
      for (let c=0;c<3;c++) data[i+c] = Math.round(data[i+c]*gain+[149,158,185][c]*(1-gain))
    }
    for (const step of [1, side]) for (let line = 0; line < side; line++) {
      for (let edge = 0; edge < 4; edge++) {
        const a = 4 * (line * side / step + edge * step)
        const b = 4 * (line * side / step + (side - edge - 1) * step)
        for (let c = 0; c < 3; c++) {
          const delta = (data[b+c] - data[a+c]) * (4 - edge) / 8
          data[a+c] = Math.round(data[a+c] + delta)
          data[b+c] = Math.round(data[b+c] - delta)
        }
      }
    }
    for (let i = 0; i < side; i++) {
      const pixel = (x, y) => data.readUInt32LE(4 * (y * side + x))
      if (pixel(i, 0) !== pixel(i, side - 1) || pixel(0, i) !== pixel(side - 1, i))
        throw Error('Seam in ' + name)
    }
    plate(sheet, name, png)
  })
}
function objects(sheet, columns, entries) {
  const keys = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
  const tiles = extract(master(sheet), {
    columns, rows: entries.length / columns,
    preserveOpaque: !entries.some(row => row[3]),
    ratio: (i, w, h) => entries[i][1] / (entries[i][2] ? h : Math.max(w, h)),
    span: entries.map(entry => entry[2]),
    // Register the two long edges of an illustrated top to parallel columns.
    // The leg, skirt and plinth below that plane retain their native silhouette.
    registerX: entries.some(row=>row[3]) ? (i,x,y) => {
      const survey = entries[i][3]
      if (!survey) return x
      const [back, front, start=0] = survey
      const span = back+(1-back)*Math.min(1,Math.max(0,(y-start)/(front-start)))
      return .5+(x-.5)/span
    } : undefined,
    // The nearest neutral greys introduced tan flecks in the pine. Classify
    // green material in the original illustration before edge averaging.
    material(i, _x, _y, r, g, b) {
      if (r < 48 && g < 46 && b < 74) return keys[0]
      if ((sheet==='oldstone'||sheet==='observatory') && b>=r && b>g && b-r<51 && b-g<50)
        return keys[b<80 ? 1 : b<106 ? 2 : b<141 ? 21 : b<177 ? 22 : b<204 ? 23 : 24]
      // Separate the warm crest from the slate ramp before nearest-colour
      // matching. The lavender midtone otherwise breaks into magenta specks.
      if ((sheet === 'karst' || (sheet === 'underprints' && [1,4,5].includes(i)) || (sheet === 'fractures' && (i === 0 || i === 5))) && b > g && b + 39 >= r)
        return keys[b < 72 ? 1 : b < 98 ? 2 : b < 137 ? 21 : b < 170 ? 22 : 23]
      // Keep the violet stone shadows in the same blue-grey ramp as the original keep.
      if ((sheet === 'lanternhouse' || sheet === 'brineworks' || sheet === 'returns') && b > r && b > g && b < 227 && r > g && b-r < 64)
        return keys[b < 79 ? 1 : b < 103 ? 2 : b < 139 ? 21 : b < 184 ? 22 : 23]
      if (sheet === 'inn' && i === 0 && r > 65 && g < 54 && b < 77)
        return keys[r > 107 ? 10 : 46]
      if (sheet === 'inn' && i === 1 && g > 50 && g > r*1.6 && b < 105)
        return keys[g > 65 ? 26 : 25]
      if (sheet === 'crossroads' && i === 0 && r > 90 && r > g * 1.75 && g < 105)
        return keys[r < 127 ? 5 : r < 171 ? 10 : 6]
      if(sheet==='orthographic' && i<6 && r>b*1.35 && r>g*1.13) return keys[r<104?5:r<160?42:r<202?43:r<233?7:8]
      if (sheet === 'vault' && i === 4) {
        if (r > b * 1.15) return keys[r < 107 ? 5 : r < 179 ? 6 : 8]
        return keys[b < 99 ? 1 : b < 148 ? 21 : b < 205 ? 23 : 24]
      }
      if (sheet !== 'woodland') return null
      if (i === 1 && g > r) return keys[g < 88 ? 25 : g < 114 ? 26 : g < 150 ? 27 : 28]
      if (g > b && g >= r * .93) return keys[g < 117 ? 30 : g < 145 ? 31 : g < 193 ? 32 : 33]
      return null
    },
    color: (_i, _x, _y, _w, _h, _r, _g, _b, index) => keys[index],
  })
  tiles.forEach((text, i) => {
    if (!entries[i][0]) return // superseded illustration retained on the archived master
    const rows = text.split('\n')
    const png = new PNG({ width: rows[0].length, height: rows.length })
    for (const [j, key] of [...rows.join('')].entries()) {
      if (key === '.') continue
      const color = palette[keys.indexOf(key)]
      if (!color) throw Error('Invalid pigment in ' + sheet)
      png.data.set([...color, 255], j * 4)
    }
    plate(sheet, entries[i][0], png)
  })
}
objects('confluence',4,[
  ['riverOne',115],
  ['goldHare',100],
  ['starOwl',94],
  [null,109], // Replaced by the howling guardian below.
  ['greyStag',112],
  ['riverFont',94],
  ['grainHearth',90],
  ['orrery',74],
  ['trailCairn',68],
  ['stormShard',82],
  ['fiveLintel',132],
  ['sevenRing',137],
  ['riverSeal',100],
  ['grainSeal',100],
  ['starSeal',100],
  ['trailSeal',100],
])
objects('strayGuardian',1,[['whiteWolf',109]])
objects('thresholds',4,[
  ['archNorth',100],
  ['cutSouth',100],
  ['sideLeaf',84],
  ['ironGate',136],
  ['cellBars',92],
  ['ironFence',92],
  ['headstone',56],
  ['crypt',142],
  ['cottage',156],
  ['garden',90],
  ['pennant',82],
  ['ivyArch',112],
  ['mangrove',123],
  ['cactus',71],
  ['butte',138],
  ['ridge',146],
])
objects('bayline',4,[
  ['engine',196],
  ['station',194],
  ['tracks',144],
  ['canopy',132],
  ['luggage',60],
  ['carWindow',100],
  ['plushSeat',84],
  ['gearbox',96],
  ['toolBench',98],
  ['chalkboard',102],
  ['lectern',64],
  ['retort',90],
  ['reagents',56],
  ['townhouse',180],
  ['monolith',154],
  ['colossus',144],
])
objects('showground',4,[
  ['vardo',143],
  ['horseLine',138],
  ['bigTop',192],
  ['bleachers',124],
  ['trapeze',137],
  ['hoops',64],
  ['stage',171],
  ['harp',76],
  ['shelter',127],
  ['fruitCart',107],
  ['unicorn',86],
  ['hibiscus',71],
  ['ruts',102],
  ['breach',141],
  ['circusRing',204],
  ['windfall',159],
])
objects('keepsakes', 3, [
  ['pipes', 90], ['valve', 72], ['gauge', 76],
  ['letters', 52], ['cookies', 62], ['toyHeap', 80],
  ['openTrunk', 56], ['flotsam', 80], ['pierLamp', 65],
])
objects('quarters', 4, [
  ['screen', 88], ['coatStand', 70], ['washstand', 60], ['firewood', 64],
  ['toyBench', 90], ['reel', 60], ['linen', 46], ['flour', 44],
  ['cookpot', 64], ['trolley', 92], ['fishTub', 50], ['ledger', 80],
  ['puddle', 96], ['slush', 96], ['coil', 50], ['bedroll', 76],
])
objects('aspect',4,[
  [null,76], [null,76], [null,64], [null,58],
  ['bookshelf-side',90,49], ['bookshelf-back',90,73], ['cabinet-side',88,52], ['cabinet-back',88,73],
  ['tent-side',94,100], ['tent-back',94,100], [null,76], ['counter-back',48,88],
  ['plushSeat-back',68,84], ['plushSeat-side',68,47], ['stoneSteps-side',68,92], ['stairs-side',50,85],
])
// Register long and short views to the same physical spans. Each optional
// fourth entry measures the back edge and the end of the taper in the master.
objects('orthographic',3,[
  ['table',38,76], ['table-end',62,35], ['crate',71,64,[.944,.31]],
  ['counter',48,88], ['bar-end',77,32,[.816,.535]], ['bench-end',58,25,[.79,.70]],
  ['bed',51,76], ['bed-end',72,42,[.813,.605,.40]], ['chair',40,27],
])
objects('taproom', 3, [
  ['oak-bay', 116], ['oak-window', 116], ['oak-post', 88],
  ['seat-side', 40], ['seat-back', 40], ['feast-end', 64,35,[.69,.67,.085]],
  ['feast', 76], [null, 76], ['lantern', 42],
])
objects('sills', 2, [
  ['oak-sill', 120], ['oak-side', 100], ['oak-door', 76], ['door-side', 76],
])
objects('inn', 2, [
  ['rug-wine', 118], ['rug-teal', 118], ['ale-sign', 55], ['sconce', 44],
])
objects('joinery', 3, [
  [null, 60], [null, 38], [null, 68],
  ['palisade', 52], ['footbridge', 88], ['deck', 48],
  ['cap', 48], ['wall', 48], [null, 48],
])
objects('threshold', 2, [
  ['bench', 76], [null, 88], ['arch', 64], ['door', 64],
])
objects('guildhall', 4, [
  [null, 88], [null, 54], [null, 88], [null, 100],
  [null, 76], ['bookshelf', 90], ['cabinet', 88], ['fireplace', 88],
  ['sarcophagus', 96], ['statue', 88], ['altar', 90], ['rubble', 62],
])
objects('crossroads', 3, [
  ['tent', 100], ['fire', 62], ['well', 94],
  ['stall', 108], ['fence', 64], ['cart', 94],
  ['bridge', 108], ['sacks', 60], ['reeds', 54],
])
objects('vault', 3, [
  [null, 64], [null, 64], ['broken', 64],
  ['pillar', 86], ['barrel', 58], ['chest', 64],
  [null, 72], [null, 72], [null, 64],
])
objects('woodland', 3, [
  ['oak', 130], ['pine', 128], ['bush', 64], ['boulder', 64], ['log', 96], ['stump', 54],
])
surfaces('surfaces', ['sand', 'snow', 'wood', 'water'], 2)
surfaces('masonry', ['stone', 'cobblestone'], 2)
surfaces('meadow', ['grass', 'dirt'], 2)
objects('frostfair',3,[
  ['bakery',148], ['warehouse',152], ['lodge',146],
  ['snow-stall',92], ['streetlamp',86], ['snow-wall',90],
  ['snow-pine',118], ['drift',84], ['setts',96],
])
surfaces('bedrock', ['bedrock'], 1)
surfaces('northgrounds', ['frost', 'sea', 'planks', 'ice'], 2)
objects('harbour',3,[
  ['bollard',54], ['catch',68], ['floes',96],
  ['wharf',108], ['ropeway',76], ['gangway',94],
  ['ice-shelf',110], ['cargo',90], ['skiff',122],
])
objects('returns',2,[['iceEdge',112],['fallenSail',154]])
objects('clipper',3,[
  ['mainmast',188], ['foremast',156], ['helm',70],
  ['hatch',72], ['stairs',74], ['gunwale',90],
  ['hull',96], ['prow',115], ['stern',128],
])
surfaces('fieldwork', ['oldSetts','pasture','heartwood','clay'], 2)
objects('underprints', 3, [
  ['oldRoots', 76], ['crackedSetts', 74], ['ivyBed', 74],
  ['trampled', 68], ['stoneChips', 64], ['cinders', 72],
  ['snowSkirt', 71], ['wornBoards', 84], ['seepage', 74],
])
objects('fractures', 2, [
  ['cutRock', 128], ['cutSand', 128], ['cutEarth', 128],
  ['cutTimber', 128], ['cutIce', 128], ['cutStone', 128],
])
objects('oldstone',3,[
  ['watchtower',155], ['breachTower',155], ['towerRuin',148],
  ['curtainWall',152], ['breachWall',152], ['footing',136],
  ['snappedPillar',98], ['fallenPillar',127], ['bluePillar',110],
])
objects('observatory',3,[
  ['starApse',162], ['courtSteps',150], ['starPost',117],
  ['compassDial',163], ['brokenDial',178], ['moonDial',108],
  ['yardarm',156], ['cabin',156], ['casks',104],
])
objects('karst',3,[
  ['basalt',148], ['overhang',148], ['lode',148],
  ['rockLip',142], ['fault',120], ['spires',78],
  ['mossSlab',118], ['dripstone',110], ['talus',106],
])
objects('glacier',3,[
  ['glacier',122], ['grotto',120], ['serac',118],
  ['crystal',78], ['stalagmite',83], ['amethyst',70],
  ['ledge',96], ['scree',86], ['tarn',148],
])
objects('lanternhouse',3,[
  ['lighthouse',204], ['beacon',118], ['belfry',92],
  ['rampart',118], ['lancet',118], ['portal',118],
  ['stoneSteps',92], ['winch',75], ['tether',105],
])
objects('sugarworks',3,[
  ['yule',124], ['firGifts',70], ['candySack',62],
  ['confection',110], ['kettle',73], ['pantry',100],
  ['garland',95], ['fountain',107], ['mantle',85],
])
objects('brineworks',3,[
  ['crag',138], ['strand',112], ['snowRock',92],
  ['creel',66], ['grate',100], ['boiler',99],
  ['eddy',150], ['bunks',100], ['yuleGoat',95],
])
save('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'))
