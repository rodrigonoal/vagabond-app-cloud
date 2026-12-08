import { gmLimits, isGmEncounter } from '@vagabond/domain/gm-table'
import { maxBackupBytes, readCharacterBackup } from '@vagabond/domain/backup'
import { catalogVersion, procedures } from './catalog'
import type { ProcedureId } from './catalog'
import { advance, initialState, isEncounterEnding, isGuardhouseVersion, outcomes, sessionCriteria, usesCompanySize } from './engine'
import type { Command, Outcome, SessionCriterion, SoloState } from './engine'
import { isPace } from './travel'
import { icemarkLocationHex } from './icemark-world'
import { isCheckRoll } from './checks'
import { secretPassage } from './icemark-dungeons'
import { isDungeonRest } from './journey'
import { isHazardActors, isHazardSetup } from './hazards'
import { treatmentSupplies } from './icemark-urban'
import type { TreatmentSupply } from './icemark-urban'
import { isSewerKin } from './icemark-sewers'
import { isCastDamage, isCastKey, isTacticalCast } from './spell-cast'
import { isAttackCheck, isAttackKey, isConsecratableWeapon, isCriticalBenefit } from './hero-attack'
import { isMediationApproach } from './icemark-diplomacy'
import { isHuntTerrain, isWildGame } from './hunting'
import { isOpposition } from './opposition'
import { combatTerrains, isCombatCell, isCombatDestination, isCombatDisplacement, isCombatStep } from './combat-movement'
import { ancestries } from '@vagabond/rulebook/people'
import { serializeSheet } from '../export/sheet'
import { repairRecruitPerks } from './recruits'

export const storageKey = 'vagabond-solo-library-v1'
export const draftLink = 'local-sheet'
export const isLocalSheetLink = (value: string) => value === draftLink || /^local-sheet-[a-f0-9]{8}$/.test(value)

export function localSheetLink(name: string, ancestry?: string, heroClass?: string) {
  const identity = JSON.stringify([name.trim().toLowerCase(), ancestry, heroClass])
  let hash = 2166136261
  for (const character of identity) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619)
  return draftLink + '-' + (hash >>> 0).toString(16).padStart(8, '0')
}
export const maxSoloBytes = 4 * 1024 * 1024
const campaignLimit = 32
const heroLimit = 48
const commandLimit = 6000

