import type { AttackCheck } from './hero-attack'
import { isBeastAreaCheck, isBeastAreaKey } from './beast-area'
import { isFisticuffsChoice } from './fisticuffs'
import { isShoveChoice } from './combat-shove'
import { isCrowdControlOffers, isCrowdTargets } from './crowd-control'
import { isCrowdImpact } from './crowd-impact'
import { breaksOnDamage } from './spell-effects'
import { gmLimits, isGmEncounter } from '@vagabond/domain/gm-table'
import { isHandChange } from './combat-gear'
import { validCombatUseResult } from './combat-alchemy'
import type { CombatUseCommand } from './combat-alchemy'
import { isBurnRolls } from './combat-burning'
import { isMesmerCommand } from './mesmer'
import { isWebStrike } from './combat-web'
import { isGripEscape } from './combat-grip'
import { isGlyphPlacement } from './combat-glyph'
import { isImbueKey, isImbueSpell, isImbueWeapon } from './weapon-imbue'
import { maxBackupBytes, readCharacterBackup } from '@vagabond/domain/backup'
import { catalogVersion, procedures } from './catalog'
import type { ProcedureId } from './catalog'
import { advance, initialState, isEncounterEnding, isGuardhouseVersion, outcomes, sessionCriteria, usesCompanySize, wildernessResult } from './engine'
import type { Command, Outcome, SessionCriterion, SoloState } from './engine'
import { isPace } from './travel'
import { icemarkLocationHex } from './icemark-world'
import { icemarkHexes } from './icemark-geometry'
import { isCheckRoll } from './checks'
import { roadMarketSaleSides } from './icemark-commerce'
import { isConflictApproach } from './icemark-wilderness-conflicts'
import { secretPassage } from './icemark-dungeons'
import { isDungeonRest } from './journey'
import { isHazardActors, isHazardSetup } from './hazards'
import { treatmentSupplies } from './icemark-urban'
import type { TreatmentSupply } from './icemark-urban'
import { isSewerKin } from './icemark-sewers'
import { isCastDamage, isCastKey, isTacticalCast } from './spell-cast'
import { isAttackCheck, isAttackKey, isCircumstance, isConsecratableWeapon, isCriticalBenefit, isSkill } from './hero-attack'
import { isMediationApproach } from './icemark-diplomacy'
import { isHuntTerrain, isWildGame } from './hunting'
import { isOpposition, isParryRoll, isSpellParryChoice } from './opposition'
import { isWardReaction, isWardSource } from './ward-reaction'
import type { WardHit } from './ward-reaction'
import { combatTerrains, isCombatCell, isCombatDestination, isCombatDisplacement, isCombatStep, isSwordSorceryUse } from './combat-movement'
import { ancestries } from '@vagabond/rulebook/people'
import { serializeSheet } from '../export/sheet'
import { repairRecruitPerks } from './recruits'

export const readSoloHeroBackup = (content: string) => readCharacterBackup(content, { preserveSoloControl: true })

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
const optionalCombatActors = (value: unknown): value is number[] | undefined => value === undefined
  || Array.isArray(value) && value.length <= gmLimits.heroes && new Set(value).size === value.length
    && value.every(actor => integer(actor, 1, gmLimits.heroes))
const isWardHit = (value: unknown): value is WardHit => object(value) && integer(value.target, 1, gmLimits.number)
  && (value.type === 'cast' && isCastKey(value.key) && value.sunlight === undefined
    || value.type === 'attack' && isAttackKey(value.key) && (value.sunlight === undefined || value.sunlight === true)
    || value.type === 'beast' && isBeastAreaKey(value.key) && value.sunlight === undefined
      && (value.critical === undefined || value.critical === 'damage' || value.critical === 'luck'))
const fit = (value: string, limit: number) => value.length <= limit && new TextEncoder().encode(value).length <= limit

const attackDice = (pool: unknown): pool is number[][] => Array.isArray(pool) && pool.length <= 40 && pool.every(chain =>
  Array.isArray(chain) && chain.length <= 21 && chain.every(face => integer(face, 1, 12)))

