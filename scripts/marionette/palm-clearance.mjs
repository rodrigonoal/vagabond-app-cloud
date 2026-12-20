// Use the full pixel square, including the exterior outline.
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { chromium } from '@playwright/test'
import { skeleton } from '../../apps/web/src/marionette/body.ts'
import { sampleBody } from '../../apps/web/src/marionette/solve.ts'
import { reelPasses, fps } from './reel-passes.mjs'

async function readPixels(file) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const { width, rgba } = await page.evaluate(async data => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image,0,0)
      const bytes = ctx.getImageData(0,0,image.width,image.height).data
      let raw = ''
      for (let i=0;i<bytes.length;i+=16384) raw += String.fromCharCode(...bytes.subarray(i,i+16384))
      return {width:image.width,rgba:btoa(raw)}
    },readFileSync(file,'base64'))
    return {width,data:Buffer.from(rgba,'base64')}
  } finally { await browser.close() }
}

const root = 'docs/marionette/comparisons/spark-kindled/'
const data = file => JSON.parse(readFileSync(root + file + '.json'))
const trials = {punch:[],cast:[],staff:[]}
let frame = 0
for (const [action,duration,east] of reelPasses('spark-kindled')) {
  if (Object.hasOwn(trials,action)) {
    assert.equal(duration*fps,60)
    trials[action][Number(east)] = frame
  }
  frame += duration*fps
}
const subdivisions = process.argv.includes('--subframes') ? 20 : 1
const samples = 59*subdivisions+1
const report = {
  subdivisions,
  source: root + '{gender}-source-bolts.png',
  mask: '96x120 tiles, origin (0,-24). Column 1 registered head, column 6 west composition in vest, column 7 east. Include #241c32 pixels of column 6 sharing an edge with column 1. Hair order follows hairRegistration.',
  motion: '60 frames with the specified subdivisions between consecutive frames for each motion. Translate source with skull. Mirror around X=48 for east. Frames counted from zero. Both hands use the conservative full oval even when the grip is redrawn smaller.',
  margin: 'Lower bound in native pixels. Nearest point of each full pixel square to the palm center, normalized by palm radii. Subtract one and rescale by smaller radius. Positive excludes all overlap.',
  columns: ['gender','hair','motion','activeMin','rearMin','westFrame','eastFrame','sourceWestPixelX','sourceWestPixelY','activeNearestPart'],
  rows: [],
}
for (const gender of ['feminine','masculine']) {
  const { profile } = data(gender+'-fit')
  const rows = Object.keys(data(gender+'-source').hairRegistration)
  const png = await readPixels(root+gender+'-source-bolts.png')
  for (const [row,hair] of rows.entries()) {
    const standard = data(gender+'-source').cleanest.hair
    const file = gender + (hair === standard ? '-study' : '-bolts-' + hair)
    const study = data(file).studies[profile]
    const rig = skeleton(profile, 'biped', study.proportions)
    const rx = 1.41 * rig.palm, ry = 1.32 * rig.palm
    const rgb = (x,y,tile) => png.data.readUIntBE(4*((y+120*row)*png.width + tile*96+x),3)
    const background = rgb(0,0,0)
    const head = (x,y) => x>=0 && x<96 && y>=0 && y<120 && rgb(x,y,0)!==background
    const mask = []
    for (let y=0;y<120;y++) for (let x=0;x<96;x++) {
      if (rgb(x,y,5)!==rgb(95-x,y,6) && rgb(x,y,5)!==rgb(0,0,5)) throw Error('Reflection mismatch')
      if (head(x,y)) mask.push([x,y-24,'head'])
      else if (rgb(x,y,5)===0x241c32 && (head(x-1,y)||head(x+1,y)||head(x,y-1)||head(x,y+1))) mask.push([x,y-24,'ink'])
    }
    const rest = sampleBody(rig,{...study,action:'rest',phase:0}).points.skull
    for (const [action,[west,east]] of Object.entries(trials)) {
      let active = Infinity, rear = Infinity, nearest
      for (let i=0;i<samples;i++) {
        const pose = sampleBody(rig,{...study,action,phase:i/(samples-1)})
        if (pose.failures.length) throw Error(pose.failures.join(','))
        const { skull, rightGrip, leftGrip } = pose.points
        for (const hand of [rightGrip,leftGrip]) {
          const u = 48 + hand.x - skull.x + rest.x
          const v = 92 - hand.y + skull.y - rest.y
          for (const [x,y,part] of mask) {
            const dx = Math.max(0,Math.abs(u-x-.5)-.5)
            const dy = Math.max(0,Math.abs(v-y-.5)-.5)
            const margin = (Math.hypot(dx/rx,dy/ry)-1)*Math.min(rx,ry)
            if (hand === leftGrip) rear = Math.min(rear,margin)
            else if (margin < active) {
              active = margin
              nearest = [west+i/subdivisions,east+i/subdivisions,x,y,part]
            }
          }
        }
      }
      report.rows.push([gender,hair,action,+active.toFixed(4),+rear.toFixed(4),...nearest])
      assert(Math.min(active,rear)>0,[gender,hair,action,'hand touches head'].join(' '))
    }
  }
}
const json = JSON.stringify(report,null,2).replace(/\[\n\s+(?:"feminine"|"masculine"),[^\]]+\]/g, row=>JSON.stringify(JSON.parse(row))) + '\n'
assert.equal(report.rows.length,39)
const file = root+(subdivisions===1?'palm-clearance.json':'palm-clearance-subframes.json')
if (process.argv.includes('--write')) writeFileSync(file,json)
else assert.deepEqual(JSON.parse(readFileSync(file)),report)
console.log(report.rows.length*samples,'poses with both palms clear of the head and its outline')