export type CampaignRecord = { id: string; name: string; archived: boolean; commands: Command[]; icemarkReputation?: true; origin?: string }
export type HeroFile = { id: string; content: string }
export type Library = { campaigns: CampaignRecord[]; heroes: HeroFile[]; active?: string }
export const emptyLibrary = (): Library => ({ campaigns: [], heroes: [] })

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const bounded = (value: unknown, limit: number): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= limit
const id = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,60}$/i.test(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const fit = (value: string, limit: number) => value.length <= limit && new TextEncoder().encode(value).length <= limit

export function decodeCommand(value: unknown): Command | undefined {
  if (!object(value)) return
  switch (value.type) {
    case 'mediationTerms':
      if (isMediationApproach(value.approach) && (value.approach === 'trade' ? id(value.payer) : value.payer === undefined)) {
        return { type: 'mediationTerms', approach: value.approach, payer: value.payer as string | undefined }
      }
      return
    case 'xryBet':
      if (id(value.hero) && id(value.key) && integer(value.silver, 5, 20)) {
        return { type: 'xryBet', hero: value.hero, key: value.key, silver: value.silver }
      }
      return
    case 'weaponCargo':
      if ((value.action === 'take' || value.action === 'bless') && id(value.hero) && id(value.key)) {
        return { type: 'weaponCargo', action: value.action, hero: value.hero, key: value.key }
      }
      return
    case 'plunderCargo':
      if (id(value.hero) && id(value.key)) return { type: 'plunderCargo', hero: value.hero, key: value.key }
      return
    case 'relicCustody':
      if ((value.action === 'take' || value.action === 'deposit') && id(value.hero) && id(value.key)) {
        return { type: 'relicCustody', action: value.action, hero: value.hero, key: value.key }
      }
      return
    case 'missingEscort':
      if (typeof value.escort === 'boolean') return { type: 'missingEscort', escort: value.escort }
      return
    case 'fugitiveRelocate':
      if (id(value.site) && icemarkLocationHex(value.site)) return { type: 'fugitiveRelocate', site: value.site }
      return
    case 'redSearch':
      if (Array.isArray(value.faces) && value.faces.length > 0 && value.faces.length <= 159 && value.faces.every(face => integer(face, 1, 10))) {
        return { type: 'redSearch', faces: value.faces }
      }
      return
    case 'redDirection':
      if (integer(value.direction, 1, 6) && integer(value.distance, 1, 6)) return { type: 'redDirection', direction: value.direction, distance: value.distance }
      return
    case 'woodCheck':
      if (isCheckRoll(value.roll) && value.roll.kind === 'woodcutting' && Array.isArray(value.assistants) && value.assistants.length <= 12 && value.assistants.every(id)) {
        return { type: 'woodCheck', roll: value.roll, assistants: value.assistants }
      }
      return
    case 'woodSave':
      if (isCheckRoll(value.roll) && value.roll.kind === 'woodTrouble') return { type: 'woodSave', roll: value.roll }
      return
    case 'woodReview':
      if (id(value.key) && integer(value.dust, 0, 1)) return { type: 'woodReview', key: value.key, dust: value.dust }
      return
    case 'forageSickle':
    case 'woodAxe':
      if (id(value.key) && id(value.hero)) return { type: value.type, hero: value.hero, key: value.key }
      return
    case 'herbSurvey':
    case 'forageTrouble':
      if (integer(value.face, 1, 10)) return { type: value.type, face: value.face }
      return
    case 'forageHerb':
      if (Array.isArray(value.faces) && value.faces.length === 2 && value.faces.every(face => integer(face, 1, 10)))
        return { type: 'forageHerb', faces: value.faces }
      return
    case 'forageYield':
      if (id(value.key) && integer(value.face, 1, 6) && (value.dust === undefined || integer(value.dust, 0, 1)))
        return { type: 'forageYield', key: value.key, face: value.face, dust: value.dust }
      return
    case 'forageNote':
      if (bounded(value.note, 1000)) return { type: 'forageNote', note: value.note.trim() }
      return
    case 'sewerChoice':
      if (value.choice === 'paid' && id(value.payer) && id(value.key) && value.kin === undefined)
        return { type: 'sewerChoice', choice: value.choice, payer: value.payer, key: value.key }
      if ((value.choice === 'fight' || value.choice === 'withdraw') && value.payer === undefined && value.key === undefined
        && (value.kin === undefined || isSewerKin(value.kin))) return { type: 'sewerChoice', choice: value.choice, kin: value.kin }
      return
    case 'tunnelChoice':
      if (value.payer === undefined && value.key === undefined) return { type: 'tunnelChoice' }
      if (id(value.payer) && id(value.key)) return { type: 'tunnelChoice', payer: value.payer, key: value.key }
      return
    case 'startIcemark':
      if (id(value.site) && icemarkLocationHex(value.site) && (value.urbanSettlements === undefined || value.urbanSettlements === true))
        return { type: 'startIcemark', site: value.site, ...(value.urbanSettlements && { urbanSettlements: true }) }
      return
    case 'begin':
      if (typeof value.id !== 'string' || !Object.hasOwn(procedures, value.id)
        || value.pace !== undefined && (value.id !== 'travel' || !isPace(value.pace))
        || value.navigator !== undefined && (value.id !== 'travel' || !id(value.navigator))
        || value.difficult !== undefined && (value.id !== 'travel' || value.difficult !== true)
        || value.habitat !== undefined && (value.id !== 'hunt' || !isHuntTerrain(value.habitat))
        || value.managedJourney !== undefined && (value.managedJourney !== true || (value.id !== 'rest' && value.id !== 'travel'
          && value.id !== 'tunnelTravel' && value.id !== 'tunnelCamp' && !isDungeonRest(value.id as ProcedureId)))
        || value.guided !== undefined && value.guided !== true
        || value.trackWeather !== undefined && (value.id !== 'event' || value.trackWeather !== true)
        || value.sourceWorld !== undefined && (!['borderBattle', 'artifactBattle', 'enter', 'pickpocket', 'guardhouse'].includes(value.id) || value.sourceWorld !== true)
        || value.guardhouseVersion !== undefined && (value.id !== 'guardhouse' || value.sourceWorld !== true || !isGuardhouseVersion(value.guardhouseVersion))
        || value.escortContract !== undefined && (value.id !== 'guardhouse' || value.sourceWorld !== true || value.escortContract !== true)
        || value.contractHunt !== undefined && (value.id !== 'hunt' || value.contractHunt !== true)
        || value.companySize !== undefined && (!usesCompanySize(value.id as ProcedureId) || !integer(value.companySize, 1, 120))
        || value.patrolMarch !== undefined && (value.id !== 'borderBattle' || value.patrolMarch !== true)
        || value.geographicRetreat !== undefined && value.geographicRetreat !== true
        || value.dungeonBacktrack !== undefined && value.dungeonBacktrack !== true
        || value.route !== undefined && (value.id !== 'travel' || !Array.isArray(value.route) || value.route.length < 2 || value.route.length > 160
          || !value.route.every(hex => id(hex) && icemarkLocationHex(hex)))
        || value.target !== undefined && !id(value.target)
        || value.speed !== undefined && (typeof value.speed !== 'number' || !Number.isFinite(value.speed))) return
      return { type: 'begin', id: value.id as ProcedureId, target: value.target, speed: value.speed, navigator: value.navigator, pace: value.pace, difficult: value.difficult, guided: value.guided, trackWeather: value.trackWeather, route: value.route, sourceWorld: value.sourceWorld, managedJourney: value.managedJourney, habitat: isHuntTerrain(value.habitat) ? value.habitat : undefined, geographicRetreat: value.geographicRetreat, dungeonBacktrack: value.dungeonBacktrack, patrolMarch: value.patrolMarch, companySize: value.companySize, contractHunt: value.contractHunt, escortContract: value.escortContract, guardhouseVersion: value.guardhouseVersion }
    case 'beginLockpick':
      if (integer(value.passage, 0, secretPassage) && id(value.key) && value.key.length <= 45) return { type: 'beginLockpick', passage: value.passage, key: value.key }
      return
    case 'doorCheck':
      if (integer(value.passage, 0, secretPassage) && integer(value.attempts, 0, commandLimit) && isCheckRoll(value.roll) && value.roll.kind === 'door'
        && (value.pressureKey === undefined || id(value.pressureKey)))
        return { type: 'doorCheck', passage: value.passage, attempts: value.attempts, roll: value.roll,
          ...(value.pressureKey && { pressureKey: value.pressureKey }) }
      return
    case 'dungeonTrap':
      if (integer(value.face, 1, 10) && isHazardActors(value.actors)) return { type: 'dungeonTrap', face: value.face, actors: value.actors }
      return
    case 'secretSleeper':
      if (id(value.key) && value.key.length <= 45 && (value.face === undefined || integer(value.face, 1, 6)))
        return { type: 'secretSleeper', key: value.key, face: value.face }
      return
    case 'roomSearchDice':
      if (Array.isArray(value.faces) && value.faces.length === 2 && value.faces.every(face => integer(face, 1, 10)))
        return { type: 'roomSearchDice', faces: value.faces }
      return
    case 'roomSearchQuantity':
      if (integer(value.face, 1, 10)) return { type: 'roomSearchQuantity', face: value.face }
      return
    case 'roomSearchReview': {
      const review = value.review
      if (!object(review) || !id(review.key) || review.key.length > 50 || review.carrier !== undefined && !id(review.carrier)
        || review.note !== undefined && !bounded(review.note, 1000)) return
      return { type: 'roomSearchReview', review: { key: review.key, carrier: review.carrier, note: review.note?.trim() } }
    }
    case 'tensionReview':
      if (id(value.key) && Array.isArray(value.effects) && value.effects.length <= 12
        && value.effects.every(effect => object(effect) && id(effect.hero) && integer(effect.fatigue, 0, 5)))
        return { type: 'tensionReview', key: value.key, effects: value.effects }
      return
    case 'tensionApply':
      if (id(value.key)) return { type: 'tensionApply', key: value.key }
      return
    case 'selectWagonHex':
    case 'selectRimehornHex':
    case 'selectMawPlain':
    case 'selectTrollMountain':
      if (id(value.site) && icemarkLocationHex(value.site)) return { type: value.type, site: value.site }
      return
    case 'consecrateWeapons': {
      if (!Array.isArray(value.weapons) || !value.weapons.length || value.weapons.length > 120) return
      const weapons: { hero: string; weapon: string }[] = []
      for (const entry of value.weapons) {
        if (!object(entry) || !id(entry.hero) || !isConsecratableWeapon(entry.weapon)) return
        weapons.push({ hero: entry.hero, weapon: entry.weapon })
      }
      return { type: 'consecrateWeapons', weapons }
    }
    case 'openDungeonPassage':
      if (integer(value.passage, 0, secretPassage) && typeof value.note === 'string' && value.note.length <= 1000 && !!value.note.trim())
        return { type: 'openDungeonPassage', passage: value.passage, note: value.note }
      return
    case 'roll':
      if (integer(value.face, 1, 10)) return { type: 'roll', face: value.face }
      return
    case 'rollPool':
      if (Array.isArray(value.faces) && value.faces.length >= 2 && value.faces.length <= 120
        && value.faces.every(face => integer(face, 1, 10))) return { type: 'rollPool', faces: value.faces }
      return
    case 'beginHazard':
      if (isHazardSetup(value.hazard)) return { type: 'beginHazard', hazard: value.hazard }
      return
    case 'hazardHarm':
      if (Array.isArray(value.faces) && value.faces.length >= 1 && value.faces.length <= 6 && value.faces.every(face => integer(face, 1, 20)))
        return { type: 'hazardHarm', faces: value.faces }
      return
    case 'hazardReview': {
      const { key, survive, luck } = value
      if (!id(key) || key.length > 50 || !Array.isArray(survive) || survive.length > 12 || !survive.every(id)) return
      if (luck === undefined) return { type: 'hazardReview', key, survive }
      if (Array.isArray(luck) && luck.length <= 12 && luck.every(entry => object(entry) && id(entry.hero) && integer(entry.value, 0, 100000)))
        return { type: 'hazardReview', key, survive, luck }
      return
    }
    case 'beginTreatment': {
      const entry = value.treatment
      if (!object(entry) || !id(entry.key) || !id(entry.patient) || !id(entry.healer)
        || !treatmentSupplies.includes(entry.supply as TreatmentSupply)) return
      return { type: 'beginTreatment', treatment: { key: entry.key, patient: entry.patient, healer: entry.healer, supply: entry.supply as TreatmentSupply } }
    }
    case 'childMedicine':
      if (id(value.key) && isCheckRoll(value.roll) && value.roll.kind === 'childMedicine') return { type: 'childMedicine', roll: value.roll, key: value.key }
      return
    case 'childWithoutAid': return { type: 'childWithoutAid' }
    case 'bleedingApply':
      if (id(value.key) && integer(value.hpLost, 0, 100000) && (value.fallen === undefined || value.fallen === true))
        return { type: 'bleedingApply', key: value.key, hpLost: value.hpLost, fallen: value.fallen }
      return
    case 'pickpocketDraw':
      if (integer(value.face, 1, 6) && (value.quantity === undefined || integer(value.quantity, 1, 10)))
        return { type: 'pickpocketDraw', face: value.face, quantity: value.quantity }
      return
    case 'pickpocketQuantity':
      if (integer(value.face, 1, 10)) return { type: 'pickpocketQuantity', face: value.face }
      return
    case 'pickpocketReview': {
      const review = value.review
      if (!object(review) || !id(review.key) || review.key.length > 42 || review.bribe !== undefined && review.bribe !== true || review.fatigue !== undefined && review.fatigue !== true) return
      return { type: 'pickpocketReview', review: { key: review.key, bribe: review.bribe, fatigue: review.fatigue } }
    }
    case 'pickpocketApply':
      if (id(value.key) && (value.fallen === undefined || value.fallen === true) && (value.fatigue === undefined || value.fatigue === true))
        return { type: 'pickpocketApply', key: value.key, fallen: value.fallen, fatigue: value.fatigue }
      return
    case 'combatMove':
      if (isCombatDestination(value.step)) return { type: 'combatMove', step: value.step }
      return
    case 'combatRush':
      if (isCombatStep(value.step) && !('mode' in value.step)) return { type: 'combatRush', step: value.step }
      return
    case 'combatTerrain': {
      const terrain = combatTerrains.find((terrain) => terrain === value.terrain)
      if (isCombatCell(value.point) && (value.terrain === undefined || terrain))
        return { type: 'combatTerrain', point: value.point, terrain }
      return
    }
    case 'combatDisplace':
      if (isCombatDisplacement(value.move)) return { type: 'combatDisplace', move: value.move }
      return
    case 'tactical': {
      if (!isGmEncounter(value.board) || value.board.prepared || value.board.underlay?.assetId) return
      const events = value.health
      if (events !== undefined && (!Array.isArray(events) || events.length > commandLimit
        || events.some(item => !object(item) || typeof item.name !== 'string' || item.name.length > gmLimits.name
          || !integer(item.round, 1, gmLimits.number) || !integer(item.before, 0, gmLimits.number)
          || !integer(item.after, 0, gmLimits.number) || item.before === item.after))) return
      if (value.opposition !== undefined && !isOpposition(value.opposition, value.board)) return
      return { type: 'tactical', board: value.board, health: events, opposition: value.opposition }
    }
    case 'spellCheck':
      if (isTacticalCast(value.cast)) return { type: 'spellCheck', cast: value.cast }
      return
    case 'spellReroll':
      if (isCastKey(value.key) && integer(value.face, 1, 20)) return { type: 'spellReroll', key: value.key, face: value.face }
      return
    case 'spellDamage':
      if (isCastKey(value.key) && isCastDamage(value.damage)) return { type: 'spellDamage', key: value.key, damage: value.damage }
      return
    case 'spellApply':
      if (isCastKey(value.key)) return { type: 'spellApply', key: value.key }
      return
    case 'attackCheck': {
      if (!object(value.attack) || !object(value.attack.plan)) return
      const plan = value.attack.plan
      const attack = { ...value.attack, plan: {
        ...plan, steadyAim: plan.steadyAim === undefined ? false : plan.steadyAim,
        fixed: plan.fixed === undefined ? plan.sides === 1 : plan.fixed,
      } }
      if (isAttackCheck(attack)) return { type: 'attackCheck', attack }
      return
    }
    case 'attackReroll':
      if (isAttackKey(value.key) && integer(value.face, 1, 20)) return { type: 'attackReroll', key: value.key, face: value.face }
      return
    case 'attackDamage': {
      const damage = value.damage
      const dice = (pool: unknown): pool is number[][] => Array.isArray(pool) && pool.length <= 40 && pool.every(chain =>
        Array.isArray(chain) && chain.length <= 21 && chain.every(face => integer(face, 1, 12)))
      if (isAttackKey(value.key) && object(damage) && (damage.benefit === undefined || isCriticalBenefit(damage.benefit))
        && dice(damage.dice) && dice(damage.sneak)) return { type: 'attackDamage', key: value.key,
          damage: { benefit: damage.benefit, dice: damage.dice, sneak: damage.sneak } }
      return
    }
    case 'attackApply':
      if (isAttackKey(value.key) && typeof value.acted === 'boolean' && (value.zombie === undefined || value.zombie === 'protect' || value.zombie === 'sunlight')
        && (value.relentless === undefined || Array.isArray(value.relentless) && value.relentless.length >= 1 && value.relentless.length <= 2
          && value.relentless.every(face => Number.isInteger(face) && face >= 1 && face <= 4)))
        return { type: 'attackApply', key: value.key, acted: value.acted, zombie: value.zombie, relentless: value.relentless }
      return
    case 'dragonSpoils': {
      if (!Array.isArray(value.draws) || value.draws.length < 1 || value.draws.length > 10 || (value.pack !== undefined && value.pack !== true)) return
      const draws = value.draws
      if (!draws.every(draw => object(draw) && integer(draw.face, 1, 6) && (draw.face < 4 ? draw.quantity === undefined
        : Array.isArray(draw.quantity) && (draw.face === 6 ? draw.quantity.length === 1 && integer(draw.quantity[0], 1, 6)
          : draw.quantity.length === 4 && draw.quantity.every(face => integer(face, 1, 10)))))) return
      return { type: 'dragonSpoils', draws: draws.map(({ face, quantity }) => ({ face, quantity })), pack: value.pack }
    }
    case 'dragonLoot':
      if (value.hero === undefined || id(value.hero)) return { type: 'dragonLoot', hero: value.hero }
      return
    case 'namedIceguard':
      if (integer(value.face, 1, 6)) return { type: 'namedIceguard', face: value.face }
      return
    case 'recruitSearch': {
      const draw = value.draw
      if (!object(draw) || !id(draw.id) || typeof draw.ancestry !== 'string' || !ancestries.some(entry => entry.id === draw.ancestry)
        || !integer(draw.profile, 1, 10) || !integer(draw.quirk, 1, 100) || !Array.isArray(draw.names) || draw.names.length !== 3
        || !draw.names.every(face => integer(face, 1, 100))) return
      return { type: 'recruitSearch', draw: { id: draw.id, ancestry: draw.ancestry, profile: draw.profile, quirk: draw.quirk,
        names: [draw.names[0], draw.names[1], draw.names[2]] } }
    }
    case 'recruitAccept':
      if (id(value.offer) && id(value.hero) && !isLocalSheetLink(value.hero)) return { type: 'recruitAccept', offer: value.offer, hero: value.hero }
      return
    case 'recruitDecline':
      if (id(value.offer)) return { type: 'recruitDecline', offer: value.offer }
      return
    case 'checkRoll':
      if (isCheckRoll(value.roll)) {
        if (value.forageAssistants !== undefined) {
          if (value.roll.kind === 'foraging' && Array.isArray(value.forageAssistants) && value.forageAssistants.length >= 1
            && value.forageAssistants.length <= 11 && value.forageAssistants.every(id)) {
            return { type: 'checkRoll', roll: value.roll, forageAssistants: value.forageAssistants }
          }
          return
        }
        if (value.roll.kind === 'lockpick') {
          if (value.spareLockpick === undefined || value.spareLockpick === true) return { type: 'checkRoll', roll: value.roll,
            ...(value.spareLockpick && { spareLockpick: true }) }
          return
        }
        if (value.roll.kind === 'dungeonRest' || value.roll.kind === 'disarm') {
          if (id(value.pressureKey) && value.pressureKey.length <= 50) return { type: 'checkRoll', roll: value.roll, pressureKey: value.pressureKey }
          return
        }
        return { type: 'checkRoll', roll: value.roll }
      }
      return
    case 'encounterRoll':
      if ((value.check === 'distance' || value.check === 'reaction') && Array.isArray(value.faces)
        && value.faces.length === (value.check === 'distance' ? 1 : 2) && value.faces.every(face => integer(face, 1, 6)))
        return { type: 'encounterRoll', check: value.check, faces: value.faces }
      return
    case 'review': {
      const r = value.resolution
      if (!object(r) || typeof r.note !== 'string' || r.note.length > 1500
        || r.outcome !== undefined && !outcomes.includes(r.outcome as Outcome)
        || r.result !== undefined && !integer(r.result, -100, 1000)
        || r.scenes !== undefined && !integer(r.scenes, 0, 144)
        || r.ending !== undefined && !isEncounterEnding(r.ending)
        || r.retreatTo !== undefined && (!id(r.retreatTo) || !icemarkLocationHex(r.retreatTo) || r.ending !== 'escape')) return
      return { type: 'review', resolution: { note: r.note.trim(), outcome: r.outcome as Outcome | undefined,
        result: r.result, scenes: r.scenes, ending: r.ending, retreatTo: r.retreatTo } }
    }
    case 'huntLeave':
      return { type: 'huntLeave' }
    case 'huntSelect':
      if (isWildGame(value.game)) return { type: 'huntSelect', game: value.game }
      return
    case 'huntHarvest': {
      const harvest = value.harvest
      if (object(harvest) && id(harvest.key) && id(harvest.hero) && (harvest.kind === 'meat' && integer(harvest.quantity, 1, 1000)
        || (harvest.kind === 'rations' || harvest.kind === 'materials') && harvest.quantity === undefined))
        return { type: 'huntHarvest', harvest: { key: harvest.key, hero: harvest.hero, kind: harvest.kind, quantity: harvest.quantity } }
      return
    }
    case 'meatDelivery':
    case 'woodDelivery': {
      const delivery = value.delivery
      if (!object(delivery) || !id(delivery.key) || !Array.isArray(delivery.shares) || delivery.shares.length > 12) return
      const shares: { hero: string; quantity: number }[] = []
      for (const share of delivery.shares) {
        if (!object(share) || !id(share.hero) || !integer(share.quantity, 1, 20)) return
        shares.push({ hero: share.hero, quantity: share.quantity })
      }
      return { type: value.type, delivery: { key: delivery.key, shares } }
    }
    case 'breatherReview': {
      const review = value.review
      if (!object(review) || !id(review.key) || review.water !== true || !Array.isArray(review.effects)
        || !review.effects.length || review.effects.length > 12 || !review.effects.every(effect => object(effect) && id(effect.hero)
          && id(effect.rationFrom) && integer(effect.hp, 1, gmLimits.number) && integer(effect.nextHp, effect.hp, gmLimits.number))) return
      return { type: 'breatherReview', review: { key: review.key, water: true, effects: review.effects } }
    }
    case 'journeyReview': {
      const review = value.review
      if (!object(review) || !id(review.key) || review.lodging !== undefined && review.lodging !== true
        || review.inn !== undefined && (!object(review.inn) || (review.inn.service !== 'meal' && review.inn.service !== 'room')
          || !id(review.inn.payer) || !integer(review.inn.total, 0, 240_000))
        || !Array.isArray(review.effects) || review.effects.length > 12 || !review.effects.every(effect => object(effect) && id(effect.hero)
          && typeof effect.result === 'string' && ['travel', 'hungry', 'recover', 'fatigue', 'fallen', 'vigil'].includes(effect.result)
          && (effect.rationFrom === undefined || id(effect.rationFrom)) && integer(effect.fatigue, -1, 2)
          && (effect.food === undefined || typeof effect.food === 'string' && ['ration', 'earlier', 'lodging'].includes(effect.food)))) return
      return { type: 'journeyReview', review: { key: review.key, lodging: review.lodging, inn: review.inn ? { service: review.inn.service as 'meal' | 'room', payer: review.inn.payer as string, total: review.inn.total as number } : undefined,
        effects: review.effects } }
    }
    case 'weatherRolls':
      if (Array.isArray(value.faces) && value.faces.length > 0 && value.faces.length <= 512 && value.faces.every(face => integer(face, 1, 6)))
        return { type: 'weatherRolls', faces: value.faces }
      return
    case 'luckRoll':
      if (id(value.key) && value.key.length <= 50 && integer(value.face, 1, 20) && (value.die === undefined || integer(value.die, 0, 2))
        && (value.actor === undefined || id(value.actor))) return { type: 'luckRoll', key: value.key, face: value.face, die: value.die, actor: value.actor }
      return
    case 'luckApply':
      if (id(value.key) && value.key.length <= 50) return { type: 'luckApply', key: value.key }
      return
    case 'confirm':
      if (value.rewardId !== undefined && !id(value.rewardId) || value.sessionXp !== undefined && value.sessionXp !== true
        || value.tensionEvent !== undefined && value.tensionEvent !== true) return
      return { type: 'confirm', ...(value.rewardId && { rewardId: value.rewardId }), ...(value.sessionXp && { sessionXp: value.sessionXp }),
        ...(value.tensionEvent && { tensionEvent: value.tensionEvent }) }
    case 'closeSession': {
      const { key, session, answers, party } = value
      if (!id(key) || !integer(session, 1, commandLimit) || !Array.isArray(answers) || answers.length > sessionCriteria.length
        || new Set(answers).size !== answers.length || !answers.every((answer): answer is SessionCriterion => sessionCriteria.includes(answer))
        || !Array.isArray(party) || party.length > commandLimit || new Set(party).size !== party.length || !party.every(id)) return
      return { type: 'closeSession', key, session, answers, party }
    }
    case 'cancel':
    case 'decline':
    case 'beginSession':
      return { type: value.type }
    case 'link':
    case 'unlink':
      if (id(value.hero)) return { type: value.type, hero: value.hero }
      return
    case 'note':
      if (bounded(value.text, 1500)) return { type: 'note', text: value.text.trim() }
      return
    case 'editNote':
      if (integer(value.index, 0, commandLimit - 1) && bounded(value.text, 1500))
        return { type: 'editNote', index: value.index, text: value.text.trim() }
      return
    case 'mapBackground':
      if (typeof value.icemark === 'boolean') return { type: 'mapBackground', icemark: value.icemark }
      return
    case 'clock':
      if (bounded(value.name, 100) && integer(value.segments, 2, 12)) return { type: 'clock', name: value.name.trim(), segments: value.segments }
      return
    case 'tick':
      if (integer(value.index, 0, 23) && integer(value.filled, 0, 12)) return { type: 'tick', index: value.index, filled: value.filled }
  }
}

export function replay(commands: readonly Command[], icemarkReputation?: true): SoloState {
  return commands.reduce((state, command) => {
    const next = advance(state, command)
    if (!next) throw new Error('Invalid solo history')
    return next
  }, initialState(icemarkReputation))
}

function decodeHeroes(value: unknown): HeroFile[] | undefined {
  if (!Array.isArray(value) || value.length > heroLimit) return
  const files: HeroFile[] = []
  for (const file of value) {
    if (!object(file) || !id(file.id) || isLocalSheetLink(file.id) || !bounded(file.content, maxBackupBytes)
      || files.some(entry => entry.id === file.id) || !('backup' in readCharacterBackup(file.content))) return
    files.push({ id: file.id, content: file.content })
  }
  return files
}

function decodeCampaign(value: unknown, heroIds: ReadonlySet<string>): CampaignRecord | undefined {
  if (!object(value) || !id(value.id) || !bounded(value.name, 100) || typeof value.archived !== 'boolean'
    || value.origin !== undefined && !id(value.origin)
    || value.icemarkReputation !== undefined && value.icemarkReputation !== true
    || !Array.isArray(value.commands) || value.commands.length > commandLimit) return
  const commands: Command[] = []
  for (const raw of value.commands) {
    const command = decodeCommand(raw)
    if (!command || (command.type === 'link' || command.type === 'unlink' || command.type === 'recruitAccept')
      && !isLocalSheetLink(command.hero) && !heroIds.has(command.hero)) return
    commands.push(command.type === 'combatMove' && command.step.geometry === undefined
      ? { ...command, step: { ...command.step, geometry: 'legacy' } } : command)
  }
  try { replay(commands, value.icemarkReputation) } catch { return }
  return { id: value.id, name: value.name, archived: value.archived, commands, icemarkReputation: value.icemarkReputation,
    ...(value.origin && { origin: value.origin }) }
}

function parse(content: string): Record<string, unknown> | undefined {
  if (!fit(content, maxSoloBytes)) return
  try {
    const value: unknown = JSON.parse(content.replace(/^\uFEFF/, ''))
    if (object(value) && value.version === 1 && value.catalog === catalogVersion) return value
  } catch { /* Import is allowed to fail without replacing an existing save. */ }
}

function repairHiredSheets(heroes: HeroFile[], campaigns: CampaignRecord[]) {
  const hired = new Set(campaigns.flatMap(({ commands }) =>
    commands.flatMap(command => command.type === 'recruitAccept' ? [command.hero] : [])))
  return heroes.map(file => {
    if (!hired.has(file.id)) return file
    const parsed = readCharacterBackup(file.content)
    const repaired = 'backup' in parsed && repairRecruitPerks(parsed.backup.state)
    if (!repaired) return file
    try {
      const content = serializeSheet(repaired, JSON.parse(file.content).idioma === 'en')
      return 'backup' in readCharacterBackup(content) ? { ...file, content } : file
    } catch { return file }
  })
}

export function decodeLibrary(content: string | null): Library | undefined {
  if (content === null) return emptyLibrary()
  const raw = parse(content)
  if (!raw || !Array.isArray(raw.campaigns) || raw.campaigns.length > campaignLimit) return
  const heroes = decodeHeroes(raw.heroes)
  if (!heroes) return
  const heroIds = new Set(heroes.map(hero => hero.id))
  const campaigns: CampaignRecord[] = []
  for (const item of raw.campaigns) {
    const campaign = decodeCampaign(item, heroIds)
    if (!campaign || campaigns.some(entry => entry.id === campaign.id)) return
    campaigns.push(campaign)
  }
  if (raw.active !== undefined && !campaigns.some(campaign => campaign.id === raw.active && !campaign.archived)) return
  return { campaigns, heroes: repairHiredSheets(heroes, campaigns), active: raw.active as string | undefined }
}

export function encodeLibrary(library: Library) {
  const serialized = JSON.stringify({ version: 1, catalog: catalogVersion, ...library })
  if (!fit(serialized, maxSoloBytes) || library.campaigns.length > campaignLimit || library.heroes.length > heroLimit
    || library.campaigns.some(campaign => campaign.commands.length > commandLimit)) throw new Error('Solo library limit')
  return serialized
}

function remapCompanionReference(command: Command, aliases: ReadonlyMap<string, string>): Command {
  if (command.type === 'dragonLoot' && command.hero) return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'woodAxe' || command.type === 'plunderCargo') return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'woodCheck' || command.type === 'woodSave') {
    const roll = { ...command.roll, actor: aliases.get(command.roll.actor!) ?? command.roll.actor }
    return command.type === 'woodCheck' ? { ...command, roll, assistants: command.assistants.map(hero => aliases.get(hero) ?? hero) } : { ...command, roll }
  }
  if ((command.type === 'tunnelChoice' || command.type === 'sewerChoice') && command.payer) return { ...command, payer: aliases.get(command.payer) ?? command.payer }
  if (command.type === 'link' || command.type === 'unlink' || command.type === 'recruitAccept') {
    return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  }
  if (command.type === 'luckRoll' && command.actor) return { ...command, actor: aliases.get(command.actor) ?? command.actor }
  if (command.type === 'roomSearchReview' && command.review.carrier) return { ...command,
    review: { ...command.review, carrier: aliases.get(command.review.carrier) ?? command.review.carrier } }
  if (command.type === 'tensionReview') return { ...command, effects: command.effects.map(effect => ({ ...effect, hero: aliases.get(effect.hero) ?? effect.hero })) }
  if (command.type === 'closeSession') return { ...command, party: command.party.map(hero => aliases.get(hero) ?? hero) }
  if (command.type === 'beginHazard') return { ...command, hazard: { ...command.hazard, actors: command.hazard.actors.map(actor => ({
    ...actor, hero: aliases.get(actor.hero) ?? actor.hero,
  })) } }
  if (command.type === 'dungeonTrap') return { ...command, actors: command.actors.map(actor => ({
    ...actor, hero: aliases.get(actor.hero) ?? actor.hero,
  })) }
  if (command.type === 'hazardReview') return { ...command, survive: command.survive.map(hero => aliases.get(hero) ?? hero),
    ...(command.luck && { luck: command.luck.map(entry => ({ ...entry, hero: aliases.get(entry.hero) ?? entry.hero })) }) }
  if (command.type === 'childMedicine' && command.roll.actor) return { ...command, roll: { ...command.roll,
    actor: aliases.get(command.roll.actor) ?? command.roll.actor } }
  if (command.type === 'beginTreatment') return { ...command, treatment: { ...command.treatment,
    patient: aliases.get(command.treatment.patient) ?? command.treatment.patient,
    healer: aliases.get(command.treatment.healer) ?? command.treatment.healer } }
  if (command.type === 'huntHarvest') return { ...command, harvest: { ...command.harvest, hero: aliases.get(command.harvest.hero) ?? command.harvest.hero } }
  if (command.type === 'meatDelivery' || command.type === 'woodDelivery') return { ...command, delivery: { ...command.delivery, shares: command.delivery.shares.map(share => ({
    ...share, hero: aliases.get(share.hero) ?? share.hero,
  })) } }
  if (command.type === 'breatherReview') return { ...command, review: { ...command.review, effects: command.review.effects.map(effect => ({
    ...effect, hero: aliases.get(effect.hero) ?? effect.hero, rationFrom: aliases.get(effect.rationFrom) ?? effect.rationFrom,
  })) } }
  if (command.type === 'journeyReview') {
    return { ...command, review: { ...command.review, effects: command.review.effects.map(effect => ({
      ...effect, hero: aliases.get(effect.hero) ?? effect.hero,
      rationFrom: effect.rationFrom ? aliases.get(effect.rationFrom) ?? effect.rationFrom : undefined,
    })) } }
  }
  if ((command.type === 'checkRoll' || command.type === 'doorCheck') && command.roll.actor) {
    return { ...command, roll: { ...command.roll, actor: aliases.get(command.roll.actor) ?? command.roll.actor } }
  }
  if (command.type === 'begin' && (command.id === 'prepare' || command.id === 'pickpocket') && command.target) {
    return { ...command, target: aliases.get(command.target) ?? command.target }
  }
  if (command.type === 'begin' && command.id === 'travel' && command.navigator) {
    return { ...command, navigator: aliases.get(command.navigator) ?? command.navigator }
  }
  return command
}

