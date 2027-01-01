import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources, planSheetRecovery } from '@vagabond/domain/sheet-tracking'
import { advanceExplorationScene } from './exploration-clock'
import { spendCarriedRation } from './nourishment'
import type { PartyHero, PartySave } from './party-save'

export function explorationBreatherOptions(party: PartySave) {
  const respite = party.exploration?.respiteRooms?.includes(party.exploration.current) ?? false
  const participants = party.heroes.flatMap((hero) => {
    if (hero.fallen || hero.lastBreatherShift === party.elapsedShifts) return []
    const sheet = deriveCharacter(hero.choices)
    const ration = spendCarriedRation(hero.choices, sheet)
    if (!ration) return []
    const choices = { ...hero.choices, ...ration }
    const recovery = planSheetRecovery(sheet, choices.tracking, 'breather')
    if (!recovery) return []
    const { hp, maxMana, mana, luck } = currentResources(sheet, hero.choices.tracking)
    const restoredMana = respite && mana !== null && maxMana !== null && maxMana > mana
    const recoveryTracking = restoredMana ? { ...recovery, mana: maxMana } : recovery
    const after = currentResources(sheet, recoveryTracking)
    const updated: PartyHero = { ...hero, lastBreatherShift: party.elapsedShifts, choices: { ...choices, tracking: recoveryTracking } }
    return [{ id: hero.id, name: hero.choices.name.trim() || `#${hero.id}`, updated,
      hp: (after.hp ?? 0) - (hp ?? 0), mana: (after.mana ?? 0) - (mana ?? 0), luck: (after.luck ?? 0) - (luck ?? 0) }]
  })
  return { respite, participants }
}

export function takeExplorationBreather(party: PartySave, heroIds: readonly number[]) {
  const { exploration } = party
  if (!exploration || exploration.outside || exploration.collapse || exploration.check || exploration.trap || party.battle || party.road?.pending
    || !heroIds.length || new Set(heroIds).size !== heroIds.length) return
  const { respite, participants } = explorationBreatherOptions(party)
  const selected = participants.filter(({ id }) => heroIds.includes(id))
  if (selected.length !== heroIds.length) return
  const heroes = party.heroes.map((hero) => selected.find(({ id }) => id === hero.id)?.updated ?? hero)
  const next = { ...party, heroes, exploration: { ...exploration, scenes: exploration.scenes + 1,
    respiteRooms: respite ? exploration.respiteRooms?.filter((room) => room !== exploration.current) : exploration.respiteRooms } }
  return advanceExplorationScene(next, respite ? 0 : 1, 'rest')
}
