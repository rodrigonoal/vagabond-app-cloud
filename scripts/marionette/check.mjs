import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

function run(script,...args) {
  execFileSync(process.execPath,[script,...args],{stdio:'inherit'})
}

run('--import','tsx','scripts/marionette/catalog.mjs')
run('scripts/marionette/archive.mjs')
run('--import','tsx','scripts/marionette/templates.mjs')
run('--import','tsx','scripts/marionette/reimport.mjs')
run('scripts/marionette/studies.mjs')
run('--import','tsx','scripts/marionette/verify-motion.mjs')
run('node_modules/vitest/vitest.mjs','run','tests/marionette.test.ts','tests/marionette-body.test.ts','--maxWorkers=1')
run('node_modules/@playwright/test/cli.js','test','tests/e2e/marionette-posing.spec.ts','tests/e2e/marionette-projection.spec.ts','tests/e2e/marionette-portrait.spec.ts','tests/e2e/marionette.spec.ts',
  '--grep','posing room|Human workshop|Human previews|Review opens','--workers=1','--timeout=120000',
  '--output=test-results/posing')
if (!process.env.npm_execpath) throw Error('Run using npm run measure:marionette')
run(process.env.npm_execpath,'run','test:integration')
run(process.env.npm_execpath,'run','build')
const files = readdirSync('apps/web/dist',{recursive:true})
for (const name of files) {
  if (/marionette\.html|marionette\/evidence|marionette\/originals/.test(name.replaceAll('\\','/'))) throw Error(name)
  if (name.endsWith('.js') && /marionette\/posing\/1|3D mannequin stage|Vest preview unavailable|Missing human vest study|battlefieldPortrait|marionette-study|marionetteProjection|Marionette study |Missing study |__PIXI|PixiJS/.test(readFileSync('apps/web/dist/'+name,'utf8'))) {
    throw Error('Unexpected development or Pixi code in ' + name)
  }
}
console.log('Pose study checks passed. Finished skins, FX and visual acceptance are separate.')
