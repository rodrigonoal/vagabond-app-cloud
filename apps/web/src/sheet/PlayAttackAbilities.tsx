import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { Wind } from 'lucide-react'
import { spellById } from '@vagabond/domain/abilities'
import type { Character } from '@vagabond/domain/character'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'

type AttackTracking = {
  tracking?: SheetTracking
  onChange: (tracking: SheetTracking) => void
}

export function PlayHunterMark({ sheet, tracking, onChange }: AttackTracking & { sheet: Character }) {
  const t = useT()
  const [draft, setDraft] = useState<string>()
  const mark = tracking?.details?.['hunters-mark']
  const record = (target?: string) => {
    const details = { ...tracking?.details }
    if (target) details['hunters-mark'] = target
    else delete details['hunters-mark']
    onChange({ ...tracking, details })
  }
  const precision = sheet.level >= 4 ? Math.floor(sheet.level / 4) : 0

  return <div className="play-ability-controls">
    <p role="status"><strong>{t('Marca do Caçador', 'Hunter’s Mark')}</strong> · {mark || t('Nenhum alvo', 'No target')}</p>
    {mark && <p className="quiet">{t(
      'Contra a Marca, armas Afiadas ou Brutais têm ambas as propriedades. Um bônus que eleve o resultado acima da faixa de crítico também conta como crítico. Ao rastreá-la, role 2d20 e use o maior.',
      'Against the Mark, Keen or Brutal weapons have both properties. A bonus that raises the result above the critical range also counts as a critical. Roll 2d20 and take the higher when tracking it.',
    )}{precision > 0 && ` ${t(`Durante seu turno, você e seus aliados causam +${precision} de dano à Marca.`, `On your turn, you and your allies deal +${precision} damage to the Mark.`)}`}
      {sheet.level >= 6 && ` ${t('Você percebe a Marca ou seres feridos a alcance Distante como com Visão às cegas.', 'Within Far, sense the Mark or injured Beings as if by Blindsight.')}`}
      {sheet.level >= 10 && ` ${t('A Marca tem Fraqueza contra seus ataques.', 'The Mark is Weak to your attacks.')}`}</p>}
    <div className="play-heading-actions">
      <button type="button" className="play-calculator-button" aria-haspopup="dialog" onClick={() => setDraft(mark ?? '')}>
        {mark ? t('Trocar alvo', 'Change target') : t('Marcar alvo', 'Mark target')}
      </button>
      {mark && <button type="button" className="text-button" onClick={() => record()}>{t('Remover marca', 'Remove mark')}</button>}
    </div>
    {draft !== undefined && <PlayDialog title={t('Marca do Caçador', 'Hunter’s Mark')} open onClose={() => setDraft(undefined)} footer={
      <Button variant="contained" disabled={!draft.trim()} onClick={() => {
        if (!draft.trim()) return
        record(draft.trim())
        setDraft(undefined)
      }}>{t('Confirmar alvo', 'Confirm target')}</Button>
    }>
      <p>{t('Declare a Marca ao atacar o alvo ou abrir mão do Movimento.', 'Declare the Mark when attacking the target or skipping your Move.')}</p>
      <label className="field">{t('Alvo', 'Target')}<input value={draft} maxLength={120} onChange={(event) => setDraft(event.target.value)} /></label>
    </PlayDialog>}
  </div>
}

