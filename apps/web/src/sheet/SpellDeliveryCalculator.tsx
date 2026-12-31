import type { ItemCastingSource, StoredCasting } from '@vagabond/domain/relic-equipment'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, ChevronRight, Crosshair, Gem, Map as MapIcon, Package, Pencil, Shield, Sword, UserRound, X } from 'lucide-react'
import { spells } from '@vagabond/rulebook/magic'
import { spellTitles, traitTitles } from '@vagabond/rulebook/editorial-names'
import type { Character } from '@vagabond/domain/character'
import { lowestDifficulty } from '@vagabond/domain/gear'
import { effectivePolymorphLevel } from '@vagabond/domain/player-creatures'
import { isPreparationDelivery, planConcentration } from '@vagabond/domain/concentration'
import { currentResources, localSpellIds, tapResourcePatch } from '@vagabond/domain/sheet-tracking'
import { statusRules } from '@vagabond/rulebook/status'
import type { LocalSpellTarget, SheetTracking } from '@vagabond/domain/sheet-tracking'
import type { ActiveHex } from '@vagabond/domain/hex'
import { castingOptions, estimateSpell, spellDeliveryDimensions, spellForCalculator, tempoSpeedFeet } from '@vagabond/domain/spell-calculator'
import type { CastingResources, DeliveryId, SpellEstimate, SpellMode } from '@vagabond/domain/spell-calculator'
import { feetPerSquare, formatDistance, formatGridDistance } from '@vagabond/domain/distance'
import { CompactStepper } from './CompactStepper'
import { QuantityField } from './controls'
import { ChoiceOption, Selection } from './Selection'
import { displayName, useLanguage, useT } from './language'
import { ResourceEditor } from './PlayResources'
import { PlayDialog } from './PlayDialog'
import { SpellText } from './SpellText'
import { GuideRuleText } from './GuidePresentation'
import { MechanicalParagraphs } from './MechanicalText'
import { damageTypes } from './RuleMarker'
import { DeliveryDiagram } from './DeliveryDiagram'
import { SpellSelection, useCastingDeliveries } from './SpellSelection'
import { eligibleSpellItems, localTargetDeliveries, selfCastSpells, spellItemTargetName } from './spell-targets'
import { enchantManaRequired, validEnchantPowers } from '@vagabond/domain/relic-equipment'
import type { RelicPowerValue } from '@vagabond/rulebook/relic-powers'
import type { OwnedImbueTarget } from '@vagabond/domain/sheet-tracking'
import { EnchantPowers, RelicPowerLabels } from './EnchantPowers'
import { SpellCastReview } from './SpellCastReview'
import type { CastRecord, CastReviewView } from './SpellCastReview'
import './spell-calculator.css'

type Props = CastingResources & {
  sheet: Character; requestedSpell?: { spellId: string; activation?: 'glyph' | 'imbue' | 'snareroot' }
  itemSource?: ItemCastingSource
  capture?: { target: OwnedImbueTarget; kind: 'staff' | 'ring' | 'scroll' | 'reserve'; limit: number; onStore: (casting: StoredCasting) => void }
  dialog?: { open: boolean; onClose: () => void }
  account?: string; heroId?: string; concentration?: readonly string[]; hex?: ActiveHex
  tracking?: SheetTracking; hasSustainedRaise?: boolean; onManaChange?: (mana: number) => void; onRecordCast?: (record: CastRecord) => void
}
type CastingView = 'configuration' | 'spell' | 'delivery' | 'powers' | 'mana'
type NumberField = 'delivery' | 'width' | 'height' | 'damage' | 'effect' | 'push' | 'hp' | 'ward'
type Draft = {
  spellId: string; delivery: DeliveryId; mode: SpellMode
  values: Partial<Record<NumberField, number>>
  elven: boolean; quickening: boolean
}

const maxInlineTargets = 4
const selfTarget = ':self'
const radiusDeliveries = new Set<DeliveryId>(['aura', 'sphere'])
const initial: Draft = { spellId: '', delivery: 'touch', mode: 'effect', values: {}, elven: false, quickening: false }

function configure(sheet: Character, prior: Draft, change: Partial<Pick<Draft, 'spellId' | 'delivery' | 'mode'>>): Draft {
  const next = { ...prior, ...change }
  if (!spellForCalculator(sheet, next.spellId)?.entry.damageBase) next.mode = 'effect'
  if (next.spellId === 'missile' && next.mode === 'effect') next.mode = 'both'
  const before = castingOptions(sheet, prior.spellId, prior.delivery, prior.mode)
  const after = castingOptions(sheet, next.spellId, next.delivery, next.mode)
  if (!after.spell || after.delayed && prior.delivery !== next.delivery) return { ...next, values: {}, elven: false, quickening: false }
  const { values } = prior
  const keepEffect = before.effect === after.effect
  const sameMeasure = prior.delivery === next.delivery || radiusDeliveries.has(prior.delivery) && radiusDeliveries.has(next.delivery)
  const keepDelivery = sameMeasure && !!after.deliveryUpcast
  return {
    ...next,
    values: {
      delivery: keepDelivery ? values.delivery : undefined,
      width: keepDelivery ? values.width : undefined,
      height: keepDelivery ? values.height : undefined,
      damage: after.damageUpcast ? values.damage : undefined,
      effect: keepEffect ? values.effect : undefined,
      push: keepEffect ? values.push : undefined,
      ward: keepEffect ? values.ward : undefined,
      hp: after.isSorcerer ? values.hp : undefined,
    },
    elven: prior.elven && after.elven && next.delivery !== 'touch',
    quickening: prior.quickening && after.quickening !== undefined,
  }
}

