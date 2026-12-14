import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const document = 'liga-ruinosa/index.html'

export function leagueOffline(): Plugin {
  return {
    name: 'vagabond-league-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const entry = Object.values(bundle).find((file) => file.type === 'chunk' && file.facadeModuleId?.endsWith(`/${document}`))
        if (!entry || !bundle[document]) this.error('The League HTML or JavaScript entry is missing.')
        const assets = new Set([document, 'icons/vagabond-codex.svg'])
        const visit = (name: string) => {
          if (assets.has(name)) return
          assets.add(name)
          const file = bundle[name]
          if (file?.type !== 'chunk') return
          for (const imported of [...file.imports, ...file.dynamicImports]) visit(imported)
          for (const css of file.viteMetadata?.importedCss ?? []) visit(css)
          for (const asset of file.viteMetadata?.importedAssets ?? []) visit(asset)
        }
        visit(entry.fileName)
        const list = [...assets].sort()
        const revision = createHash('sha256').update(list.map((name) => {
          const entry = bundle[name]
          return entry?.type === 'asset' ? entry.source.toString() : entry?.fileName ?? name
        }).join('\n')).digest('hex').slice(0, 16)
        const worker = readFileSync(new URL('./src/ruinous-league/offline-worker.js', import.meta.url), 'utf8')
        this.emitFile({ type: 'asset', fileName: 'liga-ruinosa/sw.js',
          source: `const offlineRevision = ${JSON.stringify(revision)};\nconst offlineFiles = ${JSON.stringify(list)};\n${worker}` })
      },
    },
  }
}
