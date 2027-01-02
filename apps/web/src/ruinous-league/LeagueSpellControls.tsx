import { spellSlingerThreshold } from '@vagabond/domain/class-modifiers'
import { gainLuckLabel, knackLabel } from './critical-label'
import { perceptionFor } from './hero-senses'
import { potionInvisible } from './potion-time'
import { mirageBlock } from './spell-mirage'
import { MirageControls } from './MirageControls'
import type { GmMirage } from '@vagabond/domain/gm-table'
import { soundSpell, voiceSpell } from './spell-speech'
import { RelicPowerLabels } from '../sheet/EnchantPowers'
import { money, coin } from '@vagabond/domain/choices'
import { beastArea, beastAreaLabel, gasAttack, shockAttack } from './beast-area'
import { beastMove, beastMoveText } from './beast-strike'
import { polymorphFormsAt } from '@vagabond/domain/player-creatures'
import { creatureVariants, gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmDruidProfile, gmHeroForm } from '@vagabond/domain/gm-druid'
import { leagueEnemyActions, fixedStrikeDamage } from './enemy-procedures'
import { formAttacks, formLevel, polymorphTarget } from './spell-form'
import { existingSpellFire } from './combat-conditions'
import { hexLimit } from '@vagabond/domain/hex'
import { canHex, hexChoicesForCast } from './hero-hex'
import { focusCost, paragonDiscount } from '@vagabond/domain/spell-calculator'
import { fearSources } from './spell-fear'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { isGlow, shadeRisk } from './spell-radiance'
import { enchantManaRequired } from '@vagabond/domain/relic-equipment'
import { relicPowerById, relicPowerGold, type RelicPowerValue } from '@vagabond/rulebook/relic-powers'
import { forgeSpaces, forgeStock } from './spell-forge'
import { spellById } from '@vagabond/domain/abilities'
import { dispelOptions, dispelPlan } from './spell-dispel'
import { disintegrableWeapon } from './spell-rust'
import { gearSpell, itemSpellOptions, leaguePowers, scrapSilver } from './spell-items'
import { disguisesBySize } from './spell-morph'
import { fitsDelivery } from './spell-shrink'
import { tempoFeet, liftFeet } from './spell-tempo'
import { disperseGas, fieldFootprint, halfCovered, isSpellField, isHazardousGround } from './spell-field'
import { leechActive } from './spell-leech'
import { charmsTarget, charmerInArea, afflictions, sustainedDamage, isAffliction } from './spell-affliction'
import { planHitDice, targetHitDice, usesHitDice } from './spell-hd'
import { StickyWarning } from './LeagueEscape'
import { statusRules } from '@vagabond/rulebook/status'
import { linkedToken } from '@vagabond/domain/gm-table'
import { gmFootprintCells, type GmPoint } from '@vagabond/domain/gm-grid'
import type { EarthCommand } from './spell-earth'
import { launching, launchLimit, launchPoints } from './spell-kinesis'
import { castBeing, summonOptions } from './spell-summon'
import { portalLabel } from './spell-portal'
import { targetTotal } from './displacement'
import { previewPush, combatSpellPath, allTargetsDisplaced, checkTotal, displacedCast } from './hero-spell'
import { PrecisionPreview, LeagueDamageDice, DamageRerolls } from './LeagueDamage'
import { StudyRoll } from './StudyRoll'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import Button from '@mui/material/Button'
import { Sparkles } from 'lucide-react'
import { deriveCharacter } from '@vagabond/domain/character'
import { itemById, rangeLimits } from '@vagabond/domain/gear'
import { feetPerSquare } from '@vagabond/domain/distance'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { DiceResults } from '../sheet/DiceResults'
import { displayName, englishSkills, useLanguage, useT } from '../sheet/language'
import type { GmEnemy, GmMovementMode } from '@vagabond/domain/gm-table'
import type { SpellMode } from '@vagabond/domain/spell-calculator'
import type { LeagueBattle, LeagueBattleCommand } from './combat-round'
import { leagueBattleWards } from './combat-round'
import { leagueCastDamagesIce, leagueSpellCritical, leagueSpellCriticalBonus, leagueSpellHasCriticalEffect, leagueSpellProfile, leagueSpellReach, leagueSpellResolutionProfile,
  isLeagueMissile, rollLeagueSpellCheck, supportsLeagueSpellModes } from './hero-spell'
import { isLeagueEnfleshEffect, isLeagueSupportSpell, leagueRestorationCandidates } from './spell-restoration'
import { leaguePetrifiedHeroes } from './combat-hero'
import { leagueCombatTerrain, leagueHeroInAntimagic } from './enemy-antimagic'
import { protectedFromAffliction, planLeagueFocus, supportsLeagueFocus } from './spell-focus'
import { leagueRecentDeaths } from './life-window'
import { leagueWarded } from './spell-ward'
import { gmTokenSize } from '@vagabond/domain/gm-size'
import { leagueCombatHero } from './combat-hero'
import { isLeaguePushSpell, pushSizeLimit } from './spell-push'
import type { PartyHero } from './party-save'
import { areaDeliveries, isAreaDelivery, leagueSpellArea } from './spell-area'
import type { CastGeometry } from './spell-area'

type Submit = (command: LeagueBattleCommand) => void

export type SpellPreview = { openings?: GmPoint[]; position?: { x: number; y: number }; iceSurface: boolean; waterAndDamage: boolean; markers: number[] }
export type SpellPicker = (token: number, point?: GmPoint) => boolean

// Publish the same legal candidates as the form. Aiming must never move a
// caster, change the acting hero or fall through to a weapon target.
function SpellSelection({ preview, onPreview, picker, pick }: {
  preview: SpellPreview; onPreview: (value: SpellPreview) => void
  initialSpell?: string
  picker: RefObject<SpellPicker | null>; pick: SpellPicker
}) {
  useLayoutEffect(() => {
    picker.current = pick
    onPreview(preview)
    return () => { picker.current = null }
  })
  return null
}

// A single visible enemy beyond Touch can already be targeted for no extra Mana.
// Never override an explicit delivery or suggest a shot through a wall.
function initialGeometry(battle: LeagueBattle, hero: PartyHero, enemy?: number): CastGeometry {
  if (enemy !== undefined) {
    const terrain = leagueCombatTerrain(battle.encounter)
    const actor = linkedToken(terrain, { type: 'hero', id: hero.id })
    const target = linkedToken(terrain, { type: 'creature', id: enemy })
    if (actor && target && leagueSpellReach(terrain, actor, true)(target) === 'distant') return { delivery: 'remote' }
  }
  return { delivery: 'touch' }
}

function fearLabel(battle: LeagueBattle, id: number, t: ReturnType<typeof useT>) {
  const token = fearSources(battle.encounter).find(token => token.id === id)
  if (!token) return '—'
  if (token.heroId != null) return battle.heroes.find(h => h.id === token.heroId)?.choices.name || '#' + token.heroId
  if (token.enemyId != null) return '#' + token.enemyId + ' · ' + battle.encounter.enemies.find(e => e.id === token.enemyId)?.name
  return (token.door ? t('Porta', 'Door') : t('Gelo', 'Ice')) + ' #' + token.id
}

