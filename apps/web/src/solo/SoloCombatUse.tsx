import { useId, useState } from 'react'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import { craftableFormulas, knowsPrimaMateria, usableRemedies } from './combat-alchemy'
import type { CombatUse } from './combat-alchemy'

export function SoloCombatUse({ actor, choices, round, action, move, use, close, send }: {
  actor: number; choices: Decisions; round: number; action: boolean; move: boolean; use: Exclude<CombatUse['use'], 'extinguish'>
  close: () => void; send: (action: CombatUse) => Promise<boolean>
}) {
  const t = useT()
  const formId = useId()
  const [picked, setPicked] = useState('')
  const [primaMateria, setPrimaMateria] = useState(false)
  const [cost, setCost] = useState<CombatUse['cost']>(move ? 'move' : 'action')
  const [saving, setSaving] = useState(false)
  const [key] = useState(() => 'use-' + crypto.randomUUID())
  const sheet = deriveCharacter(choices)
  const craft = use === 'craft'
  const canSpendMove = move && sheet.countPerk('deft-hands') > 0
  const options = craft ? craftableFormulas(sheet, choices, primaMateria) : usableRemedies(sheet, choices).map(item => ({ ...item, available: true }))
  const item = options.find(option => option.available && option.item === picked)?.item ?? options.find(option => option.available)?.item
  const payable = cost === 'action' ? action : canSpendMove
  return <PlayDialog title={(craft ? t('Fabricar fórmula', 'Craft formula') : t('Beber poção', 'Drink potion')) + ' · ' + choices.name}
    open onClose={() => { if (!saving) close() }} footer={<button form={formId} className="button solo-primary" disabled={saving || !payable || !item}>
      {craft ? t('Fabricar', 'Craft') : t('Beber', 'Drink')}
    </button>}>
    <form className="solo-review" id={formId} onSubmit={async event => {
      event.preventDefault()
      if (saving || !payable || !item) return
      setSaving(true)
      try { if (await send({ type: 'combatUse', key, actor, round, cost, use, item, ...(primaMateria && { primaMateria: true }) })) close() }
      finally { setSaving(false) }
    }}>
      {craft && knowsPrimaMateria(sheet) && <label className="field">{t('Método de fabricação', 'Crafting method')}
        <select value={primaMateria ? 'prima-materia' : 'known'} disabled={saving} onChange={event => {
          setPrimaMateria(event.currentTarget.value === 'prima-materia')
          setPicked('')
        }}>
          <option value="known">{t('Fórmula conhecida · 5 pratas em materiais', 'Known formula · 5 silver in materials')}</option>
          <option value="prima-materia">{t('Matéria-prima · 1 dado de Estudo', 'Prima Materia · 1 Studied die')}</option>
        </select>
      </label>}
      <label className="field">{craft ? t('Fórmula', 'Formula') : t('Poção', 'Potion')}
        <select value={item ?? ''} disabled={saving || !item} onChange={event => setPicked(event.currentTarget.value)}>
          {!item && <option value="">{t('Nenhuma opção disponível', 'No available options')}</option>}
          {options.map(option => <option key={option.item} value={option.item} disabled={!option.available}>{t(...option.name)}</option>)}
        </select>
      </label>
      <label className="field">{t('Gastar', 'Spend')}
        <select value={cost} disabled={saving} onChange={event => setCost(event.currentTarget.value === 'move' ? 'move' : 'action')}>
          <option value="action" disabled={!action}>{t('Ação', 'Action')}</option>
          <option value="move" disabled={!canSpendMove}>{t('Movimento · Mãos hábeis', 'Move · Deft Hands')}</option>
        </select>
      </label>
      {craft && primaMateria && <p className="quiet">{t('Itens de até 10 ouros. Dados de Estudo disponíveis', 'Items up to 10 gold. Available Studied dice')}
        {' · '}{choices.tracking?.counters?.study ?? 0}</p>}
      {craft && !item && <p className="quiet">{t('Confira as ferramentas, o custo escolhido e o espaço na carga.', 'Check your tools, the selected cost, and inventory space.')}</p>}
      {craft && item && !knowsPrimaMateria(sheet) && <p className="quiet">{t('Custo de 5 pratas em materiais.', 'Costs 5 silver worth of materials.')}</p>}
    </form>
  </PlayDialog>
}
