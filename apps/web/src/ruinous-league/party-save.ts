import { validHandsLog, type HandsReceipt } from './lay-hands'
import { type Anger, validAnger, validTimers, type PotionTimer } from './potion-time'
import { ageBonus } from './spell-leech'
import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { decodeDraftChoices } from '@vagabond/domain/decisions-codec'
import { isGmEncounter, isGmTimedEffects } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmTimedEffect } from '@vagabond/domain/gm-table'
import { leagueMaxLevel, withLeagueProgress } from './advancement'
import { isRoadState } from './road-state'
import type { RoadState } from './road-state'
import { isExpedition, isExpeditionSummary } from './expedition-xp'
import type { Expedition, ExpeditionSummary } from './expedition-xp'
import { isLeagueRecovery, readLeagueBattle, savedEurekaHero } from './combat-save'
import type { LeagueBattle } from './combat-round'
import type { RecoveryReceipt } from './recovery-potions'
import { readExploration, restoreLeagueEncounterTables } from './exploration'
import type { Exploration } from './exploration'
import { dateStudyGain, leagueDate, nextLeagueDawn } from './town-time'
import packagedDungeons from './dungeon-layouts.json' with { type: 'json' }

export const partySaveKey = 'vagabond-ruinous-league'
const recoveryKey = partySaveKey + '-recovery'
export type StudiedBatch = { count: number; expiresAt: number }
export type PartyHero = { id: number; anger?: Anger; potions?: PotionTimer[]; choices: Decisions; lodgingDay?: number; studied?: StudiedBatch[]; travelShifts?: number; fallen?: true;
  ageing?: GmTimedEffect[]; stoneCurse?: { endsCondition: boolean; castHD?: number }; sickness?: GmTimedEffect[]; dungeonDeathDawn?: number; lastBreatherShift?: number }
export type ExpeditionSickness = { shift: number; hits: { hero: number; name: string; damage: number; fallen: boolean }[] }
export type ExpeditionRegeneration = { shift: number; healing: { hero: number; name: string; restored: number }[] }
export const ruinsDistance = 8
export type PartySave = { version: 1; heroes: PartyHero[]; elapsedShifts: number; distanceFromTown: number;
  road?: RoadState; expedition?: Expedition; lastExpedition?: ExpeditionSummary; battle?: LeagueBattle; lastEncounter?: GmEncounter;
  exploration?: Exploration;
  sicknessRandom?: number; lastSickness?: ExpeditionSickness; recoveryRandom?: number; lastHands?: HandsReceipt; lastRecovery?: RecoveryReceipt;
  lastRegeneration?: ExpeditionRegeneration; lastDawn?: ExpeditionRegeneration }
export type PartyRead = { raw: string | null; party?: PartySave; error?: 'invalid' | 'storage' }
const emptyParty = (): PartySave => ({ version: 1, heroes: [], elapsedShifts: 0, distanceFromTown: 0 })

export function eligiblePartyHero(choices: Decisions, sheet: Character) {
  return sheet.level >= 1 && sheet.level <= leagueMaxLevel && canBackUpCharacter(sheet, choices)
}

