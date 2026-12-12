import { useEffect, useId, useState } from 'react'
import { deliveries, spells } from '@vagabond/rulebook/magic'
import { englishDeliveries } from '@vagabond/rulebook/magic-en'
import { spellTitles, traitTitles } from '@vagabond/rulebook/editorial-names'
import type { Character } from '@vagabond/domain/character'
import { isPreparationDelivery, planConcentration } from '@vagabond/domain/concentration'
import type { ActiveHex } from '@vagabond/domain/hex'
import { castingOptions, deliveryIds, estimateSpell, spellForCalculator } from '@vagabond/domain/spell-calculator'
import type { CastingResources, DeliveryId, SpellMode } from '@vagabond/domain/spell-calculator'
import { QuantityField, SelectField } from './controls'
import { feetPerSquare, formatDistance, formatGridDistance } from '@vagabond/domain/distance'
import { displayName, useLanguage, useT } from './language'
import { ResourceEditor } from './PlayResources'
import { SpellText } from './SpellText'
import { useSpellMarkers } from './SpellIndicators'
import { RuleMarkers } from './RuleMarker'
import { DeliveryDiagram } from './DeliveryDiagram'
import { SpellCastReview } from './SpellCastReview'
import type { CastRecord } from './SpellCastReview'
import './spell-calculator.css'

type CastActions = { account?: string; heroId?: string; concentration?: readonly string[]; hex?: ActiveHex;
  hasSustainedRaise?: boolean; onRecordCast?: (record: CastRecord) => void }
type Props = CastingResources & CastActions & { sheet: Character; requestedSpell?: { spellId: string }; onManaChange?: (mana: number) => void }
type Cost = NonNullable<ReturnType<typeof estimateSpell>>['cast']
type ImmediateDelivery = Exclude<DeliveryId, 'imbue' | 'glyph'>

export function SpellDeliveryCalculator({ sheet, requestedSpell, onManaChange, account, heroId, concentration, hex, hasSustainedRaise, onRecordCast, ...resources }: Props) {
  const t = useT()
  const language = useLanguage()
  const markersFor = useSpellMarkers()
  const [spellId, setSpell] = useState('')
  const [delivery, setDelivery] = useState<DeliveryId>()
  const [showUnknown, setShowUnknown] = useState(false)
  const [editingMana, setEditingMana] = useState(false)
  const canEditMana = onManaChange !== undefined && resources.currentMana != null
  useEffect(() => { if (!canEditMana) setEditingMana(false) }, [canEditMana])
  useEffect(() => {
    if (requestedSpell) {
      setSpell(requestedSpell.spellId)
      setDelivery(undefined)
    }
  }, [requestedSpell])
  const archwizard = sheet.heroClass?.id === 'wizard' && sheet.level >= 10
  const selected = spellForCalculator(sheet, spellId)
  const known = sheet.spells.map(({ entry }) => entry)
  if (!known.length && !archwizard) return null

  const knownIds = new Set(known.map(({ id }) => id))
  const options = (showUnknown && archwizard ? spells : known).map((entry) => ({
    id: entry.id,
    name: displayName(language, entry),
    titleIndicators: <RuleMarkers markers={markersFor(entry)} tooltips={false} />,
    hint: knownIds.has(entry.id) ? undefined : t('Arquimago', 'Archwizard'),
  })).sort((a, b) => a.name.localeCompare(b.name, language === 'en' ? 'en' : 'pt-BR'))
  const deliveryRules = language === 'en' ? englishDeliveries : deliveries
  const deliveryOptions = deliveryRules.map(({ id, name, cost }) => ({ id, name, cost: isPreparationDelivery(id) ? 0 : cost }))
    .sort((a, b) => a.cost - b.cost)
    .map(({ id, name, cost }) => ({ id, name, hint: `${cost} Mana` }))
  const preparing = isPreparationDelivery(delivery)
  const focusBlocked = resources.conditionIds?.some((id) =>
    id === 'dazed' || id === 'berserk' || id === 'incapacitated' || id === 'paralyzed' || id === 'unconscious')
  const maxMana = resources.maximumMana ?? sheet.mana ?? 0

  return <div className="spell-calculator" id="spell-calculator">
      <div className="spell-calculator-pool">
        <span>{t('Mana disponível', 'Available Mana')} <strong>{resources.currentMana ?? maxMana} / {maxMana}</strong></span>
        {canEditMana && <button type="button" className="spell-mana-edit"
          aria-haspopup="dialog" onClick={() => setEditingMana(true)}>{t('Ajustar Mana', 'Adjust Mana')}</button>}
      </div>
      {archwizard && <label className="check-field">
        <input type="checkbox" checked={showUnknown} onChange={(event) => {
          setShowUnknown(event.target.checked)
          if (!event.target.checked && selected?.archwizard) setSpell('')
        }} />
        {t('Incluir feitiços do Arquimago', 'Include Archwizard spells')}
      </label>}
      <div className="spell-calculator-fields">
        <SelectField id="calculator-spell" label={t('Feitiço', 'Spell')} value={spellId} options={options} searchable={showUnknown && archwizard}
          onChange={(id) => { setSpell(id); setDelivery(undefined) }} />
        <SelectField id="calculator-delivery" label={t('Forma de Entrega', 'Delivery')} value={delivery ?? ''}
          disabled={!selected} options={deliveryOptions} onChange={(id) => setDelivery(deliveryIds.find((entry) => entry === id))} />
      </div>
      {selected && preparing && <PreparationCast sheet={sheet} spellId={spellId} delivery={delivery}
        active={concentration ?? []} blocked={focusBlocked} onRecord={onRecordCast} />}
      {selected && delivery && !preparing && <DeliveryEstimate key={`${spellId}/${delivery}`} sheet={sheet} spellId={spellId} delivery={delivery} resources={resources}
        account={account} heroId={heroId} concentration={concentration} hex={hex} hasSustainedRaise={hasSustainedRaise} onRecordCast={onRecordCast} />}
      {selected && delivery && !preparing && <details className="reference calculator-spell-description">
        <summary>{t('Diagrama da entrega base', 'Base delivery diagram')}</summary>
        <DeliveryDiagram delivery={delivery} />
      </details>}
      {selected && !preparing && <details className="reference calculator-spell-description">
        <summary>{t('Descrição do feitiço', 'Spell description')}</summary>
        <SpellText entry={selected.entry} />
      </details>}
      {editingMana && onManaChange && resources.currentMana != null && <ResourceEditor title="Mana" initial={resources.currentMana} limit={maxMana}
        onClose={() => setEditingMana(false)} onSave={onManaChange} />}
  </div>
}

