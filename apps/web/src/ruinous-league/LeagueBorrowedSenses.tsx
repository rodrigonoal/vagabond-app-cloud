import Button from '@mui/material/Button'
import { useT } from '../sheet/language'
import type { LeagueBattle, LeagueBattleCommand } from './combat-round'
import { borrowedView, perceptionFor, remotePotions, senseOptions } from './hero-senses'
import { muted, nativeSpeaker } from './spell-speech'

export function BorrowedSenses({ battle, hero, submit }: {
  battle: LeagueBattle; hero: number; submit: (command: LeagueBattleCommand) => boolean
}) {
  const t = useT()
  const member = battle.heroes.find(h => h.id === hero)
  return <>{remotePotions.map(potion => {
    if (!member?.potions?.some(p => p.id === potion)) return null
    const options = senseOptions(battle, hero, potion)
    const sight = potion === 'potion-clairvoyance'
    const title = sight ? t('Clarividência', 'Clairvoyance') : t('Clariaudiência', 'Clairaudience')
    const choose = (token: number) => submit({ kind: 'link-sense', hero, potion, token })
    const current = options.filter(o => o.active && !o.reason)
    const view = perceptionFor(battle, hero)
    const visible = sight && options.filter(o => borrowedView(battle.encounter, hero, o.token, view))
    const voices = !sight && options.filter(({ token }) => battle.encounter.enemies.some(e =>
      e.id === token.enemyId && (nativeSpeaker(e) || e.grantedSpeech) && !muted(battle, e)))
    const label = (o: typeof options[number]) => (o.token.enemyId ? '#' + o.token.enemyId + ' · ' : '') + o.being.name
    const reason = (o: typeof options[number]) => o.reason === 'wall' ? t(' · barreira', ' · barrier')
      : o.reason === 'deaf' ? t(' · sem ouvir', ' · deafened') : ''
    return <div key={potion} className="league-sight">
      <strong>{title} · {sight ? t('1 ser', '1 being') : t('1 ou mais', '1 or more')} · {t('Grátis', 'Free')}</strong>
      {!options.length ? <small>{t('Nenhum outro ser consciente.', 'No other conscious being.')}</small>
        : sight && options.length > 3 ? <select aria-label={title} value={options.find(o => o.active)?.token.id ?? 0}
          onChange={event => choose(Number(event.target.value))}>
          <option value="0">{t('Ver pelos olhos de…', 'See through the eyes of…')}</option>
          {options.map(o => <option key={o.token.id} value={o.token.id} disabled={!!o.reason}>{label(o)}{reason(o)}</option>)}
        </select> : <div className="league-party-actions" role="group" aria-label={title}>
          {options.map(o => <Button key={o.token.id} disabled={!!o.reason && !o.active} aria-pressed={o.active}
            variant="outlined" onClick={() => choose(o.token.id)}><span aria-hidden="true" style={{ visibility: o.active ? 'visible' : 'hidden' }}>✓ </span>{label(o)}{reason(o)}</Button>)}
        </div>}
      {!!current.length && <small role="status">{visible
        ? t('Visão nítida de ', 'Clear view of ') + (visible.map(label).join(', ') || t('nenhum outro ser', 'no other being'))
        : voices && (voices.length ? t('Pode ouvir respostas de ', 'Can hear answers from ') + voices.map(label).join(', ')
          : t('Audição compartilhada. Ninguém pode responder.', 'Shared hearing. No one can reply.'))}</small>}
    </div>
  })}</>
}
