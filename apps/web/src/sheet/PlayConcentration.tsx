import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { Play, Sparkles, Sword, X } from 'lucide-react'
import { concentrationEntry, concentrationOptions, isSpellFocus, planConcentration, planHarpyTakeoff, spellConcentrationLimit } from '@vagabond/domain/concentration'
import { summonFocus } from '@vagabond/domain/play-creatures'
import { deliveries } from '@vagabond/rulebook/magic'
import { englishDeliveries, englishSpells } from '@vagabond/rulebook/magic-en'
import { imbueTargetMaxLength, localSpellIds, trackConcentration } from '@vagabond/domain/sheet-tracking'
import type { ImbueTarget, SheetConditionId } from '@vagabond/domain/sheet-tracking'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { Section, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { spellItemTargetName } from './spell-targets'
import { PlayDialog } from './PlayDialog'
import { damageTypes, RuleMarkers } from './RuleMarker'
import type { SheetProps } from './PeopleSheet'

const otherWeapon = ':other'

export type FocusRequest = { kind: 'ability' } | { kind: 'preparation'; spellId: string }

const focusLabel = (language: ReturnType<typeof useLanguage>, id: string) => {
  const option = concentrationEntry(id)
  return option ? displayName(language, option.entry) : id
}

const inventoryWeaponName = (language: ReturnType<typeof useLanguage>, { item, metal }: CharacterGearLine) =>
  [displayName(language, item), metal && displayName(language, metal)].filter(Boolean).join(' · ')
type CharacterGearLine = SheetProps['sheet']['gear']['lines'][number]

export function PlayConcentration({ sheet, state, change, blocker, children, request, onOpen, onClose, onActivate }: SheetProps & {
  blocker?: SheetConditionId
  children: (action: ReactNode, entries: ReactNode) => ReactNode
  request?: FocusRequest; onActivate?: (id: string, delivery: 'glyph' | 'imbue' | 'snareroot') => void; onOpen: (request: FocusRequest) => void; onClose: () => void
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
  const options = concentrationOptions(sheet, true)
  const abilities = options.filter(({ id, kind }) => kind !== 'spell' && id !== summonFocus)
  const candidates = abilities.filter(({ id }) => !active.includes(id))
  const hands = candidates.find(({ blocker }) => blocker === 'hands-occupied')
  const takeoff = hands && request && planHarpyTakeoff(state, sheet)
  const blocked = candidates.find(({ blocker }) => blocker && !takeoff)
    ?? (hands && takeoff?.blocker ? { ...hands, blocker: takeoff.blocker } : undefined)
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
  const localTargetName = (id: string) => {
    const localId = localSpellIds.find((entry) => entry === id)
    if (!localId) return
    const effect = state.tracking?.localSpellEffects?.[localId]
    if (!effect?.sustained) return
    if (effect.target === 'self') return t('Em mim', 'On myself')
    return spellItemTargetName(sheet, language, effect.target)
  }
  const focusAction = abilities.length > 0 &&
    <button ref={trigger} type="button" className="play-calculator-button play-focus-button" aria-haspopup="dialog"
      disabled={!!blocker || !candidates.length} onClick={() => onOpen({ kind: 'ability' })}>
      <Sparkles size={16} aria-hidden="true" />{t('Concentrar', 'Focus')}
    </button>
  const spellLimit = spellConcentrationLimit(sheet)
  const spellCount = active.filter(isSpellFocus).length
  const snareroot = state.tracking?.snarerootGlyph && !!sheet.countPerk('snareroot-trapper')
  const entries = (active.length > 0 || snareroot) && <Section id="concentracao-jogo" title={t('Concentração', 'Focus')} active
    icon={<Sparkles size={20} aria-hidden="true" />}
    lead={spellLimit > 1 && <span className="play-focus-count"
      aria-label={t(`${spellCount} de ${spellLimit} feitiços em concentração`, `${spellCount} of ${spellLimit} spells in Focus`)}>
      {spellCount}/{spellLimit}
    </span>}>
      <ul className="play-condition-list">{active.map((id) => {
        const option = concentrationEntry(id)
        const damage = option?.kind === 'spell' ? option.entry.damageBase : null
        const marker = damage && damageTypes[damage]
        const canLinkWeapon = state.tracking?.concentrationDeliveries?.[id] === 'imbue' && options.some((option) => option.id === id)
        const delivery = state.tracking?.concentrationDeliveries?.[id]
        const canActivate = delivery === 'glyph' || delivery === 'imbue' && !!state.tracking?.concentrationImbueTargets?.[id]
        const linkLabel = t(`Vincular arma a ${focusLabel(language, id)}`, `Link a weapon to ${focusLabel(language, id)}`)
        return <li key={id} data-tone={marker ? marker.tone : 'violet'}>
          <span className="play-condition-label">
            {marker && damage ? <RuleMarkers markers={[{ ...marker, label: `${t('Dano', 'Damage')}: ${t(damage, marker.name)}` }]} />
              : <Sparkles size={16} aria-hidden="true" />}
            {[focusLabel(language, id), deliveryName(id), weaponName(id), localTargetName(id)].filter(Boolean).join(' · ')}
          </span>
          {canActivate && onActivate && (delivery === 'glyph' || delivery === 'imbue') && <button type="button" aria-haspopup="dialog"
            aria-label={t(`Acionar ${focusLabel(language, id)}`, `Trigger ${focusLabel(language, id)}`)} onClick={() => onActivate(id, delivery)}>
            <Play size={16} aria-hidden="true" />
          </button>}
          {canLinkWeapon && <button type="button" aria-label={linkLabel} title={linkLabel} aria-haspopup="dialog" disabled={!!blocker}
            onClick={() => onOpen({ kind: 'preparation', spellId: id })}><Sword size={16} aria-hidden="true" /></button>}
          <button type="button" aria-label={t(`Encerrar concentração em ${focusLabel(language, id)}`, `End Focus on ${focusLabel(language, id)}`)} onClick={() => {
            restoreTriggerFocus.current = true
            change({ tracking: trackConcentration(state.tracking, active.filter((entry) => entry !== id)) })
          }}><X size={16} aria-hidden="true" /></button>
        </li>
      })}{snareroot && <li data-tone="violet">
        <span className="play-condition-label"><Sparkles size={16} aria-hidden="true" />
          {t('Armadilha de Raízes · Glifo', 'Snareroot Trapper · Glyph')}
        </span>
        {onActivate && <button type="button" aria-haspopup="dialog" aria-label={t('Acionar Armadilha de Raízes', 'Trigger Snareroot Trapper')}
          onClick={() => onActivate('sprout', 'snareroot')}><Play size={16} aria-hidden="true" /></button>}
        <button type="button" aria-label={t('Encerrar Armadilha de Raízes', 'End Snareroot Trapper')}
          onClick={() => change({ tracking: { ...state.tracking, snarerootGlyph: undefined } })}><X size={16} aria-hidden="true" /></button>
      </li>}</ul>
    </Section>
  return <>
    {children(focusAction, entries)}
    {request && <ConcentrationEditor sheet={sheet} state={state} change={change} blocker={blocker}
      request={request} onClose={onClose} takeoffPlan={takeoff} unavailable={request.kind === 'ability' ? unavailable || undefined : undefined}
      choices={request.kind === 'ability' ? candidates.filter(option => !option.blocker || option === hands && takeoff?.stow)
        : options.filter(({ id, kind }) => kind === 'spell' && id === request.spellId && active.includes(id))} />}
  </>
}

function ConcentrationEditor({ sheet, state, change, blocker, request, choices, takeoffPlan, unavailable, onClose }: SheetProps & {
  blocker?: SheetConditionId; request: FocusRequest; choices: ReturnType<typeof concentrationOptions>
  takeoffPlan?: ReturnType<typeof planHarpyTakeoff>
  unavailable?: string; onClose: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const preparation = request.kind === 'preparation'
  const priorWeapon = preparation ? state.tracking?.concentrationImbueTargets?.[request.spellId] : undefined
  const describedWeapon = priorWeapon && 'description' in priorWeapon ? priorWeapon.description : undefined
  const [selected, setSelected] = useState(preparation ? request.spellId : '')
  const [weapon, setWeapon] = useState(priorWeapon && 'item' in priorWeapon ? priorWeapon.item : describedWeapon ? otherWeapon : '')
  const [weaponCopy, setWeaponCopy] = useState(priorWeapon && 'copy' in priorWeapon ? String(priorWeapon.copy) : '1')
  const [otherWeaponName, setOtherWeaponName] = useState(describedWeapon ?? '')
  const choice = choices.find(({ id }) => id === selected)
  const options = choices.map(({ id, kind }) => ({
    id, name: focusLabel(language, id),
    hint: kind === 'spell' ? t('Feitiço', 'Spell') : kind === 'perk' ? t('Habilidade geral', 'Perk')
      : kind === 'trait' ? t('Habilidade ancestral', 'Trait') : t('Habilidade de classe', 'Class feature'),
  })).sort((a, b) => a.name.localeCompare(b.name, language))
  const weapons = preparation ? sheet.gear.lines.filter(({ item, carried }) => item.weapon && carried > 0) : []
  const ownedWeapon = weapons.find(({ key }) => key === weapon)
  const copy = Number(weaponCopy)
  const description = otherWeaponName.trim()
  const imbueTarget: ImbueTarget | undefined = !preparation ? undefined : weapon === otherWeapon
    ? description && description.length <= imbueTargetMaxLength ? { description } : undefined
    : ownedWeapon && Number.isSafeInteger(copy) && copy >= 1 && copy <= ownedWeapon.carried ? { item: ownedWeapon.key, copy } : undefined
  const takeoff = choice?.blocker === 'hands-occupied' ? takeoffPlan : undefined
  const plan = takeoff?.stow ? takeoff : choice && planConcentration(sheet, state.tracking?.concentration ?? [], choice.id)
  const full = !!plan && !plan.next
  const replace = plan?.replaces
  const rules = choice && (choice.kind === 'spell'
    ? (language === 'en' ? englishSpells[choice.entry.id]?.duration ?? choice.entry.duration : choice.entry.duration)
    : (language === 'en' ? choice.entry.englishText ?? englishPeopleText[`${choice.entry.page}:${choice.entry.original}`] ?? choice.entry.text : choice.entry.text))
  const title = preparation ? t('Vincular arma imbuída', 'Link imbued weapon') : t('Concentrar', 'Focus')
  const next = !blocker && (!preparation || imbueTarget) ? plan?.next : undefined
  return <PlayDialog title={title} mechanic="focus" open onClose={onClose} footer={<>
      {takeoff?.stow && <Button onClick={onClose}>{t('Cancelar', 'Cancel')}</Button>}
      <Button variant="contained" disabled={!next} onClick={() => {
        if (!next) return
        change({ ...takeoff?.stow, tracking: trackConcentration(state.tracking, next, choice?.kind === 'spell'
          ? { spellId: choice.id, delivery: 'imbue', imbueTarget } : undefined) })
        onClose()
      }}>{takeoff?.stow ? t('Guardar equipamentos e voar', 'Stow equipment and fly') : replace ? t('Trocar concentração', 'Replace Focus') : preparation ? t('Vincular arma', 'Link weapon') : title}</Button>
    </>}>
      {preparation ? <p>{focusLabel(language, request.spellId)}</p>
        : <SelectField id={field} label={t('Em que você vai concentrar?', 'What will you Focus on?')}
          options={options} value={choice?.id ?? ''} disabled={!options.length} onChange={setSelected} />}
      {takeoff?.stow && <p role="status">{t('Para voar, você precisa das duas mãos livres.', 'You need both hands free to fly.')}</p>}
      {unavailable && <p className="quiet" role="status">{unavailable}</p>}
      {preparation && <>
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
      {choice && !preparation && <p className="quiet">
        {t('Registre a concentração após ativar a habilidade.', 'Record Focus after activating the ability.')}</p>}
      {replace && <p role="status">{t('Isso substitui a concentração anterior desse tipo.', 'This replaces your previous Focus of that type.')}</p>}
      {full && <p role="status">{t('Encerre a concentração em um feitiço antes de adicionar outro.',
        'End Focus on a spell before adding another.')}</p>}
    </PlayDialog>
}
