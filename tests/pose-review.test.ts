import { expect, test } from 'vitest'
import { paintPose, studyHeight, studyTop, studyWidth, views, type Compact, type Study } from '../apps/web/src/art/body-poses'

const plates = Object.values(
  import.meta.glob('../apps/web/src/art/atlas/pose-*.json', { import: 'default', eager: true })
) as Study[]
const noCompact = {} as Compact

function render(study: Study, view: (typeof views)[number], east: boolean) {
  const ink = Array<string>(studyWidth * studyHeight).fill('')
  const context = {
    canvas: { width: studyWidth, height: studyHeight },
    fillStyle: '',
    clearRect() { ink.fill('') },
    fillRect(x: number, y: number) { ink[y * studyWidth + x] = this.fillStyle },
  } as unknown as CanvasRenderingContext2D
  const bounds = paintPose(context, study, noCompact, 'a', view, east)
  return { ink, bounds }
}

for (const study of plates) {
  const name = study.look.ancestry
  test(`${name}: authored pose plates have valid dimensions and remain inside the padded canvas`, () => {
    for (const frame of Object.values(study.poses)) {
      expect(frame.rows.length).toBeGreaterThan(0)
      expect(frame.rows.every(row => row.length === frame.rows[0].length)).toBe(true)
      expect(frame.x + frame.rows[0].length).toBeGreaterThan(0)
      expect(frame.y + frame.rows.length).toBeGreaterThan(0)
      expect(frame.x).toBeLessThan(studyWidth)
      expect(frame.y).toBeLessThan(studyHeight - studyTop)
      expect(frame.x + frame.rows[0].length).toBeLessThan(studyWidth)
      expect(frame.y + frame.rows.length).toBeLessThan(studyHeight - studyTop)
    }
  })

  test(`${name}: current pose views paint on both facings as exact horizontal mirrors`, () => {
    for (const view of views.filter(item => item !== 'axe')) {
      const west = render(study, view, false)
      const east = render(study, view, true)
      expect(west.ink.some(Boolean), view).toBe(true)
      expect(west.bounds.left).toBeGreaterThan(0)
      expect(west.bounds.top).toBeGreaterThan(0)
      expect(west.bounds.right).toBeLessThan(studyWidth)
      expect(west.bounds.bottom).toBeLessThan(studyHeight)
      for (let row = 0; row < studyHeight; row++) for (let column = 0; column < studyWidth; column++) {
        expect(east.ink[row * studyWidth + column], `${view} ${column},${row}`)
          .toBe(west.ink[row * studyWidth + studyWidth - 1 - column])
      }
    }
  })
}
