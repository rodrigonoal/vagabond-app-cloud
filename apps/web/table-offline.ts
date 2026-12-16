import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import type { Plugin } from 'vite'

const document = 'mesa-local/index.html'

export function tableOffline(): Plugin {
  return {
    name: 'vagabond-table-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const entry = Object.values(bundle).find(
          (file) => file.type === 'chunk' && file.facadeModuleId?.endsWith(`/${document}`),
        )
        if (!entry || !bundle[document]) this.error('The Local table HTML or JavaScript entry is missing.')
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
        const publicRoot = new URL('./public/', import.meta.url)
        for (const dir of ['miniatures', 'environment']) {
          const base = new URL(dir + '/', publicRoot)
          for (const name of readdirSync(base, { recursive: true, encoding: 'utf8' })) {
            if (/\.(png|webp|svg|json|avif)$/i.test(name)) assets.add(dir + '/' + name.replaceAll('\\', '/'))
          }
        }
        const list = [...assets].sort()
        const revision = createHash('sha256')
          .update(
            list
              .map((name) => {
                const entry = bundle[name]
                return entry?.type === 'asset'
                  ? entry.source.toString()
                  : (entry?.fileName ??
                      createHash('sha256')
                        .update(readFileSync(new URL(name, publicRoot)))
                        .digest('hex'))
              })
              .join('\n'),
          )
          .digest('hex')
          .slice(0, 16)
        const worker = readFileSync(new URL('./src/table-worker.js', import.meta.url), 'utf8')
        this.emitFile({
          type: 'asset',
          fileName: 'mesa-local/sw.js',
          source: `const offlineRevision = ${JSON.stringify(revision)};\nconst offlineFiles = ${JSON.stringify(list)};\n${worker}`,
        })
      },
    },
  }
}