export function exportCampaign(campaign: CampaignRecord, library: Library, local?: HeroFile) {
  const refs = new Set(campaign.commands.flatMap(command => command.type === 'link' || command.type === 'recruitAccept' ? [command.hero] : []))
  const heroes = library.heroes.filter(hero => refs.has(hero.id))
  let exported = campaign
  if (local && isLocalSheetLink(local.id) && refs.has(local.id) && 'backup' in readCharacterBackup(local.content)) {
    const baseId = 'export-' + local.id
    let snapshotId = baseId
    for (let suffix = 1; refs.has(snapshotId); suffix++) snapshotId = baseId + '-' + suffix
    const aliases = new Map([[local.id, snapshotId]])
    heroes.push({ id: snapshotId, content: local.content })
    exported = { ...campaign, commands: campaign.commands.map(command => remapCompanionReference(command, aliases)) }
  }
  const payload = { version: 1, catalog: catalogVersion, kind: 'vagabond-solo', campaign: exported, heroes }
  const formatted = JSON.stringify(payload, null, 2)
  return fit(formatted, maxSoloBytes) ? formatted : JSON.stringify(payload)
}

export function importCampaign(library: Library, content: string, makeId: () => string): Library | undefined {
  const raw = parse(content)
  if (!raw || raw.kind !== 'vagabond-solo') return
  const incoming = decodeHeroes(raw.heroes)
  if (!incoming) return
  const original = decodeCampaign(raw.campaign, new Set(incoming.map(hero => hero.id)))
  if (!original) return
  const heroes = [...library.heroes]
  const lookup = new Map<string, string>()
  const reused = new Set<string>()
  for (const record of repairHiredSheets(incoming, [original])) {
    const existing = library.heroes.find(hero => hero.content === record.content && !reused.has(hero.id))
    const replacement = existing?.id ?? makeId()
    if (!existing) heroes.push({ ...record, id: replacement })
    reused.add(replacement)
    lookup.set(record.id, replacement)
  }
  const commands = original.commands.map(command => remapCompanionReference(command, lookup))
  try { replay(commands, original.icemarkReputation) } catch { return }
  const campaign = { ...original, origin: original.origin ?? original.id, commands, id: makeId(), archived: false }
  return { heroes, campaigns: [...library.campaigns, campaign], active: campaign.id }
}

