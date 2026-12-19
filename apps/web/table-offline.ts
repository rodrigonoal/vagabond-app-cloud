import { readFileSync } from 'node:fs'
import { mapAssets } from './map-offline'
import type { Plugin } from 'vite'

export function offlineApp(scope: 'mesa-local' | 'liga-ruinosa'): Plugin {
  const document = scope + '/index.html'
  return {
    name: 'vagabond-offline-' + scope,
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        // Vite can merge the offline and online HTML entry chunks. Follow
        // the emitted module and stylesheet URLs even when the facade is gone.
        const html = bundle[document]
        if (html?.type !== 'asset') this.error('Missing offline document ' + document)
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
        const entries = [...String(html.source).matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g)]
        if (!entries.some(([, name]) => bundle[name]?.type === 'chunk')) this.error('Missing offline module for ' + document)
        for (const [, name] of entries) visit(name)
        // Vite emits Worker URLs outside the entry's JS import graph.
        for (const name of Object.keys(bundle)) {
          if (/^assets\/gm-map-preview\.worker-.*\.js$/.test(name)) assets.add(name)
            if (/^assets\/light-film\.worker-.*\.js$/.test(name) ||
              scope==='mesa-local' && /^assets\/gm-generation\.worker-.*\.js$/.test(name)) {
            const file = bundle[name]
            const fileName = scope + '/' + name
            this.emitFile({ type: 'asset', fileName, source: file.type === 'asset' ? file.source : file.code })
            assets.add(fileName)
          }
        }
        const { list, revision } = mapAssets(assets, bundle)
        const worker = readFileSync(new URL('./src/table-worker.js', import.meta.url), 'utf8')
        this.emitFile({
          type: 'asset',
          fileName: scope + '/sw.js',
          source: `const offlineRevision = ${JSON.stringify(revision)};\nconst offlineFiles = ${JSON.stringify(list)};\n${worker}`,
        })
      },
    },
  }
}