function readHero(value: unknown, eureka?: { hero: unknown; shift: number }): PartyHero | undefined {
  if (!value || typeof value !== 'object' || !('id' in value) || typeof value.id !== 'number'
    || !Number.isSafeInteger(value.id) || value.id < 1 || !('choices' in value)) return
  const lodgingDay = 'lodgingDay' in value ? value.lodgingDay : undefined
  if (lodgingDay !== undefined && (typeof lodgingDay !== 'number' || !Number.isSafeInteger(lodgingDay) || lodgingDay < 1)) return
  const travelShifts = 'travelShifts' in value ? value.travelShifts : undefined
  if (travelShifts !== undefined && (typeof travelShifts !== 'number' || !Number.isSafeInteger(travelShifts) || travelShifts < 0)) return
  const lastBreatherShift = 'lastBreatherShift' in value ? value.lastBreatherShift : undefined
  if (lastBreatherShift !== undefined && (typeof lastBreatherShift !== 'number' || !Number.isSafeInteger(lastBreatherShift) || lastBreatherShift < 0)) return
  const fallen = 'fallen' in value ? value.fallen : undefined
  if (fallen !== undefined && fallen !== true) return
  const dungeonDeathDawn = 'dungeonDeathDawn' in value ? value.dungeonDeathDawn : undefined
  if (dungeonDeathDawn !== undefined && (fallen !== true || typeof dungeonDeathDawn !== 'number'
    || !Number.isSafeInteger(dungeonDeathDawn) || dungeonDeathDawn < 1 || nextLeagueDawn(dungeonDeathDawn - 1) !== dungeonDeathDawn)) return
  const stoneCurse = 'stoneCurse' in value ? value.stoneCurse : undefined
  if (stoneCurse !== undefined && (!stoneCurse || typeof stoneCurse !== 'object'
    || !('endsCondition' in stoneCurse) || typeof stoneCurse.endsCondition !== 'boolean')) return
  const castHD = stoneCurse && 'castHD' in stoneCurse ? stoneCurse.castHD : undefined
  if (castHD !== undefined && (typeof castHD !== 'number' || !Number.isSafeInteger(castHD) || castHD < 0 || castHD > 1000)) return
  const ageing = 'ageing' in value ? value.ageing : undefined
  if (ageing !== undefined && (!isGmTimedEffects(ageing) || !ageing.every(effect => ageBonus([effect]) && effect.remaining
    && effect.remaining <= 36 && Object.keys(effect).every(key => ['id', 'name', 'timing', 'remaining'].includes(key))))) return
  const sickness = 'sickness' in value ? value.sickness : undefined
  const ailments = sickness === undefined ? [] : Array.isArray(sickness) ? sickness : [sickness]
  if (!isGmTimedEffects(ailments) || ailments.some((effect) => !effect.sicknessDamage)
    || new Set(ailments.map(({ sicknessDamage }) => sicknessDamage?.countdownOnly ? 'venom' : sicknessDamage?.poison === true)).size !== ailments.length) return
  const choices = decodeDraftChoices(value.choices, 2)
  if (!choices) return
  const sheet = deriveCharacter(choices)
  if (!eligiblePartyHero(choices, sheet)
    || dungeonDeathDawn !== undefined && choices.tracking?.hp !== 0) return
  const anger = 'anger' in value ? value.anger : undefined
  if (anger !== undefined && !validAnger(anger)) return
  const potions = 'potions' in value ? value.potions : undefined
  if (potions !== undefined && !validTimers(potions, choices.tracking?.activePotions, choices.tracking?.potionForm)) return
  let studied: StudiedBatch[] | undefined
  if ('studied' in value && value.studied !== undefined) {
    if (!Array.isArray(value.studied) || !value.studied.every(studiedBatch)) return
    studied = value.studied
    const missing = (choices.tracking?.counters?.study ?? 0) - studied.reduce((sum, batch) => sum + batch.count, 0)
    if (missing === 1 && eureka?.hero === value.id && sheet.heroClass?.id === 'alchemist' && sheet.level >= 2
      && Number.isSafeInteger(eureka.shift + 4)) {
      studied = dateStudyGain({ id: value.id, choices, studied }, eureka.shift).studied
    } else if (missing !== 0) return
  }
  return { id: value.id, choices: withLeagueProgress(choices), ...(potions && { potions }), ...(anger && { anger }), lodgingDay, studied, travelShifts, lastBreatherShift, fallen, dungeonDeathDawn,
    ...(stoneCurse && { stoneCurse: { endsCondition: !!stoneCurse.endsCondition, ...(castHD !== undefined && { castHD }) } }),
    ...(ageing && { ageing }), sickness: ailments.length ? ailments : undefined }
}

function studiedBatch(value: unknown): value is StudiedBatch {
  return !!value && typeof value === 'object' && 'count' in value && typeof value.count === 'number'
    && Number.isSafeInteger(value.count) && value.count > 0 && 'expiresAt' in value && typeof value.expiresAt === 'number'
    && Number.isSafeInteger(value.expiresAt) && value.expiresAt > 0
}

function isExpeditionSickness(value: unknown, shift: number): value is ExpeditionSickness {
  return !!value && typeof value === 'object' && 'shift' in value && value.shift === shift
    && 'hits' in value && Array.isArray(value.hits) && value.hits.length > 0
    && value.hits.every((hit: unknown) => !!hit && typeof hit === 'object' && 'hero' in hit && typeof hit.hero === 'number'
      && Number.isSafeInteger(hit.hero) && hit.hero > 0 && 'name' in hit && typeof hit.name === 'string'
      && 'damage' in hit && typeof hit.damage === 'number' && Number.isSafeInteger(hit.damage) && hit.damage > 0
      && 'fallen' in hit && typeof hit.fallen === 'boolean')
}