export function LeagueSpellSetup({ picker, quicken, initialSpell, steps, movementMode, battle, hero, targets, selected, selectedIce, reaction, submit, geometry: chosenGeometry, setGeometry, onOpen, onPreview }: {
  steps: readonly { x: number; y: number; cost: number }[]; movementMode: GmMovementMode
  battle: LeagueBattle; hero: PartyHero; targets: GmEnemy[]; selected?: number; selectedIce?: number; reaction: boolean; submit: Submit
  geometry?: CastGeometry; setGeometry: (next: CastGeometry) => void; onOpen: (open: boolean) => void
  onPreview: (value: SpellPreview) => void
  quicken: boolean
  initialSpell?: string
  picker: RefObject<SpellPicker | null>
}) {
  const t = useT()
  const language = useLanguage()
  const panel = useRef<HTMLDetailsElement>(null)
  const [focus, setFocus] = useState(false)
  const [floor, setFloor] = useState(false)
  const [forged, setForged] = useState('shield')
  const [landing, setLanding] = useState<GmPoint>()
  const [power, setPower] = useState(0)
  const [powers, setPowers] = useState<RelicPowerValue[]>([])
  const [items, setItems] = useState<string[]>([])
  const [earth, setEarth] = useState<EarthCommand>({ operation: 'rough' })
  const [minions, setMinions] = useState<string[]>([])
  const [gates, setGates] = useState<{ first?: GmPoint; exit?: GmPoint; aimFirst?: boolean }>({})
  const [side, setSide] = useState(1)
  // A map tap can put the price and the confirmation below the phone panel.
  // Keep the board fixed and scroll only the action pane.
  useLayoutEffect(() => {
    if (!chosenGeometry?.aim && !gates.exit && !landing && !powers.length && !items.length || !panel.current?.open) return
    const pane = panel.current.closest('.league-combat-side')
    const review = panel.current.querySelector('.league-cast-review')
    if (!pane || !review) return
    const bottom = review.getBoundingClientRect().bottom - pane.getBoundingClientRect().bottom + 8
    if (bottom > 0) pane.scrollTop += bottom
  }, [chosenGeometry?.aim, gates.exit, landing, power, powers, focus, items])
  const [illusion, setIllusion] = useState<GmMirage>({ image: 'chest', sound: 'coins' })
  const [masks, setMasks] = useState<Record<number, string>>({})
  const [beast, setBeast] = useState('')
  const [id, setSpell] = useState(initialSpell ?? '')
  const [chosen, setChosen] = useState<number[]>()
  const [chosenIce, setChosenIce] = useState<number[]>([])
  const [source, setSource] = useState(0)
  const [allocations, setAllocations] = useState<Record<number, number>>({})
  const [damageSteps, setDamageSteps] = useState(0)
  const [chosenMagic, setChosenMagic] = useState<string[]>([])
  const [weaponSteps, setWeaponSteps] = useState(0)
  const [slimeSteps, setSlimeSteps] = useState(0)
  const [mode, setMode] = useState<SpellMode>('damage')
  const [tap, setTap] = useState(0)
  const [pushSizeSteps, setPushSize] = useState(0)
  const [pushDistanceSteps, setPushDistance] = useState(0)
  const [pushLength, setPushLength] = useState<number>()
  const [feared, setFeared] = useState<number>()
  const [faster, setFaster] = useState(false)
  const [hostileForm, setHostileForm] = useState(false)
  const [willing, setWilling] = useState(false)
  const [pushAllies, setPushAllies] = useState(false)
  const [temporaryWater, setTemporaryWater] = useState(false)
  const sheet = deriveCharacter(hero.choices)
  const spells = sheet.spells.filter(({ entry, casts }) => combatSpellPath(entry)
    && casts.some(({ difficulty }) => difficulty !== null))
  const spell = spells.find(({ entry }) => entry.id === id)
    ?? spells.find(({ entry }) => entry.id !== 'life' || leagueRecentDeaths(battle, battle.heroes).length) ?? spells[0]
  if (!spell) return null
  const throwing = launching(spell.entry.id, mode)
  const disintegrate = spell.entry.id === 'disintegrate'
  const disarmOnly = disintegrate && mode === 'effect' && hostileForm
  const disarm = disarmOnly || disintegrate && mode === 'both'
  const itemSpell = disarm ? undefined : gearSpell(spell.entry.id, mode)
  const morph = spell.entry.id === 'polymorph'
  const feral = sheet.features.some(f => f.id === 'feral-shift')
  const forms = morph ? polymorphFormsAt(sheet.level, feral, damageSteps)
    .sort((a, b) => a.hd - b.hd || displayName(language, a).localeCompare(displayName(language, b))) : []
  const variants = forms.flatMap(entry => {
    const choices = creatureVariants(gmCreatureById.get(entry.id)!)
    return choices.map(({ size }, variant) => ({ entry, variant, key: variant ? entry.id + ':' + variant : entry.id,
      size: choices.length > 1 ? size : undefined }))
  })
  const chosenForm = variants.find(f => f.key === beast) ?? variants[0]
  const form = chosenForm?.entry
  const shape = form && gmDruidProfile({ profileId: form.id, variant: chosenForm.variant })
  const fire = leagueCastDamagesIce(spell?.entry.id, mode)
  const shade = spell.entry.id === 'shade'
  const rust = spell.entry.id === 'rust'
  const sustained = rust || shade || sustainedDamage(spell.entry.id)
  const freezing = spell?.entry.id === 'freeze'
  const limited = usesHitDice(spell?.entry.id) ? spell.entry.id : undefined
  const hold = limited === 'hold'
  const affliction = isAffliction(spell.entry.id) ? afflictions[spell.entry.id] : undefined
  const dispel = spell.entry.id === 'dispel'
  const speak = spell.entry.id === 'speak'
  const doom = spell.entry.id === 'doom'
  const influence = doom || voiceSpell(spell.entry.id)
  const guidance = spell?.entry.id === 'guide'
  const enflesh = isLeagueEnfleshEffect(spell.entry.id, mode)
  const petrified = enflesh ? leaguePetrifiedHeroes(battle.effects, battle.heroes) : undefined
  const fearedTokens = spell.entry.id === 'fear' ? fearSources(battle.encounter) : []
  const fearOf = (fearedTokens.find(token => token.id === feared) ?? fearedTokens.find(token => token.heroId === hero.id) ?? fearedTokens[0])?.id
  const lift = spell.entry.id === 'levitate'
  const disguise = spell.entry.id === 'morph'
  const shrink = disguise || spell.entry.id === 'shrink'
  const tempo = shrink || lift || spell.entry.id === 'tempo'
  const glow = isGlow(spell.entry.id)
  const alliesAvailable = rust && mode === 'effect' || shade || glow && mode === 'effect' || tempo || spell.entry.id === 'apoplex' && battle.heroes.some(member => member.id !== hero.id && !member.fallen)
  const allyCast = alliesAvailable && willing
  const hostile = morph && hostileForm
  const restorative = allyCast || !disarm && !hostile && isLeagueSupportSpell(spell.entry.id, mode)
  const geometry = chosenGeometry ?? initialGeometry(battle, hero,
    restorative || pushAllies || selectedIce !== undefined ? undefined : selected ?? targets[0]?.id)
  const { delivery } = geometry
  const waterAndDamage = freezing && geometry.water === 'freeze' && mode === 'both'
  const aqua = spell.entry.id === 'aqua'
  const gust = spell.entry.id === 'gust'
  const water = freezing && geometry.water === 'freeze' || aqua && geometry.water !== 'freeze' ? geometry.water : undefined
  const pushing = isLeaguePushSpell(spell.entry.id) && !water
  const area = isAreaDelivery(delivery)
  const canPushAlly = pushing && battle.heroes.some(member => member.id !== hero.id && !member.fallen)
  const willingPush = canPushAlly && pushAllies && (!area || delivery === 'aura')
  const partyMagic = dispel && willing && (!area || delivery === 'aura')
  const selectAlly = restorative || willingPush || partyMagic
  const fade = spell.entry.id === 'fade'
  const ward = spell.entry.id === 'ward'
  const selectMode = supportsLeagueSpellModes(spell.entry.id)
  const shaping = spell.entry.id === 'terraform' && mode !== 'damage'
  const canFocus = (spell.entry.id !== 'hand' || mode !== 'damage') && (spell.entry.id !== 'terraform' || shaping) && supportsLeagueFocus(spell.entry.id) && (shade || !freezing && !sustained || mode !== 'damage')
  const focusPlan = focus && canFocus ? planLeagueFocus(battle.focus, hero, spell.entry.id) : undefined
  const deaths = spell.entry.id === 'life' ? leagueRecentDeaths(battle, battle.heroes) : undefined
  const candidates = selectAlly ? (leagueRestorationCandidates(battle.encounter, hero, geometry, battle.heroes, deaths, petrified) ?? [])
    .filter(({ id }) => rust || glow || tempo || !willingPush && !allyCast || id !== hero.id) : targets
  const selectedAlly = candidates.find(({ id }) => id === chosen?.[0])
  const singleTarget = selectAlly ? selectedAlly ?? (allyCast && chosen?.length ? undefined : candidates[0])
    : candidates.find(({ id }) => id === selected) ?? candidates[0]
  const forge = itemSpell === 'forge' ? forgeStock.find(o => o.item.id === forged) : undefined
  const onFloor = !!forge && floor
  const spaces = onFloor ? forgeSpaces(battle.encounter, hero.id, geometry) : []
  const owner = onFloor ? hero : itemSpell && battle.heroes.find(h => h.id === singleTarget?.id)
  const options = itemSpell && owner && !forge ? itemSpellOptions(battle.encounter, owner, itemSpell) : []
  const selectedItems = options.filter(o => items.includes(owner?.id + '/' + o.id) && o.slots <= damageSteps + 1)
  const animating = itemSpell === 'animate'
  const multipleItems = animating || itemSpell === 'junk'
  const enchanting = itemSpell === 'enchant'
  const relic = enchanting && selectedItems.find(e => e.item.relic)
  const granted = relic && powers.length ? powers : undefined
  const checked = chosen?.filter((id) => candidates.some((target) => target.id === id))
  const aim = area ? leagueSpellArea(battle.encounter, hero.id, geometry, fire) : undefined
  const mirage = spell.entry.id === 'mirage'
  const portal = spell.entry.id === 'portal'
  const hand = spell.entry.id === 'hand'
  const summoning = castBeing(spell.entry.id, mode)
  const summonOnly = summoning && mode !== 'both'
  const creatures = summoning ? summonOptions(battle.encounter, spell.entry.id) : []
  const group = minions.length ? minions : creatures.length ? [creatures[0].key] : []
  const requiredSide = hand ? Math.max(1, ...group.map(key => creatures.findIndex(c => c.key === key))) : 0
  const totalHD = group.reduce((sum, key) => sum + (creatures.find(c => c.key === key)?.hd ?? 0), 0)
  const extraHD = Math.max(0, totalHD - (hand ? 1 : sheet.level))
  const caster = battle.encounter.tokens.find(token => token.heroId === hero.id)
  const first = gates.first ?? (area && delivery !== 'aura' ? undefined : caster && { x: caster.x, y: caster.y })
  const placeFirst = !first || gates.aimFirst
  const groundPick = shaping && mode === 'effect' && !area
  const dig = shaping && earth.operation === 'dig'
  const earthAim = groundPick || dig
  const projectileChoices = throwing ? targets.filter(e => !area || aim?.tokens.some(t => t.enemyId === e.id)) : []
  const projectile = projectileChoices.find(e => e.id === (chosen?.[0] ?? selected)) ?? projectileChoices[0]
  const limit = projectile && launchLimit(battle.encounter, projectile.id, sheet.level)
  const destinations = limit ? launchPoints(battle.encounter, limit.subject) : []
  const aimingLaunch = throwing && (!area || delivery === 'aura' || !!aim)
  const placing = onFloor && (!area || delivery === 'aura' || !!aim)
  const openings = mirage ? geometry.aim ? [geometry.aim] : [] : placing || aimingLaunch ? landing ? [landing] : [] : earthAim ? [...aim?.cells ?? (geometry.aim ? [geometry.aim] : []), ...earth.to ? [earth.to] : []] : portal ? [first, gates.exit].flatMap(point => point
    ? gmFootprintCells({ ...point, width: side, height: side }).filter(p => p.x < battle.encounter.columns && p.y < battle.encounter.rows) : []) : undefined
  const missile = isLeagueMissile(spell.entry.id, mode)
  const selectiveArea = delivery === 'aura' || area && (missile || limited)
  const eligible = !selectAlly && selectiveArea ? candidates.filter(({ id }) => aim?.tokens.some(({ enemyId }) => enemyId === id)) : candidates
  const ice = fire ? (delivery === 'aura' ? aim?.tokens ?? [] : leagueCombatTerrain(battle.encounter).tokens)
    .filter(({ spellIce, publication }) => spellIce && publication?.visible !== false) : []
  const touchIce = delivery === 'touch' && ice.find(({ id }) => id === selectedIce)
  const iceTargets = touchIce ? [touchIce.id] : delivery === 'aura' || delivery === 'remote'
    ? chosenIce.filter((id) => ice.some((token) => token.id === id)) : []
  const underFoot = groundPick && geometry.aim ? battle.encounter.tokens.find(t => t.enemyId && t.publication?.visible !== false
    && gmFootprintCells(t).some(p => p.x === geometry.aim!.x && p.y === geometry.aim!.y)) : undefined
  const targetIds = throwing ? projectile ? [projectile.id] : [] : owner ? !area || delivery === 'aura' ? [owner.id] : [] : groundPick ? underFoot?.enemyId ? [underFoot.enemyId] : [] : mirage || summonOnly || portal || water && !waterAndDamage || touchIce ? [] : selectiveArea ? (checked ?? []).filter((id) => eligible.some((target) => target.id === id))
    : area ? [] : delivery === 'remote' && checked ? checked : singleTarget ? [singleTarget.id] : []
  const maskSizes = disguise ? [...new Set((area && delivery !== 'aura' ? aim?.tokens ?? [] : battle.encounter.tokens)
    .filter(token => token.publication?.visible !== false && (token.enemyId || token.heroId) && (area && delivery !== 'aura' ||
      targetIds.includes((allyCast ? token.heroId : token.enemyId) ?? -1)))
    .map(token => gmTokenSize(token, battle.encounter.enemies, battle.heroes.map(member => leagueCombatHero(member)))))] : []
  const guise = maskSizes.map(size => disguisesBySize[size].find(p => p.id === masks[size])?.id ?? disguisesBySize[size][0]?.id)
  const bolts = missile ? targetIds.map(id => targetIds.length === 1 ? damageSteps + 1 : Math.min(allocations[id] ?? 1, damageSteps + 1)) : undefined
  const marked = battle.encounter.hexes?.find(row => row.heroId === hero.id)
  const hexSpells = marked?.spells ?? battle.awayHexes?.find(row => row.hero === hero.id)?.spells.map(e => e.spell)
  const hexFull = hexSpells && hexSpells.length >= hexLimit(sheet.level) && !hexSpells.includes(spell.entry.id)
  const budget = limited ? planHitDice(limited, battle.encounter, targetIds, sheet.level + damageSteps, sheet.level >= 2 ? hero.id : undefined) : undefined
  const hd = t('DV', 'HD')
  const slime = spell.entry.id === 'adhere' && mode !== 'damage'
  const slimeLevel = sheet.level + slimeSteps
  const ignoresSlime = slime ? (aim && area ? aim.tokens.flatMap(t => t.enemyId && t.publication?.visible !== false ? [t.enemyId] : []) : targetIds)
    .filter(id => (gmReferenceProfileById.get(battle.encounter.enemies.find(e => e.id === id)?.profileId ?? '')?.hd ?? 0) > slimeLevel) : []
  function hitDiceLabel(id: number) {
    const value = targetHitDice(limited!, targets.find(enemy => enemy.id === id))
    if (typeof value === 'number') return value + ' ' + hd
    if (value === 'asleep') return t('Já inconsciente', 'Already unconscious')
    if (value === 'undead') return t('Morto-vivo', 'Undead')
    if (value === 'immune') return hold ? t('Imune a Paralisia', 'Immune to Paralysis') : t('Imune a Sono', 'Immune to Sleep')
    return value === 'full' ? t('Limite de efeitos atingido', 'Effect limit reached') : t('Sem DV conhecidos', 'No known HD')
  }
  const quickOnly = quicken && !reaction && battle.encounter.acted?.heroIds.includes(hero.id)
  const draft = { ...geometry, ...(quickOnly && { quickening: true as const }), ...(mirage && { mirage: illusion }), ...(disguise && { guise }), ...(partyMagic && { partyMagic: true as const }), ...(dispel && { effectSteps: damageSteps }), ...(summoning && { summons: group, effectSteps: extraHD }), ...(throwing && { destination: landing, effectSteps: power }), ...(owner && { gear: { owner: owner.id, powers: granted, items: forge ? [forged] : selectedItems.map(o => o.id), ...(onFloor && { floor: landing }) } }), ...(shaping && { earth }), ...(underFoot && { aim: undefined }), ...(portal && first && gates.exit && { portal: { first, exit: gates.exit, side } }), ...(fearOf && { fearOf }), ...(bolts && { bolts }), water, spell: spell.entry.id, targets: targetIds, source, damageSteps: mirage || summonOnly || shade || morph || tempo || restorative || aqua || gust || guidance || dispel || influence || affliction || limited || selectMode && mode === 'effect' ? 0 : damageSteps,
    ...(allyCast && { willing: true as const }),
    ...(form && { beast: form.id, variant: chosenForm.variant }), ...((hostile || disarmOnly) && { hostile: true as const }), ...(disarm && { effectSteps: weaponSteps }), ...(slime && { effectSteps: slimeSteps }), ...((itemSpell || morph || tempo && !shrink || limited) && { effectSteps: forge ? forge.steps : enchanting ? enchantManaRequired(granted ?? []) : damageSteps }), ...(!lift && !shrink && tempo && faster && { faster: true as const }),
    ...(iceTargets.length > 0 && { iceTargets }),
    ...(spell.entry.id === 'life' && { healingSteps: damageSteps }), ...(focus && canFocus && { focus: true as const }),
    ...(selectMode && { mode }), ...(pushing && { ...(aqua && { pushSizeSteps }), pushDistanceSteps, pushLength, ...(willingPush && { pushAllies: true as const }) }),
    ...(water === 'fill' && temporaryWater && { temporaryWater: true as const }), tap }
  const wards = leagueBattleWards(battle)
  const wardedAllies = battle.heroes.filter(({ id }) => leagueWarded(wards, id, battle.encounter)).map(({ id }) => id)
  const protectedAlly = !rust && !glow && !tempo && allyCast && targetIds.some(target => protectedFromAffliction(battle, target, 'berserk'))
  const plan = protectedAlly || onFloor && !landing ? undefined : leagueSpellProfile(battle.encounter, hero, draft, reaction ? true : undefined, battle.heroes, deaths, wardedAllies, petrified, perceptionFor(battle, hero.id))
  const splash = area && delivery !== 'aura'
  const magic = dispel && plan?.kind === 'damage' ? dispelOptions(battle, hero.id, draft, plan.targets) : []
  const picked = new Map<string, string>()
  for (const effect of magic) {
    const key = effect.host ? effect.host.kind + effect.host.id : 'zone'
    if (!picked.has(key) || chosenMagic.includes(effect.key)) picked.set(key, effect.key)
  }
  const preferZone = chosenMagic.some(key => magic.some(o => o.key === key && o.zone))
  const request = dispel && !splash ? { ...draft, magic: targetIds.length === 1 && preferZone
    ? [picked.get('zone')!] : Array.from(picked.values()).slice(0, targetIds.length) } : draft
  const validMagic = dispel && plan?.kind === 'damage' ? dispelPlan(battle, hero.id, request, plan.targets, sheet.level + damageSteps) : []
  const magicName = (id: string) => id === 'petrification' ? t('Petrificação', 'Petrification') : displayName(language, spellById.get(id)!)
  const hitsCharmer = plan?.kind === 'damage' && charmerInArea(battle, hero.id, plan.targets)
  const profile = hitsCharmer || dispel && !validMagic.length ? undefined : plan
  const fast = quicken && profile && !quickOnly ? leagueSpellProfile(battle.encounter, hero,
    { ...request, quickening: true }, undefined, battle.heroes, deaths, wardedAllies, petrified, perceptionFor(battle, hero.id)) : undefined
  const metals = profile && 'rust' in profile && profile.rust
  const atRisk = shade && profile && profile.kind !== 'water' ? shadeRisk(battle, profile.targets) : []
  const clearsGas = gust && profile && battle.encounter.spellZones?.some(zone => zone.kind === 'gas')
    && disperseGas(battle.encounter, fieldFootprint(battle.encounter, hero.id, request)) !== battle.encounter
  const preview = profile && previewPush(battle.encounter, hero, battle.heroes, profile)
  const sizes = language === 'en' ? ['Small', 'Medium', 'Large', 'Huge', 'Giant', 'Colossal'] : ['Pequeno', 'Médio', 'Grande', 'Enorme', 'Gigante', 'Colossal']
  const invalidAim = area && delivery !== 'aura' && !aim
  const areaTargets = area && profile?.kind === 'damage' ? profile.targets.flatMap(({ id, kind }) => {
    if (kind === 'hero') return battle.heroes.find((member) => member.id === id)?.choices.name || `#${id}`
    return kind === 'enemy' && targets.some((enemy) => enemy.id === id) ? [`#${id}`] : []
  }) : []
  const maxSteps = Math.min(18, Math.max(0, sheet.castMax ?? 0))
  const increments = (label: string, key: 'areaSteps' | 'lineWidthSteps' | 'lineHeightSteps') => <label className="field">{label}
    <select value={geometry[key] ?? 0} onChange={(event) => setGeometry({ ...geometry, [key]: Number(event.target.value) })}>
      {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>{step}</option>)}
    </select>
  </label>
  const multi = selectiveArea || delivery === 'remote' && (candidates.length > 1 || ice.length > 0)
  const markers = battle.encounter.tokens.flatMap(token => {
    const actor = selectAlly ? token.heroId : token.enemyId
    return actor !== undefined && targetIds.includes(actor) || iceTargets.includes(token.id) ? [token.id] : []
  })
  const toggle = (ids: number[], id: number) => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]
  const direct = !mirage && !summonOnly && spell.entry.id !== 'kinesis' && spell.entry.id !== 'terraform' && !portal && !area && !multi && !selectAlly && !water && !bolts
  const quickTouch = (partyMagic || morph && !hostile || allyCast || spell.entry.id === 'blink' || spell.entry.id === 'bless') && delivery === 'touch'
  const touchTarget = <label className="field">{t('Alvo', 'Target')}
      <select value={singleTarget?.id ?? ''} onChange={(event) => setChosen([Number(event.target.value)])}>
        {!singleTarget && <option value="">—</option>}
        {candidates.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  const focusControl = <label className="check-field"><input type="checkbox" checked={focus} onChange={(event) => setFocus(event.target.checked)} />
      {t('Manter Concentração', 'Maintain Focus')}</label>
  function revealReview(select: HTMLElement) {
    if (!direct && !quickTouch) return
    const details = select.closest('details')
    requestAnimationFrame(() => {
      const area = details?.querySelector('.league-cast-review')
      const pane = details?.closest('.league-combat-side')
      if (!area || !pane) return
      const offset = area.getBoundingClientRect().bottom - pane.getBoundingClientRect().bottom + 8
      if (offset > 0) {
        const first = details?.querySelector('.league-combat-fields')
        const align = first ? first.getBoundingClientRect().top - pane.getBoundingClientRect().top - 4 : 0
        pane.scrollTop += Math.max(offset, align)
      }
    })
  }
  const upkeep = (tempo || hostile) && profile && profile.kind !== 'water' ? focusCost(spell.entry.id, profile.targets.length, hostile || !allyCast,
    delivery === 'aura' ? paragonDiscount(sheet.heroClass?.id, sheet.level) : 0) : 0
  const animated = profile?.kind === 'restoration' && profile.gear
    ? profile.gear.encounter.enemies.filter(e => e.conjured?.caster === hero.id && e.conjured.spell === 'animate') : []
  const previousGear = owner && (owner.id === hero.id ? sheet : deriveCharacter(owner.choices)).gear
  const nextGear = profile?.kind === 'restoration' && profile.gear && deriveCharacter(profile.gear.owner.choices).gear
  const itemName = (o: typeof options[number]) => displayName(language, o.item)
    + (o.metal ? ' · ' + displayName(language, o.metal) : '') + (o.pieces ? t(' · fragmentos', ' · fragments') : ' #' + o.copy)
  const mana = profile && profile.cost.mana + (profile.kind === 'restoration' ? profile.focusMana : 0)
  function castBlock() {
    if (dispel && plan && !validMagic.length) return !magic.length
      ? t('Sem magia ativa aqui. Tente outro alvo ou mire uma área mágica.', 'No active magic here. Try another target or aim at a magical area.')
      : magic.some(o => o.hd > sheet.level + damageSteps) ? t('Aumente o nível efetivo para alcançar os DV de origem.', 'Raise effective level to match the source HD.')
        : t('Selecione um efeito por alvo.', 'Select one effect per target.')
    if (speak && battle.encounter.enemies.some(e => targetIds.includes(e.id) && e.grantedSpeech))
      return t('Esta criatura já recebeu a fala por magia uma vez.', 'Magic has already granted this creature speech once.')
    if (voiceSpell(spell.entry.id) && battle.encounter.enemies.some(e => targetIds.includes(e.id) && e.profileId === 'dungeonheart'))
      return t('O Coração não negocia.', 'The Dungeonheart cannot negotiate.')
    if (summoning && !profile) {
      if (!creatures.length) return t('Nenhum corpo disponível. Artificiais e mortos-vivos não servem.', 'No eligible body. Excludes Artificial and Undead.')
      if (battle.encounter.enemies.some(e => e.conjured?.caster === hero.id && e.conjured.spell === spell.entry.id))
        return t('Você já controla este grupo.', 'You already control this group.')
      if (hand && area) return t('Cada mão precisa de espaço livre na área. Maior mão ', 'Each hand needs space in the area. Largest hand ') +
        requiredSide + ' × ' + requiredSide + (delivery === 'cube' && requiredSide > 1 ? t(' · mínimo de ', ' · at least ') + requiredSide ** 2 + t(' casas', ' squares') : '')
      return t('Confira a mira, o alcance e o espaço livre.', 'Check aim, reach and available space.')
    }
    if (disarm && !profile && !invalidAim) {
      const ids = area && delivery !== 'aura' ? aim?.tokens.filter(t => t.publication?.visible !== false).map(t => t.enemyId) : targetIds
      const weapons = battle.encounter.enemies.filter(e => ids?.includes(e.id)).map(disintegrableWeapon)
      const large = weapons.find(w => w && w.slots > 1 + weaponSteps)
      if (large) return displayName(language, itemById.get(large.item)!) + t(' · aumente o limite para ', ' · increase limit to ') + large.slots + t(' espaços', ' slots')
      if (!weapons.some(Boolean)) return t('Escolha um inimigo com uma arma não metálica comum.', 'Choose an enemy with a nonmetal, non-Relic weapon.')
    }
    if (rust && mode !== 'damage' && !profile) return t('Escolha metal comum ao alcance. Relíquias não enferrujam.',
      'Choose ordinary metal within reach. Relics cannot rust.')
    if (throwing && !profile) {
      if (!limit) return t('Escolha uma criatura na área.', 'Choose a creature in the area.')
      if (limit.secured) return t('Alvo preso. Solte-o antes de arremessar.', 'Target secured. Free it before launching.')
      if (limit.required > power) return t('Amplie para ', 'Increase power to ') + '+' + limit.required + ' Mana.'
      if (!landing) return t('Marque o destino no mapa.', 'Pick a destination on the map.')
      return t('Confira o alcance e o destino.', 'Check reach and destination.')
    }
    if (onFloor && !landing) return t('Escolha um espaço livre no mapa.', 'Choose an open space on the map.')
    if (itemSpell && !profile) {
      if (!owner) return t('Selecione um aliado ao alcance.', 'Select a party member within reach.')
      if (forge) {
        if (onFloor) return !landing ? t('Escolha um espaço livre no mapa.', 'Choose an open space on the map.')
          : t('Espaço ocupado ou fora de alcance.', 'Space occupied or out of reach.')
        if (forge.item.armor || forge.item.clothing) return t('Confira a roupa ou armadura em uso. Você pode criar o item no chão.', 'Check worn clothing or armor. You can create the item on the floor.')
        return t('Sem mão livre ou item incompatível. Escolha um espaço no chão.', 'No free hand or incompatible item. Choose a floor space.')
      }
      if (enchanting) {
        if (owner.choices.tracking?.localSpellEffects?.enchant) return t('O portador já tem um encantamento ativo.', 'The carrier already has an active enchantment.')
        if (relic) return t('Escolha os poderes temporários da Relíquia.', 'Choose temporary Relic Powers.')
        return t('Escolha um item para torná-lo Relíquia.', 'Choose an item to make it a Relic.')
      }
      if (animating && battle.encounter.enemies.some(e => e.conjured?.caster === hero.id && e.conjured.spell === 'animate'))
        return t('Já há objetos animados sob seu comando.', 'You already control animated objects.')
      if (!options.length) return itemSpell === 'mend'
        ? t('Sem equipamento danificado. Fique sobre os fragmentos para remontar um item.', 'No worn gear to repair. Stand on the fragments to reassemble an item.')
        : t('Sem item elegível. Relíquias são protegidas.', 'No eligible item. Relics are protected.')
      if (!selectedItems.length) return t('Selecione o item. Amplie para afetar itens maiores.', 'Select an item. Upcast to affect larger items.')
      return t('Confira a capacidade e os equipamentos em uso.', 'Check capacity and equipped gear.')
    }
    if (shaping && !profile) {
      if (groundPick && !geometry.aim) return t('Marque o chão no mapa.', 'Choose ground on the map.')
      if (dig) return !earth.to ? t('Marque o destino livre no mapa.', 'Mark an open destination on the map.')
        : t('Escolha terra solta e um destino livre próximo.', 'Choose loose ground and an open destination within Near.')
      return earth.operation === 'clear' ? t('Selecione terreno difícil natural a alcance imediato.', 'Select natural Difficult Terrain within Close.')
        : t('Selecione piso livre a alcance imediato.', 'Select open ground within Close.')
    }
    if (disguise && guise.some(id => !id)) return t('Sem aparência disponível para esse tamanho.', 'No appearance available for that size.')
    if (shrink && !profile && aim && aim.tokens.some(t => t.publication?.visible !== false
      && (!selectiveArea || targetIds.includes((allyCast ? t.heroId : t.enemyId) ?? -1)) && !fitsDelivery(t, aim.cells)))
      return t('Cubra todo o alvo. Amplie a área ou escolha Toque ou Remoto.', 'Cover the whole target. Enlarge the area or choose Touch or Remote.')
    if (mirage && !profile) {
      switch (mirageBlock(battle.encounter, hero.id, draft)) {
        case 'aim': return t('Toque no mapa para colocar a ilusão.', 'Tap the map to place the illusion.')
        case 'range': return t('Fora do alcance de Toque. Tente a entrega Remota.', 'Out of Touch range. Try Remote delivery.')
        case 'blocked': return t('Linha de visão bloqueada. Mire uma casa visível.', 'Line of sight blocked. Aim at a visible cell.')
        case 'area': return t('Mire dentro da área da magia.', 'Aim within the spell area.')
        case 'full': return t('Limite de áreas atingido.', 'Area limit reached.')
        case 'antimagic': return t('Escolha uma casa fora de antimagia.', 'Choose a cell outside antimagic.')
      }
    }
    if (portal && !profile) {
      if (!first || !gates.exit) return t('Escolha as duas aberturas no mapa.', 'Choose both openings on the map.')
      if (first.x === gates.exit.x && first.y === gates.exit.y) return t('Separe as aberturas.', 'Separate the openings.')
      if (delivery === 'touch' && caster && Math.max(Math.abs(first.x - caster.x), Math.abs(first.y - caster.y)) > 1)
        return t('Aproxime a entrada A ou use Remota.', 'Move A closer or use Remote.')
      return t('Use superfícies livres e separadas. A precisa estar à vista e dentro da entrega.', 'Use separate open surfaces. A must be visible and in delivery range.')
    }
    if (hostile && !profile && targetIds.length) {
      for (const id of targetIds) {
        const enemy = battle.encounter.enemies.find(e => e.id === id)
        if (enemy?.morphed) return t('O alvo já está transformado.', 'The target is already transformed.')
        const body = polymorphTarget(enemy?.profileId)
        if (!body) return t('O alvo não pode ser transformado.', 'This target cannot transform.')
        if (body.hd > formLevel(sheet, damageSteps))
          return '#' + id + ' · ' + body.hd + ' ' + hd + t(' · Aumente o limite de DV.', ' · Raise the HD limit.')
      }
      return t('Verifique alcance, antimagia e espaço para a fera.', 'Check range, antimagic and room for the Beast.')
    }
    if (morph && !profile && targetIds.length) {
      if ([hero.id, ...targetIds].some(id => leagueHeroInAntimagic(battle.encounter, id)))
        return t('Saia da área de antimagia ou troque de alvo.', 'Leave the antimagic area or change targets.')
      if (targetIds.some(id => gmHeroForm(battle.encounter, id)))
        return t('O alvo já está transformado.', 'The target is already transformed.')
      if (battle.heroes.some(h => targetIds.includes(h.id) && deriveCharacter(h.choices).level > formLevel(sheet, damageSteps)))
        return t('Aumente o limite de DV para o nível do alvo.', 'Raise the HD limit to the target’s level.')
      return t('Verifique o espaço para a fera e o alcance.', 'Check room for the Beast and casting range.')
    }
    if (hitsCharmer) return t('A área inclui quem enfeitiçou você. Mude a mira.', 'The area includes your charmer. Aim elsewhere.')
    if (protectedAlly) return t('Hino protege o alvo contra Fúria.', 'Hymn protects this target from Berserk.')
    if (allyCast && !targetIds.length && chosen?.length) return t('Aliado fora de alcance ou sem linha de visão.', 'Ally out of range or out of sight.')
    if (profile) {
      const { cost, resources, handsReady, prohibitingConditions } = profile
      if (prohibitingConditions.length) return prohibitingConditions.map(id => statusRules[id][language].name).join(', ')
      if (!handsReady) return t('Equipe um foco ou libere as duas mãos.', 'Equip a focus or free both hands.')
      if (cost.exceedsLimit) return t(`Limite por Conjuração · ${cost.limit}. Reduza o custo total de ${cost.total}.`,
        `Cast limit · ${cost.limit}. Reduce the total cost of ${cost.total}.`)
      if (cost.missingHp) return t(`PV insuficientes · disponíveis ${resources.hp}`, `Not enough HP · available ${resources.hp}`)
      if (mana !== undefined && mana > (resources.mana ?? 0))
        return t(`Mana insuficiente · disponível ${resources.mana ?? 0}`, `Not enough Mana · available ${resources.mana ?? 0}`)
    }
    if (multi && !targetIds.length && !iceTargets.length && (!water || waterAndDamage)) return !eligible.length && !ice.length
      ? t('Nenhum alvo válido na área.', 'No valid targets in the area.') : t('Selecione pelo menos um alvo.', 'Select at least one target.')
    if (!area && !selectAlly && !water) {
      const terrain = leagueCombatTerrain(battle.encounter)
      const actor = linkedToken(terrain, { type: 'hero', id: hero.id })
      if (actor) {
        const reach = leagueSpellReach(terrain, actor, delivery === 'touch', !!iceTargets.length)
        for (const token of terrain.tokens) {
          if (!(token.enemyId !== undefined && targetIds.includes(token.enemyId)) && !iceTargets.includes(token.id)) continue
          const reason = reach(token)
          if (reason === 'blocked') return (token.enemyId !== undefined ? '#' + token.enemyId + ' · ' : '') +
            t('Linha de visão bloqueada. Mova o conjurador ou troque de alvo.', 'Line of sight blocked. Move the caster or change targets.')
          if (reason === 'distant') return t('Tente a entrega Remota ou aproxime-se do alvo.', 'Try Remote delivery or move closer to the target.')
        }
      }
    }
    if (budget?.blocked) return '#' + budget.blocked.id + ' · ' + hitDiceLabel(budget.blocked.id)
    if (budget && budget.total > budget.critical) return hold
      ? t('DV demais. Amplie Imobilizar ou escolha outro alvo.', 'Too many HD. Upcast Hold or change targets.')
      : t('DV demais. Amplie Sono ou escolha outro alvo.', 'Too many HD. Upcast Sleep or change targets.')
    if (pushing) {
      const oversized = battle.encounter.tokens.find(token => markers.includes(token.id)
        && gmTokenSize(token, battle.encounter.enemies, battle.heroes.map(member => leagueCombatHero(member))) > pushSizeLimit(request))
      if (oversized) return gust ? t('Alvo grande demais. Amplie a Brisa.', 'Target too large. Upcast Gust.')
        : t('Aumente o tamanho máximo do empurrão.', 'Increase the maximum push size.')
      if (gust && aim && !profile) return t('Aponte para uma criatura ou uma nuvem de gás.', 'Aim at a creature or a gas cloud.')
    }
    if (tap) return t('Reduza a Drenagem Vital. Ela não pode exceder o custo.', 'Reduce Tap. It cannot exceed the cost.')
    return t('Confira o alcance, as mãos e os recursos necessários.', 'Check range, hands and available resources.')
  }
  // Never move on an aiming click. Offer the least expensive legal step
  // separately so casting choices survive a blocked line of sight.
  function castingPosition() {
    if (profile || reaction || !steps.length || area || water || selectAlly || !markers.length) return
    const terrain = leagueCombatTerrain(battle.encounter)
    const actor = linkedToken(terrain, { type: 'hero', id: hero.id })
    if (!actor) return
    const recipients = terrain.tokens.filter(token => markers.includes(token.id))
    const clear = (origin: typeof actor) => {
      const reach = leagueSpellReach(terrain, origin, delivery === 'touch', !!iceTargets.length)
      return recipients.every(token => reach(token) === 'reachable')
    }
    if (clear(actor)) return
    return [...steps].sort((a, b) => a.cost - b.cost).find(({ x, y }) => clear({ ...actor, x, y })) ?? null
  }
  const moveToCast = castingPosition()
  const position = moveToCast ?? undefined
  const body = profile?.kind === 'restoration' && profile.forms
  const strikes = body && profile.targets.flatMap(target => {
    const member = battle.heroes.find(h => h.id === target.id)
    if (!member) return []
    const memberSheet = deriveCharacter(member.choices)
    const attacks = formAttacks(body, member, memberSheet, language === 'en')
    const area = beastArea(body, member, memberSheet)
    const groups = new Map<string, string[]>()
    for (const attack of attacks) {
      const skill = attack.skills[0]
      const check = (language === 'en' ? englishSkills[skill.id] : skill.name) + ' ' + skill.difficulty
      const rider = !attack.steps && beastMoveText(attack.move, t)
      const label = attack.name + (!attack.steps && attack.mechanics.damage.base ? ' ' + attack.damage : '')
        + (rider ? ' · ' + rider : '')
      groups.set(check, [...groups.get(check) ?? [], label])
    }
    if (area) {
      const skill = memberSheet.skillList.find(s => s.id === area.source.id)!
      const check = (language === 'en' ? englishSkills[skill.id] : skill.name) + ' ' + skill.difficulty
      const range = (area.delivery === 'aura' ? 'Aura ' : 'Cone ') + gmFormatMovement(area.sizeFeet, language === 'en')
      const effect = area.id === gasAttack ? t(' · Falha → ½ dano', ' · Miss → ½ damage')
        : area.id === shockAttack ? t(' · Sucesso por 5+ → Paralisado Cd4', ' · Pass by 5+ → Paralyzed Cd4') : ''
      groups.set(check, [beastAreaLabel(area, language === 'en') + ' · ' + range + effect, ...groups.get(check) ?? []])
    }
    return [...groups].map(([check, names]) => names.join(' / ') + ' · ' + check)
  })
  const transformed = hostile && shape && battle.encounter.enemies.find(enemy => targetIds.includes(enemy.id))
  const enemyStrikes = transformed && leagueEnemyActions({ ...transformed, profileId: shape.profile.id, variant: chosenForm.variant, attacks: '' })
    .filter(action => action.id !== 'manual').map(action => {
      const damage = fixedStrikeDamage(action) ?? action.procedure?.match(/^\s*\d+\s*\(([\dd]+)\)/)?.[1]
      const rider = beastMoveText(beastMove(shape.profile.id, action), t)
      return action.names[language === 'en' ? 1 : 0] + (damage != null ? ' ' + damage : '') + (rider ? ' · ' + rider : '')
    })
  const launch = profile?.kind === 'damage' && profile.launch
  const review = <div className="league-cast-review">
    {potionInvisible(hero) && <small>{t('Conjurar encerra a poção de invisibilidade, mesmo se falhar.', 'Casting ends the invisibility potion, even on failure.')}</small>}
    {magic.length === 1 && <strong>{magic[0].host?.kind === 'hero'
      ? battle.heroes.find(h => h.id === magic[0].host?.id)?.choices.name : magic[0].host ? '#' + magic[0].host.id : t('Área', 'Area')}
      {' · '}{magicName(magic[0].spell)}{magic[0].caster && t(' · encerra Concentração', ' · ends Focus')}
      {magic[0].hd > 0 && ' · ' + magic[0].hd + ' ' + hd}{magic[0].hd > sheet.level + damageSteps && t(' · resiste', ' · resists')}</strong>}
    {magic.length > 1 && <fieldset className="league-foragers">
      <legend>{splash ? t('Dissipar na área', 'Dispel in area') : t('Magia a dissipar', 'Magic to dispel')}</legend>
      {magic.map(o => {
        const name = o.host?.kind === 'hero' ? battle.heroes.find(h => h.id === o.host?.id)?.choices.name : o.host ? '#' + o.host.id : t('Área', 'Area')
        const tooStrong = o.hd > sheet.level + damageSteps
        return <label key={o.key} className="check-field">
          {!splash && <input type="radio" checked={'magic' in request && !!request.magic?.includes(o.key)} onChange={() => {
            const replaced = magic.filter(e => targetIds.length === 1 || e.host === o.host).map(e => e.key)
            setChosenMagic([...chosenMagic.filter(k => !replaced.includes(k)), o.key])
          }} />}
          {name} · {magicName(o.spell)}{o.caster && t(' · encerra Concentração', ' · ends Focus')}
          {o.hd > 0 && ' · ' + o.hd + ' ' + hd}{tooStrong && t(' · resiste', ' · resists')}
        </label>
      })}
    </fieldset>}
    {disarm && profile?.kind === 'damage' && profile.weapons?.map(w => <strong key={w.enemy}>
      #{w.enemy} · {displayName(language, itemById.get(w.item)!)} → {t('cinzas se acertar', 'ash on success')}</strong>)}
    {metals && <>
      <strong>{t('Corrosão · Concentração', 'Rust · Focus')} · {t('quebra com 1 no d6', 'breaks on a d6 roll of 1')}</strong>
      {metals.weapons.map(o => <small key={o.enemy}>#{o.enemy} · {displayName(language, itemById.get(o.item)!)}</small>)}
      {!!metals.weapons.length && <small>{t('Depois · 1 Mana e teste por rodada', 'Then 1 Mana and a Check per Round')}</small>}
      {metals.loose.map(o => <small key={o.object}>{t('No chão', 'On floor')} · {displayName(language, itemById.get(o.item)!)}</small>)}
      {metals.selection.targets.map(id => <strong className="warning" key={id}>{battle.heroes.find(h => h.id === id)?.choices.name}
        {' · '}{t('risco de perder ', 'may lose ')}{[...new Set(metals.exposed.filter(e => e.hero === id).map(e => e.item))]
          .map(item => displayName(language, itemById.get(item)!)).join(', ')}</strong>)}
    </>}
    {launch && <strong>#{launch.subject.enemyId} → {portalLabel(launch.landing)}
      {launch.hit ? t(' · Impacto com ', ' · Collision with ') + (launch.hit.enemyId ? '#' + launch.hit.enemyId
        : launch.hit.heroId ? battle.heroes.find(h => h.id === launch.hit!.heroId)?.choices.name
        : launch.hit.doorDurability ? t('porta', 'door') : launch.hit.spellIce ? t('gelo', 'ice') : t('parede', 'wall'))
        : mode === 'effect' ? t(' · Sem dano', ' · No damage') : ''}</strong>}
    {relic && granted && !relic.equipped && <small>{focus
      ? t('Equipe o item para usar o poder.', 'Equip the item to use its power.')
      : t('Equipe ainda nesta rodada ou mantenha Concentração.', 'Equip this round or maintain Focus.')}</small>}
    {launch && launch.hit?.heroId && <small className="warning">{t('O grupo também sofre dano.', 'Party members also take damage.')}</small>}
    {onFloor && <small>{t('Recolher na casa · 1 Ação ou Movimento inteiro', 'Pick up on that tile · 1 Action or full Move')}</small>}
    {profile && 'summons' in profile && profile.summons && <strong>
      {profile.summons.receipt.ids.map(id => {
        const marker = profile.summons!.encounter.tokens.find(t => t.enemyId === id)
        return '#' + id + ' → ' + portalLabel(marker)
      }).join(' · ')} · {focus ? t('Concentração', 'Focus') : t('Nesta rodada', 'This Round')}
    </strong>}
    {forge && owner && <strong>{displayName(language, forge.item)} → {onFloor ? landing ? portalLabel(landing) : '—' : owner.choices.name}
      {focus ? t(' · desaparece ao encerrar a Concentração', ' · vanishes when Focus ends')
        : t(' · desaparece no fim da rodada', ' · vanishes at round end')}</strong>}
    {owner && selectedItems.length > 0 && (!relic || granted) && <strong>{owner.choices.name} · {selectedItems.map(itemName).join(', ')}
      {enchanting ? <> → {granted ? <RelicPowerLabels powers={granted} /> : t('Relíquia', 'Relic')}
        {focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</> : itemSpell === 'junk' ? t(' → Materiais · ', ' → Materials · ') + money(coin.silver * scrapSilver(damageSteps), language === 'en')
        : animating ? t(' → Voo ', ' → Fly ') + gmFormatMovement(30, language === 'en') : itemSpell === 'mend' ? t(' → consertar', ' → repair') : t(' → destruir', ' → destroy')}</strong>}
    {animating && animated.length > 0 && <small>{animated.map(e => '#' + e.id + ' ' + e.name + ' · ' + e.hp + t(' PV · Armadura ', ' HP · Armor ') + e.armor).join(' / ')}
      {focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}
      {t(' · Comande com Ação ou Movimento. Quebra deixa fragmentos.', ' · Command with Action or Move. Broken items leave fragments.')}</small>}
    {!onFloor && !enchanting && previousGear && nextGear && <small>{t('Carga', 'Carried gear')} · {previousGear.occupied}/{previousGear.capacity} → {nextGear.occupied}/{nextGear.capacity}</small>}
    {!enchanting && itemSpell !== 'mend' && selectedItems.some(o => o.equipped) && <small className="warning">{animating ? t('O item sai de uso e volta à mochila se sobreviver.', 'Unequip now. Surviving gear returns to the pack.') : t('Isso destrói equipamento em uso.', 'This destroys equipped gear.')}</small>}
    {shaping && profile?.kind === 'damage' && 'earth' in profile && profile.earth && <strong>
      {earth.operation === 'rough' ? t('Criar terreno difícil', 'Make Difficult Terrain')
        : dig ? t('Escavar', 'Excavate') : t('Limpar terreno', 'Clear terrain')}
      {' · '}{profile.earth.change.cells.length} {profile.earth.change.cells.length === 1 ? t('quadrado', 'square') : t('quadrados', 'squares')}{focus && t(' · Repetir com Concentração', ' · Repeat with Focus')}
    </strong>}
    {mirage && profile?.kind === 'damage' && <strong>{portalLabel(geometry.aim)} · {profile.targets.length
      ? t('Atrair ', 'Lure ') + profile.targets.map(target => '#' + target.id).join(', ')
      : t('Ninguém investigaria agora', 'No one would investigate now')}</strong>}
    {portal && <small>{focus ? t('Concentração', 'Focus') : t('Nesta rodada', 'This Round')}{t(' · 1 Mana por criatura · objetos grátis', ' · 1 Mana per being · free for objects')}</small>}
    {enemyStrikes && shape && <strong>{displayName(language, shape.profile)} · {enemyStrikes.join(' · ')}</strong>}
    <ConditionRelief spell={spell.entry.id} />
    {strikes && strikes.length > 0 && <strong>{[...new Set(strikes)].join(' · ')}</strong>}
    {shape && <small>{t('Armadura', 'Armor')} {shape.profile.armor} · {Object.entries(shape.speeds).map(([key, feet]) =>
      (key === 'fly' ? t('Voo', 'Fly') : key === 'walk' ? t('Passo', 'Walk') : key === 'swim' ? t('Nado', 'Swim')
        : key === 'climb' ? t('Escalada', 'Climb') : key === 'cling' ? t('Aderir', 'Cling')
        : key === 'glide' ? t('Planar', 'Glide') : t('Fase', 'Phase'))
        + ' ' + gmFormatMovement(feet, language === 'en')).join(' · ')}
      {!focus && t(' · nesta rodada', ' · this Round')}
      {!hostile && feral && targetIds.includes(hero.id) && t(' · +1 Ação da fera', ' · +1 Beast Action')}
      {hostile && profile && focus && t(' · Manter com ' + upkeep + ' Mana e novo teste', ' · Maintain with ' + upkeep + ' Mana and another Check')}
      {focus && profile?.kind === 'restoration' && (profile.focusMana
        ? t(' · Manter por ', ' · Maintain for ') + profile.focusMana + ' Mana' : t(' · Manter sem Mana', ' · Free upkeep'))}</small>}
    {sheet.heroClass?.id === 'witch' && canHex(spell.entry.id) && request.mode !== 'damage' && !selectAlly &&
      <small>{hexFull ? sheet.level >= 4 ? t('Maldição no limite. Encerre um efeito antes de conjurar para manter outro.',
        'Hex at capacity. End an effect before casting to keep a different one.')
        : t('Maldição no limite. Escolha outro inimigo ou encerre o efeito antes de conjurar.',
          'Hex at capacity. Choose another enemy or end the effect before casting.')
        : t('Maldição · Após o sucesso, escolha um inimigo para manter o efeito sem Concentração.',
        'Hex · After a success, choose one enemy to keep the effect without Focus.')}</small>}
    {profile?.kind === 'damage' && profile.damage && profile.targets.some(({ kind, id }) =>
      kind !== 'ice' && charmsTarget(battle, hero.id, id, kind === 'hero')) &&
      <strong>{t('Causar dano desfaz seu encanto.', 'Dealing damage breaks your Charm.')}</strong>}
    {shade && <strong>{t('Escuridão · ', 'Darkness · ')}{gmFormatMovement(rangeLimits.close, language === 'en')}
      {focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</strong>}
    {!!atRisk.length && <strong>{t('Cegueira no grupo · ', 'Party blindness · ')}{atRisk.join(', ')}</strong>}
    {glow && !shade && mode === 'damage' && <small>{t('Só dano. Toque em um herói para iluminá-lo sem ferir.', 'Damage only. Tap a hero to light them without harm.')}</small>}
    {glow && !shade && mode !== 'damage' && <strong>{displayName(language, spell.entry)} · {gmFormatMovement(rangeLimits.near, language === 'en')}
      {focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</strong>}
    {spell.entry.id === 'truth' && <small>{t('O alvo não pode mentir. Depois do teste, pague 1 Mana por resposta sobre defesas ou ataques. O alvo precisa poder falar.',
      'The target cannot lie. After the check, pay 1 Mana per answer about defenses or attacks. The target must be able to speak.')}</small>}
    {spell.entry.id === 'babble' && <small>{t('Fale pela criatura para pedir passagem, mesmo à distância. Ela não é obrigada a aceitar.',
      'Ask for passage through the creature, even at a distance. It can still refuse.')}</small>}
    {spell.entry.id === 'amplify' && <small>{t('Som ×10. Sem surpresa e com Vantagem para localizá-lo pelo som. Não muda a iniciativa deste combate.',
      'Sound ×10. Cannot surprise others. Favor to find by hearing. Does not change the order of this battle.')}</small>}
    {spell.entry.id === 'mute' && <small>{t('O alvo não emite sons. Impede respostas e ecolocalização. Não impede Conjuração.',
      'The target produces no sound. Blocks answers and echolocation. Casting is still possible.')}</small>}
    {speak && <small>{t('Uma criatura sem fala só pode recebê-la uma vez. Se todos puderem conversar, role a Reação. Com 10+, há passagem pacífica.',
      'A speechless creature gains speech only once. If all can communicate, roll Reaction. A 10+ allows peaceful passage.')}</small>}
    {doom && <strong>{t('Sem recuperação de PV', 'Cannot regain HP')}
      {focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</strong>}
    {disguise && <small>{t('Disfarce · só aparência. Tamanho, atributos e ataques não mudam.', 'Morph · appearance only. Size, stats and attacks stay the same.')}</small>}
    {shrink && !disguise && <strong>{t('Tamanho e dados de dano dos ataques −1 passo', 'Size and attack damage dice −1 step')}</strong>}
    {lift && <strong>{t('Levitar · ', 'Levitate · ')}{gmFormatMovement(liftFeet(request), language === 'en')}
      {focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</strong>}
    {lift && liftFeet(request) >= 10 && <strong>{t('Queda em piso duro · ', 'Fall on hard ground · ')}
      {Math.floor(liftFeet(request) / 10)}d6{t(' sem Armadura', ' ignoring Armor')}</strong>}
    {tempo && !lift && !shrink && <strong>{t('Velocidade ', 'Speed ')}{faster ? '+' : '−'}{gmFormatMovement(Math.abs(tempoFeet(request)), language === 'en')}
      {focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</strong>}
    {spell.entry.id === 'bless' && <strong>{t('Bênção · +d4 nas Resistências', 'Bless · +d4 to Saves')}</strong>}
    {spell.entry.id === 'blink' && <strong>{t('Trocar Movimento por salto de até ', 'Trade Move for Blink up to ')}
      {gmFormatMovement(rangeLimits.near, language === 'en')}</strong>}
    {profile?.available && !selectAlly && delivery === 'touch' && targetIds.length > 0 &&
      <StickyWarning battle={battle} hero={hero.id} target={targetIds[0]} />}
    {direct && <strong>{t('Alvo', 'Target')} · {touchIce ? t('Gelo', 'Ice') : singleTarget ? `${singleTarget.name} #${singleTarget.id}` : '—'}
      {spell.entry.id === 'zap' && mode !== 'damage' && t(' · Atordoado', ' · Dazed')}</strong>}

    {!mirage && !portal && isSpellField(spell.entry.id) && geometry.aim && aim && <strong>{t('Área', 'Area')} · {geometry.aim.x + 1}, {geometry.aim.y + 1}
      {' · '}{areaTargets.join(', ') || t('Vazia', 'Empty')}</strong>}
    {spell.entry.id === 'adhere' && <small>{slime
      ? t('Limo até ', 'Slime up to ') + slimeLevel + ' ' + hd + t(' · mover custa 1 Ação', ' · moving costs 1 Action')
      : t('Só ácido · escolha Efeito ou Ambos para criar limo.', 'Acid only · choose Effect or Both to create slime.')}
      {!!ignoresSlime.length && <strong>{t(' · Ignora o limo ', ' · Ignores slime ')}{ignoresSlime.map(id => '#' + id).join(', ')}</strong>}</small>}
    {spell.entry.id === 'sprout' && <small>{mode === 'damage'
      ? t('Só dano · escolha Efeito ou Ambos para agarrar.', 'Damage only · choose Effect or Both to grapple.')
      : t('Terreno difícil · Contido se cobrir metade do alvo', 'Difficult Terrain · grapple if half covered')
        + (focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round'))}
      {mode !== 'damage' && aim && delivery !== 'aura' && aim.tokens.filter(token => token.kind !== 'object'
        && token.publication?.visible !== false && !halfCovered(token, aim.cells)).map(token => <span key={token.id}>
        {' · '}{token.enemyId ? '#' + token.enemyId : token.name}{t(' fora do alcance das plantas', ' outside plant reach')}</span>)}</small>}
    {isHazardousGround(spell.entry.id) && <small>{mode === 'damage'
      ? t('Só dano · escolha Efeito ou Ambos para criar terreno difícil.', 'Damage only · choose Effect or Both to create Difficult Terrain.')
      : t('Terreno difícil · Em chamas d6', 'Difficult Terrain · Burning d6') + (focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round'))}</small>}
    {(spell.entry.id === 'gas' || spell.entry.id === 'fog') && <small>{mode === 'damage' ? t('Só dano · escolha Efeito ou Ambos para criar a nuvem.', 'Damage only · choose Effect or Both to create a cloud.')
      : (spell.entry.id === 'gas' ? t('Enjoado e Vulnerável dentro do gás', 'Sickened and Vulnerable inside gas')
        : t('Desvantagem em testes de visão', 'Hinder on sight Checks')) + (focus ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round'))}</small>}
    {spell.entry.id === 'leech' && <small>{mode === 'damage'
      ? plan?.kind === 'damage' && plan.targets.some(target => target.kind !== 'ice' && leechActive(battle, hero.id, target.id, target.kind === 'hero'))
        ? t('Cura ½ dos PV perdidos pelos alvos com dreno ativo.', 'Heal ½ HP lost by targets with active Leech.')
        : t('Para se curar, escolha Ambos.', 'Choose Both to heal.')
      : mode === 'effect' ? t('Drena ao causar dano com Drenar Vida.', 'Drains on later Leech damage.')
      : t('Cura ½ dos PV perdidos por alvo', 'Heal ½ HP lost per target')}</small>}
    {spell.entry.id === 'frostburn' && mode !== 'damage' &&
      <small>{t('Em chamas d4 · Velocidade −4 m', 'Burning d4 · Speed −10 ft')}</small>}
    {!glow && !tempo && allyCast && sheet.countPerk('ungarmax') > 0 && <small>{t('Fúria devastadora · +1 por dado de dano', 'Ungarmax · +1 per damage die')}</small>}
    {fearOf && <small>{t('Dano −2 por dado', 'Damage −2 per die')} · {focus ? t('Concentração', 'Focus') : t('nesta rodada', 'this Round')}</small>}
    {affliction && !fearOf && <small>{statusRules[affliction][language].name} · {focus ? t('Concentração', 'Focus') : t('nesta rodada', 'this Round')}</small>}
    {budget && !budget.blocked && targetIds.length > 0 && <small>{budget.total}/{budget.limit} {hd} · {(hold ? t('Paralisia nesta rodada', 'Paralysis this Round') : t('Sono por 1 min', 'Asleep for 1 min'))}</small>}
    {budget?.valid && budget.total > budget.limit && <p className="warning">{t('Exige crítico', 'Crit required')} · {targetIds
      .filter(id => !budget.affected(false).includes(id)).map(id => '#' + id).join(', ')}</p>}
    {profile?.kind === 'damage' && profile.damage && profile.targets.map(target => target.kind === 'enemy' &&
      <PrecisionPreview key={target.id} battle={battle} target={target.id} numbered={profile.targets.length > 1} />)}
    {profile && <p>{profile.kind === 'damage' ? profile.damage && `${profile.damage.count}d${profile.damage.sides} · `
      : profile.kind === 'restoration' && profile.healing > 0 && `${profile.healing}d6 · `}
      {mana} Mana{profile.cost.hp > 0 && ` + ${profile.cost.hp} ${t('PV', 'HP')}`} · {castCheckLabel(profile, t)}
      {profile.kind !== 'restoration' && !profile.antimagic && !missile && profile.edgeBalance !== 0 &&
        (profile.edgeBalance > 0 ? t(' · Vantagem', ' · Favor') : t(' · Desvantagem', ' · Hinder'))}
      {displacedCast(battle.encounter, request) && t(' · Deslocamento −d4', ' · Displacement −d4')}</p>}
    {!invalidAim && !profile?.available && deaths?.length !== 0 && petrified?.length !== 0 && <p className="quiet" role="status">{castBlock()}</p>}
    {!!profile?.cost.hp && <p className="warning">{t(`−${profile.cost.hp} PV máximos até o Descanso.`, `−${profile.cost.hp} maximum HP until Rest.`)}</p>}
    {clearsGas && <strong>{t('Dispersar gás', 'Disperse gas')}</strong>}
    {preview && (!clearsGas || preview.length > 0) && (preview.length ? preview.map(({ target, kind, to, feet }) =>
      <p key={kind + target}>{kind === 'hero' ? battle.heroes.find(h => h.id === target)?.choices.name : '#' + target}
        {' → '}{to.x + 1}, {to.y + 1} · {gmFormatMovement(feet, language === 'en')}</p>)
      : <p className="warning">{t('Sem espaço livre para empurrar.', 'No open space to push into.')}</p>)}
    {position && <Button variant="contained" onClick={() => submit({ kind: 'move', hero: hero.id,
      point: { x: position.x, y: position.y }, mode: movementMode })}>
      {t('Mover para conjurar', 'Move to cast')} · {position.x + 1}, {position.y + 1} · {gmFormatMovement(position.cost, language === 'en')}
    </Button>}
    {!profile && !reaction && steps.length > 0 && !position && (invalidAim || moveToCast === null) &&
      <Button variant="contained" onClick={(event) => {
        const panel = event.currentTarget.closest('details')
        if (panel) {
          panel.open = false
          panel.querySelector('summary')?.focus()
        }
      }}>{t('Voltar ao movimento', 'Back to movement')}</Button>}
    {quickOnly && profile && !profile.cost.exceedsLimit && <small>{t('Conjuração rápida · Limite ', 'Quickening · Cast Max ')}{profile.cost.limit}</small>}
    <Button className="league-cast-label" variant="contained" disabled={onFloor && !landing || !profile?.available || !!focusPlan && !focusPlan.next}
      onClick={() => submit({ kind: 'cast', hero: hero.id, request })}>{quickOnly
        ? t('Preparar com Movimento', 'Prepare with Move') : itemSpell || mirage && profile?.kind === 'damage' && !profile.targets.length
        ? displayName(language, spell.entry) + t(' · 1 Ação', ' · 1 Action') : shaping && profile?.kind === 'damage' && !profile.targets.length
        ? t('Remodelar · 1 Ação', 'Reshape · 1 Action') : form && !hostile
        ? t('Transformar', 'Transform') + ' · ' + displayName(language, form) : allyCast
        ? t('Conjurar', 'Cast') + ' · ' + (candidates.filter(entry => targetIds.includes(entry.id)).map(entry => entry.name).join(', ') || '—')
        : t('Preparar Conjuração', 'Prepare Cast')}{fast?.available && t(' · Ação', ' · Action')}</Button>
    {fast?.available ? <Button className="league-cast-label" variant="outlined" disabled={!!focusPlan && !focusPlan.next}
      onClick={() => submit({ kind: 'cast', hero: hero.id, request: { ...request, quickening: true } })}>
      {t('Conjuração rápida · Movimento', 'Quickening · Move')}{t(' · Limite ', ' · Max ')}{fast.cost.limit}
    </Button> : fast?.cost.exceedsLimit && <small>{t('Conjuração rápida · Limite ', 'Quickening · Cast Max ')}{fast.cost.limit}</small>}
  </div>
  return <details ref={panel} className="league-combat-controls league-cast-setup" onToggle={(event) => {
    onOpen(event.currentTarget.open)
    if (event.currentTarget.open) {
      const pane = event.currentTarget.closest('.league-combat-side')
      if (pane && pane.scrollHeight > pane.clientHeight)
        pane.scrollTop += event.currentTarget.getBoundingClientRect().top - pane.getBoundingClientRect().top
      else event.currentTarget.scrollIntoView({ block: 'nearest' })
      if (dispel || tempo || limited || influence || affliction || sustained || quickTouch) revealReview(event.currentTarget)
    }
  }}>
    <summary className="league-cast-label"><Sparkles size={16} aria-hidden="true" />{quickOnly ? t('Conjuração rápida · Movimento', 'Quickening · Move') : t('Conjurar', 'Cast')}</summary>
    <SpellSelection preview={{ openings: summonOnly || summoning && area ? profile && 'summons' in profile ? profile.summons?.cells : aim?.cells ?? [] : launch ? [launch.landing] : openings, iceSurface: fire, waterAndDamage, markers, position }} onPreview={onPreview} picker={picker} pick={(token, point) => {
      if (mirage && point) { setGeometry({ ...geometry, aim: point }); return true }
      if ((placing || aimingLaunch) && point) { setLanding(point); return true }
      if (earthAim && point) {
        if (dig && (geometry.aim || delivery === 'aura' || mode === 'both' && !area) && !earth.to) setEarth({ operation: 'dig', to: point })
        else {
          if (dig) setEarth({ operation: 'dig' })
          if (delivery !== 'aura' && (area || groundPick)) setGeometry({ ...geometry, aim: point })
        }
        return true
      }
      if ((summonOnly || summoning && area) && point && delivery !== 'aura') {
        setGeometry({ ...geometry, aim: point })
        return true
      }
      if (portal && point) {
        if (placeFirst) {
          if (area && delivery !== 'aura') setGeometry({ ...geometry, aim: point })
          setGates({ first: point, exit: gates.exit })
        } else setGates({ first, exit: point })
        return true
      }
      const item = battle.encounter.tokens.find(entry => entry.id === token)
      if (dispel && (!area || delivery === 'aura') && (item?.enemyId || item?.heroId)) {
        setWilling(!!item.heroId)
        setChosen([item.heroId ?? item.enemyId!])
        setChosenMagic([])
        return !!item.heroId || !!multi
      }
      if (morph && (!area || delivery === 'aura')) {
        if (item?.enemyId && !hostile) {
          setHostileForm(true)
          setChosen([item.enemyId])
          return !!multi
        }
        if (item?.heroId && hostile) {
          setHostileForm(false)
          setChosen([item.heroId])
          return true
        }
      }
      if (glow && !allyCast && item?.heroId && (!area || delivery === 'aura')
        && battle.heroes.some(member => member.id === item.heroId && !member.fallen)) {
        if (panel.current) revealReview(panel.current)
        setMode('effect')
        setWilling(true)
        setChosen([item.heroId])
        setChosenIce([])
        return true
      }
      if (alliesAvailable && (!area || delivery === 'aura')) {
        if (!allyCast && item?.heroId && (tempo || item.heroId !== hero.id) && battle.heroes.some(member => member.id === item.heroId && !member.fallen)) {
          if (panel.current) revealReview(panel.current)
          if (tempo) setFaster(true)
          setWilling(true)
          setChosen([item.heroId])
          return true
        }
        if (allyCast && item?.enemyId) {
          if (tempo) setFaster(false)
          setWilling(false)
          setChosen([item.enemyId])
          return !!multi
        }
      }
      const id = selectAlly ? item?.heroId : item?.enemyId
      if (multi && ice.some(entry => entry.id === token)) {
        setChosenIce(toggle(iceTargets, token))
        return true
      }
      if (id === undefined || !eligible.some(entry => entry.id === id)) return false
      if (multi) setChosen(toggle(targetIds, id))
      else if (selectAlly) setChosen([id])
      else return false
      return true
    }} />
    <div className="league-combat-fields">
      <label className="field">{t('Feitiço', 'Spell')}<select value={spell.entry.id} onChange={(event) => {
        if (voiceSpell(event.target.value) || event.target.value === 'doom' || event.target.value === 'morph' || event.target.value === 'shrink' || event.target.value === 'levitate' || event.target.value === 'tempo' || usesHitDice(event.target.value) || isAffliction(event.target.value) || sustainedDamage(event.target.value) || event.target.value === 'blink' || event.target.value === 'bless') revealReview(event.currentTarget)
        setFloor(false); setLanding(undefined); setPower(0); setGates({}); setSide(1); setItems([]); setPowers([]); setEarth({ operation: 'rough' })
        setHostileForm(false); setFaster(false); setWilling(false); setSpell(event.target.value); setSource(0); setChosenMagic([]); setSlimeSteps(0); setWeaponSteps(0); setDamageSteps(0); setTap(0); setChosen(undefined); setChosenIce([]); setFocus(false); setMode('damage')
        setPushSize(0); setPushDistance(0); setPushLength(undefined); setPushAllies(false); setTemporaryWater(false)
        setMinions([])
        if (mirage || event.target.value === 'mirage' || summoning || geometry.water || spell.entry.id === 'terraform' || portal || event.target.value === 'portal') setGeometry({ ...geometry, aim: undefined, water: undefined })
      }}>{spells.map(({ entry }) => <option key={entry.id} value={entry.id}>{displayName(language, entry)}</option>)}</select></label>
      {aqua && <label className="field">{t('Efeito de Hidrocinese', 'Aqua effect')}
        <select value={water ?? 'push'} onChange={(event) => {
          const value = event.target.value
          setGeometry({ ...geometry, aim: undefined, water: value === 'fill' || value === 'drain' ? value : undefined })
          setChosen(undefined); setTemporaryWater(false)
        }}>
          <option value="push">{t('Empurrar criaturas', 'Push creatures')}</option>
          <option value="fill">{t('Criar água', 'Create water')}</option>
          <option value="drain">{t('Remover água', 'Remove water')}</option>
        </select>
      </label>}
      <label className="field">{t('Entrega', 'Delivery')}<select value={delivery} onChange={(event) => {
        const value = event.target.value
        if (hand && !isAreaDelivery(value)) setMinions(group.map(() => 'small'))
        setGates({}); setEarth({ operation: earth.operation })
        if (value === 'touch' && waterAndDamage) setMode('effect')
        if (isAreaDelivery(value) && value !== 'aura') setWilling(false)
        setLanding(undefined)
        setGeometry({ delivery: value === 'remote' || isAreaDelivery(value) ? value : 'touch', water, ...(mirage && { aim: geometry.aim }) }); setChosen(undefined); setChosenIce([])
      }}><option value="touch">{t('Toque', 'Touch')}</option><option value="remote">{t('Remota', 'Remote')}</option>
        {areaDeliveries.map((id) => <option key={id} value={id}>{({
          aura: t('Aura', 'Aura'), cone: t('Cone', 'Cone'), cube: t('Cubo', 'Cube'), line: t('Linha', 'Line'), sphere: t('Esfera', 'Sphere'),
        })[id]}</option>)}
      </select></label>
    </div>
    {summoning && !!creatures.length && <>
      {hand && <small>{t('Voo 12 m. Para montar, escolha uma área e uma mão maior que o cavaleiro.',
        'Fly 30 ft. To ride, choose an area and a hand larger than the rider.')}</small>}
      {group.map((key, index) => <label className="field" key={index}>
        {t('Criatura', 'Being')} {index + 1}
        <select value={key} onChange={event => setMinions(group.map((v, i) => index === i ? event.target.value : v))}>
          {creatures.map((c, i) => <option key={c.key} value={c.key} disabled={hand && !area && c.key !== 'small' || !!c.corpse && key !== c.key && group.includes(c.key)}>
            {displayName(language, c)} · {hand ? Math.max(1, i) + '×' + Math.max(1, i) + ' · ' : c.hd + t(' DV · ', ' HD · ')}{c.hp} {t('PV', 'HP')}</option>)}
        </select>
      </label>)}
      <div className="league-actions">
        <Button size="small" disabled={hand && group.length >= 19 || !creatures.some(c => (!c.corpse || !group.includes(c.key)) && c.hd + totalHD <= sheet.level + 18)}
          onClick={() => setMinions([...group, creatures.find(c => (!c.corpse || !group.includes(c.key)) && c.hd + totalHD <= sheet.level + 18)!.key])}>{t('+ Criatura', '+ Being')}</Button>
        {group.length > 1 && <Button size="small" onClick={() => setMinions(group.slice(0, -1))}>{t('Remover', 'Remove')}</Button>}
      </div>
      <small>{!hand && totalHD + t(' DV · ', ' HD · ')}+{extraHD} Mana · {t('Comande com Ação ou Movimento.', 'Command with Action or Move.')}{' '}</small>
      {spell.entry.id === 'beast' && delivery !== 'aura' && <small>{t('Mire no mapa ou conjure ao seu lado.', 'Aim on the map or summon beside you.')}</small>}
    </>}
    {mirage && <>
      <MirageControls value={illusion} change={setIllusion} />
      <small>{t('Toque no mapa. Imagem fixa e intangível. Sucesso atrai quem está mais perto dela que do grupo e a vê ou a ouve (até Perto). Ainda pode atacar.',
        'Tap the map. One fixed, intangible image. Foes closer to it than the party investigate on success if they see it or hear it within Near. They can still attack.')}</small>
      {focus && <small>{t(' Concentração · 1 Mana e novo teste por rodada com interação.', ' Focus · 1 Mana and a new Check each Round with interaction.')}</small>}
    </>}
    {portal && <>
      <div className="league-party-actions">
        <Button aria-pressed={!!placeFirst} variant={placeFirst ? 'contained' : 'outlined'}
          onClick={() => setGates({ ...gates, aimFirst: true })}>A · {portalLabel(first)}</Button>
        <Button aria-pressed={!placeFirst} variant={placeFirst ? 'outlined' : 'contained'} disabled={!first}
          onClick={() => setGates({ ...gates, aimFirst: false })}>B · {portalLabel(gates.exit)}</Button>
        <select aria-label={t('Lado do portal', 'Portal side')} value={side} onChange={event => setSide(Number(event.target.value))}>
          {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n} × {n}</option>)}
        </select>
        {canFocus && focusControl}
      </div>
      <small aria-live="polite">{placeFirst ? t('Marque A na área de entrega.', 'Place A within delivery range.')
        : gates.exit && profile ? t('A e B ligadas. Toque em uma letra para ajustar.', 'A and B linked. Select a letter to adjust.')
        : sheet.countPerk('portalmancer') ? t('Marque B no mapa.', 'Place B on the map.')
        : t('Marque B até 6 casas de A.', 'Place B within 6 squares of A.')}</small>
    </>}
    {morph && <div className="league-combat-fields league-form-fields">
      <label className="field">{t('Fera', 'Beast')}<select value={chosenForm?.key ?? ''} onChange={event => setBeast(event.target.value)}>
        {variants.map(({ entry, key, size }) => <option key={key} value={key}>{displayName(language, entry)}
          {size && ' · ' + sizes[size === 'Small' ? 0 : 1]} · {entry.hd} {hd}</option>)}
      </select></label>
      <label className="field">{t('Limite de DV', 'HD limit')}<select value={damageSteps} onChange={event => setDamageSteps(Number(event.target.value))}>
        {Array.from({ length: 1 + Math.max(0, 12 - formLevel(sheet)) }, (_, n) =>
          <option value={n} key={n}>{formLevel(sheet, n)} {hd} · +{n} Mana</option>)}
      </select></label>
    </div>}
    {morph && <label className="check-field league-hold-focus">
      <input type="checkbox" checked={hostile} onChange={event => {
        setHostileForm(event.target.checked)
        setChosen(undefined)
      }} />{t('Transformar inimigos', 'Transform enemies')}</label>}
    {dispel && <div className="league-combat-fields league-blink-fields">
      {!splash && <label className="check-field"><input type="checkbox" checked={partyMagic} onChange={event => {
        setWilling(event.target.checked); setChosen(undefined); setChosenMagic([]); revealReview(event.currentTarget)
      }} />{t('Magia sobre o grupo', 'Magic on the party')}</label>}
      <label className="field">{t('Nível efetivo', 'Effective level')}
        <select value={damageSteps} onChange={event => setDamageSteps(Number(event.target.value))}>
          {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>{sheet.level + step} · +{step} Mana</option>)}
        </select>
      </label>
    </div>}
    {direct && !morph && !tempo && !pushing && !limited && !influence && !affliction && !sustained && review}
    <div className="league-combat-fields">
      {spell.casts.length > 1 && <label className="field">{t('Perícia de Conjuração', 'Casting Skill')}
        <select value={source} onChange={(event) => setSource(Number(event.target.value))}>
          {spell.casts.map((option, index) => <option key={index} value={index} disabled={option.difficulty === null}>
            {language === 'en' ? englishSkills[option.id] : option.name} · {option.difficulty ?? '—'}
          </option>)}
        </select>
      </label>}
      {selectMode && <label className="field">{t('Modo de Conjuração', 'Cast mode')}
        <select value={disarmOnly ? 'enemy-item' : water === 'freeze' ? waterAndDamage ? 'freeze-water-both' : 'freeze-water' : mode} onChange={(event) => {
          const value = event.target.value
          if (disintegrate) {
            setHostileForm(value === 'enemy-item')
            setItems([])
            setChosen(undefined)
            if (value === 'enemy-item') setMode('effect')
          }
          if (hand) { setMinions([]); setGeometry({ ...geometry, aim: undefined }); setChosen(undefined) }
          if (rust) { setFocus(value !== 'damage'); setWilling(false); setChosen(undefined) }
          if (spell.entry.id === 'kinesis') { setLanding(undefined); setChosen(undefined) }
          if (spell.entry.id === 'terraform') {
            setGeometry({ ...geometry, aim: undefined })
            setEarth({ operation: 'rough' })
          }
          if (sustained) revealReview(event.currentTarget)
          const freezeWater = value === 'freeze-water' || value === 'freeze-water-both'
          if (freezeWater !== (water === 'freeze')) setGeometry({ ...geometry, aim: undefined, water: freezeWater ? 'freeze' : undefined })
          if (freezeWater) setMode(value === 'freeze-water-both' ? 'both' : 'effect')
          if (value === 'damage' || value === 'effect' || value === 'both') {
            if (glow && value !== 'effect') { setWilling(false); setChosen(undefined) }
            setMode(value)
          }
        }}>
          <option value="damage">{t('Dano', 'Damage')}</option>
          {spell.entry.id !== 'missile' && <option value="effect">{hand ? t('Conjurar mão', 'Summon hand') : spell.entry.id === 'kinesis' ? t('Arremessar', 'Launch') : spell.entry.id === 'enflesh' ? t('Remover petrificação', 'End petrification') : t('Efeito', 'Effect')}</option>}
          {disintegrate && <option value="enemy-item">{t('Destruir arma inimiga', 'Destroy enemy weapon')}</option>}
          {spell.entry.id !== 'enflesh' && <option value="both">{t('Ambos · +1 Mana', 'Both · +1 Mana')}</option>}
          {freezing && <option value="freeze-water">{t('Congelar água', 'Freeze water')}</option>}
          {freezing && delivery !== 'touch' && <option value="freeze-water-both">{t('Dano e congelar água · +1 Mana', 'Damage and freeze water · +1 Mana')}</option>}
        </select>
      </label>}
      {throwing && <>
        <label className="field">{t('Arremessar', 'Launch')}
          <select value={projectile?.id ?? ''} onChange={event => { setChosen([Number(event.target.value)]); setLanding(undefined) }}>
            {projectileChoices.map(e => <option value={e.id} key={e.id}>#{e.id} · {e.name}</option>)}
          </select>
        </label>
        <label className="field" style={{ gridColumn: '1 / -1' }}>{t('Limite do arremesso', 'Launch limit')}
          <select value={power} onChange={event => setPower(Number(event.target.value))}>
            {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>{sizes[Math.min(5, step)]} · {sheet.level + step} {hd} · +{step} Mana</option>)}
          </select>
        </label>
      </>}
      {aimingLaunch && !!limit && <label className="field" style={{ gridColumn: '1 / -1' }}>{t('Destino do arremesso', 'Launch destination')}
        <select value={landing ? portalLabel(landing) : ''} onChange={event => setLanding(destinations.find(p => portalLabel(p) === event.target.value))}>
          <option value="">{t('No mapa ou por coordenadas', 'Map or coordinates')}</option>
          {destinations.map(p => <option key={portalLabel(p)}>{portalLabel(p)}</option>)}
          {landing && !destinations.some(p => portalLabel(p) === portalLabel(landing)) && <option>{portalLabel(landing)}</option>}
        </select>
      </label>}
      {itemSpell && <>
        {forge && <>
          <label className="field" style={{ gridColumn: '1 / -1' }}>{t('Item temporário', 'Temporary item')}
            <select value={forged} onChange={event => {
              const next = forgeStock.find(o => o.item.id === event.target.value)!
              setForged(next.item.id)
              if (!next.item.weapon && !next.item.armor && !next.item.clothing && !next.item.focus) setFloor(true)
            }}>
              {[...forgeStock].sort((a, b) => displayName(language, a.item).localeCompare(displayName(language, b.item)))
                .map(({ item, steps }) => <option key={item.id} value={item.id} disabled={steps > maxSteps}>
                  {displayName(language, item)} · {money(item.price!, language === 'en')} · +{steps} Mana</option>)}
            </select>
          </label>
          <label className="field">{t('Onde criar', 'Placement')}
            <select value={onFloor ? 'floor' : 'equip'} onChange={e => { setFloor(e.target.value === 'floor'); setLanding(undefined) }}>
              <option value="equip">{forge.item.armor || forge.item.clothing ? t('Vestir', 'Wear') : t('Na mão', 'In hand')}</option>
              <option value="floor">{t('No chão', 'On floor')}</option>
            </select>
          </label>
          {placing && <label className="field">{t('Espaço livre', 'Open space')}
            <select value={landing ? portalLabel(landing) : ''} onChange={event => setLanding(spaces.find(p => portalLabel(p) === event.target.value))}>
              <option value="">{t('Mirar no mapa', 'Aim on map')}</option>
              {spaces.map(p => <option key={portalLabel(p)}>{portalLabel(p)}</option>)}
              {landing && !spaces.some(p => portalLabel(p) === portalLabel(landing)) && <option>{portalLabel(landing)}</option>}
            </select>
          </label>}
        </>}
        {!onFloor && candidates.length > 1 && <label className="field">{t('Portador', 'Carrier')}
          <select value={owner?.id ?? ''} onChange={event => { setChosen([Number(event.target.value)]); setItems([]); setPowers([]) }}>
            {candidates.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </label>}
        {!forge && !enchanting && <label className="field">{t('Limite por item', 'Limit per item')}
          <select value={damageSteps} onChange={event => {
            const steps = Number(event.target.value)
            setDamageSteps(steps)
            setItems(items.filter(key => options.some(o => owner?.id + '/' + o.id === key && o.slots <= steps + 1)).slice(0, steps + 1))
          }}>
            {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>
              {multipleItems && (step + 1) + (step ? t(' itens de até ', ' items up to ') : t(' item de até ', ' item up to '))}
              {step + 1}{step ? t(' espaços', ' slots') : t(' espaço', ' slot')} · +{step} Mana</option>)}
          </select>
        </label>}
      </>}
      {shaping && <label className="field">{t('Terreno', 'Terrain')}
        <select value={earth.operation} onChange={event => setEarth({ operation: event.target.value as EarthCommand['operation'] })}>
          <option value="rough">{t('Criar terreno difícil', 'Make Difficult Terrain')}</option>
          <option value="clear">{t('Limpar terreno', 'Clear terrain')}</option>
          <option value="dig">{t('Escavar e mover', 'Excavate and move')}</option>
        </select>
      </label>}
      {disarm && <label className="field">{t('Limite por arma', 'Limit per weapon')}
        <select value={weaponSteps} onChange={event => { setWeaponSteps(Number(event.target.value)); revealReview(event.currentTarget) }}>
          <option value="0">{t('1 espaço', '1 slot')}</option>
          <option value="1">{t('2 espaços · +1 Mana', '2 slots · +1 Mana')}</option>
        </select>
      </label>}
      {slime && <label className="field">{t('Limite do limo', 'Slime limit')}
        <select value={slimeSteps} onChange={event => { setSlimeSteps(Number(event.target.value)); revealReview(event.currentTarget) }}>
          {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>
            {sheet.level + step} {hd} · +{step} Mana</option>)}
        </select>
      </label>}
      {limited && <label className="field">{t('Limite de DV', 'HD limit')}
        <select value={damageSteps} onChange={(event) => { setDamageSteps(Number(event.target.value)); revealReview(event.currentTarget) }}>
          {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>
            {1 + sheet.level + step} {hd} · +{step} Mana</option>)}
        </select>
      </label>}
      {lift && <label className="field">{t('Altura', 'Height')}
        <select value={damageSteps} onChange={event => { setDamageSteps(Number(event.target.value)); revealReview(event.currentTarget) }}>
          {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>
            {gmFormatMovement(liftFeet({ effectSteps: step }), language === 'en')} · +{step} Mana</option>)}
        </select>
      </label>}
      {tempo && !lift && !shrink && <>
        <label className="field">{t('Velocidade', 'Speed')}
          <select value={faster ? 'faster' : 'slower'} onChange={event => {
            setFaster(event.target.value === 'faster')
            revealReview(event.currentTarget)
          }}>
            <option value="slower">{t('Reduzir', 'Decrease')}</option>
            <option value="faster">{t('Aumentar', 'Increase')}</option>
          </select>
        </label>
        <label className="field">{t('Ajuste', 'Change')}
          <select value={damageSteps} onChange={event => { setDamageSteps(Number(event.target.value)); revealReview(event.currentTarget) }}>
            {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>
              {gmFormatMovement(Math.abs(tempoFeet({ effectSteps: step })), language === 'en')} · +{step} Mana</option>)}
          </select>
        </label>
      </>}
      {maskSizes.map((size, index) => <label key={size} className="field">{t('Aparência', 'Appearance')} · {sizes[size]}
        <select value={guise[index]} onChange={event => {
          setMasks({ ...masks, [size]: event.target.value })
          revealReview(event.currentTarget)
        }}>{disguisesBySize[size].map(profile => <option key={profile.id} value={profile.id}>{displayName(language, profile)}</option>)}</select>
      </label>)}
      {alliesAvailable && (glow || tempo || !area || delivery === 'aura') && <label className="check-field league-hold-focus">
        <input type="checkbox" checked={allyCast} onChange={event => {
          revealReview(event.currentTarget)
          if (tempo) setFaster(event.target.checked)
          setWilling(event.target.checked)
          setChosen(undefined)
        }} />{tempo || glow || rust ? t('Grupo', 'Party') : t('Aliados dispostos', 'Willing allies')}</label>}
      {tempo && <label className="check-field league-hold-focus">
        <input type="checkbox" aria-label={t('Manter Concentração', 'Maintain Focus')} checked={focus}
          onChange={event => { setFocus(event.target.checked); revealReview(event.currentTarget) }} />
        <span>{t('Concentração', 'Focus')}{profile && <><br /><small>{upkeep} {t('Mana/rodada extra', 'Mana/extra Round')}{shrink && !allyCast && t(' + teste', ' + Check')}</small></>}</span>
      </label>}
      {fearOf && <label className="field">{t('Medo de', 'Afraid of')}
        <select value={fearOf} onChange={event => setFeared(Number(event.target.value))}>
          {fearedTokens.map(token => <option key={token.id} value={token.id}>{fearLabel(battle, token.id, t)}</option>)}
        </select>
      </label>}
      {!rust && !allyCast && (hold || influence || affliction || sustained && canFocus) && <label className="check-field league-hold-focus">
        <input type="checkbox" aria-label={t('Manter Concentração', 'Maintain Focus')} aria-describedby="league-hold-cost"
          checked={focus} onChange={(event) => setFocus(event.target.checked)} />
        <span>{t('Concentração', 'Focus')}<br /><small id="league-hold-cost">{isSpellField(spell.entry.id)
          ? t('Manter · 1 Mana', 'Upkeep · 1 Mana') : t('1 Mana/rodada extra', '1 Mana/extra Round')}</small></span>
      </label>}
      {!mirage && !summonOnly && !shade && !portal && !morph && !tempo && !limited && !dispel && !influence && !affliction && (!restorative || spell.entry.id === 'life') && !aqua && !gust && !guidance && (!selectMode || mode !== 'effect') && <label className="field">{restorative ? t('Dados de cura', 'Healing dice') : t('Dados adicionais', 'Extra damage dice')}
        <select value={damageSteps} onChange={(event) => setDamageSteps(Number(event.target.value))}>
        {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>{step}</option>)}
      </select></label>}
      {pushing && <>
        {aqua && <label className="field">{t('Tamanho máximo', 'Maximum size')}<select value={pushSizeSteps} onChange={(event) => { setPushSize(Number(event.target.value)); revealReview(event.currentTarget) }}>
          {sizes.slice(0, maxSteps + 1).map((name, step) => <option key={name} value={step}>{name}</option>)}
        </select></label>}
        <label className="field">{gust ? t('Tamanho e alcance', 'Size and push limit') : t('Alcance do empurrão', 'Push limit')}<select value={pushDistanceSteps} onChange={(event) => {
          setPushDistance(Number(event.target.value)); setPushLength(undefined); revealReview(event.currentTarget)
        }}>
          {Array.from({ length: maxSteps + 1 }, (_, step) => <option key={step} value={step}>
            {gust && sizes[Math.min(step, 5)] + ' · '}{gmFormatMovement((step + 1) * feetPerSquare, language === 'en')}</option>)}
        </select></label>
        {pushDistanceSteps > 0 && <label className="field">{t('Distância escolhida', 'Chosen distance')}
          <select value={pushLength ?? pushDistanceSteps + 1} onChange={(event) => setPushLength(Number(event.target.value))}>
            {Array.from({ length: pushDistanceSteps + 1 }, (_, step) => <option key={step} value={step + 1}>{gmFormatMovement((step + 1) * feetPerSquare, language === 'en')}</option>)}
          </select></label>}
      </>}
      {area && increments(t('Ampliação da área', 'Area increases'), 'areaSteps')}
      {delivery === 'line' && increments(t('Ampliação da largura', 'Width increases'), 'lineWidthSteps')}
      {delivery === 'line' && increments(t('Ampliação da altura', 'Height increases'), 'lineHeightSteps')}
      {sheet.heroClass?.id === 'sorcerer' && <label className="field">{t('Drenagem Vital · PV', 'Tap · HP')}
        <select value={tap} onChange={(event) => setTap(Number(event.target.value))}>
          {Array.from({ length: maxSteps + 1 }, (_, hp) => <option key={hp} value={hp}>{hp}</option>)}
        </select>
      </label>}
    </div>
    {direct && (pushing || limited || sustained) && !hold && review}
    {water === 'fill' && <label className="check-field"><input type="checkbox" checked={temporaryWater}
      onChange={(event) => setTemporaryWater(event.target.checked)} />{t('Secar a água ao fim da rodada', 'Dry up the water at the end of the Round')}</label>}
    {canPushAlly && (!area || delivery === 'aura') && <label className="check-field"><input type="checkbox" checked={pushAllies}
      onChange={(event) => { setPushAllies(event.target.checked); setChosen(undefined) }} />{t('Empurrar aliados dispostos', 'Push willing allies')}</label>}
    {pushing && <p className="quiet">{t('Afasta os alvos do conjurador. O empurrão para diante de bloqueios.',
      'Pushes targets away from the caster. The push stops at obstacles.')}</p>}
    {water === 'freeze' && <p className="quiet">{focus
      ? t('O gelo dura enquanto você mantiver a Concentração.', 'Ice lasts while you maintain Focus.')
      : t('Congela a água livre na área até o fim da rodada.', 'Freezes open water in the area until the end of the Round.')}</p>}
    {shade && <p className="quiet">{t('Apaga luzes comuns. Quem estiver na escuridão sem sentidos especiais fica Cego, inclusive aliados.',
      'Ordinary lights go out. Anyone in the darkness without special senses is Blinded, including allies.')}</p>}
    {allyCast && glow && !quickTouch && focusControl}
    {owner && options.length > 0 && <fieldset className="league-foragers">
      <legend>{owner.choices.name} · {multipleItems ? t('Até ', 'Up to ') + (damageSteps + 1) : t('Um item', 'One item')}</legend>
      {options.map(o => {
        const key = owner.id + '/' + o.id
        const multiple = multipleItems && damageSteps > 0
        return <label key={key} className="check-field"><input type={multiple ? 'checkbox' : 'radio'}
          checked={items.includes(key)} disabled={o.slots > damageSteps + 1 || multiple && !items.includes(key) && selectedItems.length >= damageSteps + 1}
          onChange={() => { setPowers([]); setItems(multiple ? items.includes(key) ? items.filter(k => k !== key) : [...items, key] : [key]) }} />
          {itemName(o)}{enchanting && o.item.relic && t(' · Relíquia', ' · Relic')}
          {o.equipped && t(' · equipado', ' · equipped')}{o.slots > damageSteps + 1 && t(' · espaços ', ' · slots ') + o.slots}</label>
      })}
    </fieldset>}
    {relic && owner && <fieldset className="league-foragers">
      <legend>{t('Poderes', 'Powers')} · {enchantManaRequired(powers)}/{maxSteps} Mana</legend>
      {leaguePowers(owner, relic, maxSteps).map(p => {
        const checked = powers.some(v => v.id === p.id && v.value === p.value)
        const next = powers.filter(v => v.id !== p.id)
        if (!checked) next.push(p)
        return <label className="check-field" key={p.id + p.value}>
          <input type="checkbox" checked={checked} disabled={!checked && enchantManaRequired(next) > maxSteps}
            onChange={() => setPowers(next)} />
          <span><RelicPowerLabels powers={[p]} /> · {money(coin.gold * relicPowerGold(p)!, language === 'en')}
            <br /><small>{p.id === 'swiftness' ? t('Velocidade +', 'Speed +') + gmFormatMovement(p.value * feetPerSquare, language === 'en')
              : p.id === 'piercing' ? t('Ignora Armadura ', 'Ignores Armor ') + p.value : relicPowerById.get(p.id)?.text[language]}</small></span>
        </label>
      })}
    </fieldset>}
    {throwing && <small>{limit && '#' + projectile!.id + ' · ' + sizes[limit.size] + ' · ' + limit.hd + ' ' + hd + ' · '}
      {t('Até ', 'Up to ')}{gmFormatMovement(rangeLimits.near, language === 'en')}
      {t(' · Impacto causa dano a ambos.', ' · Collision damages both.')}
    </small>}
    {aimingLaunch && area && delivery !== 'aura' && <Button onClick={() => { setLanding(undefined); setGeometry({ ...geometry, aim: undefined }) }}>
      {t('Mirar área de novo', 'Aim area again')}</Button>}
    {shaping && <small>{groundPick && t('Escolha o solo no mapa. ', 'Choose ground on the map. ')}
      {dig ? t('Mova cubos de terra para espaços vazios próximos.', 'Move cubes of earth to open spaces within Near.')
        : t('Só terra e pedra soltas a alcance imediato.', 'Only loose earth and stone within Close.')}
      {geometry.aim && ' · ' + portalLabel(geometry.aim)}{earth.to && ' → ' + portalLabel(earth.to)}
    </small>}
    {selectMode && !disarm && !hand && !rust && !throwing && !itemSpell && !shaping && !missile && !enflesh && !water && mode !== 'damage' && <p className="quiet">{spell.entry.id === 'freeze'
      ? focus ? t('Reduz a Velocidade em 4 m enquanto você mantiver a Concentração.', 'Reduces Speed by 10 ft while you maintain Focus.')
        : t('Reduz a Velocidade em 4 m até o fim da rodada.', 'Reduces Speed by 10 ft until the end of the Round.')
      : slime
      ? t('O limo cria terreno difícil e exige uma Ação para se mover. Mais DV que o limite ou voo ignoram o limo.',
        'Slime creates Difficult Terrain and requires an Action to move. Flying or exceeding its HD limit bypasses it.')
      : spell.entry.id === 'sprout'
      ? t('Agarrado pelas plantas. Soltar-se custa 1 Ação. O espaço livre vira terreno difícil.',
        'Grappled by plants. Escaping costs 1 Action. Open space becomes Difficult Terrain.')
      : isHazardousGround(spell.entry.id)
      ? t('As chamas só duram em contato com o terreno. ', 'Burning lasts only on the affected ground. ') +
        (spell.entry.id === 'erupt' ? t('No crítico, o magma causa d8.', 'On a Crit the magma deals d8.')
          : t('No crítico, o lodo também deixa o alvo Contido.', 'On a Crit the goo also Restrains the target.'))
      : spell.entry.id === 'light' && allyCast ? t('Luz acompanha o alvo.', 'Light follows the target.')
      : spell.entry.id === 'light' ? t('Luz acompanha o alvo. No crítico, pode cegar por Cd4.', 'Light follows the target. A Crit can Blind for Cd4.')
      : spell.entry.id === 'moon' ? t('Ilumina o alvo. Metamorfos sob o luar ficam Em Chamas (d6).', 'Illuminates the target. Shapechangers in moonlight are Burning (d6).')
      : spell.entry.id === 'gas'
      ? t('Vento forte dispersa a nuvem. No crítico, pode durar 1 hora sem Concentração.', 'Strong wind disperses the cloud. A Crit can extend it to an hour without Focus.')
      : spell.entry.id === 'fog'
      ? t('A névoa prejudica quem olha de dentro da nuvem ou tenta ver alguém nela.', 'Fog obscures sight from inside the cloud and sight of anyone inside it.')
      : spell.entry.id === 'leech'
      ? t('Cada alvo envelhece d6 + PV perdidos por uma Jornada. Arredonde a cura para baixo por alvo.',
        'Each target ages d6 + HP lost years for one Shift. Round healing down per target.')
      : spell.entry.id === 'frostburn'
      ? t('d4 no início do turno do alvo. O crítico troca a lentidão por chamas de d6. Calor extremo apaga as chamas.',
        'd4 at the start of the target’s turn. A Crit trades the slowdown for d6 flames. Extreme heat ends the effect.')
      : spell.entry.id === 'burn'
      ? t('Deixa o alvo Em Chamas (Cd4). No crítico, pode começar em Cd6.', 'Leaves the Target Burning (Cd4). On a Crit, it can start at Cd6.')
      : focus ? t('Atordoado enquanto durar a Concentração. No crítico, pode paralisar.', 'Dazed while Focus lasts. On a Crit, you can paralyze instead.')
      : t('Atordoa até o fim da rodada. No crítico, pode paralisar.', 'Dazes through the end of the Round. On a Crit, you can paralyze instead.')}</p>}
    {budget && !hold && <p className="quiet">{t('Sem Concentração. Dano ou um sacudão acorda o alvo.', 'No Focus. Damage or a shake wakes the target.')}
      {multi && t(' Prioridade por ordem de seleção.', ' Priority follows selection order.')}
      {t(' No crítico, até ', ' On a Crit, up to ')}{budget.critical} {hd}.</p>}
    {guidance && <p className="quiet">{t('Testes que dependem da visão contra o alvo têm Vantagem até o fim da rodada. No crítico, pode durar 1 minuto sem Concentração.',
      'Sight-based Checks against the target have Favor this round. On a Crit, this can last 1 minute without Focus.')}</p>}
    {quickTouch && <>
      {(!tempo && !partyMagic || candidates.length !== 1 || !singleTarget) &&
        <div className="league-combat-fields league-blink-fields">{touchTarget}{!partyMagic && !rust && !tempo && focusControl}</div>}
      {review}
    </>}
    {spell.entry.id === 'blink' && <p className="quiet">{t(
      'Abra mão do Movimento para aparecer em um espaço livre a até ', 'Skip your Move to teleport to an open space within ')}
      {gmFormatMovement(rangeLimits.near, language === 'en')}{t('. Atravesse criaturas, mas paredes bloqueiam o caminho.', '. You can pass through creatures. Walls block the path.')}</p>}
    {spell.entry.id === 'bless' && <p className="quiet">{t('+d4 nas Resistências até o fim da rodada. Concentração prolonga a duração.', '+d4 to Saves this Round. Focus extends the duration.')}</p>}
    {fade && <p className="quiet">{t('Invisível até o fim da rodada. Concentração prolonga a duração. Atacar ou conjurar encerra o efeito para aquele alvo.',
      'Invisible until the round ends. Focus extends the duration. Attacking or casting ends it for that target.')}</p>}
    {ward && <p className="quiet">{t('+1 Armadura. Para manter a proteção além da rodada, pague 1 Mana por alvo adicional ao conjurar com Concentração e a cada turno em que mantiver o efeito.',
      '+1 Armor. To extend the protection beyond the Round, pay 1 Mana per additional Target when Casting with Focus and each Turn you maintain it.')}</p>}
    {focus && canFocus && (fade || spell.entry.id === 'bless' || spell.entry.id === 'hymn' || spell.entry.id === 'cure') &&
      <p className="quiet">{t('Concentração custa 1 Mana por alvo após o primeiro a cada turno.', 'Focus costs 1 Mana per Target after the first each Turn.')}</p>}
    {!portal && canFocus && !influence && !tempo && !hold && (!affliction || allyCast) && !sustained && !quickTouch && focusControl}
    {direct && (morph || tempo || hold || influence || affliction) && review}
    {lift && <p className="quiet">{t('Flutua sobre o solo. Use a caminhada para passar por limo e terreno difícil sem tocá-los. A queda causa dano a partir de 4 m.',
      'Hover over solid ground. Walk across slime and Difficult Terrain without touching them. Falling deals damage from 10 ft.')}</p>}
    {!lift && !shrink && tempo && focus && <p className="quiet">{t('1 Mana por alvo adicional ao conjurar e a cada rodada. Alvos involuntários exigem novo teste a cada rodada.',
      'Spend 1 Mana per extra target now and each Round. Unwilling targets require a new Check each Round.')}</p>}
    {affliction && <p className="quiet">{affliction === 'berserk'
      ? t('Só pode atacar, saltar ou correr. Não pode se concentrar, sentir medo ou testar Moral.',
        'Can only Attack, Jump or Rush. Cannot Focus, be Frightened or make Morale Checks.')
      : affliction === 'frightened'
      ? t('−2 por dado de dano. Termina se o alvo não perceber a fonte do medo no fim do turno.',
        '−2 per damage die. Ends if the target cannot sense the source of fear at the end of its turn.')
      : affliction === 'charmed'
      ? t('Não pode atacar você. Se você causar dano ao alvo, o efeito termina.', 'Cannot attack you. If you damage the target, the effect ends.')
      : affliction === 'blinded'
      ? t('Sem visão e Vulnerável. Outros sentidos ainda funcionam.', 'Cannot see and is Vulnerable. Other senses still work.')
      : t('Desvantagem em testes e Resistências. Vantagem ao resistir às ações do alvo.', 'Hinder on Checks and Saves. Favor on Saves against the target’s Actions.')}</p>}
    {!rust && focus && canFocus && !allyCast && (freezing || guidance || hold || influence || affliction || sustained) && !water && <p className="quiet">{isSpellField(spell.entry.id)
      ? t('Sem custo de manutenção na área vazia. Gaste 1 Mana e teste Conjuração na primeira entrada e a cada rodada com outra criatura.',
        'Upkeep is free while the area is empty. Spend 1 Mana and make a Cast Check on first entry and each Round with another creature.')
      : t('Para manter o efeito em outras criaturas, gaste 1 Mana e faça um teste de Conjuração a cada rodada.',
      'To maintain the effect on other creatures, spend 1 Mana and make a Cast Check each Round.')}</p>}
    {focus && spell.entry.id === 'life' && <p className="quiet">{t('A ressurreição acontece no início do próximo turno dos heróis.',
      'Revival happens at the start of the next Heroes’ Turn.')}</p>}
    {focusPlan && (focusPlan.replaces || !focusPlan.next) && <p className="quiet">{focusPlan.replaces
      ? t('A Conjuração encerra a Concentração anterior.', 'Casting ends the previous Focus.')
      : t('Encerre uma Concentração para manter este feitiço.', 'Drop an active Focus before maintaining this spell.')}</p>}
    {water && !area && !geometry.aim && <p>{t('Selecione uma célula no mapa.', 'Select a map cell.')}</p>}
    {invalidAim && <p role="status">{!geometry.aim
      ? t('Selecione uma célula no mapa para orientar ou posicionar a área.', 'Select a map cell to aim or place the area.')
      : delivery === 'sphere' || delivery === 'cube'
        ? t('Linha de visão bloqueada. Escolha um centro visível ou mova o conjurador.', 'Line of sight blocked. Choose a visible center or move the caster.')
        : t('Escolha uma direção fora da posição do conjurador.', 'Aim away from the caster’s position.')}</p>}
    {aim && <small className="quiet">{aim.cells.length === 1 ? t('1 casa', '1 cell') : t(`${aim.cells.length} casas`, `${aim.cells.length} cells`)}
      {delivery === 'cube' && t(' · a partir do canto selecionado', ' · from the selected corner')}</small>}
    {!mirage && !!areaTargets.length && <p role="status">{t('Na área', 'In area')} · {areaTargets.join(', ')}</p>}
    {deaths && !deaths.length && <p className="quiet">{t('Reviver exige um herói que tenha caído desde o fim do turno anterior dos heróis.',
      'Life needs a Hero who fell since the end of the last Heroes’ Turn.')}</p>}
    {petrified?.length === 0 && <p className="quiet">{t('Nenhum herói está petrificado.', 'No Hero is petrified.')}</p>}
    {!throwing && !itemSpell && !groundPick && !mirage && !summonOnly && !portal && !quickTouch && (!water || waterAndDamage) && (multi ? <fieldset className="league-foragers">
      <legend>{t('Alvos', 'Targets')}</legend>
      {eligible.map(({ id, name }) => <label key={id} className="check-field"><input type="checkbox" checked={targetIds.includes(id)}
        onChange={(event) => setChosen(event.target.checked ? [...targetIds, id] : targetIds.filter((target) => target !== id))} />{!selectAlly && <span aria-hidden="true">#{id} · </span>}{name}{limited && ' · ' + hitDiceLabel(id)}</label>)}
      {ice.map(({ id, x, y }) => <label key={`ice-${id}`} className="check-field"><input type="checkbox" checked={iceTargets.includes(id)}
        onChange={(event) => setChosenIce(event.target.checked ? [...iceTargets, id] : iceTargets.filter((target) => target !== id))} />
        {t('Gelo', 'Ice')} · {x + 1}, {y + 1}</label>)}
    </fieldset> : selectAlly && delivery === 'touch' ? touchTarget : !area && !direct && <p>{t('Alvo', 'Target')} · {touchIce ? t('Gelo', 'Ice') : singleTarget?.name ?? '—'}</p>)}
    {bolts && <>
      <p className="quiet">{t('Sem teste. Cada dado diminui uma categoria e gera um projétil.', 'No Check. Each die steps down once and creates a bolt.')}</p>
      <p role="status">{t('Projéteis distribuídos', 'Bolts assigned')} · {bolts.reduce((sum, n) => sum + n, 0)} / {damageSteps + 1}</p>
      {targetIds.length > 1 && <div className="league-combat-fields">{targetIds.map((id, index) =>
        <label key={id} className="field">{t('Projéteis', 'Bolts')} · {eligible.find(target => target.id === id)?.name}
          <select value={bolts[index]} onChange={event => setAllocations({ ...allocations, [id]: Number(event.target.value) })}>
            {Array.from({ length: damageSteps + 1 }, (_, step) => <option key={step} value={step + 1}>{step + 1}</option>)}
          </select>
        </label>)}</div>}
    </>}
    {area && delivery !== 'aura' && profile?.kind === 'damage' && profile.targets.some(({ kind }) => kind === 'hero')
      && <p className="warning">{t('A área também atinge heróis do grupo.', 'The area also hits party Heroes.')}</p>}
    {!direct && !quickTouch && review}
  </details>
}

export function LeagueSpellResolution({ battle, targets, submit }: { battle: LeagueBattle; targets: GmEnemy[]; submit: Submit }) {
  const t = useT()
  const language = useLanguage()
  if (battle.pending?.kind !== 'cast') return null
  const { cast } = battle.pending
  const breath = cast.request.breath
  const hexes = hexChoicesForCast(battle, cast)
  const prior = battle.encounter.hexes?.find(row => row.heroId === cast.hero.id)
  const otherRoom = battle.awayHexes?.some(row => row.hero === cast.hero.id)
  const profile = leagueSpellResolutionProfile(cast)
  if (!profile) return null
  const move = 'move' in profile ? profile.move : undefined
  const luck = profile.resources.luck ?? 0
  const compact = !!luck && cast.damage?.groups.length === 1 && cast.damage.groups[0].dice.length > 2
    && cast.damage.groups[0].dice.every(chain => chain.length === 1)
  const crit = leagueSpellCritical(cast)
  const maintained = cast.maintenance && battle.focus?.[cast.hero.id]?.find(entry => entry.spell === cast.request.spell)
  const maintainingZap = maintained && maintained.spell === 'zap' ? maintained : undefined
  const maintainingCold = maintained && maintained.spell === 'frostburn' ? maintained : undefined
  const hold = cast.request.spell === 'hold'
  const budget = usesHitDice(cast.request.spell)
    ? planHitDice(cast.request.spell, cast.encounter, cast.request.targets, profile.sheet.level + (cast.request.effectSteps ?? 0), profile.sheet.level >= 2 ? cast.hero.id : undefined) : undefined
  const atRisk = cast.request.spell === 'shade' && profile.kind !== 'water' ? shadeRisk(battle, profile.targets) : []
  const fires = profile.kind === 'damage' && cast.request.spell === 'burn' && profile.mode !== 'damage'
    ? profile.targets.flatMap(target => {
      if (target.kind !== 'enemy' || !targets.some(enemy => enemy.id === target.id)) return []
      const fire = existingSpellFire(cast.encounter, target.id, cast.hero.id)
      return fire ? ['#' + target.id + ' · d' + (fire.die === 6 || cast.benefit === 'effect' ? 6 : 4)] : []
    }) : []
  const edge = profile.kind === 'restoration' ? 0 : profile.edgeBalance + Number(!!cast.valor)
  return <section className="league-combat-controls league-decision" aria-label={move ? t('Ataque da fera pendente', 'Pending Beast attack') : breath ? t('Sopro pendente', 'Pending breath') : t('Conjuração pendente', 'Pending Cast')}>
    <div className="league-decision-heading">
      <h3 className="league-cast-label"><Sparkles size={16} aria-hidden="true" />{profile.known ? displayName(language, profile.known.entry) : move?.names[Number(language === 'en')] ?? t('Sopro do Dragão', 'Breath Attack')}</h3>
      <p>{cast.hero.choices.name}{cast.request.quickening && t(' · Movimento', ' · Move')} · {castCheckLabel(profile, t)} · {move ? t('Ação da fera', 'Beast Action') : breath ? (breath.cost === 'move' ? t('Movimento', 'Move') : t('1 Ação', '1 Action')) : <>
        {cast.maintenance ? 1 + cast.request.damageSteps : profile.cost.mana + (profile.kind === 'restoration' ? profile.focusMana : 0)} Mana</>}
        {profile.cost.hp > 0 && ` + ${profile.cost.hp} ${t('PV', 'HP')}`}{!cast.check && !cast.outcome && edge !== 0 && (edge > 0 ? t(' · Vantagem', ' · Favor') : t(' · Desvantagem', ' · Hinder'))}
        {(!cast.check || cast.displacement) && displacedCast(cast.encounter, cast.request) && t(' · Deslocamento −d4', ' · Displacement −d4')}
        {(cast.request.focus || cast.maintenance) && ` · ${t('Concentração', 'Focus')}`}</p>
      {profile.kind === 'damage' && <small>
        {profile.damage && `${profile.damage.count}d${profile.damage.sides}`}{breath && '!'}{move && !!move.damage.bonus && ' + ' + move.damage.bonus}
        {move?.id === gasAttack && t(' · Falha → ½ dano', ' · Miss → ½ damage')}
        {move?.id === shockAttack && t(' · Sucesso por 5+ → Paralisado Cd4', ' · Pass by 5+ → Paralyzed Cd4')}{cast.blessed && t(' · Bênção +d4', ' · Bless +d4')}
        {'launch' in profile && profile.launch ? <>{profile.damage && ' · '}#{profile.launch.subject.enemyId} → {portalLabel(profile.launch.landing)}
          {profile.launch.hit ? t(' · Impacto', ' · Collision') : !profile.damage && t(' · Sem dano', ' · No damage')}</>
        : profile.push ? !!profile.targets.length && t('Empurrão de até ', 'Push up to ') + gmFormatMovement(profile.push, language === 'en')
          : (profile.mode !== 'damage' || maintainingZap || maintainingCold || cast.maintenance && cast.request.spell === 'leech') && <>{profile.damage && ' + '}{cast.request.spell === 'burn'
          ? t('Em Chamas', 'Burning') + (fires.length === profile.targets.length ? '' : cast.benefit === 'effect' ? ' Cd6' : ' Cd4')
          : cast.request.spell === 'adhere' ? t('Limo até ', 'Slime up to ') + (profile.sheet.level + (cast.request.effectSteps ?? 0))
            * (cast.benefit === 'effect' ? 2 : 1) + t(' DV · mover custa 1 Ação', ' HD · moving costs 1 Action')
          : cast.request.spell === 'sprout' ? t('Terreno difícil · Agarrar', 'Difficult Terrain · Grapple')
          : isHazardousGround(cast.request.spell) ? t('Terreno difícil · Em chamas d', 'Difficult Terrain · Burning d') +
            (cast.benefit === 'effect' ? cast.request.spell === 'erupt' ? '8' : t('6 · Contido', '6 · Restrained') : '6')
          : cast.request.spell === 'gas' ? t('Gás · Enjoado e Vulnerável', 'Gas · Sickened and Vulnerable')
          : cast.request.mirage ? <><MirageControls value={cast.request.mirage} /> · {portalLabel(cast.request.aim)}</>
          : cast.request.guise ? t('Aparência · ', 'Appearance · ') + cast.request.guise.map(id => displayName(language, gmCreatureById.get(id)!)).join(', ')
          : cast.request.spell === 'shrink' ? t('Reduz tamanho e dados de ataque', 'Reduce size and attack dice')
          : cast.request.spell === 'levitate' ? t('Altura · ', 'Height · ') + gmFormatMovement(liftFeet(cast.request), language === 'en')
          : cast.request.spell === 'shade' ? t('Escuridão · ', 'Darkness · ') + gmFormatMovement(rangeLimits.close, language === 'en')
          : isGlow(cast.request.spell) ? t('luz de ', 'light radius ') + gmFormatMovement(rangeLimits.near, language === 'en') + (cast.benefit === 'effect' ? t(' · Cego Cd4', ' · Blinded Cd4') : '')
          : cast.request.spell === 'fog' ? t('Névoa · Desvantagem em testes de visão', 'Fog · Hinder on sight Checks')
          : 'weapons' in profile && profile.weapons ? t('Destruir ', 'Destroy ') + profile.weapons.map(w => displayName(language, itemById.get(w.item)!)).join(', ')
          : cast.request.counter ? t('Contramágica · 1 por rodada', 'Counterspell · once per Round')
          : cast.request.spell === 'dispel' ? t('Dissipar · ', 'Dispel · ') + dispelPlan(battle, cast.hero.id, cast.request,
            profile.targets, profile.sheet.level + (cast.request.effectSteps ?? 0)).map(o => o.spell === 'petrification'
              ? t('Petrificação', 'Petrification') : displayName(language, spellById.get(o.spell)!)).join(', ')
          : voiceSpell(cast.request.spell) ? t('Comunicação', 'Communication')
          : cast.request.spell === 'doom' ? t('Sem recuperação de PV', 'Cannot regain HP') + (cast.benefit === 'effect' ? t(' · Vulnerável', ' · Vulnerable') : '')
          : cast.request.spell === 'leech' ? t('Cura ½ dos PV perdidos por alvo', 'Heal ½ HP lost per target')
          : cast.request.spell === 'frostburn' ? cast.benefit === 'effect' || maintainingCold?.intense
            ? t('Em chamas d6', 'Burning d6') : t('Em chamas d4 · −4 m', 'Burning d4 · −10 ft')
          : budget ? (hold ? t('Paralisia nesta rodada', 'Paralysis this Round') : t('Sono por 1 min', 'Asleep for 1 min')) + ' · ' + budget.total + '/' + budget.limit + t(' DV', ' HD')
          : cast.request.spell === 'zap' ? cast.benefit === 'effect' || maintainingZap?.paralysis ? t('Paralisado', 'Paralyzed') : t('Atordoado', 'Dazed')
          : cast.request.fearOf ? t('Medo de ', 'Afraid of ') + fearLabel(battle, cast.request.fearOf, t)
          : isAffliction(cast.request.spell) ? statusRules[afflictions[cast.request.spell]][language].name
          : cast.request.spell === 'guide' ? t('Vantagem nos testes de visão', 'Favor on sight-based Checks')
          : cast.request.earth ? cast.request.earth.operation === 'rough' ? t('Criar terreno difícil', 'Make Difficult Terrain')
            : cast.request.earth.operation === 'clear' ? t('Limpar terreno', 'Clear terrain') : t('Escavar e mover', 'Excavate and move')
          : cast.request.water === 'freeze' ? t('Congelar água', 'Freeze water') : t('Efeito', 'Effect')}</>}
      </small>}
      {fires.length > 0 && <small>{t('Uma chama por conjurador. Vale o maior dado.', 'One fire per caster. Keep the larger die.')} {fires.join(', ')}</small>}
      {budget && budget.total > budget.limit && <p className="warning">{t('Exige crítico', 'Crit required')} · {cast.request.targets
        .filter(id => !budget.affected(false).includes(id)).map(id => '#' + id).join(', ')}</p>}
      {cast.request.spell === 'tempo' && <small>{t('Velocidade ', 'Speed ')}{cast.request.faster ? '+' : '−'}
        {gmFormatMovement(Math.abs(tempoFeet(cast.request)), language === 'en')}</small>}
      {cast.request.portal && <strong>Portal · {portalLabel(cast.request.portal.first)} ↔ {portalLabel(cast.request.portal.exit)}
        {t(' · 1 Mana por criatura', ' · 1 Mana per being')}</strong>}
      {cast.request.willing && cast.request.spell === 'apoplex' && <small>{t('Em Fúria', 'Berserk')}{profile.sheet.countPerk('ungarmax') > 0 && t(' · +1 por dado de dano', ' · +1 per damage die')}</small>}
      {cast.request.spell === 'bless' && <small>{t('+d4 nas Resistências', '+d4 to Saves')}</small>}
      <ConditionRelief spell={cast.request.spell} />
      {profile.kind === 'damage' && profile.damage && !cast.check && profile.targets.map(target => target.kind === 'enemy' &&
        <PrecisionPreview key={target.id} battle={battle} target={target.id} numbered={profile.targets.length > 1} />)}
      {profile.kind === 'damage' && cast.request.delivery === 'touch' && profile.targets.map(target => target.kind === 'enemy' &&
        <StickyWarning key={target.id} battle={battle} hero={cast.hero.id} target={target.id} />)}
      {cast.request.beast && <strong>{displayName(language, gmDruidProfile({ profileId: cast.request.beast, variant: cast.request.variant ?? 0 })!.profile)}</strong>}
      {!!atRisk.length && <strong>{t('Cegueira no grupo · ', 'Party blindness · ')}{atRisk.join(', ')}</strong>}
      {profile.kind === 'restoration' && <p>{t('Alvos', 'Targets')} · {profile.targets.map(target => target.name).join(', ')}</p>}
      {cast.request.spell === 'gust' && disperseGas(cast.encounter, fieldFootprint(cast.encounter, cast.hero.id, cast.request)) !== cast.encounter &&
        <strong>{t('Dispersar gás', 'Disperse gas')}</strong>}
      {!cast.request.mirage && (isSpellField(cast.request.spell) || cast.request.spell === 'gust') && cast.request.aim && <p>{t('Área', 'Area')} · {cast.request.aim.x + 1}, {cast.request.aim.y + 1}</p>}
      {profile.kind === 'damage' && !!profile.targets.length && <p>{t('Alvos', 'Targets')} · {profile.targets.flatMap(target => {
        if (target.kind === 'hero') return battle.heroes.find(hero => hero.id === target.id)?.choices.name ?? []
        if (target.kind === 'ice') return t('Gelo', 'Ice')
        const enemy = targets.find(enemy => enemy.id === target.id)
        return enemy ? `#${target.id} · ${enemy.name}` : []
      }).join(', ') || '—'}</p>}
    </div>
    {(cast.check || cast.damage) && <div className="league-cast-roll">
      {cast.check && <DiceResults result={cast.check}
        bonusDie={cast.blessing ? { label: t('Bênção', 'Bless'), face: cast.blessing, sides: 4 } : undefined} penaltyDie={cast.displacement && allTargetsDisplaced(cast)
        ? { label: t('Deslocamento', 'Displacement'), face: cast.displacement, sides: 4 } : undefined} />}
      {cast.displacement && !allTargetsDisplaced(cast) && <strong>{t('Deslocamento', 'Displacement')} · −d4 ({cast.displacement}) = {targetTotal(cast)}</strong>}
      {cast.check && profile.kind !== 'restoration' && <strong role="status">{profile.antimagic
        || checkTotal(cast) < profile.source.difficulty!
        ? t('Falha', 'Failure') : crit ? t('Crítico', 'Critical') : t('Sucesso', 'Success')}</strong>}
      {cast.damage && <LeagueDamageDice roll={cast.damage} compact={compact} />}
    </div>}
    <div className="league-party-actions">
      {cast.outcome ? <>
        {hexes.length > 0 && <>
          <small>{t('Maldição · Efeito contínuo sem Concentração.', 'Hex · Continual effect without Focus.')}
            {(otherRoom || prior && hexes.some(id => id !== prior.enemyId)) && (profile.sheet.level >= 4
              ? t(' Trocar de alvo transfere os efeitos anteriores.', ' Switching targets transfers earlier effects.')
              : t(' Trocar de alvo encerra a Maldição anterior.', ' Switching targets ends the previous Hex.'))}</small>
          {hexes.map(id => <Button key={id} variant="contained" onClick={() => submit({ kind: 'cast-apply', hex: id })}>
            {t('Amaldiçoar', 'Hex')} #{id} · {targets.find(enemy => enemy.id === id)?.name}</Button>)}
        </>}
        <Button variant={hexes.length ? 'outlined' : 'contained'} onClick={() => submit({ kind: 'cast-apply' })}>{hexes.length
          ? t('Aplicar sem Maldição', 'Apply without Hex') : move ? t('Aplicar ataque', 'Apply attack') : breath ? t('Aplicar sopro', 'Apply breath') : t('Aplicar Conjuração', 'Apply Cast')}</Button>
        {!!luck && cast.damage && <DamageRerolls roll={cast.damage} compact={compact}
          reroll={face => submit({ kind: 'cast-reroll-damage', ...face })} />}
        {!cast.check && !cast.damage && <Button onClick={() => submit({ kind: 'cast-cancel' })}>{move ? t('Cancelar ataque', 'Cancel attack') : breath ? t('Cancelar sopro', 'Cancel breath') : t('Cancelar Conjuração', 'Cancel Cast')}</Button>}
      </> : !cast.check ? <>
        <Button variant="contained" onClick={() => submit({ kind: 'cast-roll', choice: 'roll' })}>{move ? t('Rolar ataque', 'Roll attack') : breath ? t('Rolar sopro', 'Roll breath') : t('Rolar Conjuração', 'Roll Cast')}</Button>
        {profile.kind !== 'restoration' && !profile.antimagic && <StudyRoll hero={cast.hero} edge={edge} roll={() => submit({ kind: 'cast-roll', choice: 'study' })} />}
        {edge >= -1 && edge <= 0 && <Button disabled={!rollLeagueSpellCheck(cast, 'favor')} onClick={() => submit({ kind: 'cast-roll', choice: 'favor' })}>
          {edge < 0
            ? t('Usar Sorte · 1 · Cancelar Desvantagem', 'Spend Luck · 1 · Cancel Hinder')
            : t('Usar Sorte · 1 · Vantagem', 'Spend Luck · 1 · Favor')}
        </Button>}
        <Button onClick={() => submit({ kind: 'cast-cancel' })}>{move ? t('Cancelar ataque', 'Cancel attack') : breath ? t('Cancelar sopro', 'Cancel breath') : t('Cancelar Conjuração', 'Cancel Cast')}</Button>
      </> : <>
        {crit ? <>
          <Button onClick={() => submit({ kind: 'cast-accept', benefit: 'luck' })}>{gainLuckLabel(t, cast.hero)}</Button>
          {knackLabel(t, cast.hero) && <small>{t('Outros benefícios', 'Other benefits')}{knackLabel(t, cast.hero)}</small>}
          {profile.kind === 'damage' && profile.damage && <Button variant="contained"
            aria-label={t('Somar atributo ao dano', 'Add Stat to damage') + ' · +' + leagueSpellCriticalBonus(cast, profile)}
            onClick={() => submit({ kind: 'cast-accept', benefit: 'damage' })}>
            +{leagueSpellCriticalBonus(cast, profile)} {t('de dano', 'damage')}</Button>}
          {profile.kind === 'damage' && profile.mode !== 'damage' && leagueSpellHasCriticalEffect(cast.request.spell)
            && <Button variant="contained" onClick={() => submit({ kind: 'cast-accept', benefit: 'effect' })}>
            {budget ? t('Dobrar o nível', 'Double level') + ' · ' + budget.critical + t(' DV', ' HD')
              : cast.request.spell === 'adhere' ? t('Dobrar o nível · ', 'Double level · ') + 2 * (profile.sheet.level + (cast.request.effectSteps ?? 0)) + t(' DV', ' HD')
              : cast.request.spell === 'shrink' ? t('Cd6 rodadas sem Concentração', 'Cd6 rounds without Focus')
              : cast.request.spell === 'erupt' ? t('Magma · Em chamas d8', 'Magma · Burning d8')
              : cast.request.spell === 'goop' ? t('Lodo · Conter', 'Goo · Restrain')
              : cast.request.spell === 'gas' ? t('1 hora sem Concentração', '1 hour without Focus')
              : cast.request.spell === 'light' ? t('Cegar · Cd4', 'Blind · Cd4')
              : cast.request.spell === 'doom' ? t('Tornar Vulnerável', 'Make Vulnerable')
              : isAffliction(cast.request.spell) || soundSpell(cast.request.spell) || cast.request.spell === 'morph' ? t('Duração contínua sem Concentração', 'Continual without Focus')
              : cast.request.spell === 'guide' ? t('Marcar por 1 minuto sem Concentração', 'Guide for 1 minute without Focus')
              : cast.request.spell === 'frostburn' ? t('d6 sem lentidão', 'd6 without slow')
              : cast.request.spell === 'burn' ? t('Começar as chamas em Cd6', 'Start Burning at Cd6')
              : t('Paralisar', 'Paralyze')}</Button>}
        </> : <Button variant="contained" onClick={() => submit({ kind: 'cast-accept' })}>{t('Confirmar teste', 'Confirm Check')}</Button>}
        {profile.kind !== 'restoration' && !profile.antimagic && <Button disabled={!luck} onClick={() => submit({ kind: 'cast-roll', choice: 'reroll-d20' })}>{t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>}
        {cast.blessing && <Button disabled={!luck} onClick={() => submit({ kind: 'cast-roll', choice: 'reroll-d4' })}>{t('Rerrolar d4 · 1 Sorte', 'Reroll d4 · 1 Luck')}</Button>}
        {cast.displacement && profile.kind !== 'restoration' && !profile.antimagic && <Button disabled={!luck}
          onClick={() => submit({ kind: 'cast-roll', choice: 'reroll-d4' })}>{t('Rerrolar d4 · 1 Sorte', 'Reroll d4 · 1 Luck')}</Button>}
        {profile.kind !== 'restoration' && !profile.antimagic && cast.check.groups[0].edge && <Button disabled={!luck} onClick={() => submit({ kind: 'cast-roll', choice: 'reroll-d6' })}>
          {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}
        </Button>}
      </>}
    </div>
  </section>
}

function ConditionRelief({ spell }: { spell: string }) {
  const t = useT()
  if (spell !== 'cure' && spell !== 'hymn') return null
  return <p>{spell === 'cure'
    ? t('Remove as condições Cego e Enjoado e protege contra ambas.', 'Clears Blinded and Sickened and grants immunity to both.')
    : t('Remove as condições Em Fúria e Amedrontado e protege contra ambas.', 'Clears Berserk and Frightened and grants immunity to both.')}
    {' '}<strong>{t('Não recupera PV.', 'Does not restore HP.')}</strong></p>
}

function castCheckLabel(profile: NonNullable<ReturnType<typeof leagueSpellResolutionProfile>>, t: ReturnType<typeof useT>) {
  if (profile.kind === 'restoration' && profile.gear) return t('Sem teste', 'No Check')
  if ('move' in profile) {
    const skill = profile.sheet.skillList.find(s => s.id === profile.source.id)!
    return t(skill.name, englishSkills[skill.id]) + ' ' + skill.difficulty
  }
  if (!profile.known) return (profile.source.id === 'fortitude' ? t('Fortitude', 'Endure') : t('Vontade', 'Will')) + ' ' + profile.source.difficulty
  const threshold = spellSlingerThreshold(profile.sheet.heroClass?.id, profile.sheet.level)
  const difficulty = `${t('Dificuldade', 'Difficulty')} ${profile.source.difficulty}`
    + (threshold < 20 ? t(' · Crítico ', ' · Critical ') + threshold + '+' : '')
  if (profile.kind !== 'restoration' && profile.antimagic) return t('Falha por antimagia', 'Fails in antimagic')
  if (profile.kind === 'water') return profile.water.occupied ? difficulty : t('Sem teste', 'No Check')
  if (profile.kind === 'damage' && (profile.bolts || profile.targets.every(({ kind }) => kind === 'ice'))) return t('Sem teste', 'No Check')
  return profile.kind === 'damage' && (!profile.push || profile.targets.some(({ kind }) => kind === 'enemy'))
    ? difficulty : t('Alvos dispostos', 'Willing targets')
}
