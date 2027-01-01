import { advancePotionTime } from './potion-time'
import { deriveCharacter } from '@vagabond/domain/character'
import { planStudy, type StudyRequest } from '@vagabond/domain/sheet-study'
import { advanceFieldTime } from './spell-field'
import { advanceAge } from './spell-leech'
import { currentResources, endTemporarySpells } from '@vagabond/domain/sheet-tracking'
import { advanceLeagueSickness, finishLeagueSicknessRound, leagueSickness } from './combat-conditions'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import { reuniteDungeonCasualties } from './dungeon-resurrection'
import { leagueDice } from './league-dice'
import type { ExpeditionRegeneration, ExpeditionSickness, PartyHero, PartySave, StudiedBatch } from './party-save'
import { tickLeagueRegeneration } from './recovery-potions'
import { roadWeatherAfterShift } from './road-rules'

const shiftsPerDay = 4
const roundsPerShift = 6 * 60 * 6

export function leagueDate(elapsedShifts: number) {
  return { day: Math.floor(elapsedShifts / shiftsPerDay) + 1, shift: elapsedShifts % shiftsPerDay + 1 }
}
export const nextLeagueDawn = (elapsedShifts: number) => (Math.floor(elapsedShifts / shiftsPerDay) + 1) * shiftsPerDay

export function heldStudy(hero: PartyHero, elapsedShifts: number): StudiedBatch[] {
  const count = hero.choices.tracking?.counters?.study ?? 0
  return hero.studied ?? (count > 0 ? [{ count, expiresAt: elapsedShifts + shiftsPerDay }] : [])
}

// Combat spends dice before applying the attack. A Craft check may spend the
// oldest die and earn another in the same action, leaving the total unchanged.
export function dateStudyGain(hero: PartyHero, elapsedShifts: number): PartyHero {
  const count = hero.choices.tracking?.counters?.study ?? 0
  if (!count) return hero
  const studied = hero.studied ?? []
  const earned = count - studied.reduce((sum, batch) => sum + batch.count, 0)
  return earned > 0 ? { ...hero, studied: [...studied, { count: earned, expiresAt: elapsedShifts + shiftsPerDay }] } : hero
}

export function merchantShiftLuck(hero: PartyHero) {
  return hero.choices.heroClass === 'merchant' && !hero.fallen && !hero.stoneCurse && hero.dungeonDeathDawn === undefined
    && deriveCharacter(hero.choices).features.some(feature => feature.id === 'merchant-line-goes-up')
}

