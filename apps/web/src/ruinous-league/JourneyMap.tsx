import type { ReactNode } from 'react'
import { Castle, DoorOpen, Flag, Trees } from 'lucide-react'
import { formatTravelDistance } from '@vagabond/domain/distance'
import { useLanguage, useT } from '../sheet/language'
import { ruinsDistance } from './party-save'

// Schematic travel progress. The two endpoints are the only destinations.
const path = 'M60 113 C110 3 205 100 264 86 S339 98 390 49'
const contour = 'M-60 112 Q4 103 38 61 T131 29 C177 42 152 77 219 84 S279 62 335 92 S437 81 490 28'
const trees = [[21, 21], [24, 25], [28, 19], [33, 75], [37, 68], [40, 74], [60, 25], [64, 21], [72, 76], [76, 80], [79, 74]]

export function JourneyMap({ here, destination, children }: { here: number; destination?: number; children?: ReactNode }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const distance = (miles: number) => formatTravelDistance(miles, english)
  const moving = destination !== undefined && destination !== here
  const label = t('Distância desde Llerirell', 'Distance from Llerirell')
  const progress = distance(here) + ' / ' + distance(ruinsDistance)
  return <figure className="league-journey">
    <div className="league-route" aria-hidden="true">
      <svg viewBox="0 0 450 170" preserveAspectRatio="none" fill="none">
        {Array.from({ length: 28 }, (_, i) =>
          <path key={i} d={contour} transform={`translate(${i * 2 - 25} ${i * 9 - 120})`} stroke="#25434c" strokeWidth=".8" />)}
        <path d="M216 -8 C89 70 336 71 237 180" stroke="#255369" strokeWidth="8" />
        <path d="M216 -8 C89 70 336 71 237 180" stroke="#498097" strokeWidth="1.5" />
        <path d={path} stroke="#0a1c24" strokeWidth="9" />
        <path d={path} stroke="#f3c574" strokeWidth="2.6" strokeDasharray="5 5" />
      </svg>
      {trees.map(([left, top], i) => <Trees key={i} size={i % 3 === 1 ? 20 : 15}
        style={{ left: left + '%', top: top + '%' }} />)}
      <span className="league-waypoint" data-town="" data-here={here === 0}>
        <Castle size={20} /><b>Llerirell</b>
      </span>
      <span className="league-waypoint" data-here={here === ruinsDistance}>
        <DoorOpen size={20} /><b>{t('Ruínas', 'Ruins')}</b>
      </span>
      {here > 0 && here < ruinsDistance && <svg viewBox="0 0 450 170" preserveAspectRatio="none" fill="none">
        <path d={path} stroke="#81dfcc" strokeWidth="14" strokeLinecap="round" pathLength={ruinsDistance}
          strokeDasharray={`0 ${ruinsDistance + 1}`} strokeDashoffset={-here} />
      </svg>}
    </div>
    <figcaption>
      {children ?? <div role="progressbar" aria-label={label} aria-valuemax={ruinsDistance} aria-valuenow={here} aria-valuetext={progress}>
        <Flag size={15} aria-hidden="true" />{label} · {progress}
      </div>}
      {!children && moving && <strong>{t('Após os testes', 'After checks')} · {destination > here
        ? t('Rumo às ruínas', 'Toward the ruins') : t('Rumo a Llerirell', 'Toward Llerirell')} · {distance(Math.abs(destination - here))}</strong>}
    </figcaption>
  </figure>
}
