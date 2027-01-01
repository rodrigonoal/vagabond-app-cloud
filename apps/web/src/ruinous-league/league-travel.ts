import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmToken } from '@vagabond/domain/gm-table'

// Attach only the path accepted by the movement solver. Saves and room
// transfers have no route, even when the new room reuses an actor id.
const routes = new WeakMap<GmToken, GmPoint[]>()

export function recordLeagueTravel(from: GmToken, moved: GmToken, anchors: GmPoint[]) {
  const end = anchors.at(-1)
  if (end && end.x === moved.x && end.y === moved.y)
    routes.set(moved, [{ x: from.x, y: from.y }, ...anchors])
  return moved
}

export function withTravelLabel(token: GmToken, name: string) {
  const labeled = { ...token, name }
  const path = routes.get(token)
  if (path) routes.set(labeled, path)
  return labeled
}

export function leagueTravel(token: GmToken) {
  return routes.get(token)
}
