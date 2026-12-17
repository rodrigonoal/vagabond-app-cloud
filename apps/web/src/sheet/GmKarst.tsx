import { gmScenery } from '@vagabond/domain/gm-scenery'

// Walk the exposed edges of the union, even if an editor has split a wall
// into multiple rectangles. A narrow return borrows depth from the mass
// behind it. The near side uses just the lip, leaving every pawn visible.
export function GmKarst({
  rock,
  w,
  h,
  pitch,
  extended,
}: {
  rock: ReadonlySet<string>
  w: number
  h: number
  pitch: number
  extended?: boolean
}) {
  const inside = (x: number, y: number) => rock.has(x + ',' + y)
  const faces = []
  for (let y = 0; y < h; y++) {
    for (const front of [false, true]) {
      const dy = front ? -1 : 1
      if (y + dy < 0 || y + dy >= h) continue
      const exposed = (x: number) => inside(x, y) && !inside(x, y + dy)
      for (let x = 0; x < w;) {
        if (!exposed(x)) {
          x++
          continue
        }
        const start = x
        while (exposed(x)) x++
        const left = extended && start === 0 ? -4 : start
        const right = extended && x === w ? w + 4 : x
        const count = Math.max(1, Math.round((right - left) / 2.45))
        const span = (right - left) / count
        for (let i = 0; i < count; i++) {
          const centre = left + span * (i + 0.5)
          const phase = Math.abs(Math.round(centre * 13 + y * 3 + w + h * 17))
          const name = front ? 'rockLip' : phase % 7 === 1 ? 'lode' : phase % 3 === 0 ? 'overhang' : 'basalt'
          const art = gmScenery[name]
          const width = Math.max(1.52, span + 0.41)
          const height = (art.height * Math.min(1, width / 2.1) * (0.93 + 0.04 * (phase % 4))) / pitch
          const low = front ? y + height * 0.81 : y + 1.06 + 0.05 * (phase % 3)
          faces.push(
            <image
              key={name + ',' + centre + ',' + y}
              href={'/environment/' + name + '.png'}
              width={width}
              height={height}
              x={-width / 2}
              y={-height}
              transform={'translate(' + centre + ' ' + low + ') scale(' + (phase % 2 ? 1 : -1) + ' 1)'}
              preserveAspectRatio="none"
            />,
          )
        }
      }
    }
  }
  return <g data-karst="">{faces}</g>
}
