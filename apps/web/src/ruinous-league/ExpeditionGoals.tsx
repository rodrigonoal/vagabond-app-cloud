import { useState } from 'react'
import Button from '@mui/material/Button'
import { Coins } from 'lucide-react'
import { money } from '@vagabond/domain/choices'
import { PlayDialog } from '../sheet/PlayDialog'
import { useLanguage, useT } from '../sheet/language'
import { treasureGoal, xpAccomplishments, type Expedition } from './expedition-xp'

export function useAccomplishments() {
  const t = useT()
  return {
    quest: t('Concluiu a missão', 'Completed a quest'),
    failed: t('Resolveu um teste que falhou', 'Let a failed check resolve'),
    boss: t('Derrotou um chefe', 'Defeated a boss'),
    hindered: t('Passou num teste com Desvantagem', 'Passed a Hindered check'),
    discovery: t('Fez uma descoberta', 'Made a discovery'),
    treasure: t('Recolheu pelo menos 50 ouros em tesouro', 'Looted treasure worth at least 50 gold'),
  }
}

export function ExpeditionTreasure({ expedition }: { expedition: Expedition }) {
  const english = useLanguage() === 'en'
  const earned = expedition.marks.includes('treasure')
  const known = expedition.collectedValue ?? expedition.treasureValue ?? 0
  return <>{earned && expedition.collectedValue === undefined && '≥ '}{known || earned ? money(known, english) : '0'}
    {!earned && ' / ' + money(treasureGoal, english)}</>
}

export function ExpeditionGoals({ expedition, road }: { expedition: Expedition; road?: boolean }) {
  const [open, setOpen] = useState(false)
  const t = useT()
  const labels = useAccomplishments()
  const title = t('Metas de XP', 'XP goals')
  const count = expedition.marks.length
  return <>
    <Button className="league-xp" aria-haspopup="dialog" aria-label={title} onClick={() => setOpen(true)}>
      {road ? title : <><Coins size={16} aria-hidden="true" /><ExpeditionTreasure expedition={expedition} /> · +{count} XP</>}
    </Button>
    {open && <PlayDialog open title={title} onClose={() => setOpen(false)}>
      <strong>{t(`Em Llerirell · +${count} XP por herói`, `In Llerirell · +${count} XP per Hero`)}</strong>
      <p>{t('Tesouro coletado', 'Treasure collected')} · <ExpeditionTreasure expedition={expedition} /></p>
      <ul className="league-goal-list">{xpAccomplishments.map(mark => {
        const earned = expedition.marks.includes(mark)
        return <li key={mark} data-earned={earned}>{labels[mark]} <b>{earned ? '+1 XP' : '0 XP'}</b></li>
      })}</ul>
      <p>{t('Cada meta vale uma vez por expedição. Só o resultado final de um teste conta após rerrolagens.',
        'Each goal counts once per expedition. After rerolls, only the final check counts.')}</p>
    </PlayDialog>}
  </>
}
