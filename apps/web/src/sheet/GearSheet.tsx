import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { ChevronDown, Eye, EyeOff } from 'lucide-react'
import { spellById } from '@vagabond/domain/abilities'
import { elements } from '@vagabond/rulebook/character-rules'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { equipmentRules, startingPacks, commonPackItems, weaponProperties, startingPackName } from '@vagabond/rulebook/gear'
import { equipmentRulesEn, weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import { alchemyItems, alchemyUseRules } from '@vagabond/rulebook/magic'
import { englishAlchemyUseRules } from '@vagabond/rulebook/magic-en'
import { statusRules } from '@vagabond/rulebook/status'
import { defaultPurchaseMaterialValue, itemById, itemKey, metalById, preferredAttackSkill, rangeLimits } from '@vagabond/domain/gear'
import type { GearAttack } from '@vagabond/domain/gear'
import type { OwnedImbueTarget, SheetTracking } from '@vagabond/domain/sheet-tracking'
import { sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { money } from '@vagabond/domain/choices'
import { handLoadout } from '@vagabond/domain/gear-actions'
import { QuantityField, Section, SelectField } from './controls'
import { englishSource } from './PeopleSheet'
import type { SheetProps } from './PeopleSheet'
import { EquipmentReference as ItemText } from './EquipmentReference'
import { InventoryShop } from './InventoryShop'
import { InventoryEquipRepairs, InventoryItemGroups, InventoryItemRow } from './InventoryEquipControls'
import { MechanicalText } from './MechanicalText'
import { usePackMarkers } from './PackIndicators'
import { damageTypes, RuleMarkers } from './RuleMarker'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { formatDistance } from '@vagabond/domain/distance'
import { PlayDragonBreathButton, PlayHunterMark, PlayImbuedWeapon } from './PlayAttackAbilities'
import { PlayBeastRules } from './PlayWildShape'
import { PlayDialog } from './PlayDialog'
import { HelperText } from './HelperText'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'

const alchemyById = new Map(alchemyItems.map((item) => [item.id, item]))
export function Gear({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const { gear } = sheet
  const { pack } = gear
  const markersFor = usePackMarkers(sheet.skillList)
  const overloaded = gear.occupied !== null && gear.capacity !== null && gear.occupied > gear.capacity
  const carriedBackpacks = gear.lines.filter(({ item, carried }) => item.backpack && carried > 0)
  const readyBackpack = gear.rushBlockedByLoad && !gear.wornBackpack && carriedBackpacks.length === 1 ? carriedBackpacks[0] : undefined
  const pendingPurchases = state.purchases.filter((purchase) => gear.lines.find(({ key }) => key === itemKey(purchase))?.buyEach === undefined)
  const pendingKeys = new Set(pendingPurchases.map(itemKey))
  const packHint = (id: string) => sheet.heroClass?.recommended.includes(id) ? t('Sugerido pela classe', 'Suggested for class') : undefined
  const packOptions = startingPacks.map((entry) => ({
    id: entry.id, name: startingPackName(entry, state.gender, english), hint: packHint(entry.id),
    indicators: <RuleMarkers markers={markersFor(entry)} tooltips={false} />,
  }))
  return <Section id="equipamento" title={t('Equipamento', 'Equipment')} lead={<span className="play-heading-actions" id="compras">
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
      <SelectField id="pack-input" label={t('Pacote inicial', 'Starting pack')}
        value={state.pack} options={packOptions} onChange={(id) => change({ pack: id })} catalog
        roll={{ dice: 'd66', option: (result) => startingPacks.find(({ roll }) => roll === String(result))?.id }} />
      {pack && <details className="reference catalog-detail" key={pack.id}>
        <summary><span className="marked-title">
          <span>{startingPackName(pack, state.gender, english)}</span>
          <RuleMarkers markers={markersFor(pack)} />
        </span></summary>
        <article className="catalog-description">
          {packHint(pack.id) && <p className="quiet">{packHint(pack.id)}</p>}
          <p>{t('Saldo antes de compras avulsas', 'Wealth before individual purchases')} · {money(pack.balance, english)}</p>
          <ul className="plain-list">{[...pack.items, ...commonPackItems].map(({ id, quantity, materialValue }, index) => {
            const item = itemById.get(id)
            return <li key={`${id}-${index}`}>{quantity} × {item ? displayName(language, item) : id}
              {materialValue !== undefined && ` (${money(materialValue, english)} ${t('cada', 'each')} · ${money(quantity * materialValue, english)} ${t('no total', 'total')})`}</li>
          })}</ul>
          <p className="quiet">{t('Selecionar este pacote substitui os itens e o saldo iniciais do pacote anterior. As compras avulsas continuam registradas.', 'Selecting this pack replaces the previous pack’s items and starting balance. Individual purchases stay on the sheet.')}</p>
        </article>
      </details>}
    </div>
    {gear.restrained && <p className="warning">{t('Contido: a Força é insuficiente para a armadura vestida. A velocidade é 0 e a vulnerabilidade afeta ataques e Testes de Resistência.', 'Restrained: Might is too low for the worn armor. Speed is 0 and Vulnerable affects attacks and saves.')}</p>}
    <div className="inventory-list text-blocks" id="wielding"><InventoryItemGroups gear={gear}>{(line) => {
      const { item } = line
      const bought = state.purchases.find((entry) => itemKey(entry) === line.key)
      return <InventoryItemRow key={line.key} state={state} sheet={sheet} change={change} line={line}>
      <details className="reference" id={pendingKeys.has(line.key) ? undefined : `buy-${line.key}`}>
        <summary><strong>{line.quantity} × {displayName(language, item)}{line.metal && ` · ${displayName(language, line.metal)}`}</strong><small>
          {line.occupancy?.toLocaleString(language, { maximumFractionDigits: 4 }) ?? '—'} {t('esp.', 'slots')}
        </small></summary>
        <ItemText item={item} metal={line.metal} />
        <p className="quiet">{line.sources.map(({ name, quantity }) => {
          const sourcePack = startingPacks.find((pack) => pack.name === name)
          const label = sourcePack ? startingPackName(sourcePack, state.gender, english) : english ? englishSource(name) : name
          return `${label} (${quantity})`
        }).join(' · ')}</p>
        {line.buyEach !== undefined && <p>{t('Total pago', 'Total paid')} · {money(line.paid, english)}</p>}
        {line.materialValue !== undefined && <p>{item.id === 'ingredients' && line.materialValue === defaultPurchaseMaterialValue(item.id)
          ? t('Valor por punhado', 'Value per handful') : t('Valor do lote', 'Lot value')} · {money(line.materialValue, english)}</p>}
        {bought && line.buyEach !== undefined && <QuantityField label={t('Quantidade comprada', 'Purchased quantity')} min={0} value={bought.quantity}
          onChange={(amount) => {
            const value = Number(amount)
            if (amount === '' || !Number.isSafeInteger(value) || value < 0) return
            change({ purchases: state.purchases.flatMap((purchase) => purchase !== bought ? [purchase] : value ? [{ ...purchase, quantity: value }] : []) })
          }} />}
        {bought && line.buyEach !== undefined && <button className="text-button" type="button" onClick={() => change({ purchases: state.purchases.flatMap((entry) => entry === bought ? entry.quantity > 1 ? [{ ...entry, quantity: entry.quantity - 1 }] : [] : [entry]) })}>{t('Remover uma unidade comprada', 'Remove one purchased unit')}</button>}
        {bought && line.buyEach !== undefined && bought.quantity > 1 && <button className="text-button" type="button" onClick={() => change({ purchases: state.purchases.filter((entry) => entry !== bought) })}>{t('Remover compra inteira', 'Remove entire purchase')}</button>}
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
    {gear.castingEquipment && <CastingEquipment sheet={sheet} change={change} showWarning />}
    <details className="reference"><summary>{t('Regras de inventário e equipamento', 'Inventory and equipment rules')}</summary>
      {(english ? equipmentRulesEn : equipmentRules).map(({ name, description }) => <p key={name}><strong>{name}</strong> · <MechanicalText text={description} /></p>)}
    </details>
    {gear.lines.some(({ item }) => alchemyById.has(item.id)) && <details className="reference">
      <summary>{t('Usar itens alquímicos', 'Using Alchemical Items')}</summary>
      {(english ? englishAlchemyUseRules : alchemyUseRules).map((text) => <p key={text}>{text}</p>)}
    </details>}
    {gear.metalConfirmations.map(({ id, pt, en }) => <p key={id} className="quiet">{t(pt, en)}</p>)}
  </Section>
}

export function CastingEquipment({ sheet, change, showWarning = false }: Pick<SheetProps, 'sheet' | 'change'> & { showWarning?: boolean }) {
  const language = useLanguage()
  const t = useT()
  const { gear } = sheet
  const ritual = sheet.countPerk('athame') > 0
  const showStatus = showWarning || gear.castingEquipment?.ready
  if (!ritual && !showStatus) return null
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
        change({ ritualDagger: dagger && { item: dagger.item, copy: dagger.copy } })
      }} />}
    {showStatus && <div id="held-focus"><CastingEquipmentStatus sheet={sheet} /></div>}
  </div>
}

function useCastingEquipmentWarning({ castingEquipment, hands }: SheetProps['sheet']['gear']) {
  const t = useT()
  if (!castingEquipment || castingEquipment.ready) return undefined
  return hands > 2 ? t('O equipamento em mãos excede o limite de duas mãos.', 'Held equipment exceeds the two-hand limit.')
    : t('Para Conjurar, libere as duas mãos ou segure um Foco válido.', 'To cast, free both hands or hold a valid Trinket.')
}

function CastingEquipmentStatus({ sheet }: Pick<SheetProps, 'sheet'>) {
  const t = useT()
  const language = useLanguage()
  const { castingEquipment } = sheet.gear
  const warning = useCastingEquipmentWarning(sheet.gear)
  if (!castingEquipment) return null
  const { ready, focus, voiceTrinket } = castingEquipment
  return <p role="status" className={ready ? 'quiet' : 'warning'}>
    {warning ?? (focus ? <>{t('Foco de Conjuração em uso', 'Casting Trinket in use')} · {displayName(language, focus.item)}</>
        : voiceTrinket ? t('Sua voz serve como Foco de Conjuração.', 'Your voice serves as a Casting Trinket.')
        : t('As duas mãos estão livres para Conjurar.', 'Both hands are free for casting.'))}
  </p>
}

export function Combat({ state, sheet, play = false, hiddenAttacks, onHiddenAttacksChange, virtuosoValor, tracking, onTrackingChange, onImbue, shape }: Pick<SheetProps, 'state' | 'sheet'> & {
  play?: boolean; hiddenAttacks?: readonly string[]; onHiddenAttacksChange?: (ids: string[]) => void
  virtuosoValor?: boolean
  tracking?: SheetTracking
  onTrackingChange?: (tracking: SheetTracking) => void
  onImbue?: (target: OwnedImbueTarget) => void
  shape?: CreatureProfile
}) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const [manageAttacks, setManageAttacks] = useState(false)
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
  const [breathSave] = (play ? trackedStatistics(sheet, tracking).saves : sheet.saves)
    .filter(({ id }) => id === 'endure' || id === 'will')
    .sort((a, b) => (a.difficulty ?? Number.MAX_SAFE_INTEGER) - (b.difficulty ?? Number.MAX_SAFE_INTEGER))
  const breathCheck = breathSave?.difficulty != null
    ? <>{t(breathSave.name, breathSave.id === 'endure' ? 'Endure' : 'Will')} <strong>{breathSave.difficulty}</strong></>
    : '—'
  const { gear } = sheet
  const effects = play ? sheetConditionEffects(sheet, tracking, shape) : undefined
  const conditions = effects?.active
  const blocker = effects?.focusBlocker
  const imbueBlocked = blocker && `${statusRules[blocker][language].name} · ${t('Não pode iniciar Imbuir.', 'Cannot start Imbue.')}`
  const castingWarning = useCastingEquipmentWarning(gear)
  const { right } = handLoadout(state, gear)
  const rightAttack = right?.kind === 'weapon' ? `${right.line.key}-${right.copy}` : undefined
  const attackOrder = (id: string) => id === rightAttack ? 0 : id === 'unarmed' ? 2 : 1
  const attacks = [...gear.attacks].sort((a, b) => attackOrder(a.id) - attackOrder(b.id))
  const badMedicine = sheet.heroClass?.id === 'gunslinger' ? Math.floor((sheet.level + 2) / 4) : 0
  const attackName = (attack: GearAttack) => {
    if (!english) return titleCase(attack.name)
    if (attack.id === 'unarmed') return 'Unarmed'
    const weapon = gear.equipped.find(({ line, copy }) => attack.id === `${line.key}-${copy}`)
    if (!weapon) return titleCase(attack.name)
    const { line, copy } = weapon
    return `${displayName(language, line.item)}${line.quantity > 1 ? ` (${copy})` : ''}`
  }
  const properties = language === 'en' ? weaponPropertiesEn : weaponProperties
  const imbueChange = onTrackingChange && sheet.features.some(({ id }) => id === 'enspell') ? onTrackingChange : undefined
  const weapons = attacks.filter(({ id }) => id !== 'unarmed').map((attack) => ({ id: attack.id, name: attackName(attack) }))
  const imbuedWeapon = tracking?.details?.['imbued-weapon']
  const imbuedSpell = spellById.get(tracking?.details?.['imbued-spell'] ?? '')
  const focusedImbues = (tracking?.concentration ?? []).flatMap((id) => {
    const target = tracking?.concentrationImbueTargets?.[id]
    const spell = spellById.get(id)
    return target && 'item' in target && spell ? [{ attackId: `${target.item}-${target.copy}`, spell }] : []
  })
  const imbueFallback = imbuedSpell
    ? !weapons.some(({ id }) => id === imbuedWeapon && visible(id))
    : !weapons.some(({ id }) => visible(id))
  const classCastingSkill = sheet.heroClass?.casting?.skill
  const casting = sheet.skillList.find(({ id }) => id === classCastingSkill)
  const castTitle = t('Conjurar', 'Cast')
  const castCheck = ({ id, name, difficulty }: Pick<typeof sheet.skillList[number], 'id' | 'name' | 'difficulty'>) =>
    <div key={id}>{english ? englishSkills[id] : name} <strong>{difficulty ?? '—'}</strong></div>
  const castProfiles = [
    ...(casting ? [{ id: 'class', name: castTitle, checks: [castCheck(casting)] }] : []),
    ...sheet.spells.flatMap(({ entry, casts }) => {
      const alternatives = new Map(casts.filter(({ id }) => id !== classCastingSkill).map((cast) => [cast.id, cast]))
      return alternatives.size ? [{
        id: entry.id, name: `${castTitle} ${displayName(language, entry)}`, checks: [...alternatives.values()].map(castCheck),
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
  const ownLead = play && onHiddenAttacksChange && managedAttacks.length > 0
    ? <span className="play-heading-actions"><span className="play-attack-load">{load}</span>
      <button type="button" className="icon-action" aria-haspopup="dialog" aria-label={manageLabel} title={manageLabel}
        onClick={() => setManageAttacks(true)}>{hiddenCount ? <><EyeOff size={16} aria-hidden="true" /> <small>{hiddenCount}</small></>
          : <Eye size={16} aria-hidden="true" />}</button>
    </span> : load
  const ownAttacks = <>
    {!play && castingWarning && <CastingEquipmentStatus sheet={sheet} />}
    {virtuosoValor && <p className="quiet play-attack-tags">
      {t('Valor · Vantagem nos Testes de ataque e Conjuração do grupo nesta rodada.',
        'Valor · The party has Favor on Attack and Cast Checks this Round.')}
    </p>}
    {(play || sheet.heroClass?.id === 'jester') && sheet.sneakAttackDice && <p className="quiet play-attack-tags">
      {t('Ataque Furtivo', 'Sneak Attack')} · +{sheet.sneakAttackDice}d4{sheet.features.some(({ id }) => id === 'rogue-lethal-weapon') && '!'}
      {' · '}{t(`ignora ${sheet.sneakAttackDice} de Armadura`, `ignores ${sheet.sneakAttackDice} Armor`)}
      {play && ` · ${t('Primeiro acerto do turno com Vantagem usando arma de Acuidade, Afiada ou à distância.',
        'First hit on each Turn with Favor using a Finesse, Keen, or ranged weapon.')}`}
      {play && sheet.features.some(({ id }) => id === 'rogue-lethal-weapon') && ` ${t('Todos os dados de dano desse ataque podem explodir.',
        'All damage dice for that attack can explode.')}`}
    </p>}
    {onTrackingChange && sheet.features.some(({ id }) => id === 'hunters-mark')
      && <PlayHunterMark sheet={sheet} tracking={tracking} onChange={onTrackingChange} />}
    {imbueChange && !play && <PlayImbuedWeapon sheet={sheet} tracking={tracking} onChange={imbueChange} weapons={weapons} />}
    {imbueChange && play && imbueFallback && <details className="play-attack-fallback">
      <summary>{t('Arma Imbuída', 'Enspell')}{imbuedSpell && ` · ${displayName(language, imbuedSpell)}`}</summary>
      <PlayImbuedWeapon sheet={sheet} tracking={tracking} onChange={imbueChange} weapons={weapons} blockedReason={imbueBlocked} />
    </details>}
    {play ? <ul className="play-attacks" aria-label={t('Ataques disponíveis', 'Available attacks')}>
      {attacks.filter(({ id }) => visible(id)).map((attack) => {
        const imbued = imbueChange && imbuedWeapon === attack.id ? imbuedSpell : undefined
        const canImbue = attack.id !== 'unarmed' && (!imbuedSpell || imbued)
        const equippedWeapon = gear.equipped.find(({ line, copy }) => `${line.key}-${copy}` === attack.id)
        const focusedSpells = focusedImbues.filter(({ attackId }) => attackId === attack.id)
        const silver = attack.notes.find(({ id }) => id === 'blessed-weapon' || id === 'silver')
        const title = attack.notes.find(({ id }) => id === 'title-holder')
        const rangedCritical = badMedicine > 0 && attack.skills.some(({ id }) => id === 'ranged')
        const range = attack.rangeFeet === null ? t('Distante, à vista', 'Far, within sight') : formatDistance(attack.rangeFeet, english)
        const name = attackName(attack)
        const critical = `${t('Crítico', 'Critical')} ${attack.critic}+`
        const extendedRange = attack.rangeFeet !== rangeLimits.close
        return <li key={attack.id}>
          <h3>{name}</h3>
          <span className="play-attack-damage"><strong>{attack.damage}</strong></span>
          <div className="play-attack-checks">
            <AttackChecks attack={attack} compact />
          </div>
          {expandAttack(attack.id, name)}
          {(attack.critic !== 20 || extendedRange || imbued || focusedSpells.length > 0 || attack.alternativeDamage) && <div className="play-attack-tags">
            {attack.critic !== 20 && <span>{critical}</span>}
            {extendedRange && <span>{range}</span>}
            {attack.alternativeDamage && <span>{t('Dano alternativo', 'Alternate damage')}: {attack.alternativeDamage}</span>}
            {focusedSpells.map(({ spell }) => <strong key={spell.id} role="status">
              {t('Imbuída', 'Imbued')}: {displayName(language, spell)}
            </strong>)}
            {imbued && <strong role="status">{t('Imbuída (contínua)', 'Imbued (continual)')}: {displayName(language, imbued)}</strong>}
          </div>}
          {rangedCritical && <p className="play-attack-tags quiet">
            {t('Crítico de Pontaria', 'Ranged critical')} · +{badMedicine} {t(badMedicine === 1 ? 'dado' : 'dados', badMedicine === 1 ? 'die' : 'dice')}
            {sheet.level >= 6 && ` · ${t('Dados Explosivos', 'Exploding Dice')}`}</p>}
          {attack.ammunition && <div className="play-ammunition"><p className="quiet">
            {attack.ammunition.length ? attack.ammunition.map(({ name, quantity, unlimitedTracking }) => {
              const item = gear.lines.find((line) => line.item.name === name)?.item
              const label = item ? displayName(language, item) : name
              return unlimitedTracking ? label : `${quantity} × ${label}`
            }).join(' · ') : t('Sem munição na carga.', 'No carried ammunition.')}
          </p></div>}
          <div className="play-attack-details" id={detailsId(attack.id)} hidden={!expanded.includes(attack.id)}>
            <p>{critical} · {range}{attack.grip && <> · {attack.grip === 'Uma mão' ? t('Uma mão', 'One hand') : t('Duas mãos', 'Two hands')}</>}</p>
            <AttackChecks attack={attack} showTraining />
            {attack.properties.map(({ id, active }) => {
              const note = id === 'thrown' ? attack.notes.find(({ id }) => id === 'knife-juggler') : undefined
              return <p key={id}><strong>{properties[id].name}</strong> · {properties[id].description}
                {!active && ` ${t('Inativa sem treino.', 'Inactive without training.')}`}
                {note && ` ${t(note.pt, note.en)}`}</p>
            })}
            {silver && <p><strong>{t('Prateada', 'Silvered')}</strong> · {t(silver.pt, silver.en)}</p>}
            {title && <p>{t(title.pt, title.en)}</p>}
            {onImbue && equippedWeapon && sheet.spells.length > 0 && <div className="play-ability-controls">
              <button type="button" className="play-calculator-button" aria-haspopup="dialog" disabled={!!imbueBlocked}
                onClick={() => onImbue({ item: equippedWeapon.line.key, copy: equippedWeapon.copy })}>{t('Imbuir', 'Imbue')}</button>
              {imbueBlocked && !(imbueChange && canImbue) && <p className="quiet">{imbueBlocked}</p>}
            </div>}
            {imbueChange && canImbue && <PlayImbuedWeapon sheet={sheet} tracking={tracking} onChange={imbueChange}
              weapons={weapons} cardWeapon={attack.id} blockedReason={imbueBlocked} />}
          </div>
        </li>
      })}
      {naturalName && visible('natural-breath') && <li>
        <h3><span className="marked-title play-breath-title"><span>{naturalName}</span>
          {breathMarker && <RuleMarkers markers={[breathMarker]} />}
        </span></h3>
        <span className="play-attack-damage"><strong>2d6!</strong></span>
        <div className="play-attack-checks">{breathCheck}</div>
        {onTrackingChange && expandAttack('natural-breath', naturalName)}
        <p className="play-attack-tags">{breathRange}</p>
        {onTrackingChange && <div className="play-attack-details" id={detailsId('natural-breath')} hidden={!expanded.includes('natural-breath')}>
          <p>{t('Use uma Ação para preparar. Para exalar num turno posterior da mesma Cena, use sua Ação ou abra mão do Movimento.',
            'Use an Action to prepare. To exhale on a later Turn in the same Scene, use your Action or skip your Move.')}</p>
          <p>{t('Use um Teste de Resistência de Fortitude ou de Vontade.', 'Use an Endure or Will Save for the Check.')}</p>
          <PlayDragonBreathButton tracking={tracking} onChange={onTrackingChange} clear />
        </div>}
      </li>}
      {castProfiles.filter(({ id }) => visible(`cast-${id}`)).map(({ id, name, checks }, index) => <li className="play-attack-magic" key={id}>
        <div className="play-cast-title">
          <h3>{name}</h3>
          {index === 0 && castingWarning && <HelperText text={castingWarning} toggle>
            <button type="button" className="play-cast-warning" aria-label={t('Aviso de Conjuração', 'Casting warning')}>*</button>
          </HelperText>}
        </div>
        <div className="play-attack-checks play-magic-checks">{checks}</div>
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
                {' · '}{attack.grip === 'Uma mão' ? t('Uma mão', 'One hand') : t('Duas mãos', 'Two hands')}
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
          {castProfiles.map(({ id, name, checks }) => <tr key={id}>
            <th scope="row">{name}</th>
            <td>—</td><td>{checks}</td>
          </tr>)}
        </tbody>
      </table>
    </div>}
  </>
  return <Section id="combate" title={play ? t('Ataques', 'Attacks') : t('Combate', 'Combat')}
    lead={shape ? displayName(language, shape) : ownLead}>
    {conditions?.has('incapacitated') ? <p className="quiet play-attack-tags">
      {t('Incapacitado: não pode atacar nem agir.', 'Incapacitated: cannot attack or use Actions.')}</p> : <>
      {(conditions?.has('vulnerable') || conditions?.has('confused')) && <p className="quiet play-attack-tags">
        {t('Desvantagem nos Testes de ataque; o alvo tem Vantagem nas Resistências contra seus ataques.', 'Hinder on Attack Checks; targets have Favor on Saves against your attacks.')}</p>}
      {conditions?.has('frightened') && <p className="quiet play-attack-tags">
        {t('Amedrontado: −2 por dado de dano causado.', 'Frightened: −2 per damage die dealt.')}</p>}
    </>}
    {shape ? <>
      <PlayBeastRules shape={shape} sheet={sheet} kind="actions" />
      <details className="play-own-attacks" key={shape.id}>
        <summary>{t('Ataques próprios (se a forma permitir)', 'Own attacks (if the form allows)')}</summary>
        <div className="play-own-attack-controls">{ownLead}</div>
        {ownAttacks}
      </details>
    </> : ownAttacks}
    {onHiddenAttacksChange && <PlayDialog title={manageLabel} open={manageAttacks} onClose={() => setManageAttacks(false)}>
      <ul className="play-attack-visibility">
        {managedAttacks.map(({ id, name }) => <li key={id}>
          <span>{name}</span>
          <Button size="small" aria-label={hidden.has(id) ? t(`Mostrar ${name}`, `Show ${name}`) : t(`Ocultar ${name}`, `Hide ${name}`)}
            onClick={() => onHiddenAttacksChange(hidden.has(id) ? [...hidden].filter((entry) => entry !== id) : [...hidden, id])}>
            {hidden.has(id) ? t('Mostrar', 'Show') : t('Ocultar', 'Hide')}
          </Button>
        </li>)}
      </ul>
    </PlayDialog>}
  </Section>
}

function AttackChecks({ attack, compact = false, showTraining = false }: { attack: Pick<GearAttack, 'skills' | 'properties'>; compact?: boolean; showTraining?: boolean }) {
  const language = useLanguage()
  const t = useT()
  const best = preferredAttackSkill(attack.skills)
  if (!best) return '—'
  const maneuvers = { thrown: t('Arremesso', 'Throw'), grapple: t('Agarrar', 'Grapple'), defense: t('Defesa', 'Defense') }
  const extra = attack.properties.flatMap(({ id, active }) => active && id in maneuvers ? [maneuvers[id as keyof typeof maneuvers]] : [])
  const checkLabel = <>{language === 'en' ? englishSkills[best.id] : best.name} <strong>{best.difficulty ?? '—'}</strong></>
  return <>
    <div>{checkLabel}{showTraining && best.trained && <span className="quiet"> · {t('Treinada', 'Trained')}</span>}</div>
    {!compact && extra.map((name) => <div className="attack-maneuver" key={name}>
      {showTraining ? <><strong>{name}</strong> · </> : <small>{name}</small>}{checkLabel}
    </div>)}
  </>
}
