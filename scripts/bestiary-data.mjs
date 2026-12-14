import { build } from 'esbuild'
const bundle = await build({
  stdin: {
    contents: `
export * from '@vagabond/rulebook/gm-reference-profiles'
export * from '@vagabond/rulebook/gm-creatures'
export * from '@vagabond/domain/gm-size'
export * from '@vagabond/domain/gm-footprint'
export * from './apps/web/src/art/creature-catalog'
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  loader: { '.txt': 'text' },
  platform: 'node',
  format: 'esm',
  write: false,
})
export const {
  gmReferenceProfileById: profiles,
  gmEncounterCreatureById: encounters,
  creatureVariants,
  gmCreatureFootprint,
  gmProfileSize,
  gmPrintFootprint,
  figures,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].text + '\n//# sourceURL=bestiary-bundle.mjs').toString('base64')
)
