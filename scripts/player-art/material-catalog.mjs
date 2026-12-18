import { build } from 'esbuild'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { resolve } from 'node:path'
import { writeFileSync, mkdirSync } from 'node:fs'
const root = 'docs/sprite-studies/production/combat/vfx/integration'
mkdirSync(root, { recursive: true })
const host = await preview({ root: resolve('apps/web'), preview: { host: '127.0.0.1', port: 0 } })
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: 'tsx',
    contents: `
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {gmReferenceProfileById} from './packages/rulebook/src/gm-reference-profiles'
import {creatureFinish} from './apps/web/src/art/creature-materials'
import CreatureSprite from './apps/web/src/art/CreatureSprite'
import fits from './apps/web/src/art/creature-fit.json'
import extra from './apps/web/src/art/titio-fit.json'
const profiles=[...gmReferenceProfileById.keys()]
const entries=[...new Set([...profiles,...Object.keys(fits),...Object.keys(extra)])].sort()
const root=createRoot(document.body.appendChild(document.createElement('main')))
flushSync(()=>root.render(<>{entries.map(k=><div key={k}><CreatureSprite east={false} id={k.split('/')[0]} variant={+k.split('/')[1]||0}/>{k}</div>)}</>))
window.inventory={entries,profiles,materials:entries.map(id=>creatureFinish(id.split('/')[0]))}
`,
  },
  define: { 'import.meta.env.DEV': 'false', 'process.env.NODE_ENV': '"production"' },
  loader: { '.txt': 'text', '.png': 'dataurl', '.css': 'empty' },
  platform: 'browser',
  jsx: 'automatic',
  write: false,
  bundle: true,
})
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } })
  page.on('pageerror', (e) => console.log(e))
  await page.goto(host.resolvedUrls.local[0] + 'mesa-local/')
  await page.evaluate(() => document.body.replaceChildren())
  await page.addStyleTag({
    content:
      'body{margin:0}main{z-index:9999;position:absolute;inset:0 auto auto 0;background:#79727c;display:grid;grid-template-columns:repeat(10,128px)}main div{color:white;font:10px/12px system-ui;text-align:center;align-content:center;height:125px}main canvas{display:block;position:static!important;height:91px!important;object-fit:contain;max-width:118px;margin:auto;image-rendering:pixelated}',
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page.waitForFunction(
    () =>
      window.inventory &&
      ![...document.querySelectorAll('main canvas')].some((c) => !c.dataset.art || c.dataset.art === 'fallback'),
  )
  const { entries, profiles, plates, materials } = await page.evaluate(() => ({
    ...window.inventory,
    plates: Array.from(document.querySelectorAll('main canvas'), (c) => c.dataset.art),
  }))
  console.log(profiles.length, entries.length, plates.length)
  if (plates.length !== entries.length) throw Error('Missing miniature')
  writeFileSync(
    root + '/inventory.md',
    [
      '# Bestiary material review',
      '',
      'Each row identifies the unmodified illustration and the selected map treatment. Radius is visual spill in cells.',
      '',
      '| Profile or variant | Sheet | Artwork | Material | Radius |',
      '|---|---|---|---|---|',
      ...entries.map(
        (id, i) =>
          '| ' +
          id +
          ' | [' +
          (Math.floor(i / 80) + 1) +
          '](catalog-' +
          Math.floor(i / 80) +
          '.png) | ' +
          plates[i] +
          ' | ' +
          (materials[i]?.kind ?? 'ordinary') +
          ' | ' +
          (materials[i]?.radius ?? '') +
          ' |',
      ),
    ].join('\n') + '\n',
  )
  for (let i = 0; i < entries.length; i += 80) {
    await page.screenshot({
      clip: { x: 0, y: (i / 10) * 125, width: 1280, height: Math.min(8, Math.ceil((entries.length - i) / 10)) * 125 },
      path: root + '/catalog-' + i / 80 + '.png',
      fullPage: true,
    })
  }
} finally {
  await browser.close()
  await host.close()
}
