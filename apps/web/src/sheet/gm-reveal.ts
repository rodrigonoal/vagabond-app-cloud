import type { GmPublicScene, PresentationFrame } from '@vagabond/domain/gm-presentation'

// Like travel, the permission to animate belongs to the committed object,
// never to a reusable token number, a save or a history entry.
const deliberate = new WeakSet<object>()

export function rememberReveal<T extends object>(token: T) {
  deliberate.add(token)
  return token
}

// Only an explicit publication may animate an addition. Reuse the existing
// transition opt-out for placement, copies and restoration in the same scene.
export function publicEntrances(previous: PresentationFrame | undefined, scene: GmPublicScene,
  sources: readonly {id: number}[]) {
  if (!previous || previous.scene.sceneId !== scene.sceneId || previous.scene.tokens.length >= scene.tokens.length) return scene
  const known = new Set(previous.scene.tokens.map(t => t.id))
  const allowed = new Set(sources.filter(token => deliberate.delete(token)).map(token => token.id))
  const tokens = scene.tokens.map(token => token.kind === 'marker' && token.sprite && !known.has(token.id) && !allowed.has(token.id)
    ? { ...token, noTransition: true as const } : token)
  return { ...scene, tokens }
}

const entrances = new WeakSet<object>()

export function receiveReveals(before: GmPublicScene | undefined, scene: GmPublicScene) {
  if (!before?.sceneId || before.sceneId !== scene.sceneId || before.tokens.length >= scene.tokens.length) return
  const known = new Set(before.tokens.map(t => t.id))
  for (const t of scene.tokens) {
    if (t.kind === 'marker' && t.sprite && 'id' in t.sprite && !t.remains && !t.noTransition &&
      !known.has(t.id) && !t.conditions?.includes('invisible') && t.health?.fraction !== 0) entrances.add(t)
  }
}

export const entering = (token: object) => entrances.has(token)
