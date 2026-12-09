import { useId, useState } from 'react'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { equipInHand, handChoices, handIds, handLoadout } from '@vagabond/domain/gear-actions'
import { displayName, useLanguage, useT } from '../sheet/language'
import { PlayDialog } from '../sheet/PlayDialog'
import { gearChanged } from './combat-gear'
import type { GearSwap, HandChange } from './combat-gear'

export function CombatGear({ actor, choices, round, action, move, send, close }: {
  actor: number; choices: Decisions; round: number; action: boolean; move: boolean
  send: (command: GearSwap) => Promise<boolean>; close: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const [draft, setDraft] = useState(choices)
  const [cost, setCost] = useState<GearSwap['cost']>(move ? 'move' : 'action')
  const [saving, setSaving] = useState(false)
  const [key, setKey] = useState(() => 'gear-' + crypto.randomUUID())
  const { gear } = deriveCharacter(draft)
  const loadout = handLoadout(draft, gear)
  const payable = cost === 'action' ? action : move
  const changed = gearChanged(choices, draft)
  const formId = useId()
  return <PlayDialog title={t('Trocar equipamento', 'Change equipment') + ' · ' + choices.name} open onClose={() => { if (!saving) close() }}
    footer={<button form={formId} className="button solo-primary" disabled={saving || !payable || !changed}>
      {t('Confirmar troca', 'Confirm swap')}
    </button>}>
    <form className="solo-review" id={formId} onSubmit={async event => {
      event.preventDefault()
      if (saving || !payable || !changed) return
      const changes: HandChange[] = handIds.map(hand => ({ hand, choice: '' }))
      for (const hand of handIds) {
        const item = loadout[hand]
        if (item && (item.hands === 1 || hand === 'left')) changes.push({ hand, choice: item.id })
      }
      setSaving(true)
      try {
        if (await send({ type: 'gearSwap', key, actor, actorName: choices.name, round, cost, changes })) close()
      } finally { setSaving(false) }
    }}>
      {handIds.map(hand => {
        const options = handChoices(gear, loadout, hand)
        return <label key={hand} className="field">{hand === 'left' ? t('Mão esquerda', 'Left hand') : t('Mão direita', 'Right hand')}
          <select value={loadout[hand]?.id ?? ''} disabled={saving} onChange={event => {
            const choice = options.find(item => item.id === event.currentTarget.value)
            setDraft({ ...draft, ...equipInHand(loadout, hand, choice) })
            setKey('gear-' + crypto.randomUUID())
          }}>
            <option value="">{t('Livre', 'Free')}</option>
            {options.map(item => <option key={item.id} value={item.id}>
              {displayName(language, item.line.item)}{item.line.metal && ' · ' + displayName(language, item.line.metal)}
              {item.kind === 'weapon' && item.line.carried > 1 && ' (' + item.copy + ')'}
              {item.hands === 2 ? t(' · Duas mãos', ' · Two hands') : ''}
            </option>)}
          </select>
        </label>
      })}
      <label className="field">{t('Gastar', 'Spend')}
        <select value={cost} disabled={saving} onChange={event => {
          setCost(event.currentTarget.value === 'move' ? 'move' : 'action')
          setKey('gear-' + crypto.randomUUID())
        }}>
          <option value="action" disabled={!action}>{t('Ação', 'Action')}</option>
          <option value="move" disabled={!move}>{t('Movimento', 'Move')}</option>
        </select>
      </label>
    </form>
  </PlayDialog>
}