function PreparationCast({ sheet, spellId, delivery, active, blocked, onRecord }: {
  sheet: Character; spellId: string; delivery: 'imbue' | 'glyph'; active: readonly string[]
  blocked?: boolean; onRecord?: (record: CastRecord) => void
}) {
  const t = useT()
  const { next, replaces } = planConcentration(sheet, active, spellId)
  return <div className="spell-calculator-estimate">
    <p className="quiet">{t('Registra o preparo em Concentração, sem gasto de Mana nem rolagem.',
      'Records the preparation in Focus without spending Mana or rolling.')}</p>
    {onRecord && <>
      {blocked ? <p className="warning" role="status">{t('Um Estado impede a Concentração.', 'A Condition prevents Focus.')}</p>
        : !next ? <p className="warning" role="status">{t('Encerre uma Concentração antes de registrar o preparo.',
          'End an existing Focus before recording the preparation.')}</p>
          : replaces && <p className="quiet" role="status">{t('Isso encerra a Concentração anterior.', 'This ends your previous Focus.')}</p>}
      <button className="button spell-mana-edit" type="button" disabled={blocked || !next}
        onClick={() => { if (!blocked && next) onRecord({ focus: { active: next, spellId, delivery } }) }}>
        {t('Conjurar', 'Cast')}
      </button>
    </>}
  </div>
}

type NumberField = 'delivery' | 'width' | 'height' | 'damage' | 'effect' | 'push'
  | 'hp' | 'ward'

