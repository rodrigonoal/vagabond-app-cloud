import { trackConcentration } from '@vagabond/domain/sheet-tracking'
import { Section } from './controls'
import { useT } from './language'
import type { SheetProps } from './PeopleSheet'

export function PlayRage({ state, sheet, change }: SheetProps) {
  const t = useT()
  if (sheet.heroClass?.id !== 'barbarian') return null
  const conditions = state.tracking?.conditions ?? []
  const active = conditions.some(({ id }) => id === 'berserk')
  const toggle = () => {
    if (active) {
      change({ tracking: { ...state.tracking, conditions: conditions.filter(({ id }) => id !== 'berserk') } })
    } else {
      change({ tracking: { ...trackConcentration(state.tracking, []), conditions: [...conditions, { id: 'berserk', note: '' }] } })
    }
  }
  return <Section id="furia-jogo" title={t('Fúria', 'Rage')} lead={
    <button className="play-calculator-button" type="button" onClick={toggle}>
      {active ? t('Encerrar Fúria', 'End Rage') : t('Entrar em Fúria', 'Enter Rage')}
    </button>
  }>
    <p className="quiet">{active
      ? t('Dados de dano das armas aumentados. Encerre a Fúria se terminar o turno sem atacar um inimigo nem sofrer dano desde o último turno.',
        'Weapon damage dice increased. End Rage if you finish your turn without attacking an Enemy or taking damage since your last turn.')
      : t('Você pode entrar em Fúria ao atacar um inimigo ou sofrer dano. Isso encerra sua concentração.',
        'You can enter Rage when you attack an Enemy or take damage. This ends your Focus.')}</p>
  </Section>
}