export function advanceTownTime(party: PartySave, shifts: number, activity: boolean | { craft: number } = false): PartySave | undefined {
  const traveling = activity === true
  const elapsedShifts = party.elapsedShifts + shifts
  if (!Number.isSafeInteger(shifts) || shifts < 1 || !Number.isSafeInteger(elapsedShifts + shiftsPerDay) || party.road?.pending) return
  party = advancePotionTime(party, roundsPerShift * shifts, elapsedShifts >= nextLeagueDawn(party.elapsedShifts))
  party = { ...advanceFieldTime(advanceAge(party)), lastDawn: undefined, lastRecovery: undefined, lastHands: undefined }
  let road = party.road
  for (let remaining = shifts; remaining > 0 && road && Object.keys(road.weather).length; remaining--) {
    road = roadWeatherAfterShift(road)
  }
  const restedHeroes = party.heroes.map((hero) => {
    const tracking = hero.choices.tracking
    const studied = heldStudy(hero, party.elapsedShifts).filter(({ expiresAt }) => expiresAt > elapsedShifts)
    const oldCount = tracking?.counters?.study ?? 0
    if (!oldCount && !tracking?.temporarySpells?.length) return hero
    const rested = tracking?.temporarySpells?.length ? endTemporarySpells(tracking) : tracking
    const count = studied.reduce((sum, batch) => sum + batch.count, 0)
    return { ...hero, studied, choices: { ...hero.choices, tracking: count === oldCount ? rested
      : { ...rested, counters: { ...rested?.counters, study: count } } } }
  })
  const settleTime = (elapsed: PartySave) => {
    // Only the crafter spends a Craft Shift. Every active traveler spends Travel,
    // including the navigator and anyone foraging along the way.
    const credited = !activity ? elapsed : { ...elapsed, heroes: elapsed.heroes.map(hero => {
      if (typeof activity === 'object' && activity.craft !== hero.id || !merchantShiftLuck(hero)) return hero
      const { choices } = hero
      const luck = currentResources(deriveCharacter(choices), choices.tracking).luck
      if (luck === null || !Number.isSafeInteger(luck + shifts)) return hero
      return { ...hero, choices: { ...choices, tracking: { ...choices.tracking, luck: luck + shifts } } }
    }) }
    return traveling ? credited : reuniteDungeonCasualties(credited)
  }
  if (!restedHeroes.some(({ sickness, choices }) => sickness || choices.tracking?.regenerationPotion)) {
    return settleTime({ ...party, elapsedShifts, heroes: restedHeroes, road, lastSickness: undefined, lastRegeneration: undefined })
  }
  const dice = leagueDice(party.sicknessRandom ?? party.road?.random ?? party.elapsedShifts)
  const hits: ExpeditionSickness['hits'] = []
  const healing: ExpeditionRegeneration['healing'] = []
  const heroes = restedHeroes.map((hero) => {
    if (hero.fallen || !hero.sickness && !hero.choices.tracking?.regenerationPotion) return hero
    const combat = leagueCombatHero(hero, hero.sickness)
    let actor = combat.conditions.includes('sickened') ? combat : { ...combat, effects: undefined }
    let member = hero
    let rounds = shifts * roundsPerShift
    let damage = 0
    let restored = 0
    while (rounds > 0 && actor.hp && member.choices.tracking?.regenerationPotion) {
      rounds--
      const step = finishLeagueSicknessRound(actor, dice)
      damage += step.damage
      const ticked = tickLeagueRegeneration(recordLeagueCombatHero(member, step.actor, actor.effects), dice)
      actor = step.actor
      if (!ticked) break
      restored += ticked.receipt.restored
      member = ticked.hero
      actor = { ...actor, hp: member.choices.tracking?.hp ?? actor.hp }
    }
    const later = advanceLeagueSickness(actor, dice, rounds)
    actor = later.actor
    damage += later.damage
    if (damage) hits.push({ hero: hero.id, name: combat.name, damage, fallen: actor.hp === 0 })
    if (restored) healing.push({ hero: hero.id, name: combat.name, restored })
    const sickness = leagueSickness(actor.effects)
    return { ...recordLeagueCombatHero(member, actor, combat.effects), sickness: actor.hp && sickness.length ? sickness : undefined }
  })
  return settleTime({ ...party, elapsedShifts, heroes, road, sicknessRandom: dice.state,
    lastSickness: hits.length ? { shift: elapsedShifts, hits } : undefined,
    lastRegeneration: healing.length ? { shift: elapsedShifts, healing } : undefined })
}

export function gainStudiedDie(party: PartySave, id: number,
  replacement?: Extract<StudyRequest, { method: 'study' }>['replacement']): PartySave | undefined {
  const next = advanceTownTime(party, 1)
  const hero = next?.heroes.find(member => member.id === id)
  if (!next || !hero) return
  if (hero.fallen) return next
  const patch = planStudy(hero.choices, deriveCharacter(hero.choices), { method: 'study', replacement })
  if (!patch) return
  const updated = dateStudyGain({ ...hero, choices: { ...hero.choices, ...patch } }, next.elapsedShifts)
  return { ...next, heroes: next.heroes.map(member => member === hero ? updated : member) }
}

export function addStudiedDie(party: PartySave, id: number): PartySave | undefined {
  const hero = party.heroes.find((entry) => entry.id === id)
  if (!hero) return
  const tracking = hero.choices.tracking
  const count = (tracking?.counters?.study ?? 0) + 1
  if (!Number.isSafeInteger(count)) return
  const studied = [...heldStudy(hero, party.elapsedShifts), { count: 1, expiresAt: party.elapsedShifts + shiftsPerDay }]
  return { ...party, heroes: party.heroes.map((entry) => entry.id === id ? {
    ...entry, studied, choices: { ...entry.choices, tracking: { ...tracking, counters: { ...tracking?.counters, study: count } } },
  } : entry) }
}
