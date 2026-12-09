import { useState } from 'react'
import { Dices } from 'lucide-react'
import { useT } from '../sheet/language'
import { attackSkillName } from './hero-attack'
import { wardCheckPassed, wardCheckTotal } from './ward-reaction'
import type { wardReactionChoices, WardHit, WardReaction, WardReactionCommand } from './ward-reaction'

export function WardReactionResult({ reaction, caster }: { reaction: WardReaction; caster?: string }) {
  const t = useT()
  return <p className="solo-defense-result" role="status">
    <strong>{t('Escudo Arcano', 'Ward')}{caster && ' · ' + caster}</strong>
    {' · d20 '}{reaction.face}{reaction.circumstanceDie ? (reaction.modifier > 0 ? ' + ' : ' − ') + reaction.circumstanceDie : ''}
    {' → '}{wardCheckTotal(reaction)}{' / '}{reaction.difficulty}
    {' · '}{wardCheckPassed(reaction) ? reaction.dice.join(' + ') + t(' de redução rolada', ' reduction rolled') : t('Falha', 'Failure')}
    {' · '}{reaction.amount} {t('Mana ao confirmar', 'Mana on confirmation')}
  </p>
}

export function WardReactionControls({ options, saving, send, hit, target }: {
  options: ReturnType<typeof wardReactionChoices>; saving: boolean; send: (action: WardReactionCommand) => Promise<boolean | void>
  hit?: WardHit; target?: string
}) {
  const t = useT()
  const [picked, setPicked] = useState('')
  const [skill, setSkill] = useState<WardReactionCommand['skill']>()
  const [amount, setAmount] = useState(1)
  const [circumstance, setCircumstance] = useState<WardReactionCommand['circumstance']>('normal')
  const caster = options.find(option => option.source === picked) ?? options[0]!
  const chosen = caster.skills.find(item => item.id === skill) ?? caster.skills[0]!
  const valid = Number.isInteger(amount) && amount >= 1 && amount <= caster.available
  return <details className="solo-guide-details">
    <summary>{target ? t('Amplificar Escudo Arcano para ', 'Amplify Ward for ') + target : t('Amplificar Escudo Arcano', 'Amplify Ward')}</summary>
    <div className="solo-attack-fields">
      {options.length > 1 && <label className="field">{t('Conjurador', 'Caster')}
        <select value={caster.source} onChange={event => {
          setPicked(event.currentTarget.value)
          setAmount(1)
        }} disabled={saving}>
          {options.map(option => <option key={option.source} value={option.source}>{option.name}</option>)}
        </select>
      </label>}
      {caster.skills.length > 1 && <label className="field">{t('Perícia de conjuração', 'Casting skill')}
        <select value={chosen.id} onChange={event => setSkill(event.currentTarget.value as WardReactionCommand['skill'])} disabled={saving}>
          {caster.skills.map(entry => <option key={entry.id} value={entry.id}>{t(...attackSkillName(entry.id))} · {entry.difficulty}</option>)}
        </select>
      </label>}
      <label className="field">{t('Mana para amplificar', 'Mana to amplify')}
        <input type="number" min={1} max={caster.available} value={amount} onChange={event => setAmount(Number(event.currentTarget.value))} disabled={saving} />
      </label>
      <label className="field">{t('Circunstância da amplificação', 'Amplification circumstance')}
        <select value={circumstance} onChange={event => setCircumstance(event.currentTarget.value as WardReactionCommand['circumstance'])} disabled={saving}>
          <option value="normal">{t('Nenhuma', 'None')}</option>
          <option value="favor">{t('Vantagem', 'Favor')}</option>
          <option value="hinder">{t('Desvantagem', 'Hinder')}</option>
        </select>
      </label>
    </div>
    <p>{caster.name} · {t(...attackSkillName(chosen.id))} {chosen.difficulty} · {caster.available} {t('Mana disponível', 'Mana available')}</p>
    <button className="button" type="button" disabled={saving || !valid}
      onClick={() => void send({ type: 'wardReact', source: caster.source, skill: chosen.id, amount, circumstance, hit })}>
      <Dices size={16} aria-hidden="true" />{t('Rolar amplificação', 'Roll amplification')}{valid && ' · ' + amount + 'd6'}
    </button>
  </details>
}