export function PlayImbuedWeapon({ sheet, tracking, onChange, weapons, cardWeapon, blockedReason }: AttackTracking & {
  sheet: Character
  weapons: { id: string; name: string }[]
  cardWeapon?: string
  blockedReason?: string
}) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const [draft, setDraft] = useState<{ weapon: string; spell: string }>()
  const weapon = tracking?.details?.['imbued-weapon']
  const spellId = tracking?.details?.['imbued-spell']
  const spell = spellId && spellById.get(spellId)
  const equipped = weapons.find(({ id }) => id === weapon)
  const carried = weapon && sheet.gear.lines.find(({ key, item }) => item.weapon && weapon.startsWith(`${key}-`)
    && /^[1-9]\d*$/.test(weapon.slice(key.length + 1)))
  const copy = carried && weapon ? Number(weapon.slice(carried.key.length + 1)) : 0
  const weaponName = equipped?.name || (carried && `${displayName(language, carried.item)}${carried.quantity > 1 ? ` (${copy})` : ''}`)
  const spellOptions = sheet.spells.map(({ entry }) => ({ id: entry.id, name: displayName(language, entry) }))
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

  return <div className="play-ability-controls">
    {!cardWeapon && <p role="status"><strong>{t('Arma Imbuída', 'Enspell')}</strong> · {spell
      ? `${weaponName || t('Arma não identificada', 'Unidentified weapon')} · ${displayName(language, spell)}`
      : t('Nenhum feitiço registrado', 'No recorded spell')}</p>}
    {spell && weapon && !equipped && <p className="quiet">{t(
      'A arma registrada não está empunhada. Isso não imbui outra arma.',
      'The recorded weapon is not wielded. This does not imbue another weapon.',
    )}</p>}
    <div className="play-heading-actions">
      <button type="button" className="play-calculator-button" aria-haspopup="dialog" disabled={!!blockedReason || !weapons.length || !spellOptions.length}
        onClick={() => setDraft({ weapon: cardWeapon ?? equipped?.id ?? (weapons.length === 1 ? weapons[0].id : ''), spell: spellId ?? '' })}>
        {spell ? t('Trocar Imbuir contínuo', 'Change continual Imbue') : t('Imbuir contínuo', 'Continual Imbue')}
      </button>
      {spell && <button type="button" className="text-button" onClick={() => record()}>{t('Encerrar imbuimento', 'End imbue')}</button>}
    </div>
    {blockedReason && <p className="quiet">{blockedReason}</p>}
    {(!weapons.length || !spellOptions.length) && <p className="quiet">{t('Empunhe uma arma e tenha um feitiço conhecido para registrar.',
      'Wield a weapon and have a known spell to record.')}</p>}
    {draft && <PlayDialog title={t('Arma Imbuída', 'Enspell')} open onClose={() => setDraft(undefined)} footer={
      <Button variant="contained" disabled={!valid} onClick={() => {
        if (!valid) return
        record(draft)
        setDraft(undefined)
      }}>{t('Confirmar imbuimento', 'Confirm imbue')}</Button>
    }>
      {blockedReason && <p className="quiet" role="status">{blockedReason}</p>}
      <p>{t('Registre uma Conjuração contínua de Imbuir na sua arma. Para trocar o feitiço, abra mão do Movimento. O registro não cobra Mana.',
        'Record one continual Imbue casting on your weapon. Skip your Move to change the spell. Recording does not spend Mana.')}</p>
      <SelectField id={`${field}-weapon`} label={t('Arma', 'Weapon')} value={draft.weapon} options={weapons} onChange={(weapon) => setDraft({ ...draft, weapon })} />
      <SelectField id={`${field}-spell`} label={t('Feitiço', 'Spell')} value={draft.spell} options={spellOptions} onChange={(spell) => setDraft({ ...draft, spell })} />
    </PlayDialog>}
  </div>
}

export function PlayDragonBreathButton({ tracking, onChange, clear = false, disabled }: AttackTracking & {
  clear?: boolean; disabled?: boolean
}) {
  const t = useT()
  const prepared = Boolean(tracking?.counters?.['dragon-breath'])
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
    aria-description={prepared ? t('Sopro preparado', 'Breath prepared') : undefined} disabled={disabled} onClick={() => record(!prepared)}>
    <Wind size={17} aria-hidden="true" />
    {prepared ? t('Exalar sopro', 'Exhale breath') : t('Preparar sopro', 'Prepare breath')}
  </button>
}