function isExpeditionRegeneration(value: unknown, shift: number): value is ExpeditionRegeneration {
  return !!value && typeof value === 'object' && 'shift' in value && value.shift === shift
    && 'healing' in value && Array.isArray(value.healing) && value.healing.length > 0
    && value.healing.every((hit: unknown) => !!hit && typeof hit === 'object' && 'hero' in hit && typeof hit.hero === 'number'
      && Number.isSafeInteger(hit.hero) && hit.hero > 0 && 'name' in hit && typeof hit.name === 'string'
      && 'restored' in hit && typeof hit.restored === 'number' && Number.isSafeInteger(hit.restored) && hit.restored > 0)
}

export function readPartySave(): PartyRead {
  return readSlot(partySaveKey)
}

export function readRecovery() {
  const snapshot = readSlot(recoveryKey)
  return snapshot.raw && snapshot.party ? snapshot.party : undefined
}

// The normal loader validates the serialized form, including pending decisions.
// A malformed or superseded save must never displace a usable recovery copy.
export function rememberParty(raw: string) {
  try {
    if (localStorage.getItem(recoveryKey) === raw) return
    const saved = readPartySave()
    if (saved.raw === raw && saved.party && localStorage.getItem(partySaveKey) === raw)
      localStorage.setItem(recoveryKey, raw)
  } catch { /* The main save takes priority on devices with limited space. */ }
}

