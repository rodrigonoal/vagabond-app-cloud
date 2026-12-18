
import { fileURLToPath } from 'node:url'
import { normalizePath, type Plugin } from 'vite'

const bridge = normalizePath(fileURLToPath(new URL('./bridge.ts', import.meta.url)))

function replace(source: string, anchor: string, replacement: string) {
  const head = source.indexOf(anchor)
  if (head < 0 || source.indexOf(anchor, head + anchor.length) >= 0)
    throw Error('Live battlefield integration anchor changed: ' + anchor)
  return source.slice(0, head) + replacement + source.slice(head + anchor.length)
}

export function integrateLiveRenderer(): Plugin {
  return {
    name: 'vagabond-live-battlefield-pilot',
    enforce: 'pre',
    resolveId(id) { return id === 'virtual:live-battlefield' ? bridge : undefined },
    transform(source, id) {
      // Hooks apply only to this experimental build. The host app imports
      // nothing from the experiment and its deployed build never sees them.
      const file = normalizePath(id).split('?')[0]
      const name = file.split('/').at(-1)
      if (!file.includes('/apps/web/src/')) return
      source = source.replace(/\r\n/g, '\n')
      if (name === 'GmMap.tsx') {
        const camera = replace(source, '    if (previewOnly) return\n    const wheel',
            '    if (previewOnly) return\n    if (optimize() && diorama && !hex && grid.current) return attachCameraPreview(target, grid.current, zoom, zoomTo)\n    const wheel')
        return "import { attachCameraPreview, optimize } from 'virtual:live-battlefield'\n" +
          replace(camera, '  }, [zoom, previewOnly])', '  }, [zoom, previewOnly, diorama, hex])')
      }
      if (name === 'GmSceneArt.tsx') {
        const cache = replace(source, "import { useMemo } from 'react'", "import { useMemo, useRef } from 'react'")
        const instance = replace(cache, '  return useMemo(() => {',
          '  const geometry = useRef<ReturnType<typeof cacheMasonry> | undefined>(undefined)\n  geometry.current ??= cacheMasonry()\n  return useMemo(() => {')
        return "import { cacheMasonry } from 'virtual:live-battlefield'\n" +
          replace(instance, 'masonryLayout(hex ? [] : tokens, moving, stoneWalls, !!surface)',
            'geometry.current!(masonryLayout, hex ? [] : tokens, moving, stoneWalls, !!surface)')
      }
      if (name === 'Sprite.tsx') {
        return "import { commitActor } from 'virtual:live-battlefield'\n" +
          replace(source, "    if (ctx.canvas.closest('.gm-marker')) fitCharacter(ctx.canvas, bounds)",
            "    if (ctx.canvas.closest('.gm-marker')) {\n      fitCharacter(ctx.canvas, bounds)\n      commitActor(ctx.canvas)\n      for (const mask of masks.current.values()) commitActor(mask, 'emission')\n    }")
      }
      if (name === 'CreatureSprite.tsx') {
        const material = replace(source, '      cleanup = finishCreature(ctx, id)',
          '      delete ctx.canvas.dataset.liveGel\n      cleanup = finishCreature(ctx, id)')
        const indexed = replace(material, '      else if (map) fitMiniature(canvas, bounds, east, fit)',
          '      else if (map) fitMiniature(canvas, bounds, east, fit)\n      if (map) commitActor(canvas)')
        const plate = '      if (map) fitMiniature(canvas, { left: 2, top: 2, right: width - 2, bottom: height - 2 }, mirror, fit)'
        return "import { commitActor } from 'virtual:live-battlefield'\n" +
          replace(indexed, plate, plate + '\n      if (map) commitActor(canvas)')
      }
      if (name === 'creature-materials.ts') {
        return "import { commitGel } from 'virtual:live-battlefield'\n" +
          replace(source, '  finishInk(frame, id, material.kind)',
            "  if (material.kind === 'gel' && commitGel(c, id, frame, () => {\n    finishInk(frame, id, material.kind)\n    ctx.putImageData(frame, 0, 0)\n  })) return\n  finishInk(frame, id, material.kind)")
      }
      if (name === 'gm-vfx.ts') {
        return "import { drawCels, warmPixi } from 'virtual:live-battlefield'\n" +
          replace(replace(source, "  const ctx = canvas.getContext('2d')!\n  ctx.imageSmoothingEnabled = false",
            "  const ctx = canvas.getContext('2d')!\n  warmPixi()\n  ctx.imageSmoothingEnabled = false"),
          '        ctx.clearRect(0, 0, canvas.width, canvas.height)\n        paint(elapsed / duration, stamp)',
          '        const progress = elapsed / duration\n        if (!drawCels(canvas, inkAtlas(), draw => paint(progress, draw))) {\n          ctx.clearRect(0, 0, canvas.width, canvas.height)\n          paint(progress, stamp)\n        }')
      }
      return undefined
    },
  }
}