export function SpellDeliveryCalculator({ sheet: baseSheet, itemSource, capture, requestedSpell, dialog, onManaChange, account, heroId,
  concentration = [], hex, tracking, hasSustainedRaise, onRecordCast, ...baseResources }: Props) {
  const t = useT()
  const [payWithCharges, setPayWithCharges] = useState(true)
  const itemEntry = itemSource && spells.find(({ id }) => id === itemSource.spellId)
  const chargePayment = payWithCharges ? itemSource?.charges : undefined
  const itemSkill = baseSheet.skillList.find(({ id }) => id === (baseSheet.castingSkill ?? 'arcana'))
  const fromItem = itemEntry && itemSkill ? { entry: itemEntry, source: itemSource.item.name, choiceSlot: undefined,
    temporary: undefined, ancestryDeliveryDiscount: undefined, casts: [{ ...itemSkill, source: itemSource.item.name, discount: undefined }] } : undefined
  const availableInscription = capture?.kind === 'scroll' ? spells.map((entry) => ({ entry, source: 'Spell Scroll',
    choiceSlot: undefined, temporary: undefined, ancestryDeliveryDiscount: undefined, casts: [] })) : undefined
  const sheet = availableInscription ? { ...baseSheet, spells: availableInscription } : fromItem ? { ...baseSheet, spells: [fromItem], castMax: baseSheet.castMax ?? itemSource?.charges ?? 0 } : baseSheet
  const fixed = itemSource?.fixed
  const restricted = !!itemSource || !!capture
  const resources = fixed || capture?.kind === 'scroll' ? { ...baseResources, maximumMana: 100, currentMana: 100,
    castMaxModifier: 100 } : chargePayment !== undefined ? { ...baseResources, currentMana: chargePayment, maximumMana: itemSource?.item.id === 'wand-of-missiles' ? 5 : 10 } : baseResources
  const language = useLanguage()
  const english = language === 'en'
  const deliveries = useCastingDeliveries()
  const [draft, setDraft] = useState(initial)
  const [target, setTarget] = useState('')
  const [enchantPowers, setEnchantPowers] = useState<RelicPowerValue[]>([])
  const [enchantTargets, setEnchantTargets] = useState<OwnedImbueTarget[]>([])
  const [targetCopy, setTargetCopy] = useState('1')
  const [tempoDirection, setTempoDirection] = useState(1)
  const [deliveryEvent, setDeliveryEvent] = useState<'manual' | 'prepare' | 'activate'>('manual')
  const [snareroot, setSnareroot] = useState(false)
  const [arcaneSurge, setArcaneSurge] = useState(false)
  const [includeUnknown, setIncludeUnknown] = useState(false)
  const [review, setReview] = useState(false)
  const [reviewView, setReviewView] = useState<CastReviewView>('review')
  const reviewTrigger = useRef<HTMLButtonElement>(null)
  const updateReviewView = (next: CastReviewView, trigger?: HTMLButtonElement) => {
    if (trigger) reviewTrigger.current = trigger
    setReviewView(next)
  }
  useLayoutEffect(() => {
    if (reviewView !== 'review') {
      viewBack.current?.closest('.MuiDialog-paper')?.querySelector('.MuiDialogContent-root')?.scrollTo(0, 0)
      viewBack.current?.focus({ preventScroll: true })
    } else if (reviewTrigger.current) {
      reviewTrigger.current.focus({ preventScroll: true })
      reviewTrigger.current = null
    }
  }, [reviewView])
  const [view, setView] = useState<CastingView>('configuration')
  const targetFieldId = useId()
  const viewBack = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<{ element: HTMLButtonElement; scroll?: HTMLElement; top?: number }>(undefined)
  const showView = (next: CastingView, element: HTMLButtonElement) => {
    const scroll = element.closest<HTMLElement>('.MuiDialogContent-root') ?? undefined
    returnTo.current = { element, scroll, top: scroll?.scrollTop }
    setView(next)
  }
  useLayoutEffect(() => {
    if (view !== 'configuration') {
      viewBack.current?.closest('.MuiDialog-paper')?.querySelector('.MuiDialogContent-root')?.scrollTo(0, 0)
      viewBack.current?.focus({ preventScroll: true })
    } else if (returnTo.current) {
      const { element, scroll, top } = returnTo.current
      if (scroll && top !== undefined) scroll.scrollTop = top
      element.focus({ preventScroll: true })
      returnTo.current = undefined
    }
  }, [view])
  const backToConfiguration = () => setView('configuration')
  const recorded = useRef(false)
  const [resolutionFooter, setResolutionFooter] = useState<HTMLDivElement | null>(null)
  const castButton = useRef<HTMLButtonElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)
  const wasReviewing = useRef(false)
  useEffect(() => {
    if (review) backButton.current?.focus()
    else if (wasReviewing.current && dialog?.open !== false) castButton.current?.focus()
    wasReviewing.current = review
  }, [review, dialog?.open])
  useEffect(() => {
    if (requestedSpell) {
      setDraft((prior) => configure(sheet, requestedSpell.activation || itemSource ? initial : prior, {
        spellId: requestedSpell.spellId,
        ...(requestedSpell.activation && { delivery: requestedSpell.activation === 'snareroot' ? 'glyph' : requestedSpell.activation }),
      }))
      setPayWithCharges(true)
      setDeliveryEvent(requestedSpell.activation ? 'activate' : 'manual')
      setSnareroot(requestedSpell.activation === 'snareroot')
      setTarget('')
      setTargetCopy('1')
      setEnchantPowers([])
      setEnchantTargets([])
      setView('configuration')
    }
    // The request is an explicit action. Resource or sheet updates do not overwrite a later choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedSpell])
  const open = dialog?.open ?? true
  useEffect(() => {
    if (!open) {
      setDeliveryEvent('manual')
      setSnareroot(false)
      setArcaneSurge(false)
      setTarget('')
      setTargetCopy('1')
      setEnchantPowers([])
      setEnchantTargets([])
      setReview(false)
      setReviewView('review')
      setView('configuration')
      recorded.current = false
    }
  }, [open])

  const { spellId, delivery, mode, values, elven, quickening } = fixed ? {
    spellId: fixed.estimate.spellId, delivery: fixed.estimate.delivery, mode: fixed.estimate.mode,
    values: { delivery: fixed.estimate.deliverySteps, width: fixed.estimate.lineWidthSteps, height: fixed.estimate.lineHeightSteps,
      damage: fixed.estimate.damageSteps, effect: fixed.estimate.effectSteps, push: fixed.estimate.pushDistanceSteps,
      ward: fixed.estimate.wardReaction, hp: undefined },
    elven: false, quickening: false,
  } : draft
  const knownEntries = new Map(sheet.spells.map(({ entry }) => [entry.id, entry]))
  const known = new Set(knownEntries.keys())
  const archwizard = !restricted && sheet.heroClass?.id === 'wizard' && sheet.level >= 10
  const entries = archwizard && includeUnknown ? spells : [...knownEntries.values()]
  const choices = castingOptions(sheet, spellId, delivery, mode)
  const { effect } = choices
  const spell = known.has(spellId) || archwizard && includeUnknown ? choices.spell : undefined
  const deliveryRule = deliveries.find(({ id }) => id === delivery)!
  const delayed = isPreparationDelivery(delivery)
  const standaloneGlyph = choices.snareroot && !!tracking?.snarerootGlyph
  const preparedHere = delayed && tracking?.concentrationDeliveries?.[spellId] === delivery
  const boundWeapon = tracking?.concentrationImbueTargets?.[spellId]
  const linkedImbue = delivery === 'imbue' && (preparedHere && boundWeapon && ('description' in boundWeapon
    || sheet.gear.lines.some(({ key, item, carried }) => key === boundWeapon.item && item.weapon && carried >= boundWeapon.copy))
    || tracking?.details?.['imbued-spell'] === spellId && choices.imbueContinuously
      && sheet.gear.equipped.some(({ line, copy }) => `${line.key}-${copy}` === tracking.details?.['imbued-weapon']))
  const canActivate = delivery === 'glyph' ? standaloneGlyph || preparedHere : linkedImbue
  const imbue = delivery === 'imbue'
  const imbuePrepared = imbue && (preparedHere || linkedImbue
    || requestedSpell?.activation === 'imbue' && requestedSpell.spellId === spellId)
  const preparing = delayed && (imbue ? !imbuePrepared : deliveryEvent !== 'activate')
  const actualPrep = preparing && (imbue || deliveryEvent === 'prepare')
  const useSnareroot = !!choices.snareroot && snareroot && preparing
  const activating = delayed && !preparing
  const localSpell = localSpellIds.find((id) => id === spellId)
  const targetsAvailable = !!spell && !!onRecordCast && (localTargetDeliveries.has(delivery) || localSpell === 'enchant' && delivery !== 'imbue') && mode !== 'damage'
  const canTargetSelf = targetsAvailable && selfCastSpells.has(spellId)
  const items = targetsAvailable && (localSpell === 'bless' || localSpell === 'enchant')
    ? eligibleSpellItems(sheet, language, localSpell) : []
  const useItemMenu = items.length + Number(canTargetSelf) + 1 > maxInlineTargets
  const selectedItem = items.find(({ key }) => key === target)
  const copy = Number(targetCopy)
  const spellTarget: LocalSpellTarget | undefined = target === selfTarget && canTargetSelf ? 'self'
    : selectedItem && Number.isSafeInteger(copy) && copy >= 1 && copy <= selectedItem.carried ? { item: selectedItem.key, copy } : undefined
  const enchantItem = sheet.gear.lines.find(({ key }) => key === selectedItem?.key)?.item
  const canFocusEnchant = !!enchantItem && (sheet.countPerk('gish') > 0 && !!enchantItem.weapon ||sheet.gear.castingEquipment?.focusOptions.some(({ line }) => line.key === selectedItem?.key) === true
    || sheet.gear.ritualDagger?.line.key === selectedItem?.key && sheet.gear.ritualDagger?.copy === copy)
  const otherEnchantItems = enchantTargets.filter((entry) => delivery !== 'touch'
    && !(entry.item === selectedItem?.key && entry.copy === copy) && items.some(({ key, carried }) => key === entry.item && entry.copy <= carried))
  const selfLabel = t('Em mim', 'On myself')
  const targetLabel = spellTarget === 'self' ? selfLabel : spellTarget && spellItemTargetName(sheet, language, spellTarget)
  const nextFocus = spell && preparing && !useSnareroot ? planConcentration(sheet, concentration, spellId) : undefined
  const conditions = resources.conditionIds ?? []
  const focusBlocked = conditions.some((id) =>
    id === 'dazed' || id === 'berserk' || id === 'incapacitated' || id === 'paralyzed' || id === 'unconscious')
  const maxMana = resources.maximumMana ?? sheet.mana ?? 0
  const availableMana = resources.currentMana ?? maxMana
  const canEditMana = !itemSource && onManaChange !== undefined && resources.currentMana != null
  const number = (id: NumberField) => values[id] ?? 0
  const configuration = (adjustment?: { id: NumberField; value: number }) => {
    const numberFor = (id: NumberField) => adjustment?.id === id ? adjustment.value : number(id)
    const config: SpellEstimate = {
      spellId, delivery, mode: preparing ? spellId === 'missile' ? 'damage' : 'effect' : mode,
      deliverySteps: choices.deliveryUpcast && numberFor('delivery'),
      lineWidthSteps: choices.deliveryUpcast && delivery === 'line' ? numberFor('width') : undefined,
      lineHeightSteps: choices.deliveryUpcast && delivery === 'line' ? numberFor('height') : undefined,
      damageSteps: !preparing && choices.damageUpcast ? numberFor('damage') : undefined,
      effectSteps: !preparing && effect && effect !== 'ward' ? numberFor('effect') : undefined,
      pushDistanceSteps: !preparing && effect === 'push' ? numberFor('push') : undefined,
      elvenDiscount: choices.elven && delivery !== 'touch' && !imbue && elven,
      quickening: choices.quickening !== undefined && quickening,
      hpPayment: !preparing && !itemSource && choices.isSorcerer ? numberFor('hp') : undefined,
      prepHpPayment: actualPrep && !itemSource && choices.isSorcerer ? numberFor('hp') : undefined,
      wardReaction: !preparing && effect === 'ward' ? numberFor('ward') : undefined,
      snareroot: useSnareroot,
      arcaneSurge: activating && !!choices.surge && arcaneSurge,
    }
    return config
  }
  const estimate = (adjustment?: { id: NumberField; value: number }) => spell && (!preparing || actualPrep)
    ? estimateSpell(sheet, fixed?.estimate ?? configuration(adjustment), resources) : undefined
  const quote = estimate()

  const costRestriction = (cost: NonNullable<typeof quote>['cast']) =>
    cost.exceedsLimit ? t('Excede o limite por Conjuração.', 'Exceeds the casting limit.')
      : cost.exceedsPool || cost.missingMana ? t('Excede a Mana disponível.', 'Exceeds available Mana.')
        : cost.missingHp ? t('Excede os PV disponíveis.', 'Exceeds available HP.') : undefined
  const invalidPowers = effect === 'enchant' && enchantItem && !validEnchantPowers(enchantItem, enchantPowers, number('effect'), canFocusEnchant)
  const minimumEnchant = enchantManaRequired(enchantPowers)
  const castConditionReason = quote?.prohibitingConditions.length
    ? quote.prohibitingConditions.map((id) => statusRules[id][language].name).join(', ') + ' · '
      + t('Impede a Conjuração.', 'Prevents casting.')
    : undefined
  const captureInvalid = capture && quote && quote.cast.mana > capture.limit
  const focusRestriction = useSnareroot ? undefined : focusBlocked
    ? t('Um Estado impede a Concentração.', 'A Condition prevents Focus.')
    : !nextFocus?.next ? t('Encerre uma Concentração antes de registrar o preparo.', 'End an existing Focus before recording the preparation.') : undefined
  const invalid = captureInvalid ? t('A configuração excede a capacidade deste item.', 'The configuration exceeds this item’s capacity.') : invalidPowers ? minimumEnchant > number('effect')
    ? t('Os poderes escolhidos exigem ' + minimumEnchant + ' Mana de amplificação.', 'The selected Powers require ' + minimumEnchant + ' Upcast Mana.')
    : t('Confira os poderes escolhidos para este item.', 'Check the Powers selected for this item.')
    : selectedItem && !spellTarget ? t('Escolha uma cópia disponível do item.', 'Choose an available copy of the item.') : !spell ? t('Escolha um feitiço.', 'Choose a spell.')
    : preparing ? useSnareroot && standaloneGlyph ? t('Encerre o glifo de Armadilha de Raízes antes de registrar outro.', 'End the Snareroot Trapper glyph before recording another.')
      : focusRestriction || (actualPrep && (!quote?.prep ? t('Confira os valores.', 'Check the values.')
        : !quote.handsReady ? t('Libere as mãos ou empunhe um Foco para conjurar.', 'Free your hands or hold a Trinket to cast.')
          : castConditionReason ?? costRestriction(quote.prep)) || undefined)
      : activating && !canActivate ? imbue
        ? t('Vincule uma arma ao preparo em Concentração.', 'Link a weapon to the preparation in Focus.')
        : t('Prepare e vincule a Entrega primeiro.', 'Prepare and link the Delivery first.')
      : !quote ? t('Confira os valores e use números inteiros não negativos.', 'Check the values and use nonnegative whole numbers.')
        : !itemSource && !activating && !quote.handsReady ? t('Libere as mãos ou empunhe um Foco para conjurar.', 'Free your hands or hold a Trinket to cast.')
          : castConditionReason ?? costRestriction(quote.cast)
  const baseLimit = Math.max(0, (sheet.castMax ?? 0) + (resources.castMaxModifier ?? 0))
  const limit = quote?.cast.limit ?? baseLimit
  const select = (patch: Partial<Pick<Draft, 'spellId' | 'delivery' | 'mode'>>) => {
    setDraft((prior) => configure(sheet, prior, patch))
    if (patch.spellId !== undefined || patch.delivery !== undefined) {
      setView('configuration')
      setDeliveryEvent('manual')
      setSnareroot(false)
      setArcaneSurge(false)
    }
    if (patch.spellId !== undefined && patch.spellId !== spellId
      || patch.delivery !== undefined && spellId !== 'enchant' && !localTargetDeliveries.has(patch.delivery)
      || patch.mode === 'damage') {
      setTarget('')
      setTargetCopy('1')
      setEnchantPowers([])
      setEnchantTargets([])
    }
    recorded.current = false
  }
  const record = (result: CastRecord) => {
    if (!onRecordCast || recorded.current) return
    recorded.current = true
    setReview(false)
    setReviewView('review')
    if (itemSource && fixed) {
      onRecordCast({ ...result, cost: undefined, usedStored: { ...itemSource.target, index: itemSource.castingIndex! } })
    } else if (itemSource && chargePayment !== undefined && result.cost?.mana) {
      onRecordCast({ ...result, cost: undefined, itemCharges: { ...itemSource.target, cost: result.cost.mana } })
    } else onRecordCast(result)
  }
  const recordPreparation = (payCost: boolean) => record({
    ...(useSnareroot ? { snarerootGlyph: true } : nextFocus?.next && { focus: { active: nextFocus.next, spellId, delivery } }),
    ...(payCost && quote?.prep && { cost: quote.prep }),
  })
  const cast = () => {
    if (invalid || !onRecordCast) return
    setView('configuration')
    if (capture && quote && !recorded.current) {
      recorded.current = true
      capture.onStore({ estimate: configuration(), cost: quote.cast.mana, skill: checkProfile?.id,
        difficulty: checkProfile?.difficulty ?? undefined, damageSides: quote.damageDice?.sides, damageBonus: quote.damageDice?.bonus })
    } else if (preparing) recordPreparation(actualPrep)
    else if (quote) {
      recorded.current = false
      setReviewView('review')
      setReview(true)
    }
  }
  const distance = (feet: number) => formatDistance(feet, english, true)
  const sizeLabels = {
    aura: t('Raio', 'Radius'), cone: t('Comprimento', 'Length'), cube: t('Cubos', 'Cubes'),
    line: t('Comprimento × largura × altura', 'Length × width × height'), remote: t('Alvos', 'Targets'), sphere: t('Raio', 'Radius'),
    touch: '', glyph: '', imbue: '',
  }
  const axes = spellDeliveryDimensions(delivery, number('delivery'), number('width'), number('height'))
  const deliveryValue = (size: number) => delivery === 'remote' || delivery === 'cube' ? size : distance(size)
  const dimensions = quote?.size === undefined ? undefined : delivery === 'cube'
    ? quote.size + ' · ' + distance(feetPerSquare) + ' ' + t('de lado', 'per side')
    : delivery === 'remote' ? quote.size
      : delivery === 'line' && quote.width !== undefined && quote.height !== undefined
        ? [quote.size, quote.width, quote.height].map((feet) => formatDistance(feet, english, true)).join(' × ')
        : formatGridDistance(quote.size, english)
  const delta = (value: number) => value > 0 ? '+' + value : String(value).replace('-', '−')
  const wardRestriction = t('Saldo insuficiente para a reação.', 'Not enough Mana for the reaction.')
  const wardShortfall = !!quote?.wardReaction?.missingMana
  const stepRestrictions = new Set<string>()
  const stepper = (id: NumberField, label: string, value: string | number, next: string | number, action = label) => {
    const current = number(id)
    const proposal = estimate({ id, value: current + 1 })
    const step = (value: number) => setDraft((prior) => ({ ...prior, values: { ...prior.values, [id]: value } }))
    const manaDelta = id === 'ward' ? 1 : (proposal?.cast.mana ?? 0) - (quote?.cast.mana ?? 0)
    const hpDelta = (proposal?.cast.hp ?? 0) - (quote?.cast.hp ?? 0)
    const price = hpDelta ? delta(manaDelta) + ' Mana · ' + delta(hpDelta) + ' ' + t('PV', 'HP') : delta(manaDelta) + ' Mana'
    const maxSize = effect === 'push' && id === 'effect' && value === next
    const blocked = proposal && (costRestriction(proposal.cast) ??
      (proposal.wardReaction?.missingMana ? wardRestriction : undefined))
    const available = !!proposal && !blocked && !maxSize
    if (blocked && !maxSize && blocked !== invalid && !(wardShortfall && blocked === wardRestriction)) {
      stepRestrictions.add(blocked)
    }
    const nextLabel = maxSize ? t('Maior tamanho possível.', 'Largest possible size.')
      : proposal ? next + ' · ' + price : t('Aumento indisponível', 'Increase unavailable')
    return <div key={id} className="casting-stepper" data-casting-field={id} title={maxSize ? undefined : blocked}>
      <span>{label}</span>
      <div className="casting-stepper-controls">
        <CompactStepper label={label} value={value}
          decreaseLabel={t('Diminuir · ', 'Decrease · ') + action} increaseLabel={t('Aumentar · ', 'Increase · ') + action}
          onDecrease={current ? () => step(current - 1) : undefined} onIncrease={available ? () => step(current + 1) : undefined} />
      </div>
      <small>{nextLabel}</small>
    </div>
  }
  const sizeCategory = (amount: number) => {
    const labels = [t('Pequeno', 'Small'), t('Médio', 'Medium'), t('Grande', 'Large'), t('Enorme', 'Huge'),
      t('Gigante', 'Giant'), t('Colossal', 'Colossal')]
    return labels[amount] ?? labels.at(-1)!
  }
  const effectValue = (amount: number) => {
    const slots = (value: number) => value + ' ' + (value === 1 ? t('Espaço', 'Slot') : t('Espaços', 'Slots'))
    const level = sheet.level + amount
    const items = (value: number) => value + ' × ' + slots(value)
    switch (spellId) {
      case 'hold': return (level + 1) + t(' DV ou Espaços', ' HD or Slots')
      case 'adhere': case 'dispel': return t('Nível ', 'Level ') + level
      case 'polymorph': return t('Nível ', 'Level ') + effectivePolymorphLevel(sheet.level, sheet.features.some(({ id }) => id === 'feral-shift'), amount)
      case 'beast': case 'raise': return level + ' ' + t('DV', 'HD')
      case 'sleep': return (level + 1) + ' ' + t('DV', 'HD')
      case 'animate': return items(1 + amount)
      case 'life': return (amount ? amount + 'd6 ' : '0 ') + t('PV adicionais', 'extra HP')
      case 'disintegrate': case 'mend': return slots(1 + amount)
      case 'forge': return (amount ? 5 * amount : 2) + t(' ouros', ' gold')
      case 'gust': return sizeCategory(amount) + ' · ' + slots(2 + amount) + ' · ' + distance(5 * (1 + amount))
      case 'junk': return items(1 + amount) + ' · ' + (1 + 5 * amount) + t(' pratas', ' silver')
      case 'kinesis': return sizeCategory(amount) + ' · ' + level + ' ' + t('DV ou Espaços', 'HD or Slots')
      case 'levitate': return distance(amount ? 5 * amount : 1)
      case 'tempo': return '±' + distance(tempoSpeedFeet(amount))
      case 'hand': return 1 + amount
      default: return amount + ' Mana'
    }
  }
  const die = quote?.damageDice
  const damageValue = (added: number) => die ? (die.count + added) + 'd' + die.sides + (die.bonus ? ` + ${die.bonus}` : '') : '—'
  const modeLabels = {
    effect: t('Efeito', 'Effect'), damage: t('Dano', 'Damage'), both: t('Dano e efeito · +1 Mana', 'Damage and effect · +1 Mana'),
  }

  const freshProfile = lowestDifficulty(spell?.casts.filter(({ discount }) => !elven || discount) ?? [])
  const checkProfile = fixed?.skill && itemSkill ? { ...itemSkill, id: fixed.skill, difficulty: fixed.difficulty ?? null } : freshProfile
    ?? sheet.skillList.find(({ id }) => id === sheet.castingSkill)
  const rules = view === 'spell' && spell ? <SpellText entry={spell.entry} editorial /> : <>
    <DeliveryDiagram delivery={delivery} />
    <MechanicalParagraphs text={deliveryRule.description} />
    {deliveryRule.upcast && <GuideRuleText english={english} compact paragraph={{
      heading: t('Amplificação da entrega', 'Delivery upcast'), text: deliveryRule.upcast,
    }} />}
  </>
  const inspectionButton = (target: 'spell' | 'delivery', label: string) => {
    const Icon = target === 'spell' ? BookOpen : MapIcon
    return <button type="button" className="text-button casting-inspection-trigger"
      onClick={(event) => showView(target, event.currentTarget)}><Icon size={14} aria-hidden="true" />{label}</button>
  }

  const cost = preparing ? quote?.prep : quote?.cast
  const total = fixed ? 0 : preparing && spell && !actualPrep ? 0 : cost?.mana
  const additional = cost && cost.deliveryUpcast + cost.damage + cost.effect + cost.both
  const damage = !preparing && quote?.damageDice
  const damageType = spell?.entry.damageBase
  const damageMarker = damageType && damageTypes[damageType]
  const effectSummary = effect === 'linear' ? effectValue(number('effect'))
    : effect === 'push' ? sizeCategory(number('effect')) + ' · ' + distance(5 * (1 + number('push')))
      : undefined
  const appliesEffect = spell && !preparing && mode !== 'damage'
  const outcomes = spell && (dimensions !== undefined || damage || appliesEffect) && <div className="casting-outcomes">
    {dimensions !== undefined && <span>{sizeLabels[delivery]} · <strong>{dimensions}</strong></span>}
    {damage && <span>{t('Dano', 'Damage')} · <strong className={damageMarker ? 'reference-marker-' + damageMarker.tone : undefined}>
      {damage.count}d{damage.sides}{damage.bonus ? ` + ${damage.bonus}` : ''}</strong>{damageType && damageMarker && <> · {t(damageType, damageMarker.name)}</>}
      {damage.explodesOnOne && t(' · explode no 1', ' · explodes on a 1')}</span>}
    {appliesEffect && (effectSummary ? <span>{t('Efeito', 'Effect')} · <strong>{effectSummary}</strong></span>
      : <span>{t('Aplica o efeito', 'Applies effect')}</span>)}
  </div>

  const chooseTarget = (value: string) => {
    setTarget(value)
    setTargetCopy('1')
    setEnchantPowers([])
    if (!value) setEnchantTargets([])
  }
  const otherSelected = !selectedItem && spellTarget !== 'self'
  const otherLabel = t('Outro alvo', 'Other Target')
  const itemLabel = t('Equipamento', 'Equipment')
  const itemIcon = ({ weapon, armor }: typeof items[number]) => weapon ? Sword : armor ? Shield : Package

  const spellSettings = !fixed && (choices.damageUpcast || effect || choices.isSorcerer || choices.quickening !== undefined || spell?.archwizard)
  const spellAdjustments = spell && !preparing && (spell.entry.damageBase && !fixed || canTargetSelf || items.length > 0 || spellSettings) && <>
    {spell.entry.damageBase && !fixed && <div className="casting-modes" role="group" aria-label={t('Aplicação do feitiço', 'Spell application')}>
      {(Object.keys(modeLabels) as SpellMode[]).filter(id => spellId !== 'missile' || id !== 'effect').map((id) => <button key={id} type="button" className="casting-choice" data-casting-mode={id}
        aria-pressed={mode === id} onClick={() => select({ mode: id })}>{modeLabels[id]}</button>)}
    </div>}
    {(canTargetSelf || items.length > 0) && <div className="casting-target-fields" role="group"
      aria-label={t('Registrar efeito', 'Record effect')}>
      <span className="casting-target-label" aria-hidden="true">{t('Alvo', 'Target')}</span>
      <button type="button" className="casting-choice casting-target" aria-pressed={otherSelected}
        title={t('Resolva este alvo na mesa.', 'Resolve this target at the table.')}
        aria-description={t('Resolva este alvo na mesa.', 'Resolve this target at the table.')}
        onClick={() => chooseTarget('')}><Crosshair size={15} aria-hidden="true" />{otherLabel}</button>
      {canTargetSelf && <button type="button" className="casting-choice casting-target" aria-pressed={spellTarget === 'self'}
        onClick={() => chooseTarget(selfTarget)}><UserRound size={15} aria-hidden="true" />{selfLabel}</button>}
      {useItemMenu ? <div className="casting-target-menu">
        <Selection id={targetFieldId} aria-label={itemLabel} value={selectedItem?.key ?? ''} onChange={chooseTarget}>
          <ChoiceOption value="" label={t('Escolher item', 'Choose item')} icon={<Package size={15} aria-hidden="true" />}>
            {t('Escolher item', 'Choose item')}
          </ChoiceOption>
          {items.map((item) => {
            const Icon = itemIcon(item)
            return <ChoiceOption key={item.key} value={item.key} label={item.name} icon={<Icon size={15} aria-hidden="true" />}>
              {item.name}
            </ChoiceOption>
          })}
        </Selection>
      </div> : items.map((item) => {
        const Icon = itemIcon(item)
        return <button key={item.key} type="button" className="casting-choice casting-target" aria-pressed={selectedItem?.key === item.key}
          onClick={() => chooseTarget(item.key)}><Icon size={15} aria-hidden="true" />{item.name}</button>
      })}
      {selectedItem && selectedItem.carried > 1 && <QuantityField label={t('Cópia', 'Copy')}
        min={1} max={selectedItem.carried} value={targetCopy} onChange={(value) => { setTargetCopy(value); setEnchantPowers([]) }} />}
    </div>}
    {localSpell === 'enchant' && spellTarget && delivery !== 'touch' && <div className="casting-target-fields">
      {otherEnchantItems.map((entry) => <button key={entry.item + ':' + entry.copy} type="button" className="casting-choice"
        aria-pressed="true" onClick={() => setEnchantTargets((prior) => prior.filter((item) => item !== entry))}>
        {spellItemTargetName(sheet, language, entry)} <X size={14} aria-hidden="true" />
      </button>)}
      <Selection aria-label={t('Adicionar outro item alvo', 'Add another target item')} value="" onChange={(value) => {
        const [item, copy] = value.split('|')
        if (item) setEnchantTargets((prior) => [...prior, { item, copy: Number(copy) }])
      }}>
        <ChoiceOption value="">{t('Adicionar outro item', 'Add another item')}</ChoiceOption>
        {items.flatMap(({ key, carried, name }) => Array.from({ length: Math.min(carried, 100) }, (_, index) => ({ item: key, copy: index + 1, name, carried })))
          .filter((entry) => !(entry.item === selectedItem?.key && entry.copy === copy)
            && !otherEnchantItems.some(({ item, copy }) => item === entry.item && copy === entry.copy))
          .map(({ item, copy, name, carried }) => <ChoiceOption key={item + ':' + copy} value={item + '|' + copy}>
            {name}{carried > 1 ? ' (' + copy + ')' : ''}
          </ChoiceOption>)}
      </Selection>
    </div>}
    {localSpell === 'tempo' && spellTarget === 'self' && <div className="casting-modes" role="group"
      aria-label={t('Ajuste de velocidade', 'Speed adjustment')}>
      {[1, -1].map((direction) => <button key={direction} type="button" className="casting-choice"
        aria-pressed={tempoDirection === direction} onClick={() => setTempoDirection(direction)}>
        {direction > 0 ? t('Acelerar', 'Increase') : t('Desacelerar', 'Decrease')} · {distance(tempoSpeedFeet(number('effect')))}
      </button>)}
    </div>}
    {spellSettings && <section className="casting-config-group" aria-label={t('Ajustes do feitiço', 'Spell adjustments')}>
        <h3>{t('Ajustes do feitiço', 'Spell adjustments')}</h3>
        <div className="spell-calculator-fields">
          {choices.damageUpcast && stepper('damage', t('Dados de dano', 'Damage dice'), damageValue(0), damageValue(1),
            t('Dados adicionais de dano', 'Additional damage dice'))}
          {effect === 'linear' && stepper('effect', t('Amplificação do efeito', 'Effect amplification'),
            effectValue(number('effect')), effectValue(number('effect') + 1))}
          {effect === 'push' && <>
            {stepper('effect', t('Tamanho do alvo', 'Target size'), sizeCategory(number('effect')), sizeCategory(number('effect') + 1))}
            {stepper('push', t('Empurrão', 'Push'), distance(5 * (1 + number('push'))), distance(5 * (2 + number('push'))))}
          </>}
          {effect === 'enchant' && stepper('effect', t('Amplificação dos poderes', 'Power Upcast'),
            number('effect') + ' Mana', (1 + number('effect')) + ' Mana')}
          {!itemSource && choices.isSorcerer && stepper('hp', t('Drenagem Vital', 'Tap'), number('hp') + ' ' + t('PV', 'HP'),
            (number('hp') + 1) + ' ' + t('PV', 'HP'))}
          {effect === 'ward' && stepper('ward', t('Mana na reação de ' + spellTitles.ward, 'Mana for the Ward reaction'),
            number('ward') + ' Mana', (1 + number('ward')) + ' Mana')}
        </div>
        {effect === 'enchant' && enchantItem && spellTarget && (number('effect') > 0 || enchantPowers.length > 0) &&
          <button type="button" className="casting-choice casting-view-link"
            onClick={(event) => showView('powers', event.currentTarget)}>
            <Gem size={16} aria-hidden="true" />
            <span>{t('Selecionar poderes', 'Select Powers')}
              {enchantPowers.length > 0 && <small><RelicPowerLabels powers={enchantPowers} /></small>}</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>}
        {choices.quickening !== undefined && <label className="check-field">
          <input type="checkbox" checked={quickening} onChange={(event) => setDraft((prior) => ({ ...prior, quickening: event.target.checked }))} />
          {t('Conjuração rápida', 'Quickening')}
        </label>}
        {!itemSource && choices.isSorcerer && <p className="quiet">{t('Cada PV gasto também reduz seus PV máximos em 1 até o Descanso.',
          'Each HP spent also reduces your maximum HP by 1 until you Rest.')}</p>}
        {spell.archwizard && <p className="quiet">{t('Arquimago: feitiços desconhecidos não podem ser amplificados.', 'Archwizard: unknown spells cannot be upcast.')}</p>}
      </section>}
  </>
  const deliveryAdjustments = spell && !preparing && !fixed &&
    (choices.deliveryUpcast || delivery !== 'touch' && (choices.ancestryDeliveryDiscount > 0 || choices.elven)) &&
      <section className="casting-config-group" aria-label={t('Ajustes da entrega', 'Delivery adjustments')}>
        <h3>{t('Ajustes da entrega', 'Delivery adjustments')}</h3>
        <div className="spell-calculator-fields">
          {choices.deliveryUpcast && axes.size !== undefined && stepper('delivery',
            delivery === 'line' ? t('Comprimento', 'Length') : sizeLabels[delivery],
            deliveryValue(axes.size), deliveryValue(axes.size + choices.deliveryUpcast.step),
            delivery === 'remote' ? t('Alvos adicionais', 'Additional targets') : undefined)}
          {axes.width !== undefined && axes.height !== undefined && choices.deliveryUpcast && <>
            {stepper('width', t('Largura', 'Width'), distance(axes.width), distance(axes.width + 5))}
            {stepper('height', t('Altura', 'Height'), distance(axes.height), distance(axes.height + 5))}
          </>}
        </div>
        {choices.ancestryDeliveryDiscount > 0 && delivery !== 'touch' && <p className="quiet">
          {t('Afinidade ancestral: 1 Mana de desconto na Forma de Entrega.', 'Ancestry affinity: 1 Mana discount on Delivery.')}</p>}
        {choices.elven && delivery !== 'touch' && <label className="check-field">
          <input type="checkbox" checked={elven} onChange={(event) => setDraft((prior) => ({ ...prior, elven: event.target.checked }))} />
          {t(traitTitles['naturally-attuned'] + ' disponível · −1 Mana na Entrega', 'Naturally Attuned available · −1 Delivery Mana')}
        </label>}
      </section>

  const pool = <div className="casting-pool">
      <span className="casting-balance">{chargePayment === undefined ? t('Mana disponível', 'Available Mana') : t('Cargas disponíveis', 'Available charges')} <strong>{availableMana} / {maxMana}</strong>
        {canEditMana && <button type="button" className="icon-action" aria-label={t('Ajustar Mana', 'Adjust Mana')}
          title={t('Ajustar Mana', 'Adjust Mana')} onClick={(event) => showView('mana', event.currentTarget)}><Pencil size={14} aria-hidden="true" /></button>}
      </span>
      <span>{t('Limite por Conjuração', 'Casting limit')} <strong>{limit}</strong></span>
    </div>
  const body = <div className="spell-calculator" id="spell-calculator" hidden={view !== 'configuration' || review}>
    {itemSource && <p className="quiet">{displayName(language, itemSource.item)}
      {itemSource.charges !== undefined && <label className="check-field"><input type="checkbox" checked={payWithCharges}
        onChange={(event) => setPayWithCharges(event.target.checked)} />{t('Usar cargas como Mana', 'Use charges as Mana')}</label>}
    </p>}
    <div className="casting-workspace">
      <SpellSelection id={spellId} entries={fixed && spell ? [spell.entry] : entries} known={known} onSelect={(id) => select({ spellId: id })}
        archwizard={archwizard} includeUnknown={includeUnknown} onIncludeUnknown={(include) => {
          setIncludeUnknown(include)
          if (!include && spell?.archwizard) select({ spellId: '' })
        }} availableDeliveries={fixed ? [delivery] : restricted ? ['touch', 'remote', 'aura', 'cone', 'cube', 'line', 'sphere'] : undefined}
        delivery={delivery} onDelivery={(id) => { if (!fixed && (!restricted || !isPreparationDelivery(id))) select({ delivery: id }) }}
        spellInspection={spell && inspectionButton('spell', t('Descrição do feitiço', 'Spell description'))}
        deliveryInspection={inspectionButton('delivery', t('Diagrama da entrega', 'Delivery diagram'))} />
      {(spellAdjustments || deliveryAdjustments) && <div className="casting-adjustment-grid">
        {spellAdjustments && <div className="casting-adjustments">{spellAdjustments}</div>}
        {deliveryAdjustments && <div className="casting-adjustments">{deliveryAdjustments}</div>}
      </div>}
      {spell && delayed && <div className="casting-context">
        {!imbue && <div className="casting-modes" role="group" aria-label={t('Etapa da Entrega', 'Delivery stage')}>
          {(['manual', 'prepare', 'activate'] as const).map((event) => <button key={event} type="button" className="casting-choice"
            disabled={event === 'activate' && !canActivate} aria-pressed={deliveryEvent === event} onClick={() => {
              if (deliveryEvent === event) return
              setDeliveryEvent(event)
              setDraft((prior) => ({ ...prior, values: { ...prior.values, hp: undefined } }))
              setArcaneSurge(false)
            }}>
            {{ manual: t('Registrar preparo manual', 'Record manual preparation'), prepare: t('Preparar', 'Prepare'),
              activate: t('Acionar preparo', 'Trigger preparation') }[event]}
          </button>)}
        </div>}
        {imbue && preparing && <p className="quiet">
          {t('Registra em Concentração. Vincule a arma ali para acionar depois.',
            'Records the preparation in Focus. Link the weapon there to trigger it later.')}
        </p>}
        {!imbue && deliveryEvent === 'manual' && <p className="quiet">{t('Registra o preparo sem gasto de Mana nem rolagem.',
          'Records the preparation without spending Mana or rolling.')}</p>}
        {preparing && choices.snareroot && <label className="check-field"><input type="checkbox" checked={snareroot}
          onChange={(event) => setSnareroot(event.target.checked)} />{t('Armadilha de Raízes · 0 Mana, sem Concentração', 'Snareroot Trapper · 0 Mana, no Focus')}</label>}
        {activating && standaloneGlyph && preparedHere && <label className="check-field"><input type="checkbox" checked={snareroot}
          onChange={(event) => setSnareroot(event.target.checked)} />{t('Acionar Armadilha de Raízes', 'Trigger Snareroot Trapper glyph')}</label>}
        {activating && !!choices.surge && <label className="check-field"><input type="checkbox" checked={arcaneSurge}
          onChange={(event) => setArcaneSurge(event.target.checked)} />
          {t('Surto Arcano disponível nesta rodada', 'Arcane Surge available this Round')} · −{choices.surge} Mana
        </label>}
        {actualPrep && choices.isSorcerer && stepper('hp', t('Drenagem Vital', 'Tap'), number('hp') + ' ' + t('PV', 'HP'),
          (number('hp') + 1) + ' ' + t('PV', 'HP'))}
        {choices.elven && !imbue && deliveryEvent !== 'manual' && <label className="check-field"><input type="checkbox" checked={elven}
          onChange={(event) => setDraft((prior) => ({ ...prior, elven: event.target.checked }))} />
          {t('Afinidade natural disponível · −1 Mana na Entrega', 'Naturally Attuned available · −1 Delivery Mana')}
        </label>}
        {nextFocus?.replaces && !invalid && <p className="quiet" aria-live="polite">{t('Isso encerra a Concentração anterior.', 'This ends your previous Focus.')}</p>}
      </div>}
      {quote?.wardReaction && <p className="quiet">{t('Reação separada', 'Separate reaction')} · <strong>{quote.wardReaction.mana} Mana</strong>
        {wardShortfall && <> · {wardRestriction}</>}</p>}
      {stepRestrictions.size > 0 && <p className="casting-restrictions">
        {Array.from(stepRestrictions, (reason) => <span className="casting-step-limit" key={reason}>{reason}</span>)}
      </p>}
    </div>
  </div>

  const footer = <div className="casting-summary" aria-label={t('Resumo da Conjuração', 'Casting summary')}>
    {!spell && <p className="quiet">{invalid}</p>}
    {spell && invalid && <p role="alert" className="warning">{invalid}</p>}
    {outcomes}
    <div className="casting-pay">
      <div className="casting-total">{t('Custo total', 'Total cost')} <strong role="status">
        {total === undefined ? '—' : total + (chargePayment === undefined ? ' Mana' : t(' cargas', ' charges'))}{cost?.hp ? ' + ' + cost.hp + ' ' + t('PV', 'HP') : ''}
      </strong></div>
      {!!(additional || cost?.discount) && <span className="casting-summary-facts">
        {!!additional && <span>{t('Amplificação', 'Upcast')} <strong>+{additional}</strong></span>}
        {!!cost?.discount && <span>{t('Desconto', 'Discount')} <strong>−{cost.discount}</strong></span>}
      </span>}
      {view === 'configuration' && !review && onRecordCast && imbue && spell && preparing && !capture &&
        <button type="button" className="text-button casting-manual-prep" disabled={!!focusRestriction}
          title={t('Registra sem gastar Mana nem rolar.', 'Records without spending Mana or rolling.')}
          onClick={() => recordPreparation(false)}>{t('Registrar preparo manual', 'Record manual preparation')}</button>}
      <span className="casting-remaining">{chargePayment === undefined ? t('Mana restante', 'Remaining Mana') : t('Cargas restantes', 'Remaining charges')} <strong>{total !== undefined && availableMana >= total ? availableMana - total : '—'}</strong></span>
      {view === 'configuration' && !review && onRecordCast && <button ref={castButton} className="button spell-cast-primary" type="button"
        disabled={!!invalid} onClick={cast}>{capture ? t('Registrar configuração', 'Record configuration')
          : imbue ? activating ? t('Acionar preparo', 'Trigger preparation') : t('Preparar', 'Prepare')
          : actualPrep ? t('Confirmar preparo', 'Confirm preparation') : activating ? t('Acionar', 'Trigger') : t('Conjurar', 'Cast')}</button>}
    </div>
  </div>

  const resolving = open && review && quote && spell && onRecordCast
  const beforeTap = quote?.cast.hp ? currentResources(baseSheet, tracking) : undefined
  const afterTap = beforeTap?.hp != null && quote?.cast.hp
    ? currentResources(baseSheet, { ...tracking, ...tapResourcePatch(beforeTap.hp, tracking, quote.cast.hp) }) : undefined
  const resolution = resolving && <SpellCastReview sheet={sheet} spell={spell.entry} mode={mode}
    availableMana={baseResources.currentMana ?? baseSheet.mana ?? 0}
    maxTargets={delivery === 'remote' ? quote.size : delivery === 'touch' ? 1 : undefined}
    cost={fixed ? { ...quote.cast, mana: 0, hp: 0 } : quote.cast} noCastingCheck={itemSource?.kind === 'scroll'} forcePayment={chargePayment !== undefined} chargePayment={chargePayment !== undefined} damageDice={quote.damageDice && fixed?.damageSides
      ? { ...quote.damageDice, sides: fixed.damageSides, bonus: fixed.damageBonus } : quote.damageDice} delivery={delivery} extracurricular={choices.extracurricular && (tracking?.counters?.study ?? 0) > 0}
    activation={activating && delayed ? { delivery, snareroot: standaloneGlyph && (!preparedHere || snareroot) } : undefined} polymorphUpcast={spellId === 'polymorph' && spellTarget === 'self' ? quote.cast.effect : undefined} raiseLevel={sheet.level + quote.cast.effect} hasSustainedRaise={hasSustainedRaise}
    focusBlocked={focusBlocked} active={tracking?.localSpellEffects?.fade?.target === 'self'
      ? concentration.filter(id => id !== 'fade') : concentration} hex={hex} account={account} heroId={heroId}
    tapPreview={beforeTap && afterTap ? { before: beforeTap, after: afterTap } : undefined}
    targetLabel={targetLabel} localTarget={localSpell && spellTarget ? { id: localSpell, target: spellTarget,
      ...(localSpell === 'enchant' && { relicPowers: enchantPowers, relicMana: number('effect'), additionalItems: otherEnchantItems }),
      ...(itemSource && { viaItem: true }),
      ...(localSpell === 'tempo' && { speedFeet: tempoDirection * tempoSpeedFeet(number('effect')) }),
    } : undefined}
    skill={checkProfile} view={reviewView} onView={updateReviewView} footer={resolutionFooter} onRecord={record} />
  const subviewTitle = view === 'powers' ? t('Poderes de Relíquia', 'Relic Powers')
    : view === 'spell' && spell ? displayName(language, spell.entry) : view === 'delivery' ? deliveryRule.name
      : view === 'mana' ? t('Ajustar Mana', 'Adjust Mana') : undefined
  const content = <div className="casting-session">
    {view !== 'mana' && <div className="casting-session-pool">{pool}</div>}
    {body}
    {resolution}
    {view !== 'configuration' && <div className="casting-subview">
      {view === 'powers' && enchantItem && <EnchantPowers item={enchantItem}
        canFocus={canFocusEnchant} mana={number('effect')} limit={Math.min(limit, availableMana)}
        powers={enchantPowers} change={setEnchantPowers} />}
      {(view === 'spell' || view === 'delivery') && <div className="casting-rule-view">{rules}</div>}
      {view === 'mana' && resources.currentMana != null && onManaChange && <ResourceEditor
        inline title="Mana" initial={resources.currentMana} limit={maxMana} onClose={backToConfiguration} onSave={onManaChange} />}
    </div>}
  </div>
  const reviewDetail = resolving && reviewView !== 'review'
  const detailTitle = reviewView === 'form' ? t('Forma da fera', 'Beast form') : reviewView === 'extra'
    ? t('Efeito adicional', 'Additional effect') : t('Criaturas conjuradas', 'Conjured creatures')
  const actions = reviewDetail ? <div className="casting-view-footer">
    <button ref={viewBack} type="button" className="button" onClick={() => updateReviewView('review')}>
      <ArrowLeft size={16} aria-hidden="true" />{t('Voltar à resolução', 'Back to resolution')}
    </button>
    {footer}
  </div> : resolving ? <div className="casting-review-actions">
    <button ref={backButton} type="button" className="button" onClick={() => setReview(false)}>
      <ArrowLeft size={16} aria-hidden="true" />{t('Voltar à configuração', 'Back to configuration')}
    </button>
    <div ref={setResolutionFooter} />
  </div> : view === 'configuration' ? footer : <div className="casting-view-footer">
    <button ref={viewBack} type="button" className="button" onClick={backToConfiguration}>
      <ArrowLeft size={16} aria-hidden="true" />{t('Voltar à configuração', 'Back to configuration')}
    </button>
    {view !== 'mana' && footer}
  </div>
  const browsingCatalog = view === 'powers' || reviewDetail && (reviewView === 'form' || reviewView === 'creatures' || reviewView === 'extra')
  return dialog ? <PlayDialog title={reviewDetail ? detailTitle : resolving ? t('Conjurar · ', 'Cast · ') + displayName(language, spell.entry)
    : subviewTitle ?? t('Conjurar', 'Cast')} mechanic="magic"
    open={open} onClose={dialog.onClose} onEscape={reviewDetail ? () => updateReviewView('review') : view !== 'configuration' ? backToConfiguration : undefined}
    wide keepMounted className={browsingCatalog ? 'spell-calculator-dialog casting-catalog-dialog' : 'spell-calculator-dialog'} footer={actions}>{content}</PlayDialog>
    : <>{content}{actions}</>
}
