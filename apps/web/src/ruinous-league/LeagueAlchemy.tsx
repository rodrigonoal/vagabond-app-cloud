import { useState } from 'react'
import Button from '@mui/material/Button'
import { money } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { alchemyItems } from '@vagabond/rulebook/magic'
import { alchemyDescription } from '../sheet/FormulaText'
import { displayName, useLanguage, useT } from '../sheet/language'
import { PlayDialog } from '../sheet/PlayDialog'
import { alchemyPlan, type Catalyze, type UseCost } from './alchemy'
import type { PartyHero } from './party-save'

export function LeagueAlchemy({ hero, costs, dazed, craft }: {
  hero: PartyHero; costs?: UseCost[]; dazed?: boolean
  craft: (command: Catalyze & { cost: UseCost }) => boolean
}) {
  const language = useLanguage()
  const t = useT()
  const [picked, setPicked] = useState('')
  const [mana, setMana] = useState(0)
  const [failed, setFailed] = useState(false)
  const [made, setMade] = useState<string>()
  if (hero.choices.heroClass !== 'alchemist' || hero.fallen || hero.choices.tracking?.wildShape) return null
  const sheet = deriveCharacter(hero.choices)
  const item = alchemyItems.find(entry => entry.id === picked)
  const plan = item && alchemyPlan(hero, item.id, mana)
  const after = plan?.hero && deriveCharacter(plan.hero.choices)
  const price = (value: number) => money(value, language === 'en')
  const known = sheet.formulas.map(entry => entry.id)
  const count = (gear: typeof sheet.gear) => gear.lines.find(line => line.item.id === picked)?.carried ?? 0
  const finish = (cost: UseCost) => {
    if (!plan?.hero || !item) return
    if (!craft({ kind: 'catalyze', hero: hero.id, item: picked, mana, cost })) return setFailed(true)
    setMade(displayName(language, item))
    setPicked('')
  }
  const title = t('Catalisar', 'Catalyze')
  return <>
    <Button variant="outlined" aria-haspopup="dialog" onClick={() => {
      setPicked(known[0] ?? alchemyItems[0].id); setMana(0); setFailed(false); setMade(undefined)
    }}>{title}</Button>
    {made && <small role="status">{hero.choices.name} · {t('Fabricou', 'Crafted')} · {made}</small>}
    {item && <PlayDialog title={title} open onClose={() => setPicked('')}
      footer={<>{(costs ?? ['action'] as const).map(cost =>
        <Button key={cost} variant={cost === 'action' && costs?.includes('move') ? 'outlined' : 'contained'}
          disabled={!after} onClick={() => finish(cost)}>{!costs ? t('Fabricar', 'Craft') : cost === 'action'
            ? t('Usar · 1 Ação', 'Use · 1 Action') : dazed ? t('Usar · Movimento e Ação', 'Use · Move and Action')
              : t('Usar · abrir mão do Movimento', 'Use · give up Move')}</Button>)}</>}>
      <label className="field league-buyer">{t('Item alquímico', 'Alchemical item')}
        <select value={picked} onChange={event => { setPicked(event.target.value); setMana(0); setFailed(false) }}>
          {[true, false].map(formula => <optgroup key={String(formula)} label={formula ? t('Fórmulas conhecidas', 'Known formulas') : t('Outros itens', 'Other items')}>
            {alchemyItems.filter(entry => known.includes(entry.id) === formula).map(entry =>
              <option key={entry.id} value={entry.id}>{displayName(language, entry)}</option>)}
          </optgroup>)}
        </select>
      </label>
      <p>{alchemyDescription(item, language === 'en')}</p>
      {plan && <>
        <strong>{hero.choices.name} · {plan.formula ? t('Fórmula conhecida', 'Known formula') : t('Metade do valor', 'Half price')}</strong>
        <p>{t('Materiais', 'Materials')} · {price(plan.materials)} {plan.cost <= plan.materials && <>→ {price(plan.materials - plan.cost)}</>}
          {' · '}{t('Custo', 'Cost')} {price(plan.cost)}{mana > 0 && ' + ' + mana + ' Mana'}</p>
        {plan.limit > 0 && <label className="field league-buyer">{t('Mana em vez de materiais', 'Mana instead of materials')}
          <select value={mana} onChange={event => setMana(Number(event.target.value))}>
            {Array.from({ length: plan.limit + 1 }, (_, step) => <option key={step}>{step}</option>)}
          </select></label>}
        {after && <p>{t('Carga', 'Load')} {sheet.gear.occupied} → {after.gear.occupied}/{after.gear.capacity}
          {' · '}{displayName(language, item)} {count(sheet.gear)} → {count(after.gear)}</p>}
      </>}
      {!costs && <p>{t('Ação Usar · sem gastar Cena ou Jornada.', 'Use Action · no Scene or Shift spent.')}</p>}
      {!plan || costs?.length === 0 ? <p role="status">{t('Sem Ação ou Movimento disponível.', 'No Action or Move available.')}</p>
        : plan.error && <p role="status">{plan.error === 'tools' ? t('Leve Ferramentas de Alquimia.', 'Carry Alchemy Tools.')
          : plan.error === 'materials' ? t('Faltam materiais na carga.', 'Not enough carried materials.')
            : plan.error === 'capacity' ? t('Libere espaço na carga.', 'Make room in your pack.')
              : t('Não é possível fabricar este item.', 'Cannot craft this item.')}</p>}
      {failed && <p role="alert">{t('Não foi possível salvar a fabricação.', 'Could not save crafting.')}</p>}
    </PlayDialog>}
  </>
}
