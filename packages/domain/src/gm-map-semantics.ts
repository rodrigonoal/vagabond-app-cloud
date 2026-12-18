import { gmFootprintCells } from './gm-grid'
import { gmTerrainAt } from './gm-movement'
import type { GmToken } from './gm-table'

export type GmMapSemantic = 'normal' | 'difficult' | 'magical' | 'climb' | 'water' | 'wall'
  | 'barrier' | 'obstacle' | 'opening' | 'start' | 'marker' | 'creature' | 'area'
export type GmMapItem = Pick<GmToken, 'terrain' | 'mapRole' | 'symbol' | 'x' | 'y' | 'width' | 'height' | 'footprint'> &
  { id: string | number; kind: string; name?: string }

export function gmMapSemantic(token: Pick<GmMapItem, 'kind' | 'symbol' | 'mapRole' | 'terrain' | 'name'>): GmMapSemantic {
  if (token.kind === 'area') return 'area'
  if (token.kind !== 'object') return token.kind === 'marker' ? 'marker' : 'creature'
  const solid = token.terrain === 'wall' || !token.terrain && token.symbol === 'wall'
  if (solid && (token.mapRole === 'barrier' || token.mapRole === 'obstacle')) return token.mapRole
  if (solid) return 'wall'
  if (token.terrain) return token.terrain
  if (token.mapRole === 'start' || token.mapRole === 'opening') return token.mapRole
  if (token.symbol === 'door') return 'opening'
  if (token.symbol === 'flag' && /^(Posição inicial do grupo|Party starting position)$/.test(token.name ?? '')) return 'start'
  return 'marker'
}

export function gmMapElementRules(item: GmMapItem, rules: Parameters<typeof gmTerrainAt>[3]) {
  const marker = { ...item, id: 1, name: item.name ?? '', color: 'ink' as const, kind: 'object' as const }
  const probe = { ...marker, id: 2, width: 1, height: 1, footprint: undefined }
  const point = gmFootprintCells(marker)[0] ?? marker
  const { wall, difficult } = item.kind === 'object'
    ? gmTerrainAt([marker], probe, point, rules) : { wall: false, difficult: false }
  return { wall, difficult, blocked: wall && rules.movementMode !== 'phase', canEnd: !wall }
}

export function gmPublishedMapElement(token: Pick<GmToken, 'kind' | 'terrain' | 'mapRole' | 'symbol' | 'publication' | 'name'>) {
  return token.kind === 'object' && token.publication?.showTerrain === true
    ? { terrain: token.terrain, mapRole: token.mapRole ?? (gmMapSemantic(token) === 'start' ? 'start' : token.symbol === 'door' ? 'opening' : undefined) }
    : {}
}

export function gmMapPublishedSymbol(token: Pick<GmToken, 'kind' | 'terrain' | 'mapRole' | 'symbol' | 'publication' | 'name'>) {
  const visual = gmMapSemantic(token)
  return token.kind !== 'object' || token.publication?.showTerrain === true || visual === 'marker' ? token.symbol : 'initials'
}