function readSlot(key: string): PartyRead {
  let raw: string | null
  try { raw = localStorage.getItem(key) } catch { return { raw: null, error: 'storage' } }
  if (raw === null) return { raw, party: emptyParty() }
  try {
    const saved: unknown = JSON.parse(raw)
    if (saved && typeof saved === 'object' && 'version' in saved && saved.version === 1
      && 'heroes' in saved && Array.isArray(saved.heroes)) {
      const elapsedShifts = 'elapsedShifts' in saved ? saved.elapsedShifts : 0
      if (typeof elapsedShifts !== 'number' || !Number.isSafeInteger(elapsedShifts) || elapsedShifts < 0) return { raw, error: 'invalid' }
      const distanceFromTown = 'distanceFromTown' in saved ? saved.distanceFromTown : 0
      if (typeof distanceFromTown !== 'number' || !Number.isFinite(distanceFromTown) || distanceFromTown < 0 || distanceFromTown > ruinsDistance) {
        return { raw, error: 'invalid' }
      }
      const eureka = { hero: 'battle' in saved && savedEurekaHero(saved.battle), shift: elapsedShifts }
      const heroes = saved.heroes.map(hero => readHero(hero, eureka))
      if (heroes.every((hero) => hero !== undefined) && heroes.every((hero) => (hero.travelShifts ?? 0) <= elapsedShifts
        && (hero.lastBreatherShift ?? 0) <= elapsedShifts
        && (hero.dungeonDeathDawn ?? 0) <= nextLeagueDawn(elapsedShifts))
        && new Set(heroes.map(({ id }) => id)).size === heroes.length) {
        const road = 'road' in saved ? saved.road : undefined
        if (road !== undefined && !isRoadState(road, heroes.map(({ id }) => id), ruinsDistance)) return { raw, error: 'invalid' }
        const expedition = 'expedition' in saved ? saved.expedition : undefined
        const lastExpedition = 'lastExpedition' in saved ? saved.lastExpedition : undefined
        if (expedition !== undefined && !isExpedition(expedition, elapsedShifts)
          || lastExpedition !== undefined && !isExpeditionSummary(lastExpedition, elapsedShifts)) return { raw, error: 'invalid' }
        const battle = 'battle' in saved && saved.battle !== undefined ? readLeagueBattle(saved.battle, heroes, readHero) : undefined
        if ('battle' in saved && saved.battle !== undefined && (!battle || distanceFromTown !== ruinsDistance || road?.pending)) return { raw, error: 'invalid' }
        const exploration = 'exploration' in saved && saved.exploration !== undefined ? readExploration(saved.exploration, heroes) : undefined
        if ('exploration' in saved && saved.exploration !== undefined && (!exploration
          || !exploration.outside && (distanceFromTown !== ruinsDistance || road?.pending)
          || battle && (exploration.outside || exploration.check || exploration.trap || exploration.tracking || exploration.pickpocket || exploration.knock || exploration.collapse
            || battle.encounter.id !== exploration.current))) return { raw, error: 'invalid' }
        const collapse = exploration?.collapse
        if (exploration?.cycle && exploration.cycle.day > leagueDate(elapsedShifts).day) return { raw, error: 'invalid' }
        if (exploration?.conclusion && exploration.conclusion.completedAt > elapsedShifts) return { raw, error: 'invalid' }
        if (collapse && (collapse.returned ? collapse.dawn > elapsedShifts
          : collapse.dawn !== nextLeagueDawn(elapsedShifts) || heroes.some(({ fallen }) => !fallen))) return { raw, error: 'invalid' }
        const lastEncounter = 'lastEncounter' in saved ? saved.lastEncounter : undefined
        if (lastEncounter !== undefined && !isGmEncounter(lastEncounter)) return { raw, error: 'invalid' }
        const sicknessRandom = 'sicknessRandom' in saved ? saved.sicknessRandom : undefined
        if (sicknessRandom !== undefined && (typeof sicknessRandom !== 'number' || !Number.isInteger(sicknessRandom)
          || sicknessRandom < 1 || sicknessRandom > 0xffff_ffff)) return { raw, error: 'invalid' }
        const lastSickness = 'lastSickness' in saved ? saved.lastSickness : undefined
        if (lastSickness !== undefined && !isExpeditionSickness(lastSickness, elapsedShifts)) return { raw, error: 'invalid' }
        const recoveryRandom = 'recoveryRandom' in saved ? saved.recoveryRandom : undefined
        if (recoveryRandom !== undefined && (typeof recoveryRandom !== 'number' || !Number.isInteger(recoveryRandom)
          || recoveryRandom < 1 || recoveryRandom > 0xffff_ffff)) return { raw, error: 'invalid' }
        const lastHands = 'lastHands' in saved ? saved.lastHands : undefined
        if (lastHands !== undefined && (!validHandsLog(lastHands) || lastHands.cost || lastHands.creature)) return { raw, error: 'invalid' }
        const lastRecovery = 'lastRecovery' in saved ? saved.lastRecovery : undefined
        if (lastRecovery !== undefined && !isLeagueRecovery(lastRecovery)) return { raw, error: 'invalid' }
        const lastDawn = 'lastDawn' in saved ? saved.lastDawn : undefined
        if (lastDawn !== undefined && !isExpeditionRegeneration(lastDawn, elapsedShifts)) return { raw, error: 'invalid' }
        const lastRegeneration = 'lastRegeneration' in saved ? saved.lastRegeneration : undefined
        if (lastRegeneration !== undefined && !isExpeditionRegeneration(lastRegeneration, elapsedShifts)) return { raw, error: 'invalid' }
        // Older versions could discard Shock's Cd4 at dawn while leaving
        // the automatically recorded paralysis on a resurrected character.
        const returned = !battle && !distanceFromTown && lastDawn?.shift === elapsedShifts
          && lastEncounter?.enemies.some(enemy => enemy.profileId === 'electric-eel')
          ? heroes.map(hero => {
            const tracking = hero.choices.tracking
            if (hero.sickness || hero.fallen || !tracking?.conditions?.some(c => c.id === 'paralyzed' && !c.note)
              || !lastDawn.healing.some(h => h.hero === hero.id && h.name === hero.choices.name.trim())) return hero
            return { ...hero, choices: { ...hero.choices, tracking: { ...tracking,
              conditions: tracking.conditions.filter(c => c.id !== 'paralyzed' || c.note) } } }
          }) : heroes
        return { raw, party: { version: 1, heroes: returned, elapsedShifts, distanceFromTown, road, expedition, lastExpedition, battle, lastEncounter,
          exploration: exploration && restoreLeagueEncounterTables(exploration, packagedDungeons),
          sicknessRandom, lastSickness, recoveryRandom, lastHands, lastRecovery, lastRegeneration, lastDawn } }
      }
    }
  } catch { /* Preserve the unreadable save until the player explicitly deletes it. */ }
  return { raw, error: 'invalid' }
}

export function saveParty(expected: string | null, party?: PartySave): PartyRead {
  try {
    if (localStorage.getItem(partySaveKey) !== expected) return readPartySave()
    const raw = party ? JSON.stringify(party) : null
    if (raw === null) {
      localStorage.removeItem(recoveryKey)
      localStorage.removeItem(partySaveKey)
    } else {
      try { localStorage.setItem(partySaveKey, raw) } catch (error) {
        // Only sacrifice a redundant copy, never the sole readable slot.
        if (!(error instanceof DOMException) || error.name !== 'QuotaExceededError'
          || !expected || localStorage.getItem(recoveryKey) !== expected || localStorage.getItem(partySaveKey) !== expected) throw error
        localStorage.removeItem(recoveryKey)
        try { localStorage.setItem(partySaveKey, raw) } catch (retryError) {
          rememberParty(expected)
          throw retryError
        }
      }
    }
    if (localStorage.getItem(partySaveKey) !== raw) return readPartySave()
    return { raw, party: party ?? emptyParty() }
  } catch {
    return { raw: expected, error: 'storage' }
  }
}
