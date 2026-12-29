import { Toast } from './Toast'
import { PlayTurn } from './TurnReference'
import { ItemUse } from './ItemUse'
import { alchemicalWeapon } from '@vagabond/domain/gear'
import { deriveCharacter } from '@vagabond/domain/character'
import { useEffect, useMemo, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { ChevronDown, Crosshair, Droplet, Eye, EyeOff, RotateCcw, Sparkles, Sword, Swords, ThumbsUp, X } from 'lucide-react'
import { spellById } from '@vagabond/domain/abilities'
import { elements } from '@vagabond/rulebook/character-rules'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { equipmentRules, startingPacks, commonPackItems, weaponProperties, startingPackName } from '@vagabond/rulebook/gear'
import type { StartingPack } from '@vagabond/rulebook/gear'
import { rollDice } from '@vagabond/rulebook/roll-dice'
import { CatalogChooser } from './CatalogChooser'
import { equipmentRulesEn, weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import { alchemyItems, alchemyUseRules } from '@vagabond/rulebook/magic'
import type { Spell } from '@vagabond/rulebook/magic'
import { englishAlchemyUseRules } from '@vagabond/rulebook/magic-en'
import { updateEquipmentState } from '@vagabond/domain/relic-equipment'
import { EquipmentCountdown } from './EquipmentCountdown'
import { RelicPowerLabels } from './EnchantPowers'
import { damageDie } from '@vagabond/domain/attack-dice'
import { defaultPurchaseMaterialValue, isCardDeck, itemById, itemKey, metalById, organicMaulId, preferredAttackSkill, rangeLimits } from '@vagabond/domain/gear'
import type { GearAttack } from '@vagabond/domain/gear'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { clearWeaponOil, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { spellDamageExplodesOnOne, spellDamageSides } from '@vagabond/domain/spell-calculator'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { money } from '@vagabond/domain/choices'
import { handLoadout } from '@vagabond/domain/gear-actions'
import { planRitualDagger, startingFocusOffer } from '@vagabond/domain/sheet-inventory'
import { EditorSection, QuantityField, Section, SelectField } from './controls'
import { englishSource } from './PeopleSheet'
import type { SheetProps } from './PeopleSheet'
import { EquipmentReference as ItemText } from './EquipmentReference'
import { InventoryShop } from './InventoryShop'
import { InventoryEquipRepairs, InventoryItemGroups, InventoryItemRow, PlayHandEquipment } from './InventoryEquipControls'
import { MechanicalText } from './MechanicalText'
import { CardDeck, packIdentityMarker, usePackMarkers, weaponArchetype } from './PackIndicators'
import { damageTypes, RuleMarkers } from './RuleMarker'
import { RollTrigger } from './RollTrigger'
import { openQuickDice } from './QuickDiceRoller'
import { attackDicePool, spellDamageDicePool, structuredAttackPool } from '@vagabond/domain/quick-roll'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { formatDistance } from '@vagabond/domain/distance'
import { continualImbueFeature, PlayDragonBreathButton } from './PlayAttackAbilities'
import { PlayBeastRules } from './PlayWildShape'
import { PlayVisibilityDialog } from './PlayVisibilityDialog'
import { HelperText } from './HelperText'
import { alchemyDescription, weaponOilEffect } from './FormulaText'
import { functionCategoryMarker } from './identity-icons'
import { archetypeIcons } from './ClassIndicators'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'

const alchemyById = new Map(alchemyItems.map((item) => [item.id, item]))
function PackContents({ entry }: { entry: StartingPack }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  return <article className="catalog-description">
    <p>{t('Saldo antes de compras avulsas', 'Wealth before individual purchases')} · {money(entry.balance, english)}</p>
    <ul className="plain-list">{[...entry.items, ...commonPackItems].map(({ id, quantity, materialValue }, index) => {
      const item = itemById.get(id)
      return <li key={`${id}-${index}`}>{quantity} × {item ? displayName(language, item) : id}
        {materialValue !== undefined && ` (${money(materialValue, english)} ${t('cada', 'each')} · ${money(quantity * materialValue, english)} ${t('no total', 'total')})`}</li>
    })}</ul>
    <p className="quiet">{t('Trocar de pacote substitui os itens e o saldo iniciais e remonta o equipamento em mãos. As compras avulsas permanecem na ficha.', 'Changing packs replaces the starting items and balance and rebuilds the hand loadout. Individual purchases stay on the sheet.')}</p>
  </article>
}

export function Gear({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const { gear } = sheet
  const { pack } = gear
  const focusOffer = startingFocusOffer(state, sheet)
  const markersFor = usePackMarkers(sheet.skillList)
  const overloaded = gear.occupied !== null && gear.capacity !== null && gear.occupied > gear.capacity
  const carriedBackpacks = gear.lines.filter(({ item, carried }) => item.backpack && carried > 0)
  const readyBackpack = gear.rushBlockedByLoad && !gear.wornBackpack && carriedBackpacks.length === 1 ? carriedBackpacks[0] : undefined
  const pendingPurchases = state.purchases.filter((purchase) => gear.lines.find(({ key }) => key === itemKey(purchase))?.buyEach === undefined)
  const pendingKeys = new Set(pendingPurchases.map(itemKey))
  const packHint = (id: string) => sheet.heroClass?.recommended.includes(id) ? t('Sugerido pela classe', 'Suggested for class') : undefined
  return <EditorSection id="equipamento" issues={sheet.issues} blocked={gear.capacity === null} title={t('Equipamento', 'Equipment')} lead={<span className="play-heading-actions" id="compras">
    <strong id="balance">{money(gear.balance, english)}</strong>
    <InventoryShop state={state} sheet={sheet} change={change} creation />
  </span>}>
    <div className="inventory-status" id="capacity">
      <span>{t('Ocupação', 'Carried slots')} <strong>{gear.occupied?.toLocaleString(language, { maximumFractionDigits: 4 }) ?? '—'} / {gear.capacity ?? '—'}</strong></span>
      <span className="quiet">{t('Capacidade base', 'Base capacity')} {gear.capacityBase ?? '—'}{gear.slotBonus > 0 && ` + ${gear.slotBonus}`}</span>
    </div>
    {overloaded
      ? <p className="hint">{t('Carga acima do limite. Reduza a carga para começar a jogar.', 'Over capacity. Reduce your load to start playing.')}</p>
      : gear.rushBlockedByLoad && <p className="hint">{t('Inventário cheio. A Ação Correr está indisponível.', 'Inventory full. You cannot take the Rush Action.')}</p>}
    {readyBackpack && <Button type="button" variant="outlined" size="small" onClick={() => change({ backpack: readyBackpack.key })}>
      {t('Vestir mochila da carga', 'Wear carried backpack')}
    </Button>}
    <div id="pack" className="starting-pack" data-selected-id={state.pack}>
      <CatalogChooser id="pack-input" label={t('Pacote inicial', 'Starting pack')} kind="alchemy" catalog="packs"
        value={state.pack} randomLabel={t('Sortear pacote (d66)', 'Roll pack (d66)')} clearLabel={t('Nenhum', 'None')}
        draw={() => {
          const result = String(rollDice('d66').value)
          return startingPacks.find(({ roll }) => roll === result)?.id
        }}
        choices={startingPacks.map((entry) => {
          const contents = [...entry.items, ...commonPackItems].map(({ id }) => itemById.get(id)).filter((item) => item !== undefined)
          const name = startingPackName(entry, state.gender, english)
          const recommendation = packHint(entry.id)
          const markers = [packIdentityMarker(entry.id, name), ...markersFor(entry)]
          if (recommendation) markers.push({ icon: ThumbsUp, tone: 'class-suggested', label: recommendation })
          return {
            id: entry.id, name, markers,
            preview: entry.items.length ? entry.items.map(({ id, quantity }) => {
              const item = itemById.get(id)
              return `${quantity > 1 ? `${quantity} × ` : ''}${item ? displayName(language, item) : id}`
            }).join(', ') : t('Só o equipamento comum e mais dinheiro para compras avulsas.', 'Only the common gear and more money for individual purchases.'),
            keywords: [entry.name, entry.original, ...contents.map((item) => displayName(language, item))],
            metadata: <span className="catalog-chooser-meta">
              <span>{money(entry.balance, english)}</span>
              {recommendation && <span className="catalog-pack-recommended"><ThumbsUp size={13} aria-hidden="true" />{recommendation}</span>}
            </span>,
            rules: <PackContents entry={entry} />,
          }
        })}
        selectedMetadata={pack && money(pack.balance, english)}
        onChange={(id) => change({ pack: id })} />
    </div>
    {gear.castingEquipment && <CastingEquipment sheet={sheet} change={change} showStatus focusPurchase={focusOffer &&
      <Button className="casting-focus-buy" type="button" variant="outlined" size="small" onClick={() => change(focusOffer.patch)}>
        {t(`Comprar Foco por ${money(focusOffer.price)}`, `Buy Trinket for ${money(focusOffer.price, true)}`)}
      </Button>} />}
    {gear.restrained && <p className="warning">{t('Contido: a Força é insuficiente para a armadura vestida. A velocidade é 0 e a vulnerabilidade afeta ataques e Testes de Resistência.', 'Restrained: Might is too low for the worn armor. Speed is 0 and Vulnerable affects attacks and saves.')}</p>}
    <div className="inventory-list text-blocks" id="wielding"><InventoryItemGroups gear={gear}>{(line) => {
      const { item } = line
      const stock = gear.lines.find(({ key }) => key === (line.stockKey ?? line.key))
      const bought = (!line.relic || stock?.quantity === 1) && state.purchases.find((entry) => itemKey(entry) === stock?.key)
      return <InventoryItemRow key={line.key} state={state} sheet={sheet} change={change} line={line}>
      <details className="reference" id={pendingKeys.has(line.key) ? undefined : `buy-${line.key}`}>
        <summary><strong>{line.quantity} × {displayName(language, item)}{line.metal && ` · ${displayName(language, line.metal)}`}</strong><small>
          {line.occupancy?.toLocaleString(language, { maximumFractionDigits: 4 }) ?? '—'} {t('esp.', 'slots')}
        </small></summary>
        <ItemText item={item} metal={line.metal} relic={line.relic} />
        <p className="quiet">{line.sources.map(({ name, quantity }) => {
          const sourcePack = startingPacks.find((pack) => pack.name === name)
          const label = sourcePack ? startingPackName(sourcePack, state.gender, english) : english ? englishSource(name) : name
          return `${label} (${quantity})`
        }).join(' · ')}</p>
        {line.buyEach !== undefined && <p>{t('Total pago', 'Total paid')} · {money(line.paid, english)}</p>}
        {line.materialValue !== undefined && <p>{item.id === 'ingredients' && line.materialValue === defaultPurchaseMaterialValue(item.id)
          ? t('Valor por punhado', 'Value per handful') : t('Valor do lote', 'Lot value')} · {money(line.materialValue, english)}</p>}
        {bought && stock?.buyEach !== undefined && <QuantityField label={t('Quantidade comprada', 'Purchased quantity')} min={0} value={bought.quantity}
          onChange={(amount) => {
            const value = Number(amount)
            if (amount === '' || !Number.isSafeInteger(value) || value < 0) return
            change({ purchases: state.purchases.flatMap((purchase) => purchase !== bought ? [purchase] : value ? [{ ...purchase, quantity: value }] : []) })
          }} />}
        {bought && stock?.buyEach !== undefined && <button className="text-button" type="button" onClick={() => change({ purchases: state.purchases.flatMap((entry) => entry === bought ? entry.quantity > 1 ? [{ ...entry, quantity: entry.quantity - 1 }] : [] : [entry]) })}>{t('Remover uma unidade comprada', 'Remove one purchased unit')}</button>}
        {bought && stock?.buyEach !== undefined && bought.quantity > 1 && <button className="text-button" type="button" onClick={() => change({ purchases: state.purchases.filter((entry) => entry !== bought) })}>{t('Remover compra inteira', 'Remove entire purchase')}</button>}
      </details>
      </InventoryItemRow>
    }}</InventoryItemGroups>
      <InventoryEquipRepairs state={state} sheet={sheet} change={change} />
      {pendingPurchases.map((purchase) => {
        const key = itemKey(purchase)
        const item = itemById.get(purchase.id)
        const metal = purchase.metal && metalById.get(purchase.metal)
        const issue = sheet.issues.find(({ field }) => field === `buy-${key}` || field === `metal-${key}`)
        return <details key={`pending-${key}`} id={issue?.field ?? `buy-${key}`}>
          <summary><strong>{purchase.quantity} × {item ? displayName(language, item) : purchase.id}{metal && ` · ${displayName(language, metal)}`}</strong><small>{t('Compra pendente', 'Pending purchase')}</small></summary>
          <p>{t('Confira a decisão da mesa no catálogo de compras ou retire a compra.', 'Check the GM ruling in the shop or remove the purchase.')}</p>
          <button className="text-button" type="button" onClick={() => change({ purchases: state.purchases.filter((entry) => entry !== purchase) })}>{t('Remover compra pendente', 'Remove pending purchase')}</button>
        </details>
      })}
    </div>
    <details className="reference"><summary>{t('Regras de inventário e equipamento', 'Inventory and equipment rules')}</summary>
      {(english ? equipmentRulesEn : equipmentRules).map(({ name, description }) => <p key={name}><strong>{name}</strong> · <MechanicalText text={description} /></p>)}
    </details>
    {gear.lines.some(({ item }) => alchemyById.has(item.id)) && <details className="reference">
      <summary>{t('Usar itens alquímicos', 'Using Alchemical Items')}</summary>
      {(english ? englishAlchemyUseRules : alchemyUseRules).map((text) => <p key={text}>{text}</p>)}
    </details>}
    {gear.metalConfirmations.map(({ id, pt, en }) => <p key={id} className="quiet">{t(pt, en)}</p>)}
  </EditorSection>
}

function CastingEquipment({ sheet, change, showStatus = false, focusPurchase }: Pick<SheetProps, 'sheet' | 'change'> & {
  showStatus?: boolean; focusPurchase?: ReactNode
}) {
  const language = useLanguage()
  const t = useT()
  const { gear } = sheet
  const [bondError, setBondError] = useState(false)
  const { castingEquipment } = gear
  const ritual = sheet.countPerk('athame') > 0
  const warning = showStatus ? castingEquipmentWarning(gear, t) : undefined
  const showMessage = showStatus && castingEquipment && (warning || !castingEquipment.focus)
  if (!ritual && !showMessage && !focusPurchase) return null
  const daggers = gear.equipped.filter(({ line }) => line.item.id === 'dagger')
  const currentDagger = gear.ritualDagger
  const daggerChoices = currentDagger && !daggers.some(({ line, copy }) => line === currentDagger.line && copy === currentDagger.copy)
    ? [...daggers, currentDagger] : daggers
  const ritualOptions = daggerChoices.map(({ line, copy }) => ({
    id: `${line.key}|${copy}`, item: line.key, copy,
    name: `${displayName(language, line.item)}${line.metal ? ` · ${displayName(language, line.metal)}` : ''}${line.carried > 1 ? ` (${copy})` : ''}`,
  }))
  return <div id="casting-equipment" className="casting-equipment">
    {ritual && <SelectField id="ritual-dagger" label={t('Adaga designada no ritual', 'Dagger designated in the Ritual')}
      value={currentDagger ? `${currentDagger.line.key}|${currentDagger.copy}` : ''} options={ritualOptions}
      blank={ritualOptions.length ? t('Nenhuma', 'None') : t('Equipe uma adaga', 'Equip a dagger')} disabled={!ritualOptions.length}
      onChange={(id) => {
        const dagger = ritualOptions.find((option) => option.id === id)
        if (!dagger) {
          setBondError(false)
          change({ ritualDagger: undefined })
          return
        }
        const result = planRitualDagger(sheet, dagger.item, dagger.copy)
        setBondError(!!result.error)
        if (!result.error) change(result.patch)
      }} />}
    {ritual && bondError && <Toast severity="warning" role="status" onDismiss={() => setBondError(false)}>{t('Limite de 3 Relíquias vinculadas.', 'Limit of 3 Bound Relics.')}</Toast>}
    {(showMessage || focusPurchase) && <div id="held-focus" className="casting-equipment-actions">
      {showMessage && <p role="status" className="quiet">
        {warning ? <HelperText text={warning} toggle>
          <button type="button" className="mechanic-help">{t('Conjuração bloqueada', 'Casting blocked')}</button>
        </HelperText> : castingEquipment?.voiceTrinket ? t('Sua voz serve como Foco de Conjuração.', 'Your voice serves as a Casting Trinket.')
          : t('As duas mãos estão livres para Conjurar.', 'Both hands are free for casting.')}
      </p>}
      {focusPurchase}
    </div>}
  </div>
}

export function castingEquipmentWarning({ castingEquipment, hands }: SheetProps['sheet']['gear'], t: ReturnType<typeof useT>) {
  if (!castingEquipment || castingEquipment.ready) return undefined
  return hands > 2 ? t('O equipamento em mãos excede o limite de duas mãos.', 'Held equipment exceeds the two-hand limit.')
    : t('Para Conjurar, libere as duas mãos ou segure um Foco válido.', 'To cast, free both hands or hold a valid Trinket.')
}

// Compare the displayed die, explosion and flat bonus separately, including capped dice.
function rageDamage(text: string, resting?: string | null) {
  if (!resting || text === resting) return text
  const [die, bonus] = text.split(' + ')
  const [base, prior] = resting.split(' + ')
  const term = (value: string, changed: boolean) => changed ? <span className="rage-delta">{value}</span> : value
  const sameDie = die.replace('!', '') === base.replace('!', '')
  return <span>{sameDie && die.endsWith('!') && !base.endsWith('!') ? <>{base}{term('!', true)}</> : term(die, die !== base)}
    {bonus && term(' + ' + bonus, bonus !== prior)}</span>
}

export function Combat({ state, sheet, play = false, quickCast, hiddenAttacks, onHiddenAttacksChange, virtuosoValor, tracking, onTrackingChange, onEquipmentChange, shape }: Pick<SheetProps, 'state' | 'sheet'> & {
  play?: boolean; quickCast?: () => void; hiddenAttacks?: readonly string[]; onHiddenAttacksChange?: (ids: string[]) => void
  virtuosoValor?: boolean
  tracking?: SheetTracking
  onTrackingChange?: (tracking: SheetTracking) => void
  onEquipmentChange?: SheetProps['change']
  shape?: CreatureProfile
}) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const [usingItem, setUsingItem] = useState<string>()
  const [manageAttacks, setManageAttacks] = useState(false)
  const [changeHands, setChangeHands] = useState(false)
  const hidden = new Set(onHiddenAttacksChange ? hiddenAttacks : [])
  const visible = (id: string) => !hidden.has(id)
  const detailsPrefix = useId()
  const [expanded, setExpanded] = useState<string[]>([])
  const detailsId = (id: string) => `${detailsPrefix}-${id}`
  const expandAttack = (id: string, name: string) => <button className="icon-action play-attack-expand" type="button"
      aria-label={t(`Detalhes de ${name}`, `${name} details`)} aria-expanded={expanded.includes(id)} aria-controls={detailsId(id)}
      onClick={() => setExpanded((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id])}>
      <ChevronDown size={16} aria-hidden="true" />
    </button>
  const breathRange = t(`Cone de ${formatDistance(15, false)}`, '15 ft cone')
  const breathElement = sheet.draconicElement && elements[sheet.draconicElement]
  const breathMarker = breathElement && { ...damageTypes[breathElement], label: `${t('Dano', 'Damage')}: ${t(breathElement, damageTypes[breathElement].name)}` }
  // In Play the breath can only be rolled once prepared; rolling it spends the preparation.
  const breathPrepared = Boolean(tracking?.counters?.['dragon-breath'])
  const latestTracking = useRef(tracking)
  useEffect(() => { latestTracking.current = tracking }, [tracking])
  const prepareBreath = () => onTrackingChange?.({ ...tracking, counters: { ...tracking?.counters, 'dragon-breath': 1 } })
  const clearBreath = () => {
    const counters = { ...latestTracking.current?.counters }
    delete counters['dragon-breath']
    onTrackingChange?.({ ...latestTracking.current, counters })
  }
  const rollBreath = () => openQuickDice(attackDicePool('2d6!'), onTrackingChange && clearBreath)
  const [breathSave] = (play ? trackedStatistics(sheet, tracking).saves : sheet.saves)
    .filter(({ id }) => id === 'endure' || id === 'will')
    .sort((a, b) => (a.difficulty ?? Number.MAX_SAFE_INTEGER) - (b.difficulty ?? Number.MAX_SAFE_INTEGER))
  const breathCheck = breathSave?.difficulty != null
    ? <>{t(breathSave.name, breathSave.id === 'endure' ? 'Endure' : 'Will')} <strong>{breathSave.difficulty}</strong></>
    : '—'
  const { gear } = sheet
  const effects = play ? sheetConditionEffects(sheet, tracking, shape) : undefined
  const conditions = effects?.active
  const breathLocked = Boolean(play && onTrackingChange && (!breathPrepared || conditions?.has('incapacitated')))
  const raging = play && sheet.heroClass?.id === 'barbarian' && conditions?.has('berserk') && !conditions.has('incapacitated')
  const restingAttacks = useMemo(() => {
    if (!raging) return
    const normal = deriveCharacter({ ...state, tracking: { ...tracking, conditions: tracking?.conditions?.filter(c => c.id !== 'berserk') } })
    return new Map(normal.gear.attacks.map(a => [a.id, a]))
  }, [raging, state, tracking])
  const markedTarget = play && sheet.features.some(({ id }) => id === 'hunters-mark')
    ? tracking?.details?.['hunters-mark'] : undefined
  const markedBonus = Math.floor(sheet.level / 4)
  const castingWarning = castingEquipmentWarning(gear, t)
  const { right } = handLoadout(state, gear)
  const rightAttack = right?.kind === 'weapon' ? `${right.line.key}-${right.copy}` : undefined
  const attackOrder = (id: string) => id === rightAttack ? 0 : id === 'unarmed' ? 2 : 1
  const attacks = [...gear.attacks].sort((a, b) => attackOrder(a.id) - attackOrder(b.id))
  const attackName = (attack: GearAttack) => {
    if (attack.ritualDagger) return t('Adaga Ritual', 'Athame')
    if (!english) return titleCase(attack.name)
    if (attack.id === 'filthy-bite') return 'Filthy Bite'
    if (attack.id === 'unarmed') return 'Unarmed'
    if (attack.id === organicMaulId) return 'Organic Sledgehammer'
    const weapon = gear.equipped.find(({ line, copy }) => attack.id === `${line.key}-${copy}`)
    if (!weapon) return titleCase(attack.name)
    const { line, copy } = weapon
    return `${displayName(language, line.item)}${line.quantity > 1 ? ` (${copy})` : ''}`
  }
  const properties = language === 'en' ? weaponPropertiesEn : weaponProperties
  const imbuedWeapon = tracking?.details?.['imbued-weapon']
  const imbuedSpell = continualImbueFeature(sheet) && spellById.get(tracking?.details?.['imbued-spell'] ?? '')
  const focusedImbues = (tracking?.concentration ?? []).flatMap((id) => {
    const target = tracking?.concentrationImbueTargets?.[id]
    const spell = spellById.get(id)
    return target && 'item' in target && spell ? [{ attackId: `${target.item}-${target.copy}`, spell }] : []
  })
  const classCastingSkill = sheet.heroClass?.casting?.skill
  const casting = sheet.skillList.find(({ id }) => id === classCastingSkill)
  const castTitle = t('Conjurar', 'Cast')
  const rollLabel = (name: string) => t(`Abrir ${name} no rolador de dados`, `Open ${name} in the dice roller`)
  const explosiveDamage = spellDamageExplodesOnOne(sheet)
  const explosiveHealing = sheet.countPerk('assured-healer') > 0
  const radiantHealing = sheet.features.some(({ id }) => id === 'radiant-healer')
  const castNotes = (spell?: Spell) => [
    ...(explosiveDamage && (!spell || spell.damageBase)
      ? [t('Dados de dano explodem no 1', 'Damage dice explode on a 1')] : []),
    ...(explosiveHealing && (!spell || ['cure', 'hymn', 'life'].includes(spell.id))
      ? [radiantHealing
        ? t('Dados de cura explodem no 1 ou no máximo', 'Healing dice explode on a 1 or the highest result')
        : t('Dados de cura explodem no 1', 'Healing dice explode on a 1')] : []),
  ]
  const castCheck = ({ id, name, difficulty }: Pick<typeof sheet.skillList[number], 'id' | 'name' | 'difficulty'>) =>
    <div key={id}>{english ? englishSkills[id] : name} <strong>{difficulty ?? '—'}</strong></div>
  const castDamageSides = spellDamageSides(sheet)
  const castDamage = `d${castDamageSides}${gear.relicSpellDamage ? ` + ${gear.relicSpellDamage}` : ''}`
  const castDice = (damage?: string) => {
    const pool = damage ? spellDamageDicePool({ sides: castDamageSides, bonus: gear.relicSpellDamage, explodesOnOne: explosiveDamage }) : []
    // The shortcut shows individual dice unless a relic adds a damage modifier.
    if (pool.length && !gear.relicSpellDamage) delete pool[0].damage
    pool.push({ sides: 20, count: 1 })
    return pool
  }
  const classDamage = sheet.spells.some(({ entry, casts }) => entry.damageBase && casts.some(({ id }) => id === classCastingSkill))
  const castProfiles = [
    ...(casting ? [{ id: 'class', name: castTitle, checks: [castCheck(casting)], notes: castNotes(),
      damage: classDamage ? castDamage : undefined }] : []),
    ...sheet.spells.flatMap(({ entry, casts }) => {
      const alternatives = new Map(casts.filter(({ id }) => id !== classCastingSkill).map((cast) => [cast.id, cast]))
      return alternatives.size ? [{
        id: entry.id, name: `${castTitle} ${displayName(language, entry)}`, checks: [...alternatives.values()].map(castCheck), notes: castNotes(entry),
        damage: entry.damageBase ? castDamage : undefined,
      }] : []
    }),
  ]
  const load = `${gear.hands}/2 ${t('mãos', 'hands')} · ${gear.weaponSlots}/3 ${t('espaços', 'slots')}`
  const naturalName = sheet.natural && displayName(language, sheet.natural)
  const managedAttacks = [
    ...attacks.map((attack) => ({ id: attack.id, name: attackName(attack) })),
    ...(naturalName ? [{ id: 'natural-breath', name: naturalName }] : []),
    ...castProfiles.map(({ id, name }) => ({ id: `cast-${id}`, name })),
  ]
  const hiddenCount = managedAttacks.filter(({ id }) => hidden.has(id)).length
  const manageLabel = t('Gerenciar ataques', 'Manage attacks')
  const ownLead = play
    ? <span className="play-heading-actions">{onEquipmentChange
      ? <button type="button" className="text-button play-attack-load" aria-haspopup="dialog"
        aria-label={t('Trocar equipamento em mãos', 'Switch held equipment')} onClick={() => setChangeHands(true)}>{load}</button>
      : <span className="play-attack-load">{load}</span>}
      {onHiddenAttacksChange && managedAttacks.length > 0 && <button type="button" className="icon-action" aria-haspopup="dialog" aria-label={manageLabel} title={manageLabel}
        onClick={() => setManageAttacks(true)}>{hiddenCount ? <><EyeOff size={16} aria-hidden="true" /> <small>{hiddenCount}</small></>
          : <Eye size={16} aria-hidden="true" />}</button>}
    </span> : load
  const updateDeadeye = (delta: number) => {
    if (gear.deadeye === undefined) return
    const deadeye = Math.min(3, Math.max(0, gear.deadeye + delta))
    onTrackingChange?.({ ...tracking, counters: { ...tracking?.counters, deadeye } })
  }
  const ownAttacks = <>
    {virtuosoValor && <p className="quiet play-attack-tags">
      {t('Valor · Vantagem nos Testes de ataque e Conjuração do grupo nesta rodada.',
        'Valor · The party has Favor on Attack and Cast Checks this Round.')}
    </p>}
    {play && sheet.sneakAttackDice && <div className="play-attack-modifier" data-tone="sneak">
      <p className="play-attack-modifier-lead">
        <Swords size={15} aria-hidden="true" />
        <strong>{t('Ataque Furtivo', 'Sneak Attack')}</strong> · <span data-mechanical-delta="benefit">+{sheet.sneakAttackDice}d4{sheet.features.some(({ id }) => id === 'rogue-lethal-weapon') && '!'}</span>
        {' · '}{t(`ignora ${sheet.sneakAttackDice} de Armadura`, `ignores ${sheet.sneakAttackDice} Armor`)}
      </p>
      {play && <p className="play-attack-modifier-rule">{t('Primeiro acerto do turno com Vantagem usando arma de Acuidade, Afiada ou à distância.',
        'First hit on each Turn with Favor using a Finesse, Keen, or ranged weapon.')}
        {sheet.features.some(({ id }) => id === 'rogue-lethal-weapon') && ` ${t('Todos os dados de dano desse ataque podem explodir.',
          'All damage dice for that attack can explode.')}`}</p>}
    </div>}
    {usingItem && onEquipmentChange && <ItemUse state={state} sheet={sheet} itemKey={usingItem} close={() => setUsingItem(undefined)} change={onEquipmentChange} />}
    {play && gear.deadeye !== undefined && onTrackingChange && <div className="play-attack-modifier play-attack-deadeye" data-tone="deadeye" role="group" aria-labelledby="deadeye-label">
      <span className="play-attack-modifier-lead">
        <Crosshair size={15} aria-hidden="true" />
        <strong id="deadeye-label">{t('Mira Letal', 'Deadeye')}</strong>
      </span>
      <div className="play-attack-deadeye-controls">
        <button type="button" className="icon-action" disabled={gear.deadeye === 0} aria-label={t('Diminuir Mira Letal', 'Decrease Deadeye')}
          onClick={() => updateDeadeye(-1)}>−</button>
        <output>{gear.deadeye}/3</output>
        <button type="button" className="icon-action" disabled={gear.deadeye === 3} aria-label={t('Aumentar Mira Letal', 'Increase Deadeye')}
          onClick={() => updateDeadeye(1)}>+</button>
      </div>
      <button type="button" className="icon-action play-attack-deadeye-reset" disabled={gear.deadeye === 0} aria-label={t('Zerar Mira Letal', 'Reset Deadeye')}
        onClick={() => updateDeadeye(-(gear.deadeye ?? 0))}><RotateCcw size={14} aria-hidden="true" /></button>
    </div>}
    {play ? <ul className="play-attacks" aria-label={t('Ataques disponíveis', 'Available attacks')}>
      {attacks.filter(({ id }) => visible(id)).map((attack) => {
        const imbued = imbuedWeapon === attack.id ? imbuedSpell : undefined
        const focusedSpells = focusedImbues.filter(({ attackId }) => attackId === attack.id)
        const silver = attack.notes.find(({ id }) => id === 'blessed-weapon' || id === 'silver')
        const title = attack.notes.find(({ id }) => id === 'title-holder')
        const range = attack.rangeFeet === null ? t('Distante, à vista', 'Far, within sight') : formatDistance(attack.rangeFeet, english)
        const name = attackName(attack)
        const coating = gear.weaponCoatings.get(attack.id)
        const enchantment = gear.enchantments.get(attack.id)
        const spellsOnWeapon = (['bless', 'enchant'] as const).filter((id) => {
          if (id === 'enchant') return !!enchantment
          const target = tracking?.localSpellEffects?.[id]?.target
          return target && target !== 'self' && attack.id === `${target.item}-${target.copy}`
        })
        const thrownFormula = alchemyById.get(attack.id.replace(/-\d+$/, ''))
        const craft = attack.skills.find(({ id }) => id === 'craft')
        const brutal = attack.properties.some(({ id, active }) => id === 'vicious' && active)
        const keen = attack.properties.some(({ id, active }) => id === 'keen' && active)
        const markedProperty = markedTarget && keen !== brutal ? properties[keen ? 'vicious' : 'keen'].name : undefined
        const roll = attack.mechanics.damage
        const extraDie = brutal ? (roll.die || roll.steps ? damageDie(roll).sides : 1) : undefined
        const critical = `${t('Crítico', 'Critical')} ${attack.critic}${extraDie !== undefined
          ? ` + ${extraDie === 1 ? '1' : `d${extraDie}`}` : ''}`
        const extendedRange = attack.rangeFeet !== rangeLimits.close
        const archetype = weaponArchetype(attack.skills)
        const archetypeName = archetype && (english ? englishSkills[archetype] : attack.skills.find(({ id }) => id === archetype)?.name)
        // Mirrors the rule text above: Finesse, Keen or ranged weapons can deliver Sneak Attack.
        const sneakEligible = play && !!sheet.sneakAttackDice && (archetype === 'finesse' || archetype === 'ranged'
          || attack.skills.some(({ id }) => id === 'finesse') || attack.properties.some(({ id, active }) => id === 'keen' && active))
        const sneakLabel = t('Pode usar Ataque Furtivo', 'Can deliver Sneak Attack')
        const lethal = sheet.features.some(({ id }) => id === 'rogue-lethal-weapon')
        const sneakDice = sheet.sneakAttackDice ? [{ base: 4, die: true, count: sheet.sneakAttackDice, exploding: lethal }] : []
        const itemKey = attack.id.slice(0, attack.id.lastIndexOf('-'))
        const throwable = gear.lines.find(({ key, item }) => key === itemKey && alchemicalWeapon(item))
        const rollAttack = () => {
          if (throwable && onEquipmentChange) setUsingItem(itemKey)
          else openQuickDice(structuredAttackPool(roll), undefined, { title: name, illustration: sheet.heroClass?.id, difficulty: preferredAttackSkill(attack.skills)?.difficulty, note: critical })
        }
        return <li key={attack.id} data-weapon={play || undefined} data-imbued={!!(imbued || focusedSpells.length || spellsOnWeapon.length) || undefined} data-coated={!!coating || undefined}>
          <h3><RollTrigger roll={play && rollLabel(name)} onRoll={rollAttack}>
            <span className="marked-title play-attack-title">
              {attack.ritualDagger ? <Sword size={16} className="play-athame-icon" aria-hidden="true" />
                : thrownFormula ? <span aria-hidden="true"><RuleMarkers full tooltips={false} markers={[functionCategoryMarker('destruction', english)]} /></span>
                : archetype ? <span aria-hidden="true"><RuleMarkers full tooltips={false} markers={[{ icon: archetypeIcons[archetype], tone: archetype,
                label: archetypeName ?? archetype }]} /></span>
                : isCardDeck(attack.id.replace(/-\d+$/, '')) && <span aria-hidden="true"><RuleMarkers full tooltips={false}
                  markers={[{ icon: CardDeck, tone: 'card-deck', label: t('Baralho', 'Card deck') }]} /></span>}
              <span>{name}</span>
            </span>
          </RollTrigger></h3>
          <span className="play-attack-damage"><RollTrigger secondary roll={play && rollLabel(name)}
            onRoll={rollAttack}><strong>{rageDamage(attack.damage, restingAttacks?.get(attack.id)?.damage)}</strong></RollTrigger></span>
          <div className="play-attack-checks"><RollTrigger secondary roll={play && rollLabel(name)}
            onRoll={rollAttack}>
            {play && <span className="attack-verb">{t('Atacar', 'Attack')}</span>}<AttackChecks attack={attack} compact />
          </RollTrigger></div>
          {expandAttack(attack.id, name)}
          <div className="play-attack-tags">
            {sneakEligible && <button type="button" className="play-attack-sneak" title={sneakLabel}
              aria-label={t(`Preparar Ataque Furtivo com ${name}: d20 com Vantagem e dano furtivo`,
                `Prepare Sneak Attack with ${name}: d20 with Favor and sneak damage`)}
              onClick={() => openQuickDice(structuredAttackPool({ ...roll, exploding: roll.exploding || lethal }, { favor: true, extra: sneakDice }), undefined, { title: name, illustration: sheet.heroClass?.id, difficulty: preferredAttackSkill(attack.skills)?.difficulty, note: t('Ataque Furtivo', 'Sneak Attack') + ' · ' + critical })}>
              <Swords size={13} aria-hidden="true" />{t('Furtivo', 'Sneak')} +{sheet.sneakAttackDice}d4
            </button>}
            <span>{critical}</span>
            {attack.badMedicineMargin && <span>{t('Remédio Amargo', 'Bad Medicine')} · +{attack.badMedicineMargin}</span>}
            {markedProperty && <span className="play-attack-mark">
              <Crosshair size={13} aria-hidden="true" />{t('Contra a Marca', 'Against the Mark')} · {markedProperty}
            </span>}
            {thrownFormula && <span>{t('Uso único', 'Single use')}</span>}
            {attack.properties.filter(({ id, active }) => id !== 'vicious' && !(id === 'keen' && active && attack.critic < 20)).map(({ id, active }) => <span key={id}>
              {properties[id].name}{!active && ` (${t('inativa', 'inactive')})`}
            </span>)}
            {extendedRange && <span>{range}</span>}
            {attack.ritualDagger && <span>{t('Relíquia · Foco', 'Relic · Trinket')}{attack.ritualDagger.bound && ` · ${t('Lealdade', 'Loyalty')}`}</span>}
            {spellsOnWeapon.map((id) => <span className="play-attack-imbue" key={id}>
              <Sparkles size={13} aria-hidden="true" />{id === 'bless' ? t('Bênção · Prateada', 'Bless · Silvered')
                : t('Encantar · Relíquia temporária', 'Enchant · Temporary Relic')}
            </span>)}
            {attack.alternativeDamage && attack.mechanics.alternative && <button type="button" className="text-button"
              onClick={() => openQuickDice(structuredAttackPool(attack.mechanics.alternative!))}>
              {t('Dano alternativo', 'Alternate damage')}: {rageDamage(attack.alternativeDamage, restingAttacks?.get(attack.id)?.alternativeDamage)}
            </button>}
            {focusedSpells.map(({ spell }) => <span key={spell.id} role="status" className="play-attack-imbue">
              <Sparkles size={13} aria-hidden="true" />{t('Imbuída', 'Imbued')}: {displayName(language, spell)}
            </span>)}
            {imbued && <span role="status" className="play-attack-imbue">
              <Sparkles size={13} aria-hidden="true" />{t('Imbuída (contínua)', 'Imbued (continual)')}: {displayName(language, imbued)}
            </span>}
          </div>
          {coating && <div className="play-attack-coating">
            <Droplet size={14} aria-hidden="true" />
            <p><strong>{t('Revestida', 'Coated')} · {displayName(language, coating.oil)}</strong>
              {' · '}<MechanicalText text={weaponOilEffect(coating.oil.id, english)} /></p>
            {onTrackingChange && <button type="button" className="icon-action"
              aria-label={t(`Encerrar revestimento de ${name}`, `Dismiss coating on ${name}`)}
              onClick={() => onTrackingChange(clearWeaponOil(tracking, coating.item, coating.copy))}><X size={14} aria-hidden="true" /></button>}
          </div>}

          <div className="play-attack-details" id={detailsId(attack.id)} hidden={!expanded.includes(attack.id)}>
            <p>{range}{attack.grip && <> · {attack.grip === 'Uma mão' ? t('Uma mão', 'One hand') : t('Duas mãos', 'Two hands')}</>}</p>
            {craft && preferredAttackSkill(attack.skills)?.id !== 'craft' && <p>{t('Ofício', 'Craft')} <strong>{craft.difficulty ?? '—'}</strong></p>}
            {thrownFormula && <p><MechanicalText text={alchemyDescription(thrownFormula, english)} /></p>}
            {attack.ritualDagger && <p><strong>{t('Lealdade', 'Loyalty')}</strong> · {attack.ritualDagger.bound
              ? t('A adaga volta à sua mão após um ataque de arremesso.', 'The dagger returns to your hand after a thrown attack.')
              : t('Vincule-se à adaga em um ritual de 10 minutos para ativar este poder.', 'Bond with the dagger in a 10-minute Ritual to activate this power.')}</p>}
            {attack.ammunition && <p className="quiet">
              {attack.ammunition.length ? attack.ammunition.map(({ name, quantity, unlimitedTracking }) => {
                const item = gear.lines.find((line) => line.item.name === name)?.item
                const label = item ? displayName(language, item) : name
                return unlimitedTracking ? label : `${quantity} × ${label}`
              }).join(' · ') : t('Sem munição na carga.', 'No carried ammunition.')}
            </p>}
            {attack.properties.map(({ id, active }) => {
              const note = id === 'thrown' ? attack.notes.find(({ id }) => id === 'knife-juggler') : undefined
              return <p key={id}><strong>{properties[id].name}</strong> · {properties[id].description}
                {!active && ` ${t('Inativa sem treino.', 'Inactive without training.')}`}
                {note && ` ${t(note.pt, note.en)}`}</p>
            })}
            {enchantment && tracking?.localSpellEffects?.enchant?.relicPowers?.length && <p>
              <RelicPowerLabels powers={tracking.localSpellEffects.enchant.relicPowers} />
            </p>}
            {attack.piercing > 0 && <p>{t('Ignora ' + attack.piercing + ' de Armadura.', 'Ignores ' + attack.piercing + ' Armor.')}</p>}
            {attack.goldDie !== undefined && onTrackingChange && <div>
              {attack.goldDie ? <EquipmentCountdown sides={attack.goldDie} onProgress={(goldDie) => {
                const end = attack.id.lastIndexOf('-')
                if (goldDie !== attack.goldDie) {
                  const value = goldDie === 0 || goldDie === 4 || goldDie === 6 || goldDie === 8 || goldDie === 10 || goldDie === 12 ? goldDie : undefined
                  onTrackingChange(updateEquipmentState(tracking, { item: attack.id.slice(0, end), copy: Number(attack.id.slice(end + 1)) }, { goldDie: value }))
                }
              }} /> : <p>{t('Dado regressivo esgotado.', 'Countdown Die exhausted.')}</p>}
            </div>}
            {silver && <p><strong>{t('Prateada', 'Silvered')}</strong> · {t(silver.pt, silver.en)}</p>}
            {title && <p>{t(title.pt, title.en)}</p>}
            {attack.badMedicineMargin && <p><strong>{t('Remédio Amargo', 'Bad Medicine')}</strong> · {t(
              `Ao superar a dificuldade por ${attack.badMedicineMargin} ou mais, o alvo fica Vulnerável e o ataque também atinge os Seres em linha atrás dele dentro do alcance da arma.`,
              `Beat the difficulty by ${attack.badMedicineMargin} or more to make the target Vulnerable and also hit Beings in a line behind it within the weapon’s range.`)}</p>}
            {attack.criticalDamage && <button type="button" className="play-calculator-button"
              onClick={() => openQuickDice(structuredAttackPool(attack.criticalDamage!, { check: false }))}>
              {t('Dano crítico', 'Critical damage')} · {t('Fibra', 'Grit')}
            </button>}
            {attack.id === organicMaulId && <p><MechanicalText text={t(
              'Ao acertar, cause o mesmo dano ao alvo e ao Ser agarrado. Seus ataques mantêm o Agarrão. Se usar Defesa para reduzir o dano, o Ser agarrado sofre o dano integral.',
              'On a hit, deal the same damage to the target and the grappled Being. Your attacks maintain the Grapple. If you reduce damage with Defense, the grappled Being takes the full damage.',
            )} /></p>}
          </div>
        </li>
      })}
      {naturalName && (visible('natural-breath') || breathPrepared) && <li className="play-breath-attack" data-locked={breathLocked || undefined}
        aria-description={breathLocked && !breathPrepared ? t('Prepare o sopro com uma Ação.', 'Prepare the breath with an Action.') : undefined}>
        <h3><span className="marked-title play-breath-title">
          {breathMarker && <RuleMarkers markers={[breathMarker]} full />}
          <RollTrigger roll={play && rollLabel(naturalName)} disabled={breathLocked} onRoll={rollBreath}><span>{naturalName}</span></RollTrigger>
        </span></h3>
        <span className="play-attack-damage"><RollTrigger secondary roll={play && rollLabel(naturalName)} disabled={breathLocked}
          onRoll={rollBreath}><strong>2d6!</strong></RollTrigger></span>
        <div className="play-attack-checks"><RollTrigger secondary roll={play && rollLabel(naturalName)} disabled={breathLocked}
          onRoll={rollBreath}>{breathCheck}</RollTrigger></div>
        {onTrackingChange && expandAttack('natural-breath', naturalName)}
        <div className="play-attack-tags">
          <RollTrigger secondary roll={play && rollLabel(naturalName)} disabled={breathLocked} onRoll={rollBreath}>
            <span>{breathRange}</span>{onTrackingChange && <span>{t('Ação ou pular o Movimento', 'Action or skip Move')}</span>}
          </RollTrigger>
        </div>
        {onTrackingChange && <div className="play-attack-details" id={detailsId('natural-breath')} hidden={!expanded.includes('natural-breath')}>
          <p>{t('Use uma Ação para preparar. Para exalar num turno posterior da mesma Cena, use sua Ação ou abra mão do Movimento.',
            'Use an Action to prepare. To exhale on a later Turn in the same Scene, use your Action or skip your Move.')}</p>
          <p>{t('Use um Teste de Resistência de Fortitude ou de Vontade.', 'Use an Endure or Will Save for the Check.')}</p>
          {breathPrepared && <button type="button" className="text-button" onClick={clearBreath}>
            {t('Limpar preparo', 'Clear preparation')}
          </button>}
        </div>}
      </li>}
      {castProfiles.filter(({ id }) => visible(`cast-${id}`)).map(({ id, name, checks, notes, damage }, index) => <li className="play-attack-magic" key={id}
        data-damage={damage ? true : undefined}>
        <div className="play-cast-title">
          <h3><RollTrigger roll={rollLabel(name)} onRoll={() => openQuickDice(castDice(damage))}>
            <span className="marked-title play-attack-title">
              <span aria-hidden="true"><RuleMarkers full tooltips={false}
                markers={[{ icon: archetypeIcons.magic, tone: 'magic', label: t('Conjuração', 'Casting') }]} /></span>
              <span>{name}</span>
            </span>
          </RollTrigger></h3>
          {index === 0 && castingWarning && <HelperText text={castingWarning} toggle>
            <button type="button" className="play-cast-warning" aria-label={t('Aviso de Conjuração', 'Casting warning')}>*</button>
          </HelperText>}
        </div>
        {damage && <span className="play-attack-damage"><RollTrigger secondary roll={rollLabel(name)}
          onRoll={() => openQuickDice(castDice(damage))}><strong>{damage}</strong></RollTrigger></span>}
        <div className="play-attack-checks play-magic-checks"><RollTrigger secondary roll={rollLabel(name)}
          onRoll={() => openQuickDice(castDice(damage))}>{checks}</RollTrigger></div>
        {notes.length > 0 && <div className="play-attack-tags">{notes.map((note) => <span key={note}>{note}</span>)}</div>}
      </li>)}
    </ul> : <div className="attack-table-scroll">
      <table className="attack-table" aria-label={t('Ataques disponíveis', 'Available attacks')}>
        <thead><tr>
          <th scope="col">{t('Ataque', 'Attack')}</th>
          <th scope="col">{t('Dano', 'Damage')}</th>
          <th scope="col">{t('Teste', 'Check')}</th>
        </tr></thead>
        <tbody>
          {attacks.map((attack) => <tr key={attack.id}>
            <th scope="row">
              <span>{attackName(attack)}</span>
              <small>
                {attack.rangeFeet === null ? t('Distante, à vista', 'Far, within sight') : formatDistance(attack.rangeFeet, english)}
                {attack.grip && <> · {attack.grip === 'Uma mão' ? t('Uma mão', 'One hand') : t('Duas mãos', 'Two hands')}</>}
              </small>
              {attack.properties.map(({ id, active }) => <small key={id}>
                {properties[id].name}{!active && ` (${t('inativa', 'inactive')})`}
              </small>)}
            </th>
            <td>
              {attack.damage}{attack.alternativeDamage && <small>{attack.alternativeDamage}</small>}
              <small>{t('Crítico', 'Critical')} {attack.critic}+</small>
            </td>
            <td><AttackChecks attack={attack} /></td>
          </tr>)}
          {sheet.natural && <tr>
            <th scope="row">{displayName(language, sheet.natural)}<small>{breathRange}</small></th>
            <td>2d6!</td><td>{breathCheck}</td>
          </tr>}
          {castProfiles.map(({ id, name, checks, damage }) => <tr key={id}>
            <th scope="row">{name}</th>
            <td>{damage ?? '—'}</td><td>{checks}</td>
          </tr>)}
        </tbody>
      </table>
    </div>}
  </>
  return <Section id="combate" title={play ? t('Ataques', 'Attacks') : t('Combate', 'Combat')}
    lead={play ? <>
      {shape ? displayName(language, shape) : ownLead}
      <span className="play-heading-actions play-turn-actions">
        {naturalName && onTrackingChange && <PlayDragonBreathButton prepared={breathPrepared}
          onClick={breathPrepared ? rollBreath : prepareBreath} element={sheet.draconicElement} disabled={conditions?.has('incapacitated')} />}
        <PlayTurn sheet={sheet} state={state} shape={shape} />
        {quickCast && <button className="play-calculator-button quick-cast" type="button" aria-haspopup="dialog" onClick={quickCast}>
          <Sparkles size={16} aria-hidden="true" />{t('Grimório', 'Grimoire')}
        </button>}
      </span>
    </> : ownLead}>
    {changeHands && onEquipmentChange && <PlayHandEquipment state={state} sheet={sheet} change={onEquipmentChange}
      close={() => setChangeHands(false)} />}
    {conditions?.has('incapacitated') ? <p className="quiet play-attack-tags">
      {t('Incapacitado: não pode atacar nem agir.', 'Incapacitated: cannot attack or use Actions.')}</p> : <>
      {(conditions?.has('vulnerable') || conditions?.has('confused')) && <p className="quiet play-attack-tags">
        {t('Desvantagem nos Testes de ataque; o alvo tem Vantagem nas Resistências contra seus ataques.', 'Hinder on Attack Checks; targets have Favor on Saves against your attacks.')}</p>}
      {conditions?.has('frightened') && <p className="quiet play-attack-tags">
        {t('Amedrontado: −2 por dado de dano causado.', 'Frightened: −2 per damage die dealt.')}</p>}
    </>}
    {markedTarget && <div className="play-attack-modifier" data-tone="mark" role="status">
      <p className="play-attack-modifier-lead">
        <Crosshair size={15} aria-hidden="true" /><strong>{t('Marca do Caçador', 'Hunter’s Mark')}</strong> · {markedTarget}
      </p>
      <p className="play-attack-modifier-rule">
        {t('Contra a Marca, o ataque também é Crítico se um Bônus elevar o resultado acima da faixa de Crítico.',
          'Against the Mark, a Bonus that pushes the result above the Crit range also scores a Crit.')}
        {markedBonus > 0 && ` ${t(`No seu Turno, você e seus aliados causam +${markedBonus} de dano à Marca.`,
          `On your Turn, you and your allies deal +${markedBonus} damage to the Mark.`)}`}
      </p>
    </div>}
    {shape ? <>
      <PlayBeastRules shape={shape} sheet={sheet} tracking={tracking} kind="actions" />
      <details className="reference play-own-attacks" key={shape.id}>
        <summary>{t('Ataques próprios (se a forma permitir)', 'Own attacks (if the form allows)')}</summary>
        <div className="play-own-attack-controls">{ownLead}</div>
        {ownAttacks}
      </details>
    </> : ownAttacks}
    {onHiddenAttacksChange && <PlayVisibilityDialog title={manageLabel} open={manageAttacks} onClose={() => setManageAttacks(false)}
      items={managedAttacks.map((entry) => ({ ...entry, hidden: hidden.has(entry.id) }))}
      onToggle={(id) => onHiddenAttacksChange(hidden.has(id) ? [...hidden].filter((entry) => entry !== id) : [...hidden, id])} />}
  </Section>
}

function AttackChecks({ attack, compact = false }: { attack: Pick<GearAttack, 'skills' | 'properties'>; compact?: boolean }) {
  const language = useLanguage()
  const t = useT()
  const best = preferredAttackSkill(attack.skills)
  if (!best) return '—'
  const maneuvers = { thrown: t('Arremesso', 'Throw'), grapple: t('Agarrar', 'Grapple'), defense: t('Defesa', 'Defense') }
  const extra = attack.properties.flatMap(({ id, active }) => active && id in maneuvers ? [maneuvers[id as keyof typeof maneuvers]] : [])
  const checkLabel = <>{language === 'en' ? englishSkills[best.id] : best.name} <strong>{best.difficulty ?? '—'}</strong></>
  return <>
    <div>{checkLabel}</div>
    {!compact && extra.map((name) => <div className="attack-maneuver" key={name}>
      <small>{name}</small>{checkLabel}
    </div>)}
  </>
}
