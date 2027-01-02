import { advancePotionTime } from './potion-time'
import { advanceFieldTime } from './spell-field'
import { advanceAge } from './spell-leech'
import { arriveFromExpedition, markExpedition } from './expedition-xp'
import type { Exploration } from './exploration'
import type { PartySave } from './party-save'
import { advanceTownTime, nextLeagueDawn } from './town-time'
import { advanceLeagueSickness, expireLeagueCombatConditions, leagueSickness } from './combat-conditions'
import { keepStoneCurse, leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import { syncLeagueRestraints } from './combat-restraints'
import { leagueDice } from './league-dice'

export const explorationClockCount = 6
export const explorationClockSegments = 6
export const explorationClockLimit = explorationClockCount * explorationClockSegments
export const encounterDangerDice = (progress: number) => 1 + Math.floor(progress / explorationClockSegments)
const roundsPerScene = 60

export const collapseCauses = {
  move: ['Movimento', 'Movement'],
  crossing: ['Explorar nova área', 'Explore a new area'],
  force: ['Arrombar porta', 'Break door'],
  lock: ['Usar gazua', 'Pick lock'],
  disarm: ['Desarmar armadilha', 'Disarm trap'],
  mute: ['Conjurar Silêncio', 'Cast Mute'],
  knock: ['Conjurar Abrir', 'Cast Knock'],
  rest: ['Pausa', 'Breather'],
  search: ['Procurar na área', 'Search area'],
  container: ['Examinar recipiente', 'Search container'],
  track: ['Rastrear', 'Track'],
  steal: ['Furtar', 'Pick pockets'],
  imbue: ['Imbuir arma', 'Imbue weapon'],
  petrification: ['Petrificação do grupo', 'Party petrification'],
  enflesh: ['Conjurar Encarnar', 'Cast Enflesh'],
  cure: ['Conjurar Restauração', 'Cast Cure'],
  armor: ['Vestir ou tirar armadura', 'Don or doff armor'],
  scroll: ['Ler pergaminho', 'Read scroll'],
} as const
export type CollapseCause = keyof typeof collapseCauses

export function advanceExplorationScene(party: PartySave, ticks: number, cause?: CollapseCause) {
  const advanced = advanceExplorationClock(advanceFieldTime(advanceAge(advancePotionTime(party, roundsPerScene), 1), 1), ticks, cause)
  const { exploration } = advanced
  if (!exploration || exploration.collapse || !advanced.heroes.some(({ sickness, fallen }) => !fallen && sickness?.length)) return advanced
  const dice = leagueDice(advanced.sicknessRandom ?? exploration.random)
  const hits: NonNullable<PartySave['lastSickness']>['hits'] = []
  const heroes = advanced.heroes.map((hero) => {
    if (hero.fallen || !hero.sickness?.length) return hero
    const combat = leagueCombatHero(hero, hero.sickness)
    if (!combat.conditions.includes('sickened')) return { ...hero, sickness: undefined }
    const { actor, damage } = advanceLeagueSickness(combat, dice, roundsPerScene)
    const fallen = actor.hp === 0
    const sickness = fallen ? [] : leagueSickness(actor.effects)
    if (damage) hits.push({ hero: hero.id, name: combat.name, damage, fallen })
    return { ...recordLeagueCombatHero(hero, actor, hero.sickness), sickness: sickness.length ? sickness : undefined,
      ...(fallen && { dungeonDeathDawn: nextLeagueDawn(advanced.elapsedShifts) }) }
  })
  const trap = heroes.some(({ id, fallen }) => fallen && id === exploration.trap?.hero) ? undefined : exploration.trap
  return { ...advanced, heroes, sicknessRandom: dice.state, exploration: { ...exploration, trap },
    lastSickness: hits.length ? { shift: advanced.elapsedShifts, hits } : undefined }
}

export function advanceExplorationClock(party: PartySave, ticks: number, cause?: CollapseCause): PartySave {
  const { exploration } = party
  if (!exploration || exploration.outside || exploration.collapse || exploration.conclusion || ticks <= 0) return party
  const progress = Math.min(explorationClockLimit, (exploration.progress ?? 0) + ticks)
  if (progress < explorationClockLimit) return { ...party, exploration: { ...exploration, progress } }
  const dawn = nextLeagueDawn(party.elapsedShifts)
  const released = party.battle
    ? expireLeagueCombatConditions(syncLeagueRestraints({ ...party.battle, heroes: party.heroes, phase: 'defeat' })).heroes : party.heroes
  const heroes = released.map((member) => {
    const hero = keepStoneCurse(member, party.battle?.effects[member.id])
    return hero.fallen ? hero : { ...hero, fallen: true as const, dungeonDeathDawn: dawn,
      sickness: undefined, choices: { ...hero.choices, tracking: { ...hero.choices.tracking, hp: 0 } } }
  })
  return (party.battle?.checkMarks ?? []).reduce<PartySave>(markExpedition, {
    ...party, heroes, battle: undefined, exploration: { ...exploration, progress, check: undefined, trap: undefined, arrivalDoor: undefined,
      tracks: undefined, tracksRoom: undefined, tracking: undefined,
      collapse: { dawn, ...(cause && { cause, from: exploration.progress ?? 0 }) } },
  })
}

export function returnFromCollapse(party: PartySave): PartySave | undefined {
  const { exploration } = party
  const collapse = exploration?.collapse
  if (!exploration || !collapse || collapse.returned || party.battle || party.road?.pending) return
  const elapsed = advanceTownTime(party, collapse.dawn - party.elapsedShifts)
  if (!elapsed) return
  const hasDeathRecord = elapsed.heroes.some(({ dungeonDeathDawn }) => dungeonDeathDawn !== undefined)
  // Legacy collapses predate individual death records. Arrival applies recovery exactly once.
  const heroes = hasDeathRecord ? elapsed.heroes : elapsed.heroes.map(hero => ({ ...hero, dungeonDeathDawn: collapse.dawn }))
  return arriveFromExpedition({ ...elapsed, heroes, exploration: { ...exploration, outside: true,
    collapse: { ...collapse, returned: true } } satisfies Exploration }, 0)
}
