import type { QuickDiceFace } from '@vagabond/domain/quick-roll'

// Silhouettes echo the physical die; the die name sits inside so no separate label is needed.
const outlines: Record<QuickDiceFace, string> = {
  // A d3 is a rounded three-sided prism, distinct from the sharp d4.
  3: 'M20 5 Q21.5 5 22.4 6.6 L35.6 31 Q36.6 34 33.4 34 H6.6 Q3.4 34 4.4 31 L17.6 6.6 Q18.5 5 20 5 Z',
  4: 'M20 2 L38 36 L2 36 Z',
  6: 'M5 5 H35 V35 H5 Z',
  8: 'M20 1 L39 20 L20 39 L1 20 Z',
  10: 'M20 1 L38 15 L20 39 L2 15 Z',
  12: 'M20 1 L38 14 L31.5 37 H8.5 L2 14 Z',
  20: 'M20 1 L37 10.5 V29.5 L20 39 L3 29.5 V10.5 Z',
  66: 'M2 7 H38 V33 H2 Z',
}
const labelY: Record<QuickDiceFace, number> = { 3: 29, 4: 29, 6: 24, 8: 24, 10: 21.5, 12: 25, 20: 24, 66: 24 }

export function DieShape({ sides }: { sides: QuickDiceFace }) {
  return <svg className="quick-dice-shape" viewBox="0 0 40 40" aria-hidden="true" focusable="false" data-sides={sides}>
    <path d={outlines[sides]} />
    <text x="20" y={labelY[sides]} textAnchor="middle">d{sides}</text>
  </svg>
}
