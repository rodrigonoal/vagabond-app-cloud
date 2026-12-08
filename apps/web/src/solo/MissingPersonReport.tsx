import { useState } from 'react'
import { Dices } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import type { Command, SoloState } from './engine'

export function MissingPersonReport({ state, send, headingId }: {
  state: SoloState; send: (command: Command) => Promise<boolean>; headingId: string
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const { face, missingEscort } = state.pending!
  const report = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{t('Descobrir o que aconteceu', 'Find out what happened')}</h2>
    {!face ? <button type="button" className="button solo-primary" disabled={busy} onClick={() => {
      const face = rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0]!
      void report({ type: 'roll', face })
    }}><Dices size={16} aria-hidden="true" />{t('Rolar resultado da investigação · d6', 'Roll investigation result · d6')}</button>
      : <div className="solo-consequence" role="status">
        <strong>d6 {face} · {face < 4 ? t('Sem registro de chegada', 'No arrival record') : t('Pessoa encontrada', 'Person found')}</strong>
        <p>{face < 4 ? t('A pessoa nunca chegou à cidade. Leve essa notícia ao assentamento de partida.',
          'The person never arrived in the city. Take the news back to the original settlement.')
          : t('A pessoa tem medo de voltar sozinha e pediu uma escolta.', 'The person is afraid to return alone and asked for an escort.')}</p>
      </div>}
    {face && face >= 4 && missingEscort === undefined ? <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy} onClick={() => void report({ type: 'missingEscort', escort: true })}>
        {t('Escoltar de volta', 'Escort them home')}
      </button>
      <button type="button" className="button" disabled={busy} onClick={() => void report({ type: 'missingEscort', escort: false })}>
        {t('Voltar com a informação', 'Return with the information')}
      </button>
    </div> : face && <button type="button" className="button solo-primary" disabled={busy} onClick={() => void report({ type: 'confirm' })}>
      {t('Registrar a descoberta', 'Record the discovery')}
    </button>}
  </section>
}
