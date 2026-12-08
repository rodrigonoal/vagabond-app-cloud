import type { CSSProperties } from 'react'
import './progress-clock.css'

export function ProgressClockFace({ filled, segments }: { filled: number; segments: number }) {
  return <span className="gm-clock-face" aria-hidden="true" style={{
    '--gm-progress': (100 * filled / segments) + '%', '--gm-slice': (360 / segments) + 'deg',
  } as CSSProperties} />
}
