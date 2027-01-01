import { useEffect, useRef } from 'react'
import { ProgressClockFace } from '../sheet/ProgressClockFace'
import { useT } from '../sheet/language'
import { encounterDangerDice, explorationClockCount, explorationClockLimit, explorationClockSegments } from './exploration-clock'

export function LeagueExplorationClocks({ progress = 0, stabilized = false }: { progress?: number; stabilized?: boolean }) {
  const t = useT()
  const previous = useRef(progress)
  useEffect(() => {
    previous.current = progress
  }, [progress])
  const remaining = explorationClockLimit - progress
  const label = t('Relógios de progresso', 'Progress clocks')
  if (stabilized) return <p className="league-stabilized" role="status">{t(
    `Ruínas estabilizadas · Encontros ${encounterDangerDice(progress)}d6`,
    `Ruins stabilized · Encounters ${encounterDangerDice(progress)}d6`,
  )}</p>
  return <section className="league-exploration-clocks" aria-label={label} data-urgent={remaining === 1}>
    <strong>{progress}/{explorationClockLimit}</strong>
    <div className="league-exploration-clock-faces">
      {Array.from({ length: explorationClockCount }, (_, index) => {
        const filled = Math.max(0, Math.min(explorationClockSegments, progress - index * explorationClockSegments))
        return <span key={index} data-filled={filled === explorationClockSegments && previous.current < (index + 1) * explorationClockSegments} role="img" aria-label={t(`Relógio ${index + 1} · ${filled}/${explorationClockSegments}`,
          `Clock ${index + 1} · ${filled}/${explorationClockSegments}`)}>
          <ProgressClockFace filled={filled} segments={explorationClockSegments} />
        </span>
      })}
    </div>
    <p className="quiet" role="status">{remaining > 0
      ? t(`${remaining} até o desabamento · Encontros ${encounterDangerDice(progress)}d6`,
        `${remaining} until collapse · Encounters ${encounterDangerDice(progress)}d6`)
      : t('A masmorra desabou.', 'The dungeon collapsed.')}</p>
  </section>
}
