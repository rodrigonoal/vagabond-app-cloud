import { useId, useRef, useState } from 'react'
import { Dices } from 'lucide-react'
import Button from '@mui/material/Button'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { alchemicalWeapon } from '@vagabond/domain/gear'
import { planItemUse, potionBeastForms, randomPotionEntry, randomPotionForm, recoveryPotion } from '@vagabond/domain/item-use'
import { contextualDamageTotal, damageDicePool, rollQuickDice, structuredAttackPool } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { englishAlchemyItems } from '@vagabond/rulebook/magic-en'
import { CreaturePicker } from './CreaturePicker'
import { DiceResults } from './DiceResults'
import { MechanicalText } from './MechanicalText'
import { PlayDialog } from './PlayDialog'
import { displayName, useLanguage, useT } from './language'

export function ItemUse({ state, sheet, itemKey, close, change }: {
  state: Decisions; sheet: Character; itemKey: string; close: () => void; change: (patch: Partial<Decisions>) => void
}) {
  const t = useT()
  const language = useLanguage()
  const recipient = useId()
  const recorded = useRef(false)
  const [local, setLocal] = useState(true)
  const [adopt, setAdopt] = useState(false)
  const [useRandom, setUseRandom] = useState(false)
  const [physical, setPhysical] = useState('')
  const [form, setForm] = useState('')
  const [result, setResult] = useState<QuickDiceResult>()
  const line = sheet.gear.lines.find(({ key, carried }) => key === itemKey && carried > 0)
  if (!line) return null
  const { item } = line
  const throwing = !!alchemicalWeapon(item)
  const attack = [...sheet.gear.attacks, ...sheet.gear.throwableAttacks].find(({ id }) => id.slice(0, id.lastIndexOf('-')) === itemKey)
  const recovery = local && recoveryPotion(item.id, sheet)
  const transform = local && item.id === 'potion-polymorph'
  const pool = recovery ? damageDicePool(recovery.roll).map((group) => group.damage && recovery.resource === 'hp'
    ? { ...group, damage: { ...group.damage, healing: true as const } } : group)
    : throwing && attack ? attack.mechanics.damage.die ? structuredAttackPool(attack.mechanics.damage)
      : [{ sides: 20 as const, count: 1 }] : transform && useRandom ? [{ sides: 66 as const, count: 1 }] : []
  const plan = planItemUse(state, sheet, {
    key: itemKey, local: local && !throwing, adopt, total: recovery ? Number(physical) : undefined,
    form: useRandom ? undefined : form,
    randomFace: useRandom ? Number(physical) : undefined,
  })
  const roll = () => {
    const next = rollQuickDice(pool)
    setResult(next)
    if (recovery) setPhysical(String(contextualDamageTotal(next) ?? ''))
    if (transform && useRandom) setPhysical(next.groups[0].dice[0].join(''))
  }
  return <PlayDialog open onClose={close} title={t(throwing ? 'Arremessar' : 'Usar', throwing ? 'Throw' : 'Use') + ' · ' + displayName(language, item)}
    footer={<Button variant="contained" disabled={!!plan.error} onClick={() => {
      if (!plan.patch || recorded.current) return
      recorded.current = true
      change(plan.patch)
      close()
    }}>{throwing ? t('Confirmar arremesso', 'Confirm throw') : t('Confirmar uso', 'Confirm use')}</Button>}>
    <p><MechanicalText text={(language === 'en' ? englishAlchemyItems[item.id] : undefined) ?? item.description ?? ''} /></p>
    {!throwing && item.id !== 'homunculus-soup' && <div className="casting-modes">
      <label className="check-field"><input type="radio" name={recipient} checked={local} onChange={() => { setLocal(true); setPhysical(''); setResult(undefined) }} />
        {t('Em mim', 'On myself')}</label>
      <label className="check-field"><input type="radio" name={recipient} checked={!local} onChange={() => { setLocal(false); setResult(undefined) }} />
        {t('Resolver na mesa', 'Resolve at the table')}</label>
    </div>}
    {item.id === 'homunculus-soup' && <label className="check-field"><input type="checkbox" checked={adopt} onChange={(event) => setAdopt(event.target.checked)} />
      {t('O homúnculo foi criado com meu sangue e fica sob meu controle', 'The Homunculus was made from my blood and is under my control')}</label>}
    {transform && <>
      <label className="check-field"><input type="checkbox" checked={useRandom} onChange={(event) => { setUseRandom(event.target.checked); setPhysical(''); setResult(undefined) }} />
        {t('A forma não foi escolhida · d66', 'The form was not chosen · d66')}</label>
      {!useRandom && <CreaturePicker label={t('Forma', 'Form')} prompt={t('Escolher uma fera', 'Choose a Beast')}
        profiles={potionBeastForms} value={form} onChange={setForm} />}
    </>}
    {pool.length > 0 && <button className="play-calculator-button" type="button" onClick={roll}>
      <Dices size={16} aria-hidden="true" />{t('Rolar dados', 'Roll dice')}</button>}
    {result && <DiceResults result={result} />}
    {(recovery || useRandom && transform || throwing) && <label className="field">{recovery
      ? t('Total de recuperação declarado', 'Declared recovery total')
      : transform ? t('Resultado de d66', 'd66 result') : t('Resultado físico (opcional)', 'Physical result (optional)')}
      <input type="number" min={1} value={physical} onChange={(event) => setPhysical(event.target.value)} />
    </label>}
    {transform && useRandom && randomPotionEntry(Number(physical)) && <p>
      {randomPotionEntry(Number(physical))!.result[language === 'en' ? 1 : 0]}
      {!randomPotionForm(Number(physical)) && ' · ' + t('Forma resolvida na mesa', 'Resolve this form at the table')}
    </p>}
    {plan.error && local && !throwing && !transform && <p className="quiet">
      {t('Confira o resultado e as restrições de uso descritas acima.', 'Check the result and the limits in the rules above.')}</p>}
    <p className="quiet">{t('Ao confirmar, retire 1 unidade da carga.', 'Confirmation removes 1 unit from carried gear.')}</p>
  </PlayDialog>
}
