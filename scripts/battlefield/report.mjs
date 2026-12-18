import {readFile, writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='docs/pixi/'
const read=async name=>JSON.parse(await readFile(dir+name+'.json','utf8'))
const [runs,latency,before]=await Promise.all(['performance','latency','before-camera'].map(read))
const workloads=['pan','zoom','follow','movement','combat','sustained']
const series=(r,k)=>k==='sustained'?r.sustained:r.phases[k]
const display=(n)=>Number(n.toFixed(2))
const mib=n=>display(n/1048576)
const table=(head,rows)=>[head,head.map(()=>'---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')
const targets={desktop:[60,55,55,55,45,45],phone:[45,30,30,30,30,30]}
assert.equal(runs.length,6)
const names=['Viewport and actors','Pan','Zoom','Follow','Move','Combat','Repeated combat']
const times=rows=>table(names,rows.map(r=>[r.label,...workloads.map((k,i)=>{
  const fps=series(r,k).fps
  return fps<targets[r.label.split('-')[0]][i]?'**'+fps+'**':fps
})]))
const percentiles=metric=>table(names,runs.map(r=>[r.label,...workloads.map(k=>{
  const q=series(r,k)[metric]
  return [q.p50,q.p95,q.p99].join(' / ')
})]))
const latencies=table(['Added delay','Key to GM','Key to player','Send to player'],[0,80].map(d=>{
  const rows=latency.filter(r=>r.delay===d)
  assert.equal(rows.length,12)
  return [d,...['inputToDesk','inputToPlayer','publishToPlayer'].map(k=>{
    const a=rows.map(r=>r[k]).sort((a,b)=>a-b)
    return [a[0],(a[5]+a[6])/2,a.at(-1)].join(' / ')
  })]
}))
const report=[
'# Native battlefield measurements',
'Chromium '+runs[0].browser+' on '+runs[0].gpu+'. The desktop framebuffer was 1440 × 960 at DPR 1. The phone was a 390 × 844 Chromium emulation at DPR 2 on that same computer. No mobile processor, thermal behavior or physical touch latency was measured.',
'## Frame cadence',
'FPS is based on unique document timeline timestamps at which Pixi submitted a draw. Duplicate submissions in a single frame count once. This measures browser frame delivery to the renderer. It cannot certify presentation by the monitor. Bold values fall below the requested numeric targets. Follow combines zoom and centering, so it uses the zoom threshold.',
times(runs),
'### Frame intervals in milliseconds',
'Each cell lists p50 / p95 / p99. Maximum intervals and individual zoom and combat gaps over 75 ms are retained in [the trace summary](performance.json).',
percentiles('frameMs'),
'### CPU time in drawing callbacks in milliseconds',
'Each cell lists p50 / p95 / p99. Instrumentation wraps animation-frame and resize callbacks which changed the draw counter. It excludes React state, projection, asset preparation outside these callbacks, driver execution and waiting for the browser to present. The frame intervals above include those delays when they interrupt draws.',
percentiles('cpuMs'),
'### Earlier camera pass',
'The [earlier run](before-camera.json) used the same seven-second zoom. It precedes the retained single-device-pixel grid, scroll translation and public caption observer changes. The [first run](first-run.json) used only 2.35 seconds of zoom and retained trace arrays during heap sampling. Its heap figures include test bookkeeping.',
times(before),
'## Load, lighting and storage',
'Timings are milliseconds. Load starts at player navigation with a fresh browser context. Mount begins at the first instrumented callback with the canvas present. Both end at the first ready draw. Decode measures awaited image.decode calls which can overlap. Ambient covers six published transitions, including public scene processing. Motion onset starts at the synthetic sender. The last column counts extra draws across the initial and final idle windows.',
table(['View','Load','Mount','Image decode p95','Ambient p50 / p95','Motion onset p50 / max','Idle draws'],runs.map(r=>[r.label,r.startupMs,r.mountToDrawMs,r.imageDecodeMs.p95,r.ambientMs.p50+' / '+r.ambientMs.p95,r.localTravelMs.p50+' / '+r.localTravelMs.max,r.idle.join(' / ')])),
'Uploads count WebGL texImage2D and texSubImage2D calls, including allocation. GPU figures estimate uncompressed registered RGBA sources and the shared combat atlas. They exclude driver storage, framebuffer surfaces, temporary projectiles and CPU image copies. One color buffer alone costs width × height × 4 bytes. Heap is Chromium used JS heap after forced garbage collection. Growth covers the whole page, including test code. The first burst loads and retains combat resources. Warm growth is the additional change over the next 24 attacks. This run cannot establish a long-term leak rate.',
table(['View','Startup uploads','Camera uploads','Light / move uploads','Combat / repeat uploads','Texture peak MiB','Heap start MiB','Growth MiB','Warm growth MiB'],runs.map(r=>[r.label,r.uploads,r.phases.pan.uploads+r.phases.zoom.uploads+r.phases.follow.uploads,r.phases.lighting.uploads+' / '+r.phases.movement.uploads,r.phases.combat.uploads+' / '+r.sustained.uploads,mib(r.texturePeak),mib(r.heap.before),mib(r.heap.growth),mib(r.heap.warmGrowth)])),
'## Separate window latency',
'Two real local windows with the seven visible actors of tavern 32. Each row gives minimum / median / maximum in milliseconds over 12 keyboard moves split across two torch bearers. Capture starts at keydown or publication and ends after the first native movement draw. The second row inserts a fixed one-way delay before BroadcastChannel delivery. It is synthetic and provides no WAN or remote-device measurement. Local timing variability and warm-up affect both series. [Raw observations](latency.json).',
latencies,
'## Reproduction',
'Use Node 24 and run npm run build:pixi. Serve apps/web/dist with Vite preview on 127.0.0.1 port 5232. Run the scripts from the repository root in order.',
'~~~sh\nnode --import tsx scripts/battlefield/performance.ts\nnode --import tsx scripts/battlefield/latency.ts\nnode scripts/battlefield/report.mjs\n~~~',
'The isolated test generates the seed 32 tavern through the domain, reserves two legal destinations, repeats a shared bandit appearance for stress, projects visibility, validates the message, then passes only public data to a player window. No GM rendering or encounter generation runs during sampling. The camera test scrolls the viewport and changes the grid scale directly. Follow uses the regular channel patch subscriber. Two simultaneous light bearers traverse reversible one-cell segments in opposite playback passes. The scripted effects address every actor except the caster, with eight initial attacks then 24 more at 440 ms spacing. Idle windows last 1.5 and 1.2 seconds plus a 100 ms settling sample. No screen recording runs during timing. This is a fixed workload on one machine. Real encounters can involve many more distinct textures.'
]
await writeFile(dir+'performance.md',report.join('\n\n')+'\n')
