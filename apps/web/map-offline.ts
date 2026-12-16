import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import type { OutputBundle } from 'rollup'

// Both offline applications render the same public plates, some chosen
// dynamically by pose or material and therefore absent from Vite's graph.
export function mapAssets(assets: Set<string>, bundle: OutputBundle) {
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

  return { list, revision }
}
