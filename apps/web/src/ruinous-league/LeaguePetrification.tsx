import { useState } from 'react'
import Button from '@mui/material/Button'
import { useT } from '../sheet/language'
import type { PartySave } from './party-save'
import { planStoneRemedy } from './petrification'
import type { StoneRemedy } from './petrification'

export function LeaguePetrification({ party, submit }: { party: PartySave; submit: (command: StoneRemedy, heroes: PartySave['heroes']) => boolean }) {
  const t = useT()
  const [receipt, setReceipt] = useState<{ shift: number; scene: number; message: string }>()
  const inside = party.exploration && !party.exploration.outside
  const patients = party.heroes.filter(hero => hero.stoneCurse && !hero.fallen)
  const helpers = party.heroes.filter(hero => !hero.stoneCurse && !hero.fallen)
  return <>
    {receipt && receipt.shift === party.elapsedShifts && receipt.scene === (party.exploration?.scenes ?? 0)
      && <p className="league-receipt" role="status">{receipt.message}</p>}
    {patients.map(patient => {
      const name = patient.choices.name || '#' + patient.id
      const actions = helpers.flatMap(helper => {
        const actor = helper.choices.name || '#' + helper.id
        const options: StoneRemedy['method'][] = ['touch', 'remote', 'needle']
        let touch = false
        return options.flatMap(method => {
          if (method === 'remote' && touch) return []
          const command: StoneRemedy = { kind: 'end-stone', hero: helper.id, target: patient.id, method }
          const plan = planStoneRemedy(party, command)
          if (!plan) return []
          if (method === 'touch') touch = true
          const price = method === 'needle' ? t('−1 Agulha dourada', '−1 Golden Needle')
            : t('Encarnar', 'Enflesh') + ' · ' + (method === 'touch' ? t('Toque', 'Touch') : t('Remota', 'Remote'))
              + ' · ' + plan.mana + ' Mana' + (inside ? t(' · 1 Cena', ' · 1 Scene') : '')
          return <Button key={helper.id + method} variant="outlined" onClick={() => {
            if (submit(command, plan.heroes)) setReceipt({ shift: party.elapsedShifts,
              scene: (party.exploration?.scenes ?? 0) + Number(!!inside && method !== 'needle'), message: t(
              `Petrificação desfeita · ${name} · ${actor} · ${price}`, `${name} restored to flesh · ${actor} · ${price}`) })
          }}>{actor} · {price}</Button>
        })
      })
      return <section className={inside ? 'league-combat-controls' : 'league-haul'} key={patient.id}>
        <strong>{name} · {t('Petrificação', 'Petrification')}</strong>
        {!!actions.length && <div className="league-party-actions">{actions}</div>}
        {!actions.length && <span>{t('Um aliado pode usar Encarnar ou uma Agulha dourada com a mão livre.',
          'An ally can cast Enflesh or use a Golden Needle with a free hand.')}</span>}
        {!inside && <span>{party.distanceFromTown
          ? t('Outro herói pode levar a estátua até Llerirell. A maldição permanece.', 'Another Hero can carry the statue to Llerirell. The curse remains.')
          : actions.length ? t('Desfaça a maldição antes de partir.', 'Lift the curse before departing.')
            : t('Antes de partir, desfaça a maldição. Você pode adicionar um aliado com Encarnar.',
              'Lift the curse before departing. You can add an ally who knows Enflesh.')}</span>}
      </section>
    })}
  </>
}
