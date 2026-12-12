import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { Sparkles, Sword, Wind } from 'lucide-react'
import { elements } from '@vagabond/rulebook/character-rules'
import { spellById } from '@vagabond/domain/abilities'
import type { Character } from '@vagabond/domain/character'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'
import { damageTypes } from './RuleMarker'

type AttackTracking = {
  tracking?: SheetTracking
  onChange: (tracking: SheetTracking) => void
}

export const continualImbueFeature = (sheet: Character) =>
  sheet.features.find(({ id }) => id === 'enspell' || id === 'nimbus')?.id

export function PlayImbuedWeapon({ sheet, tracking, onChange, castingBlocker, cannotCast, onActivate }: AttackTracking & {
  sheet: Character
  castingBlocker?: string
  cannotCast: boolean
  onActivate?: (spellId: string) => void
}) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const [draft, setDraft] = useState<{ weapon: string; spell: string }>()
  const feature = continualImbueFeature(sheet)
  if (!feature) return null
  const weapons = sheet.gear.equipped.map(({ line, copy }) => ({
    id: `${line.key}-${copy}`,
    name: `${displayName(language, line.item)}${line.metal ? ` · ${displayName(language, line.metal)}` : ''}${line.quantity > 1 ? ` (${copy})` : ''}`,
  }))
  const weapon = tracking?.details?.['imbued-weapon']
  const spellId = tracking?.details?.['imbued-spell']
  const spell = spellId && spellById.get(spellId)
  const equipped = weapons.find(({ id }) => id === weapon)
  const carried = weapon && sheet.gear.lines.find(({ key, item, quantity }) => item.weapon && weapon.startsWith(`${key}-`)
    && /^[1-9]\d*$/.test(weapon.slice(key.length + 1)) && Number(weapon.slice(key.length + 1)) <= quantity)
  const copy = carried && weapon ? Number(weapon.slice(carried.key.length + 1)) : 0
  const weaponName = equipped?.name || (carried && `${displayName(language, carried.item)}${carried.quantity > 1 ? ` (${copy})` : ''}`)
  const spellOptions = sheet.spells.map(({ entry }) => ({ id: entry.id, name: displayName(language, entry) }))
  const blockedReason = cannotCast ? t('Um Estado impede a Conjuração.', 'A Condition prevents Casting.') : castingBlocker
  const valid = !blockedReason && draft && weapons.some(({ id }) => id === draft.weapon) && spellOptions.some(({ id }) => id === draft.spell)
  const record = (next?: typeof draft) => {
    const details = { ...tracking?.details }
    if (next) {
      details['imbued-spell'] = next.spell
      details['imbued-weapon'] = next.weapon
    } else {
      delete details['imbued-spell']
      delete details['imbued-weapon']
    }
    onChange({ ...tracking, details })
  }

  return <>
    <button type="button" className="play-calculator-button play-imbue-button" aria-haspopup="dialog" data-active={!!spell}
      onClick={() => setDraft({ weapon: equipped?.id ?? (weapons.length === 1 ? weapons[0].id : ''), spell: spellId ?? '' })}>
      <span className="play-imbue-icon" aria-hidden="true"><Sword size={15} /><Sparkles size={10} /></span>
      {spell ? t('Arma Imbuída', 'Imbued Weapon') : t('Imbuir contínuo', 'Continual Imbue')}
    </button>
    {draft && <PlayDialog title={t('Imbuir contínuo', 'Continual Imbue')} mechanic="magic" open onClose={() => setDraft(undefined)} footer={<>
      {spellId && equipped && onActivate && <Button disabled={cannotCast} onClick={() => { setDraft(undefined); onActivate(spellId) }}>
        {t('Acionar imbuimento', 'Trigger Imbue')}
      </Button>}
      {spellId && <Button onClick={() => { record(); setDraft(undefined) }}>{t('Encerrar imbuimento', 'End Imbue')}</Button>}
      <Button variant="contained" disabled={!valid} onClick={() => {
        if (!valid) return
        record(draft)
        setDraft(undefined)
      }}>{t('Confirmar imbuimento', 'Confirm imbue')}</Button>
    </>}>
      {spell && <p role="status"><strong>{t('Imbuída (contínua)', 'Imbued (continual)')}</strong> · {weaponName
        || t('Arma não identificada', 'Unidentified weapon')} · {displayName(language, spell)}</p>}
      {spell && weapon && !equipped && <p className="quiet">{t(
        'A arma registrada não está empunhada. Isso não imbui outra arma.',
        'The recorded weapon is not wielded. This does not imbue another weapon.',
      )}</p>}
      {blockedReason && <p className="quiet" role="status">{blockedReason}</p>}
      <p>{t('Você pode manter um Imbuir contínuo na sua arma, sem ocupar Concentração. Registrar não gasta Mana nem dispara o feitiço.',
        'You can maintain one continual Imbue on your weapon without using Focus. Recording does not spend Mana or trigger the spell.')}</p>
      <p className="quiet">{feature === 'enspell'
        ? t('Para trocar o feitiço, abra mão do Movimento.', 'Skip your Move to change the spell.')
        : t('Seu desconto na Entrega Aura é aplicado na Calculadora.', 'Your Aura Delivery discount is applied in the Calculator.')}</p>
      {(!weapons.length || !spellOptions.length) && <p className="quiet">{t('Empunhe uma arma e tenha um feitiço conhecido para registrar.',
        'Wield a weapon and have a known spell to record.')}</p>}
      <SelectField id={`${field}-weapon`} label={t('Arma', 'Weapon')} value={draft.weapon} options={weapons} disabled={!weapons.length}
        onChange={(weapon) => setDraft({ ...draft, weapon })} />
      <SelectField id={`${field}-spell`} label={t('Feitiço', 'Spell')} value={draft.spell} options={spellOptions} disabled={!spellOptions.length}
        onChange={(spell) => setDraft({ ...draft, spell })} />
    </PlayDialog>}
  </>
}

export function PlayDragonBreathButton({ tracking, onChange, clear = false, disabled, element }: AttackTracking & {
  clear?: boolean; disabled?: boolean; element?: Character['draconicElement']
}) {
  const t = useT()
  const prepared = Boolean(tracking?.counters?.['dragon-breath'])
  const BreathIcon = element ? damageTypes[elements[element]].icon : Wind
  const record = (next: boolean) => {
    const counters = { ...tracking?.counters }
    if (next) counters['dragon-breath'] = 1
    else delete counters['dragon-breath']
    onChange({ ...tracking, counters })
  }

  if (clear) return prepared && <button type="button" className="text-button" onClick={() => record(false)}>
    {t('Limpar preparo', 'Clear preparation')}
  </button>
  return <button type="button" className="play-calculator-button play-breath-button" data-active={prepared}
    data-tone={element ? damageTypes[elements[element]].tone : undefined}
    title={prepared ? t('Exalar sopro', 'Exhale breath') : undefined}
    aria-description={prepared ? t('Ative para exalar o sopro.', 'Activate to exhale the breath.') : undefined}
    disabled={disabled} onClick={() => record(!prepared)}>
    <BreathIcon size={17} aria-hidden="true" />
    {prepared ? t('Sopro Preparado', 'Breath Ready') : t('Preparar sopro', 'Prepare breath')}
  </button>
}