function decodeAttackDamage(damage: unknown): NonNullable<AttackCheck['damage']> | undefined {
  if (!object(damage) || (damage.benefit !== undefined && !isCriticalBenefit(damage.benefit)) || !attackDice(damage.dice) || !attackDice(damage.sneak)) return
  if (damage.bullyWeak !== undefined && !attackDice([damage.bullyWeak])) return
  const harm = { benefit: damage.benefit, dice: damage.dice, sneak: damage.sneak,
    ...(damage.bullyWeak !== undefined && { bullyWeak: damage.bullyWeak as number[] }) }
  const imbue = damage.imbue
  if (imbue === undefined) return harm
  if (!object(imbue) || !attackDice(imbue.dice) || imbue.weak !== undefined && (!Array.isArray(imbue.weak) || !attackDice([imbue.weak]))) return
  return { ...harm, imbue: { dice: imbue.dice, weak: imbue.weak } }
}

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
    case 'miningCheck':
      if (isCheckRoll(value.roll) && value.roll.kind === 'mining' && Array.isArray(value.assistants)
        && value.assistants.length <= 11 && value.assistants.every(id)) {
        return { type: 'miningCheck', roll: value.roll, assistants: value.assistants }
      }
      return
    case 'miningReview':
      if (id(value.key) && (value.dust === undefined || integer(value.dust, 0, 1))
        && (value.survive === undefined || value.survive === true) && (value.leaveFind === undefined || value.leaveFind === true)) {
        return { type: 'miningReview', key: value.key, dust: value.dust, survive: value.survive, leaveFind: value.leaveFind }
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
    case 'siteArrival':
      if (integer(value.face, 1, 10) && id(value.key)) return { type: 'siteArrival', face: value.face, key: value.key }
      return
    case 'npcResolve':
      if ((value.action === 'fight' || value.action === 'leave' || value.action === 'pay' || value.action === 'gift' || value.action === 'heal')
        && (value.hero === undefined || id(value.hero)) && (value.key === undefined || id(value.key))
        && (value.note === undefined || bounded(value.note, 1000)))
        return { type: 'npcResolve', action: value.action, hero: value.hero, key: value.key, note: value.note }
      return
    case 'followBloodTrail':
    case 'recordBloodTrail':
      return { type: value.type }
    case 'bloodTrailMedicine':
      if (isCheckRoll(value.roll) && value.roll.kind === 'wildernessSkill' && !value.roll.automatic && id(value.payer) && id(value.key) && value.key.length <= 53)
        return { type: 'bloodTrailMedicine', roll: value.roll, payer: value.payer, key: value.key }
      return
    case 'bloodTrailDie':
      if (integer(value.face, 1, 6)) return { type: 'bloodTrailDie', face: value.face }
      return
    case 'beginWolfTrap':
      if (id(value.actor) && integer(value.difficulty, -100, 1000))
        return { type: 'beginWolfTrap', actor: value.actor, difficulty: value.difficulty }
      return
    case 'offerWolfRation':
    case 'offerHoundRation':
      if (id(value.actor) && id(value.payer) && id(value.key) && value.key.length <= 54 && integer(value.difficulty, -100, 1000))
        return { type: value.type, actor: value.actor, difficulty: value.difficulty, payer: value.payer, key: value.key }
      return
    case 'recordWolfCheck':
    case 'recordHoundCheck':
      return { type: value.type }
    case 'adoptHound':
      if (value.generated === undefined || value.generated === true) return { type: 'adoptHound', ...(value.generated && { generated: true }) }
      return
    case 'beginWildernessConflict':
      if (isConflictApproach(value.approach) && Array.isArray(value.actors) && value.actors.length <= 12
        && value.actors.every(actor => object(actor) && id(actor.id) && integer(actor.difficulty, -100, 1000))
        && (value.assistants === undefined || Array.isArray(value.assistants) && value.assistants.length <= 11 && value.assistants.every(id))) {
        return { type: 'beginWildernessConflict', approach: value.approach,
          actors: value.actors.map(({ id, difficulty }) => ({ id, difficulty })), assistants: value.assistants }
      }
      return
    case 'enterSilentHut':
      return { type: 'enterSilentHut' }
    case 'recordWildernessCheck':
      return { type: 'recordWildernessCheck' }
    case 'refuseWildernessToll':
      if (value.retreat === undefined || value.retreat === true)
        return { type: 'refuseWildernessToll', ...(value.retreat && { retreat: value.retreat }) }
      return
    case 'settleWildernessConflict':
      if (value.hero === undefined || id(value.hero)) return { type: 'settleWildernessConflict', hero: value.hero }
      return
    case 'beginSupply':
      if (Array.isArray(value.members) && value.members.length >= 1 && value.members.length <= 12 && value.members.every(id)
        && (value.decline === undefined || value.decline === true) && Array.isArray(value.actors) && value.actors.length <= 12
        && value.actors.every(actor => object(actor) && id(actor.id) && integer(actor.difficulty, -100, 1000))
        && (value.assistants === undefined || Array.isArray(value.assistants) && value.assistants.length <= 11 && value.assistants.every(id))
        && (value.feyGuides === undefined || Array.isArray(value.feyGuides) && value.feyGuides.length <= 12 && value.feyGuides.every(id)))
        return { type: 'beginSupply', members: value.members, actors: value.actors.map(({ id, difficulty }) => ({ id, difficulty })),
          ...(value.decline && { decline: true }),
          ...(value.assistants?.length && { assistants: value.assistants }),
          ...(value.feyGuides?.length && { feyGuides: value.feyGuides }) }
      return
    case 'banditWithdraw':
      if (integer(value.actor, 1, 12)) return { type: 'banditWithdraw', actor: value.actor }
      return
    case 'supplyCheckRecord':
      return { type: 'supplyCheckRecord' }
    case 'supplyReview': {
      const review = value.review
      if (object(review) && id(review.key) && (review.hero === undefined || id(review.hero))
        && (review.leaveLoot === undefined || review.leaveLoot === true) && (review.losses === undefined
          || Array.isArray(review.losses) && review.losses.length <= 12 && review.losses.every(loss => object(loss) && id(loss.hero) && integer(loss.amount, 1, 3))))
        return { type: 'supplyReview', review: { key: review.key, hero: review.hero, leaveLoot: review.leaveLoot,
          losses: review.losses?.map(({ hero, amount }) => ({ hero, amount })) } }
      return
    }
    case 'supplyApply':
    case 'recoverStoneTouch':
      if (id(value.key)) return { type: value.type, key: value.key }
      return
    case 'lostChild':
      if (!id(value.key)) return
      if (value.action === 'escort') return { type: 'lostChild', action: 'escort', key: value.key }
      if (value.action === 'roll' && integer(value.face, 1, 10)) return { type: 'lostChild', action: 'roll', key: value.key, face: value.face }
      if (value.action === 'deliver' && id(value.hero)) return { type: 'lostChild', action: 'deliver', key: value.key, hero: value.hero }
      return
    case 'wolfMenace':
      if (value.action === 'hunt' && id(value.key)) return { type: 'wolfMenace', action: 'hunt', key: value.key }
      if (value.action === 'claim' && id(value.key) && id(value.hero) && (value.receipt === undefined || id(value.receipt)))
        return { type: 'wolfMenace', action: 'claim', key: value.key, hero: value.hero, receipt: value.receipt }
      return
    case 'merchantRaid':
      if (!id(value.key)) return
      if (value.action === 'accept' && integer(value.distance, 1, 6) && integer(value.direction, 1, 6))
        return { type: 'merchantRaid', action: 'accept', key: value.key, distance: value.distance, direction: value.direction }
      if (value.action === 'battle') return { type: 'merchantRaid', action: 'battle', key: value.key }
      return
    case 'treantRequest':
      if (!id(value.key)) return
      if (value.action === 'accept' && integer(value.distance, 1, 6) && integer(value.direction, 1, 6))
        return { type: 'treantRequest', action: 'accept', key: value.key, distance: value.distance, direction: value.direction }
      if (value.action === 'battle') return { type: 'treantRequest', action: 'battle', key: value.key }
      if (value.action === 'collect' && id(value.hero) && integer(value.amount, 1, 12) && integer(value.collected, 0, 11))
        return { type: 'treantRequest', action: 'collect', key: value.key, hero: value.hero, amount: value.amount, collected: value.collected }
      if (value.action === 'deliver' && id(value.hero) && Array.isArray(value.shares) && value.shares.length <= 12
        && value.shares.every(share => object(share) && id(share.hero) && integer(share.amount, 1, 12)))
        return { type: 'treantRequest', action: 'deliver', key: value.key, hero: value.hero,
          shares: value.shares.map(({ hero, amount }) => ({ hero, amount })) }
      return
    case 'fieldDispatch':
      if (id(value.hero) && id(value.key) && (value.action === 'take' || value.action === 'arrive' || value.action === 'deliver'))
        return { type: 'fieldDispatch', action: value.action, hero: value.hero, key: value.key }
      return
    case 'roadMarketQuote': {
      const { hero, item, name, origin, face } = value
      if (!id(hero) || typeof item !== 'string' || !/^[a-z0-9@:-]{1,120}$/i.test(item) || !Array.isArray(name)
        || name.length !== 2 || !bounded(name[0], 160) || !bounded(name[1], 160)
        || origin !== 'used' && origin !== 'crafted' && origin !== 'gathered') return
      const sides = roadMarketSaleSides[origin]
      if (sides ? !integer(face, 1, sides) : face !== undefined) return
      return { type: 'roadMarketQuote', hero, item, name: [name[0], name[1]], origin, face: typeof face === 'number' ? face : undefined }
    }
    case 'roadMarketDecline':
      return { type: 'roadMarketDecline' }
    case 'roadMarketSale':
      if (id(value.key)) return { type: 'roadMarketSale', key: value.key }
      return
    case 'sellDragonScales':
      if (id(value.hero) && id(value.key) && typeof value.item === 'string' && /^custom:[a-z0-9-]{1,114}$/i.test(value.item)
        && bounded(value.name, 50) && integer(value.amount, 1, 9999))
        return { type: 'sellDragonScales', hero: value.hero, item: value.item, name: value.name, amount: value.amount, key: value.key }
      return
    case 'meetTreant':
      if (id(value.actor) && (value.fey === undefined || value.fey === true)
        && (value.difficulty === undefined || isCheckRoll({ kind: 'wildernessSkill', actor: value.actor, difficulty: value.difficulty, d20: 1, adjustment: 0 })))
        return { type: 'meetTreant', actor: value.actor, fey: value.fey, difficulty: value.difficulty as number | undefined }
      return
    case 'chooseUlrokChampion':
      if (id(value.hero)) return { type: 'chooseUlrokChampion', hero: value.hero }
      return
    case 'resolveShackledStrength':
      if ((value.decision === 'decline' || value.decision === 'pass') && value.hero === undefined && value.key === undefined)
        return { type: 'resolveShackledStrength', decision: value.decision }
      if ((value.decision === 'free' || value.decision === 'recruit') && id(value.hero) && (value.key === undefined || id(value.key)))
        return { type: 'resolveShackledStrength', decision: value.decision, hero: value.hero, key: value.key }
      return
    case 'giveBeggarRations':
      if (id(value.hero) && id(value.key) && integer(value.amount, 1, 9999))
        return { type: 'giveBeggarRations', hero: value.hero, key: value.key, amount: value.amount }
      return
    case 'refuseBeggarRations':
      if (integer(value.face, 1, 6)) return { type: 'refuseBeggarRations', face: value.face }
      return
    case 'rollPackLoss': {
      if (!object(value.loss)) return
      const { actor, memberFace, members, face, sides, item, key } = value.loss
      if (!id(actor) || !id(key) || !integer(sides, 5, 10000) || !integer(face, 1, sides)) return
      if (members !== undefined && (!Array.isArray(members) || !members.length || members.length > 12 || !members.every(id)
        || !integer(memberFace, 1, members.length)) || members === undefined && memberFace !== undefined) return
      if (item !== undefined && (!object(item) || typeof item.id !== 'string' || !/^[a-z0-9@:-]{1,120}$/i.test(item.id)
        || !Array.isArray(item.name) || item.name.length !== 2 || !bounded(item.name[0], 160) || !bounded(item.name[1], 160))) return
      return { type: 'rollPackLoss', loss: { actor, key, face, sides, members: members as string[] | undefined,
        memberFace: memberFace as number | undefined, item: item ? { id: item.id as string, name: item.name as [string, string] } : undefined } }
    }
    case 'searchHollowTree':
      return { type: 'searchHollowTree' }
    case 'resolveHollowTree':
      if (id(value.hero) && id(value.key)) return { type: 'resolveHollowTree', hero: value.hero, key: value.key }
      if (value.hero === undefined && value.key === undefined) return { type: 'resolveHollowTree' }
      return
    case 'npcTrade':
      if (id(value.lot) && id(value.hero) && id(value.key)) return { type: 'npcTrade', lot: value.lot, hero: value.hero, key: value.key }
      return
    case 'settlementChoice':
      if ((value.accept === undefined || value.accept === true) && (value.hero === undefined || id(value.hero))
        && (value.faces === undefined || Array.isArray(value.faces) && value.faces.length <= 2 && value.faces.every(face => integer(face, 1, 10)))
        && (value.note === undefined || bounded(value.note, 1000)) && (value.key === undefined || id(value.key))
        && (value.splitSilver === undefined || value.splitSilver === true)
        && (value.companySize === undefined || integer(value.companySize, 1, 12))
        && (value.siegeAncestry === undefined || ancestries.some(entry => entry.id === value.siegeAncestry))
        && (value.stolen === undefined || Array.isArray(value.stolen) && value.stolen.length <= 12
          && value.stolen.every(entry => object(entry) && id(entry.hero) && integer(entry.silver, 1, 99))))
        return { type: 'settlementChoice', accept: value.accept, hero: value.hero, faces: value.faces, note: value.note, key: value.key,
          ...(value.splitSilver && { splitSilver: true }), companySize: value.companySize,
          ...(value.stolen && { stolen: value.stolen.map(({ hero, silver }) => ({ hero, silver })) }),
          ...(typeof value.siegeAncestry === 'string' && { siegeAncestry: value.siegeAncestry }) }
      return
    case 'inspectDustDealers': return { type: 'inspectDustDealers' }
    case 'merchantDeal':
      if (value.action === 'leave' && value.hero === undefined && value.key === undefined) return { type: 'merchantDeal', action: 'leave' }
      if ((value.action === 'buy' || value.action === 'borrow' || value.action === 'repay') && id(value.hero) && id(value.key))
        return { type: 'merchantDeal', action: value.action, hero: value.hero, key: value.key }
      return
    case 'settlementBail':
      if (id(value.prisoner) && id(value.payer) && id(value.key))
        return { type: 'settlementBail', prisoner: value.prisoner, payer: value.payer, key: value.key }
      return
    case 'mireVictim':
      if (Array.isArray(value.members) && value.members.length <= 12 && value.members.every(id) && integer(value.face, 1, value.members.length))
        return { type: 'mireVictim', members: value.members, face: value.face }
      return
    case 'mireAttempt':
      if (isCheckRoll(value.roll) && value.roll.kind === 'wildernessSkill' && !value.roll.automatic
        && Array.isArray(value.helpers) && value.helpers.length <= 11 && value.helpers.every(id))
        return { type: 'mireAttempt', roll: value.roll, helpers: value.helpers }
      return
    case 'recordMireCheck':
      return { type: 'recordMireCheck' }
    case 'openMerchantChest':
      if (id(value.actor)) return { type: 'openMerchantChest', actor: value.actor }
      return
    case 'claimMerchantChest':
      if (id(value.hero) && id(value.key)) return { type: 'claimMerchantChest', hero: value.hero, key: value.key }
      if (value.hero === undefined && value.key === undefined) return { type: 'claimMerchantChest' }
      return
    case 'wildernessChoice':
      if ((value.descend === undefined || value.descend === true) && (value.camp === undefined || value.camp === true)
        && (value.investigate === undefined || value.investigate === true)
        && (value.fey === undefined || value.fey === true)
        && (value.gather === undefined || value.gather === true)
        && (value.name === undefined || bounded(value.name, 80))
        && (value.note === undefined || bounded(value.note, 1000))
        && (value.payer === undefined && value.key === undefined || id(value.payer) && id(value.key)))
        return { type: 'wildernessChoice', ...(value.descend && { descend: value.descend }), ...(value.camp && { camp: value.camp }), ...(value.investigate && { investigate: value.investigate }), fey: value.fey, gather: value.gather, name: value.name, note: value.note, payer: value.payer, key: value.key }
      return
    case 'tunnelChoice':
      if (value.payer === undefined && value.key === undefined) return { type: 'tunnelChoice' }
      if (id(value.payer) && id(value.key)) return { type: 'tunnelChoice', payer: value.payer, key: value.key }
      return
    case 'startIcemark':
      if (id(value.site) && icemarkLocationHex(value.site) && (value.urbanSettlements === undefined || value.urbanSettlements === true))
        return { type: 'startIcemark', site: value.site, ...(value.urbanSettlements && { urbanSettlements: true }) }
      return
    case 'placeIcemark': {
      if (!Array.isArray(value.placements) || !value.placements.length || value.placements.length > icemarkHexes.length) return
      const placements = []
      for (const entry of value.placements) {
        if (!object(entry) || !id(entry.location) || !id(entry.hex) || !icemarkLocationHex(entry.hex)) return
        placements.push({ location: entry.location, hex: entry.hex })
      }
      return { type: 'placeIcemark', placements }
    }
    case 'begin':
      if (typeof value.id !== 'string' || !Object.hasOwn(procedures, value.id)
        || value.pace !== undefined && (value.id !== 'travel' || !isPace(value.pace))
        || value.settlementEvents !== undefined && (value.id !== 'travel' || value.settlementEvents !== true)
        || value.wanderFace !== undefined && (value.id !== 'travel' || !integer(value.wanderFace, 1, 6))
        || value.navigator !== undefined && (value.id !== 'travel' || !id(value.navigator))
        || value.difficult !== undefined && (value.id !== 'travel' || value.difficult !== true)
        || value.habitat !== undefined && (value.id !== 'hunt' || !isHuntTerrain(value.habitat))
        || value.managedJourney !== undefined && (value.managedJourney !== true || (value.id !== 'rest' && value.id !== 'travel'
          && value.id !== 'tunnelTravel' && value.id !== 'tunnelCamp' && !isDungeonRest(value.id as ProcedureId)))
        || value.guided !== undefined && value.guided !== true
        || value.trackWeather !== undefined && (value.id !== 'event' || value.trackWeather !== true)
        || value.trackMist !== undefined && (value.id !== 'event' || value.trackWeather !== true || value.trackMist !== true)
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
      return { type: 'begin', id: value.id as ProcedureId, target: value.target, speed: value.speed, navigator: value.navigator, pace: value.pace, difficult: value.difficult, guided: value.guided, trackWeather: value.trackWeather, trackMist: value.trackMist, route: value.route, sourceWorld: value.sourceWorld, managedJourney: value.managedJourney, habitat: isHuntTerrain(value.habitat) ? value.habitat : undefined, geographicRetreat: value.geographicRetreat, dungeonBacktrack: value.dungeonBacktrack, patrolMarch: value.patrolMarch, companySize: value.companySize, contractHunt: value.contractHunt, escortContract: value.escortContract, guardhouseVersion: value.guardhouseVersion, wanderFace: value.wanderFace, settlementEvents: value.settlementEvents }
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
        || review.note !== undefined && !bounded(review.note, 1000) || review.splitSilver !== undefined && review.splitSilver !== true) return
      return { type: 'roomSearchReview', review: { key: review.key, carrier: review.carrier, note: review.note?.trim(),
        ...(review.splitSilver && { splitSilver: review.splitSilver }) } }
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
    case 'releaseGrapple':
      if (integer(value.actor, 1, gmLimits.heroes) && integer(value.target, 1, gmLimits.number) && integer(value.round, 1, gmLimits.number))
        return { type: 'releaseGrapple', actor: value.actor, target: value.target, round: value.round }
      return
    case 'creatureGripEscape':
      if (integer(value.token, 1, gmLimits.number) && integer(value.source, 1, gmLimits.number) && integer(value.round, 1, gmLimits.number))
        return { type: 'creatureGripEscape', token: value.token, source: value.source, round: value.round }
      return
    case 'gripEscape':
      if (isGripEscape(value.roll)) return { type: 'gripEscape', roll: value.roll }
      return
    case 'combatMove':
      if (isCombatDestination(value.step) && (value.impact === undefined || value.step.pushEnemy !== undefined && isCrowdImpact(value.impact)))
        return { type: 'combatMove', step: value.step, ...(value.impact && { impact: value.impact }) }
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
    case 'gearSwap':
      if (id(value.key) && bounded(value.actorName, gmLimits.name) && integer(value.actor, 1, gmLimits.heroes)
        && integer(value.round, 1, gmLimits.number) && (value.cost === 'action' || value.cost === 'move')
        && (value.releaseGrip === undefined || value.releaseGrip === true)
        && Array.isArray(value.changes) && value.changes.length >= 1 && value.changes.length <= 4 && value.changes.every(isHandChange)) {
        return { type: 'gearSwap', key: value.key, actor: value.actor, actorName: value.actorName, round: value.round,
          cost: value.cost, changes: value.changes.map(({ hand, choice }) => ({ hand, choice })), ...(value.releaseGrip && { releaseGrip: true }) }
      }
      return
    case 'combatUse': {
      if (!id(value.key) || !bounded(value.actorName, gmLimits.name) || !integer(value.actor, 1, gmLimits.heroes)
        || !integer(value.round, 1, gmLimits.number) || value.cost !== 'action' && value.cost !== 'move'
        || value.use !== 'craft' && value.use !== 'drink' && value.use !== 'extinguish' || !id(value.item)
        || value.primaMateria !== undefined && value.primaMateria !== true
        || !Array.isArray(value.subject) || value.subject.length !== 2 || !bounded(value.subject[0], 100) || !bounded(value.subject[1], 100)
        || value.dice !== undefined && !Array.isArray(value.dice) || value.potency !== undefined && !integer(value.potency, 0, 2)
        || value.healed !== undefined && !integer(value.healed, 1, gmLimits.number)
        || value.restoredMana !== undefined && !integer(value.restoredMana, 1, gmLimits.number)) return
      const command: CombatUseCommand = { type: 'combatUse', key: value.key, actor: value.actor, actorName: value.actorName, round: value.round,
        cost: value.cost, use: value.use, item: value.item, primaMateria: value.primaMateria, subject: [value.subject[0], value.subject[1]],
        dice: Array.isArray(value.dice) ? value.dice : undefined, potency: value.potency, healed: value.healed, restoredMana: value.restoredMana }
      if (validCombatUseResult(command)) return command
      return
    }
    case 'combatUseApply':
      if (id(value.key)) return { type: 'combatUseApply', key: value.key }
      return
    case 'burnEnemyTurn':
      if (integer(value.actor, 1, gmLimits.number) && integer(value.round, 1, gmLimits.number) && isBurnRolls(value.rolls))
        return { type: 'burnEnemyTurn', actor: value.actor, round: value.round, rolls: value.rolls }
      return
    case 'burnHeroTurn':
      if (integer(value.actor, 1, gmLimits.heroes) && integer(value.round, 1, gmLimits.number) && id(value.key)
        && bounded(value.name, gmLimits.name) && integer(value.hp, 1, gmLimits.number) && isBurnRolls(value.rolls))
        return { type: 'burnHeroTurn', actor: value.actor, round: value.round, key: value.key, name: value.name, hp: value.hp, rolls: value.rolls }
      return
    case 'burnHeroApply':
      if (id(value.key)) return { type: 'burnHeroApply', key: value.key }
      return
    case 'beginSurprise':
      if (Array.isArray(value.actors) && value.actors.length >= 1 && value.actors.length <= 12
        && value.actors.every(actor => object(actor) && id(actor.id) && integer(actor.difficulty, -100, 1000)))
        return { type: 'beginSurprise', actors: value.actors.map(({ id, difficulty }) => ({ id, difficulty })) }
      return
    case 'recordSurprise':
    case 'cancelSurprise':
      return { type: value.type }
    case 'spellParry':
      if (integer(value.target, 1, gmLimits.number) && isSpellParryChoice(value.choice) && isParryRoll(value.roll))
        return { type: 'spellParry', target: value.target, choice: value.choice, roll: value.roll }
      return
    case 'wardReact':
      if (isWardSource(value.source) && integer(value.amount, 1, gmLimits.number)
        && isSkill(value.skill) && isCircumstance(value.circumstance) && isWardReaction(value.reaction)
        && (value.hit === undefined || isWardHit(value.hit)))
        return { type: 'wardReact', source: value.source, amount: value.amount, skill: value.skill,
          circumstance: value.circumstance, reaction: value.reaction, ...(value.hit && { hit: value.hit }) }
      return
    case 'tactical': {
      if (!isGmEncounter(value.board) || value.board.prepared || value.board.underlay?.assetId) return
      const events = value.health
      if (events !== undefined && (!Array.isArray(events) || events.length > commandLimit
        || events.some(item => !object(item) || typeof item.name !== 'string' || item.name.length > gmLimits.name
          || !integer(item.round, 1, gmLimits.number) || !integer(item.before, 0, gmLimits.number)
          || !integer(item.after, 0, gmLimits.number) || item.before === item.after))) return
      if (value.opposition !== undefined && !isOpposition(value.opposition, value.board) || !optionalCombatActors(value.focusLost) || !optionalCombatActors(value.wakeHeroes) || !optionalCombatActors(value.damagedHeroes)) return
      if (value.roundCountdowns !== undefined && (!Array.isArray(value.roundCountdowns)
        || value.roundCountdowns.length > gmLimits.enemies * gmLimits.counters || !value.roundCountdowns.every(face => integer(face, 1, 12)))) return
      if (value.beastRechargeFaces !== undefined && (!Array.isArray(value.beastRechargeFaces)
        || value.beastRechargeFaces.length > gmLimits.heroes * gmLimits.counters || !value.beastRechargeFaces.every(face => integer(face, 1, 12)))) return
      if (value.crowdControl !== undefined && !isCrowdControlOffers(value.crowdControl)) return
      return { type: 'tactical', board: value.board, health: events, opposition: value.opposition,
        ...(value.focusLost?.length && { focusLost: value.focusLost }), ...(value.wakeHeroes?.length && { wakeHeroes: value.wakeHeroes }),
        ...(value.damagedHeroes?.length && { damagedHeroes: value.damagedHeroes }), ...(value.roundCountdowns?.length && { roundCountdowns: value.roundCountdowns }),
        ...(value.beastRechargeFaces?.length && { beastRechargeFaces: value.beastRechargeFaces }),
        ...(value.crowdControl && { crowdControl: value.crowdControl }) }
    }
    case 'webStrike':
      if (isWebStrike(value)) return value
      return
    case 'mesmerAction':
      if (isMesmerCommand(value)) return value
      return
    case 'spellCheck':
      if (isTacticalCast(value.cast)) return { type: 'spellCheck', cast: value.cast }
      return
    case 'glyphPrepare':
      if (isGlyphPlacement(value.glyph) && (value.swordSorcery === undefined || isSwordSorceryUse(value.swordSorcery)) && (value.expired === undefined || Array.isArray(value.expired)
        && value.expired.length <= gmLimits.maxGrid ** 2 && value.expired.every(isCastKey) && new Set(value.expired).size === value.expired.length))
        return { type: 'glyphPrepare', glyph: value.glyph, expired: value.expired, swordSorcery: value.swordSorcery }
      return
    case 'glyphApply':
    case 'glyphDrop':
      if (isCastKey(value.key)) return { type: value.type, key: value.key }
      return
    case 'spellReroll':
      if (isCastKey(value.key) && integer(value.face, 1, 20)) return { type: 'spellReroll', key: value.key, face: value.face }
      return
    case 'spellDamage':
      if (isCastKey(value.key) && isCastDamage(value.damage)) return { type: 'spellDamage', key: value.key, damage: value.damage }
      return
    case 'wakeSleeper':
      if (integer(value.actor, 1, gmLimits.heroes) && integer(value.target, 1, gmLimits.number))
        return { type: value.type, actor: value.actor, target: value.target }
      return
    case 'spellApply':
      if (isCastKey(value.key) && optionalCombatActors(value.focusLost) && optionalCombatActors(value.wakeHeroes)
        && optionalCombatActors(value.cleansedHeroes) && optionalCombatActors(value.damagedHeroes) && optionalCombatActors(value.fearImmuneHeroes)
        && optionalCombatActors(value.gripLost)) return { type: 'spellApply', key: value.key,
        ...(value.focusLost?.length && { focusLost: value.focusLost }), ...(value.wakeHeroes?.length && { wakeHeroes: value.wakeHeroes }),
        ...(value.cleansedHeroes?.length && { cleansedHeroes: value.cleansedHeroes }), ...(value.damagedHeroes?.length && { damagedHeroes: value.damagedHeroes }),
        ...(value.fearImmuneHeroes?.length && { fearImmuneHeroes: value.fearImmuneHeroes }), ...(value.gripLost?.length && { gripLost: value.gripLost }) }
      return
    case 'focusDrop':
      if (isCastKey(value.source)) return { type: 'focusDrop', source: value.source }
      return
    case 'endPolymorph':
      if (integer(value.actor, 1, gmLimits.heroes)) return { type: 'endPolymorph', actor: value.actor }
      return
    case 'beastAreaCheck':
      if (isBeastAreaCheck(value.attempt)) return { type: 'beastAreaCheck', attempt: value.attempt }
      return
    case 'beastSaveCritical':
      if (isBeastAreaKey(value.key) && integer(value.target, 1, gmLimits.number) && (value.benefit === 'action' || value.benefit === 'luck'))
        return { type: 'beastSaveCritical', key: value.key, target: value.target, benefit: value.benefit }
      return
    case 'beastAreaApply':
      if (id(value.key) && (value.critical === undefined || value.critical === 'damage' || value.critical === 'luck'))
        return { type: 'beastAreaApply', key: value.key, critical: value.critical }
      return
    case 'offerForceOfNature':
      if (Array.isArray(value.heroes) && value.heroes.length > 0 && value.heroes.length <= gmLimits.heroes
        && value.heroes.every(id) && new Set(value.heroes).size === value.heroes.length)
        return { type: 'offerForceOfNature', heroes: value.heroes }
      return
    case 'forceOfNature': {
      if (!id(value.hero)) return
      if (value.choice === undefined) return { type: 'forceOfNature', hero: value.hero }
      const choice = value.choice
      if (object(choice) && integer(choice.hp, 1, gmLimits.number) && object(choice.form)
        && id(choice.form.profileId) && integer(choice.form.variant, 0, gmLimits.number))
        return { type: 'forceOfNature', hero: value.hero,
          choice: { hp: choice.hp, form: { profileId: choice.form.profileId, variant: choice.form.variant } } }
      return
    }
    case 'imbuePrepare': {
      const imbue = value.imbue
      if (!object(imbue) || !isImbueKey(imbue.key) || !id(imbue.caster) || !id(imbue.wielder)
        || !isImbueWeapon(imbue.weapon) || !isImbueSpell(imbue.spell) || !integer(imbue.round, 1, gmLimits.number)
        || imbue.continual !== undefined && imbue.continual !== true || value.move !== undefined && value.move !== true
        || value.respectsWalls !== undefined && value.respectsWalls !== true
        || value.swordSorcery !== undefined && (value.move || !isSwordSorceryUse(value.swordSorcery))) return
      return { type: 'imbuePrepare', move: value.move, swordSorcery: value.swordSorcery, respectsWalls: value.respectsWalls, imbue: {
        key: imbue.key, caster: imbue.caster, wielder: imbue.wielder, weapon: imbue.weapon, spell: imbue.spell,
        round: imbue.round, continual: imbue.continual,
      } }
    }
    case 'attackCheck': {
      if (!object(value.attack) || !object(value.attack.plan)) return
      const plan = value.attack.plan
      const attack = { ...value.attack, plan: {
        ...plan, steadyAim: plan.steadyAim === undefined ? false : plan.steadyAim,
        fixed: plan.fixed === undefined ? plan.sides === 1 : plan.fixed,
      } }
      if (isAttackCheck(attack) && (value.crowdTargets === undefined || isCrowdTargets(value.crowdTargets)))
        return { type: 'attackCheck', attack, ...(value.crowdTargets && { crowdTargets: value.crowdTargets }) }
      return
    }
    case 'crowdSkip':
      if (integer(value.actor, 1, gmLimits.heroes)) return { type: 'crowdSkip', actor: value.actor }
      return
    case 'attackReroll':
      if (isAttackKey(value.key) && integer(value.face, 1, 20)) return { type: 'attackReroll', key: value.key, face: value.face }
      return
    case 'attackDamage': {
      const damage = decodeAttackDamage(value.damage)
      if (isAttackKey(value.key) && damage) return { type: 'attackDamage', key: value.key, damage }
      return
    }
    case 'fisticuffsDie':
      if (isAttackKey(value.key) && attackDice([value.faces]) && (value.benefit === undefined || isCriticalBenefit(value.benefit)))
        return { type: 'fisticuffsDie', key: value.key, faces: value.faces as number[], benefit: value.benefit }
      return
    case 'fisticuffsChoice': {
      if (!isAttackKey(value.key) || !isFisticuffsChoice(value.choice)) return
      const damage = value.damage === undefined ? undefined : decodeAttackDamage(value.damage)
      if (value.damage !== undefined && !damage) return
      return { type: 'fisticuffsChoice', key: value.key, choice: value.choice, damage }
    }
    case 'attackApply': {
      const relentless = (dice: unknown): dice is number[] | undefined => dice === undefined || Array.isArray(dice) && dice.length >= 1 && dice.length <= 2
        && dice.every(face => integer(face, 1, 4))
      if (isAttackKey(value.key) && typeof value.acted === 'boolean' && (value.zombie === undefined || value.zombie === 'protect' || value.zombie === 'sunlight')
        && relentless(value.relentless) && relentless(value.captiveRelentless) && (value.shove === undefined || isShoveChoice(value.shove)))
        return { type: 'attackApply', key: value.key, acted: value.acted, zombie: value.zombie, relentless: value.relentless,
          ...(value.captiveRelentless && { captiveRelentless: value.captiveRelentless }), ...(value.shove && { shove: value.shove }) }
      return
    }
    case 'dragonSpoils': {
      if (!Array.isArray(value.draws) || value.draws.length < 1 || value.draws.length > 10 || (value.pack !== undefined && value.pack !== true)) return
      const draws = value.draws
      if (!draws.every(draw => object(draw) && integer(draw.face, 1, 6) && (draw.face < 4 ? draw.quantity === undefined
        : Array.isArray(draw.quantity) && (draw.face === 6 ? draw.quantity.length === 1 && integer(draw.quantity[0], 1, 6)
          : draw.quantity.length === 4 && draw.quantity.every(face => integer(face, 1, 10)))))) return
      return { type: 'dragonSpoils', draws: draws.map(({ face, quantity }) => ({ face, quantity })), pack: value.pack }
    }
    case 'mistSpoils':
      if (Array.isArray(value.faces) && value.faces.length > 0 && value.faces.length <= 12 && value.faces.every(face => integer(face, 1, 6)))
        return { type: 'mistSpoils', faces: value.faces }
      return
    case 'mistLoot':
    case 'dragonLoot':
      if (value.hero === undefined || id(value.hero)) return { type: value.type, hero: value.hero }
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
      if (id(value.offer) && id(value.hero) && !isLocalSheetLink(value.hero) && (value.captainAncestry === undefined
        || typeof value.captainAncestry === 'string' && ancestries.some(ancestry => ancestry.id === value.captainAncestry)))
        return { type: 'recruitAccept', offer: value.offer, hero: value.hero,
          ...(typeof value.captainAncestry === 'string' && { captainAncestry: value.captainAncestry }) }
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
          && (effect.food === undefined || typeof effect.food === 'string' && ['ration', 'earlier', 'lodging', 'tower'].includes(effect.food)))) return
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
    case 'iceguardStatus':
      if (id(value.hero) && typeof value.iceguard === 'boolean') return { type: 'iceguardStatus', hero: value.hero, iceguard: value.iceguard }
      return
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
      || files.some(entry => entry.id === file.id) || !('backup' in readSoloHeroBackup(file.content))) return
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
    const parsed = readSoloHeroBackup(file.content)
    const repaired = 'backup' in parsed && repairRecruitPerks(parsed.backup.state)
    if (!repaired) return file
    try {
      const content = serializeSheet(repaired, JSON.parse(file.content).idioma === 'en')
      return 'backup' in readSoloHeroBackup(content) ? { ...file, content } : file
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
  if (command.type === 'offerForceOfNature') return { ...command, heroes: command.heroes.map(hero => aliases.get(hero) ?? hero) }
  if (command.type === 'forceOfNature') return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'beginWildernessConflict') return { ...command,
    actors: command.actors.map(actor => ({ ...actor, id: aliases.get(actor.id) ?? actor.id })),
    assistants: command.assistants?.map(id => aliases.get(id) ?? id) }
  if (command.type === 'chooseUlrokChampion') return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'resolveShackledStrength' && (command.decision === 'free' || command.decision === 'recruit'))
    return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'settleWildernessConflict' && command.hero) return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'beginSupply') return { ...command, members: command.members.map(id => aliases.get(id) ?? id),
    actors: command.actors.map(actor => ({ ...actor, id: aliases.get(actor.id) ?? actor.id })),
    assistants: command.assistants?.map(id => aliases.get(id) ?? id),
    feyGuides: command.feyGuides?.map(id => aliases.get(id) ?? id) }
  if (command.type === 'supplyReview') return { ...command, review: { ...command.review,
    hero: command.review.hero && (aliases.get(command.review.hero) ?? command.review.hero),
    losses: command.review.losses?.map(loss => ({ ...loss, hero: aliases.get(loss.hero) ?? loss.hero })) } }
  if (command.type === 'treantRequest' && command.action === 'collect') return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'treantRequest' && command.action === 'deliver') return { ...command, hero: aliases.get(command.hero) ?? command.hero,
    shares: command.shares.map(share => ({ ...share, hero: aliases.get(share.hero) ?? share.hero })) }
  if (command.type === 'wolfMenace' && command.action === 'claim') return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'lostChild' && command.action === 'deliver') return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if ((command.type === 'npcResolve' || command.type === 'npcTrade' || command.type === 'roadMarketQuote' || command.type === 'fieldDispatch' || command.type === 'sellDragonScales' || command.type === 'resolveHollowTree' || command.type === 'giveBeggarRations') && command.hero) return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'beginSurprise') return { ...command,
    actors: command.actors.map(actor => ({ ...actor, id: aliases.get(actor.id) ?? actor.id })) }
  if (command.type === 'settlementChoice' && command.stolen) return { ...command,
    stolen: command.stolen.map(entry => ({ ...entry, hero: aliases.get(entry.hero) ?? entry.hero })) }
  if (command.type === 'imbuePrepare') return { ...command, imbue: { ...command.imbue,
    caster: aliases.get(command.imbue.caster) ?? command.imbue.caster, wielder: aliases.get(command.imbue.wielder) ?? command.imbue.wielder } }
  if ((command.type === 'dragonLoot' || command.type === 'mistLoot') && command.hero) return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'woodAxe' || command.type === 'plunderCargo') return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'woodCheck' || command.type === 'woodSave' || command.type === 'miningCheck') {
    const roll = { ...command.roll, actor: aliases.get(command.roll.actor!) ?? command.roll.actor }
    return command.type === 'woodSave' ? { ...command, roll } : { ...command, roll, assistants: command.assistants.map(hero => aliases.get(hero) ?? hero) }
  }
  if (command.type === 'bloodTrailMedicine') return { ...command, payer: aliases.get(command.payer) ?? command.payer,
    roll: { ...command.roll, actor: aliases.get(command.roll.actor!) ?? command.roll.actor } }
  if (command.type === 'mireVictim') return { ...command, members: command.members.map(id => aliases.get(id) ?? id) }
  if (command.type === 'mireAttempt') return { ...command, helpers: command.helpers.map(id => aliases.get(id) ?? id),
    roll: { ...command.roll, actor: aliases.get(command.roll.actor!) ?? command.roll.actor } }
  if (command.type === 'rollPackLoss') return { ...command, loss: { ...command.loss,
    actor: aliases.get(command.loss.actor) ?? command.loss.actor,
    members: command.loss.members?.map(member => aliases.get(member) ?? member) } }
  if (command.type === 'openMerchantChest' || command.type === 'meetTreant') return { ...command, actor: aliases.get(command.actor) ?? command.actor }
  if (command.type === 'claimMerchantChest' && command.hero) return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'beginWolfTrap' || command.type === 'offerWolfRation' || command.type === 'offerHoundRation') {
    const actor = aliases.get(command.actor) ?? command.actor
    return command.type === 'beginWolfTrap' ? { ...command, actor } : { ...command, actor, payer: aliases.get(command.payer) ?? command.payer }
  }
  if ((command.type === 'tunnelChoice' || command.type === 'sewerChoice' || command.type === 'wildernessChoice') && command.payer) return { ...command, payer: aliases.get(command.payer) ?? command.payer }
  if (command.type === 'link' || command.type === 'unlink' || command.type === 'recruitAccept' || command.type === 'iceguardStatus') {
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
  if ((command.type === 'settlementChoice' || command.type === 'merchantDeal') && command.hero) return { ...command, hero: aliases.get(command.hero) ?? command.hero }
  if (command.type === 'settlementBail') return { ...command, prisoner: aliases.get(command.prisoner) ?? command.prisoner, payer: aliases.get(command.payer) ?? command.payer }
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
  if (local && isLocalSheetLink(local.id) && refs.has(local.id) && 'backup' in readSoloHeroBackup(local.content)) {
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
  const validated = readSoloHeroBackup(content)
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
  const next = advance(state, command)
  if (!next) return
  const prior = campaign.commands.at(-1)
  const recordsEndedSpell = prior?.type === 'tactical' && prior.board.enemies.some(enemy => enemy.effects?.some(effect =>
    effect.spell?.endsOnAction || breaksOnDamage(effect.condition, effect.spell)
      && prior.health?.some(change => change.name === enemy.name && change.after < change.before)))
  if (command.type === 'tactical' && prior?.type === 'tactical' && !recordsEndedSpell
    && !command.beastRechargeFaces?.length && !prior.beastRechargeFaces?.length
    && !command.focusLost?.length && !prior.focusLost?.length && !command.wakeHeroes?.length && !prior.wakeHeroes?.length
    && !command.damagedHeroes?.length && !prior.damagedHeroes?.length) {
    const earlier = campaign.commands.slice(0, -1)
    // An opening board can establish facts that a later snapshot cannot establish on its own.
    const compacted = advance(replay(earlier, campaign.icemarkReputation), command)
    // The guard rises from a recorded death, which might disappear when replacing an earlier board.
    if (compacted && (wildernessResult(state)?.number !== 105 || JSON.stringify(compacted.pending) === JSON.stringify(next.pending)))
      return { ...campaign, commands: [...earlier, command] }
  }
  return { ...campaign, commands: [...campaign.commands, command] }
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

