import { useState } from 'react'
import Button from '@mui/material/Button'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import type { PartyHero, PartySave } from './party-save'
import { settleStrandedParty, strandedOutcome } from './stranded'

const name = (hero: PartyHero) => hero.choices.name || '#' + hero.id

export function LeagueStranded({ party, save }: { party: PartySave; save: (party: PartySave) => boolean }) {
  const t = useT()
  const [confirm, setConfirm] = useState(false)
  const outcome = strandedOutcome(party)
  if (!outcome) return null
  const collapse = outcome === 'collapse'
  const statues = party.heroes.filter(hero => !hero.fallen && hero.stoneCurse)
  const returning = party.heroes.filter(hero => hero.dungeonDeathDawn !== undefined || collapse)
  const lost = party.heroes.filter(hero => hero.dungeonDeathDawn === undefined && !collapse)
  const title = collapse ? t('Aguardar o desabamento', 'Wait for collapse')
    : returning.length ? t('Voltar ao santuário', 'Return to the shrine') : t('Formar outro grupo', 'Form another party')
  const description = collapse ? t('O relógio chegará a 36/36. O desabamento mata quem ainda está nas ruínas. A maldição permanece após a ressurreição.',
    'The clock will reach 36/36. Collapse kills anyone still in the ruins. Resurrection leaves the curse in place.')
    : t('A expedição termina sem XP. As ruínas e o dia atual ficam salvos.',
      'This expedition ends without XP. The ruins and the current day are preserved.')
  return <section className="league-combat-controls league-decision league-stranded">
    <h3>{statues.length ? t('Sem sobreviventes capazes de agir', 'No survivor can act')
      : t('Fim da expedição', 'Expedition over')}</h3>
    {!!statues.length && <p>{t('Petrificação', 'Petrification')} · {statues.map(name).join(', ')}</p>}
    {party.heroes.some(hero => hero.fallen && hero.dungeonDeathDawn === undefined) &&
      <p>{t('Quem morre na estrada não ressuscita no santuário.', 'Heroes who die on the road do not return at the shrine.')}</p>}
    {!!returning.length && <p>{t('Ressurreição em Llerirell', 'Resurrection in Llerirell')} · {returning.map(name).join(', ')}</p>}
    <p>{description}</p>
    <Button variant="contained" aria-haspopup="dialog" onClick={() => setConfirm(true)}>{title}</Button>
    {confirm && <PlayDialog critical open title={title} onClose={() => setConfirm(false)} footer={<>
      <Button onClick={() => setConfirm(false)}>{t('Cancelar', 'Cancel')}</Button>
      <Button color="error" variant="contained" onClick={() => {
        const next = settleStrandedParty(party)
        if (next && save(next)) setConfirm(false)
      }}>{collapse ? t('Prosseguir e desabar', 'Proceed with collapse') : t('Encerrar expedição', 'End expedition')}</Button>
    </>}>
      <p>{description}</p>
      {!!lost.length && <>
        <strong>{t('Perda permanente das cópias na Liga', 'Permanently lost League copies')}</strong>
        <ul>{lost.map(hero => <li key={hero.id}>{name(hero)} · {hero.choices.progress?.xp ?? 0} XP</li>)}</ul>
        <p>{t('Você perde o equipamento e o progresso dessas cópias. As fichas originais ficam intactas.',
          'Their gear and progress will be lost. Original sheets remain intact.')}</p>
      </>}
      {!!returning.length && <p>{t('Ressurreição em Llerirell', 'Resurrection in Llerirell')} · {returning.map(name).join(', ')}</p>}
    </PlayDialog>}
  </section>
}
