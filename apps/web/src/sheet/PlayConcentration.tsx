import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { Plus, X } from 'lucide-react'
import { concentrationEntry, concentrationOptions, planConcentration, spellSupportsConcentration } from '@vagabond/domain/concentration'
import { deliveries } from '@vagabond/rulebook/magic'
import { englishDeliveries, englishSpells } from '@vagabond/rulebook/magic-en'
import { imbueTargetMaxLength, trackConcentration } from '@vagabond/domain/sheet-tracking'
import type { ImbueTarget, OwnedImbueTarget, SheetConditionId } from '@vagabond/domain/sheet-tracking'
import { deliveryIds } from '@vagabond/domain/spell-calculator'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { Section, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { PlayDialog } from './PlayDialog'
import { damageTypes, RuleMarkers } from './RuleMarker'
import type { SheetProps } from './PeopleSheet'

const otherWeapon = ':other'

const focusLabel = (language: ReturnType<typeof useLanguage>, id: string) => {
  const option = concentrationEntry(id)
  return option ? displayName(language, option.entry) : id
}

const inventoryWeaponName = (language: ReturnType<typeof useLanguage>, { item, metal }: CharacterGearLine) =>
  [displayName(language, item), metal && displayName(language, metal)].filter(Boolean).join(' · ')
type CharacterGearLine = SheetProps['sheet']['gear']['lines'][number]

export function PlayConcentration({ sheet, state, change, blocker, renderSpells, request, onOpen, onClose }: SheetProps & {
  blocker?: SheetConditionId; renderSpells?: (focusAction?: ReactNode) => ReactNode
  request?: { weapon?: OwnedImbueTarget }; onOpen: () => void; onClose: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const trigger = useRef<HTMLButtonElement>(null)
  const restoreTriggerFocus = useRef(false)
  const concentration = state.tracking?.concentration
  const active = concentration ?? []
  useLayoutEffect(() => {
    if (!restoreTriggerFocus.current) return
    restoreTriggerFocus.current = false
    trigger.current?.focus()
  }, [concentration])
  const candidates = concentrationOptions(sheet, true).filter(({ id }) => !active.includes(id))
  const available = candidates.filter(({ blocker }) => !blocker)
  const blocked = candidates.find(({ blocker }) => blocker)
  const unavailable = blocked && `${focusLabel(language, blocked.id)}: ${blocked.blocker === 'hands-occupied'
    ? t('libere as duas mãos.', 'free both hands.')
    : blocked.blocker === 'load-unknown'
      ? t('confirme os espaços ocupados e a capacidade do inventário.', 'confirm the occupied Slots and inventory capacity.')
      : t('reduza a carga para no máximo metade dos espaços do inventário.', 'reduce your load to no more than half your inventory Slots.')}`
  const deliveryName = (id: string) => (language === 'en' ? englishDeliveries : deliveries)
    .find((rule) => rule.id === state.tracking?.concentrationDeliveries?.[id])?.name
  const weaponName = (id: string) => {
    const target = state.tracking?.concentrationImbueTargets?.[id]
    if (!target) return
    if ('description' in target) return target.description
    const line = sheet.gear.lines.find(({ key, item, quantity }) => key === target.item && item.weapon && target.copy <= quantity)
    return line ? `${inventoryWeaponName(language, line)}${line.quantity > 1 ? ` (${target.copy})` : ''}`
      : t('Arma fora do inventário', 'Weapon no longer in inventory')
  }
  const focusAction = available.length > 0 &&
    <button ref={trigger} type="button" className="play-calculator-button" aria-haspopup="dialog" disabled={!!blocker} onClick={onOpen}>
      <Plus size={16} aria-hidden="true" />{t('Concentrar', 'Focus')}
    </button>
  return <>
    {renderSpells ? renderSpells(focusAction) : focusAction && <div className="play-heading-actions">{focusAction}</div>}
    {active.length > 0 && <Section id="concentracao-jogo" title={t('Concentração', 'Focus')}>
      <ul className="play-condition-list">{active.map((id) => {
        const option = concentrationEntry(id)
        const damage = option?.kind === 'spell' ? option.entry.damageBase : null
        const marker = damage && damageTypes[damage]
        return <li key={id} data-tone={marker ? marker.tone : 'violet'}>
          <span className="play-condition-label">
            {marker && damage && <RuleMarkers markers={[{ ...marker, label: `${t('Dano', 'Damage')}: ${t(damage, marker.name)}` }]} />}
            {[focusLabel(language, id), deliveryName(id), weaponName(id)].filter(Boolean).join(' · ')}
          </span>
          <button type="button" aria-label={t(`Encerrar concentração em ${focusLabel(language, id)}`, `End Focus on ${focusLabel(language, id)}`)} onClick={() => {
            restoreTriggerFocus.current = true
            change({ tracking: trackConcentration(state.tracking, active.filter((entry) => entry !== id)) })
          }}><X size={16} aria-hidden="true" /></button>
        </li>
      })}</ul>
    </Section>}
    {unavailable && !available.length && <p className="quiet" role="status">{unavailable}</p>}
    {request && <ConcentrationEditor sheet={sheet} state={state} change={change} blocker={blocker}
      target={request.weapon} available={available} unavailable={unavailable || undefined} onClose={onClose} />}
  </>
}

function ConcentrationEditor({ sheet, state, change, blocker, target, available, unavailable, onClose }: SheetProps & {
  blocker?: SheetConditionId; target?: OwnedImbueTarget; available: ReturnType<typeof concentrationOptions>
  unavailable?: string; onClose: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const [selected, setSelected] = useState('')
  const [delivery, setDelivery] = useState<DeliveryId>()
  const [weapon, setWeapon] = useState('')
  const [weaponCopy, setWeaponCopy] = useState('1')
  const [otherWeaponName, setOtherWeaponName] = useState('')
  const chosenDelivery = target ? 'imbue' : delivery
  const deliveryRules = language === 'en' ? englishDeliveries : deliveries
  const choices = target ? available.filter(({ kind }) => kind === 'spell') : available
  const choice = choices.find(({ id }) => id === selected)
  const options = choices.map(({ id, kind }) => ({
    id, name: focusLabel(language, id),
    hint: kind === 'spell' ? t('Feitiço', 'Spell') : kind === 'perk' ? t('Habilidade geral', 'Perk')
      : kind === 'trait' ? t('Habilidade ancestral', 'Trait') : t('Habilidade de classe', 'Class feature'),
  })).sort((a, b) => a.name.localeCompare(b.name, language))
  const preparing = chosenDelivery === 'imbue' || chosenDelivery === 'glyph'
  const imbue = choice?.kind === 'spell' && chosenDelivery === 'imbue'
  const weapons = imbue || target ? sheet.gear.lines.filter(({ item, carried }) => item.weapon && carried > 0) : []
  const ownedWeapon = weapons.find(({ key }) => key === (target?.item ?? weapon))
  const copy = target?.copy ?? Number(weaponCopy)
  const description = otherWeaponName.trim()
  const imbueTarget: ImbueTarget | undefined = !imbue ? undefined : weapon === otherWeapon
    ? description && description.length <= imbueTargetMaxLength ? { description } : undefined
    : ownedWeapon && Number.isSafeInteger(copy) && copy >= 1 && copy <= ownedWeapon.carried ? { item: ownedWeapon.key, copy } : undefined
  const needsPreparation = choice?.kind === 'spell' && !spellSupportsConcentration(choice.entry)
  const plan = choice && planConcentration(sheet, state.tracking?.concentration ?? [], choice.id)
  const full = !!plan && !plan.next
  const replace = plan?.replaces
  const resetWeapon = () => { setWeapon(''); setWeaponCopy('1'); setOtherWeaponName('') }
  const rules = choice && (choice.kind === 'spell'
    ? (language === 'en' ? englishSpells[choice.entry.id]?.duration ?? choice.entry.duration : choice.entry.duration)
    : (language === 'en' ? choice.entry.englishText ?? englishPeopleText[`${choice.entry.page}:${choice.entry.original}`] ?? choice.entry.text : choice.entry.text))
  const title = target ? t('Imbuir', 'Imbue') : t('Concentrar', 'Focus')
  return <PlayDialog title={title} open onClose={onClose} footer={
      <Button variant="contained" disabled={!!blocker || !plan?.next || (needsPreparation && !preparing) || (imbue && !imbueTarget)} onClick={() => {
        if (blocker || !plan?.next || (needsPreparation && !preparing) || (imbue && !imbueTarget)) return
        change({ tracking: trackConcentration(state.tracking, plan.next, choice?.kind === 'spell' && chosenDelivery
          ? { spellId: choice.id, delivery: chosenDelivery, imbueTarget } : undefined) })
        onClose()
      }}>{replace ? t('Trocar concentração', 'Replace Focus') : title}</Button>
    }>
      {target && <p>{t('Arma a imbuir', 'Weapon to imbue')} · {ownedWeapon
        ? `${inventoryWeaponName(language, ownedWeapon)}${ownedWeapon.quantity > 1 ? ` (${copy})` : ''}`
        : t('Arma fora do inventário', 'Weapon no longer in inventory')}</p>}
      <SelectField id={field} label={target ? t('Feitiço', 'Spell') : t('Em que você vai concentrar?', 'What will you Focus on?')} options={options}
        value={choice?.id ?? ''} onChange={(id) => { setSelected(id); setDelivery(undefined); resetWeapon() }} />
      {!target && unavailable && <p className="quiet" role="status">{unavailable}</p>}
      {!target && choice?.kind === 'spell' && <SelectField id={`${field}-delivery`} label={t('Forma de Entrega', 'Delivery')}
        blank={t('Não informada', 'Not recorded')} value={delivery ?? ''}
        options={deliveryRules.filter(({ id }) => !needsPreparation || id === 'imbue' || id === 'glyph').map(({ id, name }) => ({ id, name }))}
        onChange={(id) => { setDelivery(deliveryIds.find((entry) => entry === id)); resetWeapon() }} />}
      {imbue && !target && <>
        <SelectField id={`${field}-weapon`} label={t('Arma a imbuir', 'Weapon to imbue')} value={weapon}
          options={[...weapons.map((line) => ({ id: line.key, name: inventoryWeaponName(language, line) })),
            { id: otherWeapon, name: t('Outra arma (texto livre)', 'Another weapon (free text)') }]}
          onChange={(id) => { setWeapon(id); setWeaponCopy('1') }} />
        {ownedWeapon && ownedWeapon.carried > 1 && <label className="field">
          {t('Cópia da arma', 'Weapon copy')}
          <input type="number" min={1} max={ownedWeapon.carried} value={weaponCopy}
            onChange={(event) => setWeaponCopy(event.target.value)} />
        </label>}
        {weapon === otherWeapon && <label className="field">
          {t('Nome ou descrição da arma', 'Weapon name or description')}
          <input value={otherWeaponName} maxLength={imbueTargetMaxLength}
            placeholder={t('Ex.: espada da Nara', 'E.g. Nara’s sword')} onChange={(event) => setOtherWeaponName(event.target.value)} />
        </label>}
      </>}
      {rules && <p className="quiet"><MechanicalText text={rules} /></p>}
      {choice && <p className="quiet">{choice.kind === 'spell'
        ? preparing || needsPreparation
          ? t('Registre o preparo aqui. Calcule o feitiço só quando ele for entregue.', 'Record the preparation here. Calculate the spell only when it is delivered.')
          : t('Registre a concentração após resolver a Conjuração e seu efeito.', 'Record Focus after resolving the cast and its effect.')
        : t('Registre a concentração após ativar a habilidade.', 'Record Focus after activating the ability.')}</p>}
      {replace && <p role="status">{t('Isso encerra a concentração anterior.', 'This ends your previous Focus.')}</p>}
      {full && <p role="status">{t('Encerre a concentração em um feitiço antes de adicionar outro.',
        'End Focus on a spell before adding another.')}</p>}
    </PlayDialog>
}
