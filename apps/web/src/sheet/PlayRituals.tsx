import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { perkById } from '@vagabond/domain/abilities'
import { money } from '@vagabond/domain/choices'
import { clearWeaponOil } from '@vagabond/domain/sheet-tracking'
import { spellItemTargetName } from './spell-targets'
import { ritualOilIds } from '@vagabond/domain/gear'
import { creaturePerks } from '@vagabond/domain/play-creatures'
import { arcaneScrapYield, planArcaneScrapping, planRitualDagger } from '@vagabond/domain/sheet-inventory'
import { QuantityField, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayCreatureRegistration } from './PlayCreatures'
import { PlayDialog } from './PlayDialog'

const rituals = [
  ['athame', 'athame'],
  ['summon', creaturePerks.summon],
  ['familiar', creaturePerks.familiar],
  ['reanimated', creaturePerks.reanimated],
  ['salbenist', 'salbenist'],
  ['artisan', 'arcane-artisan'],
] as const
type Ritual = typeof rituals[number][0]
type RitualProps = SheetProps & { close: () => void }

export function PlayRituals({ state, sheet, change, summonBlocked, incapacitated }: SheetProps & {
  summonBlocked: boolean; incapacitated: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [selected, setSelected] = useState<Ritual | 'choose'>()
  const options = rituals.flatMap(([id, perk]) => {
    const entry = perkById.get(perk)
    return entry && sheet.countPerk(entry.id) > 0 ? [{ id, title: displayName(language, entry) }] : []
  })
  if (!options.length) return null
  const ritual = options.find(({ id }) => id === selected)
  const close = () => setSelected(undefined)
  const props = { state, sheet, change, close }
  return <>
    <button className="play-calculator-button play-creature-heading-button play-ritual-button" type="button" aria-haspopup="dialog"
      disabled={incapacitated} onClick={() => setSelected(options.length === 1 ? options[0].id : 'choose')}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10.5" />
        <path d="M12 3 17.3 19.3 3.4 9.2h17.2L6.7 19.3Z" />
      </svg>{t('Ritual', 'Ritual')}
    </button>
    {selected === 'choose' && <PlayDialog title={t('Ritual', 'Ritual')} open onClose={close}>
      <div className="play-ritual-options">{options.map(({ id, title }) =>
        <Button key={id} type="button" variant="outlined" onClick={() => setSelected(id)}>{title}</Button>)}</div>
    </PlayDialog>}
    {ritual && (ritual.id === 'artisan' ? <ArcaneScrapping {...props} title={ritual.title} />
      : ritual.id === 'athame' || ritual.id === 'salbenist'
        ? <EquipmentRitual {...props} title={ritual.title} kind={ritual.id} />
        : <PlayCreatureRegistration state={state} sheet={sheet} change={change}
          origin={ritual.id} blocked={summonBlocked} onClose={close} />)}
  </>
}

function EquipmentRitual({ state, sheet, change, close, title, kind }: RitualProps & { title: string; kind: 'athame' | 'salbenist' }) {
  const t = useT()
  const language = useLanguage()
  const id = useId()
  const dagger = kind === 'athame'
  const { gear } = sheet
  const { coating, ritualDagger } = gear
  const weaponLines = gear.lines.filter(({ key, item, carried }) => dagger
    ? item.id === 'dagger' && carried > Number(ritualDagger?.line.key === key && ritualDagger.copy <= carried)
    : carried > 0 && item.weapon)
  const oils = gear.lines.filter(({ item, carried }) => carried > 0 && ritualOilIds.has(item.id))
  const [weapon, setWeapon] = useState((!dagger && coating?.item) || (weaponLines.length === 1 ? weaponLines[0].key : ''))
  const [copy, setCopy] = useState(String((!dagger && coating?.copy) || 1))
  const [oil, setOil] = useState(coating?.oil.id ?? (oils.length === 1 ? oils[0].key : ''))
  const line = weaponLines.find(({ key }) => key === weapon)
  const selectedOil = oils.find(({ key }) => key === oil)
  const selectedCopy = dagger ? (ritualDagger?.line.key === weapon && ritualDagger.copy === 1 ? 2 : 1) : Number(copy)
  const hasCopy = !!line && Number.isSafeInteger(selectedCopy) && selectedCopy >= 1 && selectedCopy <= line.carried
  const currentOil = !dagger && coating
  const canCoat = currentOil && oils.some(({ key }) => key === currentOil.oil.id)
  const setCoated = (active: boolean) => {
    if (!currentOil || active && !canCoat) return
    change({ tracking: { ...clearWeaponOil(state.tracking, currentOil.item, currentOil.copy), oilRitual: {
      item: currentOil.item, copy: currentOil.copy, oil: currentOil.oil.id, ...(active && { coated: true }),
    } } })
    close()
  }
  const options = (lines: typeof gear.lines) => lines.map(({ key, item, metal }) => ({
    id: key, name: [displayName(language, item), metal && displayName(language, metal)].filter(Boolean).join(' · '),
  }))
  const currentWeaponName = currentOil && spellItemTargetName(sheet, language, currentOil)
  const missing = dagger ? !ritualDagger && !weaponLines.length : !weaponLines.length || !oils.length
  const daggerPlan = dagger && hasCopy ? planRitualDagger(sheet, weapon, selectedCopy) : undefined
  return <PlayDialog title={title} open onClose={close} footer={<>
    {currentOil && (currentOil.coated
      ? <Button onClick={() => setCoated(false)}>{t('Encerrar revestimento', 'Dismiss coating')}</Button>
      : <Button disabled={!canCoat} onClick={() => setCoated(true)}>{t('Revestir arma', 'Coat weapon')}</Button>)}
    {(!dagger || weaponLines.length > 0 || !ritualDagger) && <Button variant="contained"
      disabled={dagger ? !daggerPlan || !!daggerPlan.error : !hasCopy || !selectedOil} onClick={() => {
      if (daggerPlan && !daggerPlan.error) change(daggerPlan.patch)
      else if (!dagger && hasCopy && selectedOil) change({ tracking: { ...state.tracking,
        oilRitual: { item: weapon, copy: selectedCopy, oil: selectedOil.item.id } } })
      close()
    }}>{dagger ? t('Criar Adaga Ritual', 'Create Athame') : t('Confirmar ritual', 'Confirm Ritual')}</Button>}
  </>}>
    {dagger ? <p className="quiet">{t('10 min · Relíquia · Foco · Lealdade', '10 min · Relic · Trinket · Loyalty')}</p>
      : <p>{t('Após 10 minutos, você pode usar Ofício para atacar com a arma escolhida. No seu turno, pode revesti-la sem gastar Ação nem consumir o óleo.', 'After 10 minutes, you can use Craft to attack with the chosen weapon. On your turn, you can coat it without spending an Action or consuming the oil.')}</p>}
    {missing && <p role="status" className="warning">{dagger ? t('Você precisa de uma adaga na carga.', 'You need a carried dagger.')
      : t('Você precisa de uma arma e um óleo na carga.', 'You need a carried weapon and oil.')}</p>}
    {currentOil && <p role="status">
      {currentOil.coated ? t('Revestimento ativo', 'Active coating') : t('Óleo do ritual', 'Ritual oil')} · {displayName(language, currentOil.oil)}
      {currentWeaponName && ` · ${currentWeaponName}`}
    </p>}
    {dagger && ritualDagger && <p><strong>{t('Atual', 'Current')}</strong> · {displayName(language, ritualDagger.item)}
      {ritualDagger.line.metal && ` · ${displayName(language, ritualDagger.line.metal)}`}
      {ritualDagger.bound && ` · ${t('Vinculada', 'Bound')}`}
    </p>}
    {daggerPlan?.error === 'limit' && <p role="status" className="warning">
      {t('Desvincule uma Relíquia no inventário antes de criar a adaga.', 'Unbind a Relic in your inventory before creating the Athame.')}
    </p>}
    {(!dagger || weaponLines.length > 1) && <SelectField id={`${id}-weapon`} label={dagger ? t('Adaga', 'Dagger') : t('Arma', 'Weapon')} value={weapon}
      options={options(weaponLines)} disabled={!weaponLines.length} onChange={(key) => { setWeapon(key); setCopy('1') }} />}
    {dagger && weaponLines.length === 1 && <p><strong>{t('Escolhida', 'Selected')}</strong> · {options(weaponLines)[0].name}</p>}
    {dagger && ritualDagger && weaponLines.length > 0 && <p className="quiet">{t('A adaga anterior voltará a ser comum.', 'The previous Athame will become an ordinary dagger.')}</p>}
    {!dagger && line && line.carried > 1 && <QuantityField label={t('Cópia', 'Copy')} min={1} max={line.carried} value={copy} onChange={setCopy} />}
    {!dagger && <SelectField id={`${id}-oil`} label={t('Óleo', 'Oil')} value={oil} options={options(oils)}
      disabled={!oils.length} onChange={setOil} />}
  </PlayDialog>
}

function ArcaneScrapping({ state, sheet, change, close, title }: RitualProps & { title: string }) {
  const t = useT()
  const language = useLanguage()
  const id = useId()
  const [selected, setSelected] = useState('')
  const options = sheet.gear.inventoryLines.flatMap((line) => {
    const value = arcaneScrapYield(state, line)
    if (value === undefined) return []
    return [{ id: line.key, value, name: [displayName(language, line.item), line.metal && displayName(language, line.metal)].filter(Boolean).join(' · ') }]
  })
  const option = options.find((entry) => entry.id === selected)
  const plan = option && planArcaneScrapping(state, sheet, option.id)
  const patch = plan && !plan.error ? plan.patch : undefined
  const errors = {
    invalid: t('O item não pode ser desmontado.', 'This item cannot be scrapped.'),
    capacity: t('Não há espaço para os materiais na carga.', 'There is not enough room for the materials.'),
    'unknown-load': t('Não foi possível calcular a carga.', 'Could not calculate the load.'),
  }
  return <PlayDialog title={title} open onClose={close} footer={
    <Button variant="contained" color="error" disabled={!patch} onClick={() => {
      if (!patch) return
      change(patch)
      close()
    }}>{t('Destruir 1 unidade', 'Destroy 1 item')}</Button>
  }>
    <p>{t('Em 10 minutos, desmonte um item que não seja relíquia, ocupe até dois espaços e valha pelo menos 5 pratas. Você recebe 5 pratas em materiais por espaço.', 'In 10 minutes, scrap a non-Relic item worth at least 5 silver that takes up at most two slots. You recover 5 silver worth of materials per slot.')}</p>
    <SelectField id={id} label={t('Objeto', 'Item')} value={selected} options={options} disabled={!options.length} onChange={setSelected} />
    {!options.length && <p role="status">{t('Não há objetos elegíveis na carga.', 'There are no eligible carried items.')}</p>}
    {option && <p>{t('Materiais recuperados', 'Materials recovered')} · <strong>{money(option.value, language === 'en')}</strong></p>}
    {plan?.error && <p role="status" className="warning">{errors[plan.error]}</p>}
  </PlayDialog>
}
