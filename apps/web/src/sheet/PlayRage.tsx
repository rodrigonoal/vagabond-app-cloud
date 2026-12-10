import { Angry } from 'lucide-react'
import { addSheetConditions } from '@vagabond/domain/sheet-tracking'
import { useT } from './language'
import type { SheetProps } from './PeopleSheet'

export function PlayRageButton({ state, sheet, change, disabled }: SheetProps & { disabled: boolean }) {
  const t = useT()
  const conditions = state.tracking?.conditions ?? []
  const active = conditions.some(({ id }) => id === 'berserk')
  const toggle = () => {
    if (active) {
      change({ tracking: { ...state.tracking, conditions: conditions.filter(({ id }) => id !== 'berserk') } })
    } else {
      change({ tracking: addSheetConditions(sheet, state.tracking, [{ id: 'berserk', note: '' }]) })
    }
  }
  return <button className="play-calculator-button play-rage-button" type="button" data-active={active}
    aria-description={active ? t('Fúria ativa', 'Rage active') : undefined} disabled={disabled} onClick={toggle}>
    <Angry size={17} aria-hidden="true" />
    {active ? t('Encerrar Fúria', 'End Rage') : t('Entrar em Fúria', 'Enter Rage')}
  </button>
}
