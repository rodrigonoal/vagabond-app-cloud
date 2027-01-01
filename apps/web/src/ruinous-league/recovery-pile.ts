import { gmLimits, nextGmId, type GmEncounter, type GmToken } from '@vagabond/domain/gm-table'
import type { LeagueBattle } from './combat-round'
import type { Exploration } from './exploration'
import { combineLeagueTreasure } from './exploration-room-treasure'

export function placeRecovery(exploration: Exploration, source: GmEncounter, drops: LeagueBattle['thrownWeapons']) {
  const encounter = { ...source, tokens: [...source.tokens] }
  let containers = exploration.containers
  if (drops?.length) {
    containers = [...containers ?? []]
    const markers = new Map(encounter.tokens.map((token) => [token.id, token]))
    for (const { x, y, item, shed, preserved } of drops) {
      const existing = containers.find((container) => container.recovery && container.room === encounter.id
        && markers.get(container.token)?.x === x && markers.get(container.token)?.y === y)
      if (existing) {
        containers[containers.indexOf(existing)] = { ...existing, shed: shed || existing.shed,
          preserved: preserved ? [...existing.preserved ?? [], preserved] : existing.preserved,
          items: combineLeagueTreasure(existing, { items: [item] }).items }
      } else if (encounter.tokens.length < gmLimits.tokens) {
        const id = nextGmId(encounter.tokens)
        const marker: GmToken = { id, x, y, name: '', kind: 'object', symbol: 'sword', color: 'steel' }
        encounter.tokens.push(marker)
        markers.set(id, marker)
        containers.push({ room: encounter.id, token: id, items: [item], opened: true, recovery: true, shed, preserved: preserved && [preserved] })
      }
    }
  }
  return { encounter, containers }
}
