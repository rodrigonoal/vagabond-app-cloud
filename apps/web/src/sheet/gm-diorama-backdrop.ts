import type { GmLighting } from '@vagabond/domain/gm-relief'
import type { GmSurface, GmToken } from '@vagabond/domain/gm-table'

// A room's floor and walls already form a cutaway. In particular a station
// lighting profile also occurs inside workshops, train cars and ships.
export function dioramaBackdrop(
  surface: GmSurface | undefined,
  lighting: GmLighting | undefined,
  tokens: readonly Pick<GmToken, 'scenery'>[],
) {
  if (!surface) return
  const fixtures = new Set(tokens.map((t) => t.scenery))
  if (fixtures.has('hull') || fixtures.has('mainmast') || fixtures.has('gunwale')) return 'sea'
  if (fixtures.has('carWindow')) return
  if (fixtures.has('tracks') || fixtures.has('engine')) return 'station'
  if (lighting?.profile === 'cavern') return 'cavern'
  if (surface === 'wood' || (surface === 'planks' && lighting?.profile !== 'snow')) return
  if (surface === 'snow' || surface === 'frost' || surface === 'ice' || lighting?.profile === 'snow') return 'snow'
  if (surface === 'cobblestone' && (fixtures.has('townhouse') || fixtures.has('fruitCart'))) return 'street'
  if (surface === 'sand') return lighting?.profile === 'forest' ? 'shore' : 'desert'
  if (surface === 'sea' || surface === 'water') return 'sea'
  if (surface === 'grass' || surface === 'dirt') return 'forest'
  if (surface === 'stone' && fixtures.has('ridge')) return 'mountain'
}

export type Surroundings = NonNullable<ReturnType<typeof dioramaBackdrop>>