export function createCampaign(library: Library, name: string, makeId: () => string, icemarkReputation?: true): Library | undefined {
  if (!bounded(name, 100)) return
  const campaign: CampaignRecord = { id: makeId(), name: name.trim(), archived: false, commands: [], icemarkReputation }
  return { ...library, active: campaign.id, campaigns: [...library.campaigns, campaign] }
}

export function deleteCampaign(library: Library, campaignId: string): Library | undefined {
  if (!library.campaigns.some(campaign => campaign.id === campaignId)) return
  const campaigns = library.campaigns.filter(campaign => campaign.id !== campaignId)
  return { ...library, campaigns, active: library.active === campaignId
    ? campaigns.find(campaign => !campaign.archived)?.id : library.active }
}

export function copyCampaign(library: Library, campaign: CampaignRecord, name: string, makeId: () => string): Library | undefined {
  if (!bounded(name, 100)) return
  const copy = { ...campaign, origin: campaign.origin ?? campaign.id, id: makeId(), name: name.trim(), archived: false }
  return { ...library, active: copy.id, campaigns: [...library.campaigns, copy] }
}

export function addHeroFile(library: Library, content: string, makeId: () => string): Library | undefined {
  const validated = readCharacterBackup(content)
  if (!('backup' in validated) || !validated.backup.state.name.trim()) return
  if (library.heroes.some(hero => hero.content === content)) return library
  return { ...library, heroes: [...library.heroes, { content, id: makeId() }] }
}

