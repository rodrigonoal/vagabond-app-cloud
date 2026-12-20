import { execFileSync } from 'node:child_process'
import { calibrations } from './calibrations.mjs'

// Requires the development studio at STUDIO_URL (default localhost:5173).
const families=new Set(['human',...calibrations.map(row=>row.id.split('/')[0])])
const equipment=new Set(['human','orc','harpy','centaur','halfling','goblin','kobold','golem','lepus','grimalkin','ratman','draken','fiend','changeling','flame-kindled','air-kindled','frost-kindled','spark-kindled','acid-kindled','water-kindled'])
const write=process.argv.includes('--write')
const selected=process.argv.slice(2).filter(arg=>arg!=='--write')
function run(script,...args) {
  execFileSync(process.execPath,['scripts/marionette/'+script+'.mjs',...args,...(write?['--write']:[])],{stdio:'inherit'})
}
for (const family of selected.length?selected:families) {
  if (!families.has(family))throw Error('Unknown family '+family)
  run('compare',family)
  if (family==='human') {
    run('human-fit')
    run('contacts')
    run('vest-contacts')
  }
  run('family-fit',family)
  if (family==='draken' || family==='fiend' || family==='frost-kindled' || family==='spark-kindled' || family==='acid-kindled' || family==='water-kindled')run('horn-clearance',family)
  if (family==='acid-kindled' || family==='water-kindled')execFileSync(process.execPath,['--import','tsx','scripts/marionette/measure-liquid.mjs',family,...(write?['--write']:[])],{stdio:'inherit'})
  if (family==='spark-kindled')execFileSync(process.execPath,['--import','tsx','scripts/marionette/palm-clearance.mjs',...(write?['--write']:[])],{stdio:'inherit'})
  if (family==='ratman')run('ratman-ears')
  if (family==='golem')run('golem-plates')
  if (['kobold','grimalkin','ratman','flame-kindled','air-kindled'].includes(family))run('bow-clearance',family)
  if (family==='dwarf')run('dwarf-contacts')
  if (equipment.has(family))run('equipment',family)
}
