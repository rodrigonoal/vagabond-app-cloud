import { useState } from 'react'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import { sessionCriteria, sessionQuestAlreadyRewarded } from './engine'
import type { Command, SessionCriterion, SoloState } from './engine'
import type { HeroLink } from './PlayArea'
import type { Text } from './catalog'

const questions: Record<SessionCriterion, Text> = {
  quest: ['Concluiu uma missão?', 'Completed a quest?'],
  failure: ['Fracassou e deixou o fracasso se resolver?', 'Failed and allowed the failure to resolve?'],
  boss: ['Derrotou um inimigo chefe?', 'Defeated a boss enemy?'],
  hindered: ['Passou em um teste com Desvantagem?', 'Passed a hindered check?'],
  discovery: ['Fez uma descoberta?', 'Made a discovery?'],
  treasure: ['Saqueou tesouros no valor de pelo menos 50 ouros?', 'Looted at least 50 gold worth of treasure?'],
}

export function SessionWrapUp({ state, heroes, send, close }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>; close: () => void
}) {
  const t = useT()
  const eligible = heroes.filter(hero => state.party.includes(hero.id) && !hero.usesDestiny)
  const [selected, setSelected] = useState<SessionCriterion[]>([])
  const [omitted, setOmitted] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const questAlreadyRewarded = sessionQuestAlreadyRewarded(state)
  const answers = sessionCriteria.filter(criterion => selected.includes(criterion) && (criterion !== 'quest' || !questAlreadyRewarded))
  const party = eligible.filter(hero => !omitted.includes(hero.id)).map(hero => hero.id)
  const points = party.length ? answers.length : 0
  const title = t('Encerrar sessão', 'End session')
  const finish = async () => {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      if (await send({ type: 'closeSession', key: globalThis.crypto.randomUUID(), session: state.session, answers, party })) close()
      else setFailed(true)
    } finally { setBusy(false) }
  }
  return <PlayDialog title={title} open wide onClose={() => { if (!busy) close() }} footer={
    <button className="button solo-primary" type="button" disabled={busy} onClick={() => void finish()}>{title}</button>
  }>
    {eligible.length ? <>
      <p>{t('Vagabond, p. 27. Cada resposta positiva rende 1 XP por ficha participante.', 'Vagabond, p. 27. Each yes earns 1 XP per participating sheet.')}</p>
      <fieldset className="solo-reward-list" disabled={busy}>
        <legend>{t('O que a companhia realizou?', 'What did the company accomplish?')}</legend>
        {sessionCriteria.map(criterion => <label key={criterion} className="solo-reward-entry">
          <input type="checkbox" checked={answers.includes(criterion)} disabled={criterion === 'quest' && questAlreadyRewarded}
            onChange={event => setSelected(event.currentTarget.checked ? [...selected, criterion] : selected.filter(item => item !== criterion))} />
          <span>{t(...questions[criterion])}</span>
        </label>)}
      </fieldset>
      {questAlreadyRewarded && <p>{t('Os contratos concluídos nesta sessão já têm XP registrado nas recompensas da campanha.',
        'The contracts completed this session already have XP recorded in the campaign rewards.')}</p>}
      <fieldset className="solo-reward-list" disabled={busy}>
        <legend>{t('Fichas participantes', 'Participating sheets')}</legend>
        {eligible.map(hero => <label key={hero.id} className="solo-reward-entry">
          <input type="checkbox" checked={!omitted.includes(hero.id)}
            onChange={event => setOmitted(event.currentTarget.checked ? omitted.filter(id => id !== hero.id) : [...omitted, hero.id])} />
          <span>{hero.name}</span>
        </label>)}
      </fieldset>
      <p role="status">{t('XP por ficha', 'XP per sheet')} <strong>{points}</strong></p>
      {points > 0 && <p>{t('Para creditar o XP, abra Recompensas da campanha na aba Companhia.', 'To credit the XP, open Campaign rewards in the Company tab.')}</p>}
    </> : <p>{t('Nenhuma ficha vinculada está elegível ao XP desta sessão. Você pode encerrar a sessão para continuar.',
      'No linked sheet is eligible for XP this session. You can end the session to continue.')}</p>}
    {failed && <p role="alert">{t('Confira o estado da sessão e tente novamente.', 'Check the session state and try again.')}</p>}
  </PlayDialog>
}