export function append(campaign: CampaignRecord, input: Command): CampaignRecord | undefined {
  const state = replay(campaign.commands, campaign.icemarkReputation)
  let command = decodeCommand(input)
  if (!command) return
  if (command.type === 'combatMove') command = { ...command, step: { ...command.step, geometry: 'euclidean' } }
  if (command.type === 'tactical' && state.pending?.tactical) {
    const { tactical, health = [] } = state.pending
    const round = command.board.time.round
    const changes = command.board.enemies.flatMap(enemy => {
      const earlier = tactical.enemies.find(item => item.id === enemy.id)
      return earlier && earlier.hp !== enemy.hp ? [{ name: enemy.name, round, before: earlier.hp, after: enemy.hp }] : []
    })
    if (health.length + changes.length > commandLimit) return
    command = { ...command, health: [...health, ...changes] }
  }
  if (!advance(state, command)) return
  const prior = campaign.commands.at(-1)
  const commands = command.type === 'tactical' && prior?.type === 'tactical' ? campaign.commands.slice(0, -1) : campaign.commands
  return { ...campaign, commands: [...commands, command] }
}

export type StoredLibrary = { data: Library; raw: string | null; issue?: 'unreadable' | 'unavailable' }
export function readLibrary(storage: Pick<Storage, 'getItem'>): StoredLibrary {
  try {
    const raw = storage.getItem(storageKey)
    const data = decodeLibrary(raw)
    return data ? { data, raw } : { data: emptyLibrary(), raw, issue: 'unreadable' }
  } catch {
    return { data: emptyLibrary(), raw: null, issue: 'unavailable' }
  }
}

export function writeLibrary(storage: Pick<Storage, 'getItem' | 'setItem'>, base: StoredLibrary, data: Library): StoredLibrary | undefined {
  try {
    if (base.issue || storage.getItem(storageKey) !== base.raw) return
    const raw = encodeLibrary(data)
    storage.setItem(storageKey, raw)
    return { data, raw }
  } catch {
    return
  }
}

