import { expect, test } from 'vitest'
import {
  bodyIllustration,
  families,
  paintPose,
  stanceFor,
  studyHeight,
  studyTop,
  studyWidth,
  type Equipment,
  type Family,
  type Study,
} from '../apps/web/src/art/body-poses'
import { miniature } from '../apps/web/src/art/miniature'
import { pixels } from '../apps/web/src/art/pixels'

const plates = Object.values(
  import.meta.glob('../apps/web/src/art/atlas/pose-*.json', { import: 'default', eager: true })
) as Study[]
const loadouts: Equipment[] = [
  {},
  { right: 'sword' },
  { right: 'sword', left: 'shield' },
  { right: 'sword', left: 'axe' },
  { right: 'axe', both: true },
  { right: 'bow', both: true },
  { right: 'staff' },
  { right: 'fist' },
  { right: 'torch' },
]

function canvas() {
  const ink = Array<string>(studyWidth * studyHeight).fill('')
  const ctx = {
    canvas: { width: studyWidth, height: studyHeight },
    fillStyle: '',
    clearRect() {
      ink.fill('')
    },
    fillRect(x: number, y: number) {
      ink[y * studyWidth + x] = this.fillStyle
    },
  }
  return { ink, ctx: ctx as unknown as CanvasRenderingContext2D }
}

for (const study of plates) {
  const name = study.look.ancestry
  test(name + ' retains the same footwear and head registration across authored silhouettes', () => {
    const { ink, ctx } = canvas()
    let feet: string[] | undefined
    const landmarks: number[][] = []
    const unique = new Set<string>()
    for (const family of families) {
      const frame = study.poses[family]
      expect(frame.rows.every((row) => row.length === frame.rows[0].length)).toBe(true)
      unique.add(frame.rows.join(''))
      const brush = {
        ...pixels(ctx, undefined, { top: studyTop }),
        pose: ({ face }: { face: { eyeX: number; eyeY: number; chin: number } }) =>
          landmarks.push([face.eyeX, face.eyeY, face.chin]),
      }
      miniature(brush, study.look, false, false, bodyIllustration(frame, {}, family, name))
      brush.finish()
      // Row 83 includes the lowered Dwarf gauntlet and the outline extends one pixel below it.
      const planted = ink.slice((studyTop + 85) * studyWidth)
      expect(planted.some(Boolean)).toBe(true)
      feet ??= planted
      expect(planted).toEqual(feet)
    }
    expect(unique.size).toBe(families.length)
    expect(landmarks).toHaveLength(families.length)
    expect(new Set(landmarks.map((point) => point.join(','))).size).toBe(1)
  })

  test(
    name + ' keeps grips on the painted hands, blade out of eyes and equipment inside the padded canvas',
    () => {
      function compare(gear: Equipment, family: Family) {
        const { ink, ctx } = canvas()
        const frame = study.poses[family]
        const visibleEyes = (withGear: boolean) => {
          const iris: string[] = []
          const sockets: number[][] = []
          const brush = {
            ...pixels(ctx, undefined, { top: studyTop }),
            grips: (points: number[][]) => sockets.push(...points),
            eye: (x: number, y: number) => iris.push(x + ',' + y),
          }
          miniature(brush, study.look, false, false, bodyIllustration(frame, withGear ? gear : {}, family, name))
          const bounds = brush.finish()
          expect(
            Math.min(bounds.top, bounds.left, studyWidth - bounds.right, studyHeight - bounds.bottom)
          ).toBeGreaterThan(0)
          for (const [x, y] of sockets) {
            expect([frame.near, frame.far]).toContainEqual([x, y])
            expect(frame.rows[y - frame.y]?.[x - frame.x]).toMatch(/[^.]/)
          }
          return iris
        }
        const original = visibleEyes(false)
        expect(visibleEyes(true), JSON.stringify(gear)).toEqual(original)
        const { ink: mirror, ctx: east } = canvas()
        paintPose(east, study, gear, family, true)
        expect(ink.every((pixel, i) => pixel === mirror[i + studyWidth - 1 - 2 * (i % studyWidth)])).toBe(true)
      }
      for (const gear of loadouts) compare(gear, stanceFor(gear))
      compare({ right: 'sword' }, 'strike')
      compare({ right: 'fist' }, 'strike')
      compare({}, 'cast')
    }
  )
}