function DeliveryEstimate({ sheet, spellId, delivery, resources, account, heroId, concentration, hex, hasSustainedRaise, onRecordCast }: CastActions & {
  sheet: Character; spellId: string; delivery: ImmediateDelivery; resources: CastingResources
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const prefix = useId()
  const [mode, setMode] = useState<SpellMode>('effect')
  const [numbers, setNumbers] = useState<Partial<Record<NumberField, string>>>({})
  const [elvenDiscount, setElvenDiscount] = useState(false)
  const [arcaneSurge, setArcaneSurge] = useState(false)
  const [quickening, setQuickening] = useState(false)
  const [review, setReview] = useState(false)
  useEffect(() => { if (!onRecordCast) setReview(false) }, [onRecordCast])
  const choices = castingOptions(sheet, spellId, delivery, mode)
  const { spell, effect } = choices
  if (!spell) return null

  const number = (id: NumberField, fallback = 0) => numbers[id] === undefined ? fallback : numbers[id] === '' ? NaN : Number(numbers[id])
  const distance = (feet: number) => formatDistance(feet, english)
  const quote = estimateSpell(sheet, {
    spellId, delivery, mode, deliverySteps: choices.deliveryUpcast && number('delivery'),
    lineWidthSteps: choices.deliveryUpcast && delivery === 'line' ? number('width') : undefined,
    lineHeightSteps: choices.deliveryUpcast && delivery === 'line' ? number('height') : undefined,
    damageSteps: choices.damage && !spell.archwizard ? number('damage') : undefined,
    effectSteps: effect === 'linear' || effect === 'push' || effect === 'enchant' ? number('effect') : undefined,
    pushDistanceSteps: effect === 'push' ? number('push') : undefined,
    elvenDiscount, arcaneSurge, quickening,
    hpPayment: choices.isSorcerer ? number('hp') : undefined,
    wardReaction: effect === 'ward' ? number('ward') : undefined,
  }, resources)

  const quantity = (id: NumberField, label: string, min = 0) => <QuantityField key={id} id={`${prefix}-${id}`}
    min={min} label={label} value={numbers[id] ?? String(min)} onChange={(value) => setNumbers((current) => ({ ...current, [id]: value }))} />
  const step = choices.deliveryUpcast?.step ?? 0
  const deliveryLabel = {
    aura: t(`Raio · +${distance(step)}`, `Radius · +${distance(step)}`),
    cone: t(`Comprimento · +${distance(step)}`, `Length · +${distance(step)}`),
    cube: t('Cubos adicionais', 'Additional cubes'),
    line: t(`Comprimento · +${distance(step)}`, `Length · +${distance(step)}`),
    remote: t('Alvos adicionais', 'Additional targets'),
    sphere: t(`Raio · +${distance(step)}`, `Radius · +${distance(step)}`),
    touch: '',
  }
  const sizeText = quote?.size === undefined ? undefined : {
    aura: t('Raio', 'Radius'),
    sphere: t('Raio', 'Radius'),
    cone: t('Comprimento', 'Length'),
    cube: t('Cubos', 'Cubes'),
    line: t('Comprimento × largura × altura', 'Length × width × height'),
    remote: t('Alvos', 'Targets'),
    touch: '',
  }[delivery]
  let sizeValue: string | number | undefined
  if (quote?.size !== undefined) {
    if (delivery === 'cube') sizeValue = t(`${quote.size} · ${distance(feetPerSquare)} de lado`, `${quote.size} · ${distance(feetPerSquare)} per side`)
    else if (delivery === 'remote') sizeValue = quote.size
    else if (delivery === 'line' && quote.width !== undefined && quote.height !== undefined) {
      sizeValue = [quote.size, quote.width, quote.height].map((feet) => formatDistance(feet, english, true)).join(' × ')
    } else sizeValue = formatGridDistance(quote.size, english)
  }
  const warning = quote?.cast.exceedsLimit
    ? t('Excede o limite por Conjuração.', 'Exceeds the casting limit.')
    : quote?.cast.exceedsPool || (quote?.cast.missingMana ?? 0) > 0 || (quote?.wardReaction?.missingMana ?? 0) > 0
      ? t('Excede a Mana disponível.', 'Exceeds available Mana.')
      : (quote?.cast.missingHp ?? 0) > 0
        ? t('Excede os PV disponíveis.', 'Exceeds available HP.')
        : undefined

  return <div className="spell-calculator-estimate">
    <div className="spell-calculator-fields">
      {spell.entry.damageBase && <SelectField id={`${prefix}-mode`} label={t('Aplicação do feitiço', 'Spell application')} value={mode}
        options={[
          { id: 'effect', name: t('Efeito', 'Effect') },
          { id: 'damage', name: t('Dano', 'Damage') },
          { id: 'both', name: t('Dano e efeito · +1 Mana', 'Damage and effect · +1 Mana') },
        ]} onChange={(value) => {
          if (value === 'effect' || value === 'damage' || value === 'both') setMode(value)
        }} />}
      {choices.deliveryUpcast && quantity('delivery', deliveryLabel[delivery])}
      {choices.deliveryUpcast && delivery === 'line' && <>
        {quantity('width', t(`Largura · +${distance(5)}`, 'Width · +5 ft'))}
        {quantity('height', t(`Altura · +${distance(5)}`, 'Height · +5 ft'))}
      </>}
      {choices.damage && !spell.archwizard && quantity('damage', t('Dados adicionais de dano', 'Additional damage dice'))}
      {effect === 'linear' && quantity('effect', t('Mana para amplificar o efeito', 'Mana to upcast the effect'))}
      {effect === 'push' && <>
        {quantity('effect', t('Mana para aumentar o tamanho de alvo elegível', 'Mana to increase eligible target size'))}
        {quantity('push', t('Mana para aumentar a distância do empurrão', 'Mana to push farther'))}
      </>}
      {effect === 'enchant' && quantity('effect', t('Mana para conceder Poderes · 100 ouros por Mana', 'Mana to grant Powers · 100 gold per Mana'))}
      {choices.isSorcerer && quantity('hp', t('Drenagem Vital · PV no lugar de Mana', 'Tap · HP in place of Mana'))}
      {effect === 'ward' && quantity('ward', t(`Mana na reação de ${spellTitles.ward}`, 'Mana for the Ward reaction'))}
    </div>
    {choices.isSorcerer && <p className="quiet">{t('Cada PV gasto também reduz seus PV máximos em 1 até o Descanso.',
      'Each HP spent also reduces your maximum HP by 1 until you Rest.')}</p>}
    {choices.ancestryDeliveryDiscount > 0 && <p className="quiet">
      {t('Afinidade ancestral: 1 Mana de desconto na Forma de Entrega.', 'Ancestry affinity: 1 Mana discount on Delivery.')}
    </p>}
    {choices.elven && delivery !== 'touch' && <label className="check-field">
      <input type="checkbox" checked={elvenDiscount} onChange={(event) => setElvenDiscount(event.target.checked)} />
      {t(`${traitTitles['naturally-attuned']} disponível · −1 Mana na Entrega`, 'Naturally Attuned available · −1 Delivery Mana')}
    </label>}
    {choices.surge > 0 && <label className="check-field">
      <input type="checkbox" checked={arcaneSurge}
        onChange={(event) => setArcaneSurge(event.target.checked)} />
      {t(`Surto arcano disponível · −${choices.surge} Mana contra um alvo`, `Arcane Surge available · −${choices.surge} Mana against one target`)}
    </label>}
    {choices.quickening !== undefined && <label className="check-field">
      <input type="checkbox" checked={quickening} onChange={(event) => setQuickening(event.target.checked)} />
      {t('Conjuração rápida', 'Quickening')}
    </label>}
    <div className="spell-calculator-cost">
      {sizeText && <p className="quiet">{sizeText} · <strong>{sizeValue}</strong></p>}
      {quote?.damageDice && <p className="quiet">{t('Dano', 'Damage')} · <strong>{quote.damageDice.count}d{quote.damageDice.sides}</strong>
        {quote.damageDice.explodesOnOne && t(' · explode no 1', ' · explodes on a 1')}</p>}
      <dl>
        <CostEstimate title={t('Custo', 'Cost')} quote={quote?.cast} />
        {quote?.wardReaction && <CostEstimate title={t('Reação', 'Reaction')} quote={{ mana: quote.wardReaction.mana, hp: 0 }} />}
      </dl>
      {warning && <p role="alert" className="warning">{warning}</p>}
    </div>
    {onRecordCast && <>
      {!!quote?.prohibitingConditions.length && <p role="status" className="warning">
        {t('Um estado ativo impede a Conjuração.', 'An active condition prevents casting.')}
      </p>}
      <button className="button spell-mana-edit spell-cast-primary" type="button" aria-haspopup="dialog"
        disabled={!quote || quote.cast.exceedsLimit || quote.cast.exceedsPool || quote.prohibitingConditions.length > 0}
        onClick={() => setReview(true)}>{t('Conjurar', 'Cast')}</button>
      {review && quote && !quote.prohibitingConditions.length && <SpellCastReview sheet={sheet} spell={spell.entry} mode={mode} cost={quote.cast} delivery={delivery}
        raiseLevel={sheet.level + quote.cast.effect} hasSustainedRaise={hasSustainedRaise}
        focusBlocked={resources.conditionIds?.includes('dazed')}
        active={concentration ?? []} hex={hex} account={account} heroId={heroId} onClose={() => setReview(false)}
        onRecord={(record) => { setReview(false); onRecordCast(record) }} />}
    </>}
  </div>
}

function CostEstimate({ title, quote }: { title: string; quote?: Pick<Cost, 'mana' | 'hp'> }) {
  const t = useT()
  return <div>
    <dt>{title}</dt>
    <dd role="status">{quote ? `${quote.mana} Mana${quote.hp > 0 ? ` + ${quote.hp} ${t('PV', 'HP')}` : ''}` : '—'}</dd>
  </div>
}
