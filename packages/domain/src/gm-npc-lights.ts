import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmSeededRandom } from './gm-generation-random'
import { illumination } from './gm-lights'
import type { GmEncounter } from './gm-table'
import type { GmLightSource } from './light-items'

// A preparation suggestion only. The printed senses and equipment take
// precedence over the role. Unknown anatomy never implies a spare hand.
export function lightPreference(id: string) {
  const p = gmReferenceProfileById.get(id)
  if (!p || /darksight|darkvision|blindsight|echolocation|seismicsense|allsight/i.test(p.stats.Senses ?? '')) return
  const traveler = /\b(trader|merchant|travell?er|pilgrim|caravaner)\b/i.test(p.original)
  const adventurer = /\b(hobbit|halfling)\b/i.test(p.original)
  if (!p.types.includes('Humanlike') && !adventurer && !(/skeleton/.test(id) && p.types.includes('Undead'))) return
  if (p.types.includes('Beast') || p.types.includes('Artificial')) return
  const kit = [p.stats.Armor, ...p.actions].join(' ')
  if (
    /shield|buckler|two.hand|greatsword|great axe|greataxe|halberd|maul|pike|bow\b|arbalest|dual wield|both hands|combo:|claw|bite/i.test(
      kit,
    )
  )
    return
  if (traveler) return 'lantern'
  if (
    adventurer ||
    ['guard', 'bandit', 'brigand', 'commoner', 'noble', 'apothecary', 'acolyte', 'scholar', 'skeleton'].includes(id)
  )
    return 'either'
}

// Resolve the winning layout only. No changes to placement, encounter
// composition, other random streams or existing GM equipment.
export function equipForDarkness(board: GmEncounter, seed: number, preserved: ReadonlySet<number> = new Set()) {
  const lighting = board.lighting
  if (!lighting || lighting.ambient !== 'dark') return board
  const random = gmSeededRandom(seed)
  const enemies = new Map(board.enemies.map((enemy) => [enemy.id, enemy.profileId]))
  const tokens = board.tokens.slice()
  const placed = (lighting.points ?? []).map(({ x, y, light }, i) => ({
    id: -i - 1,
    kind: 'light',
    x,
    y,
    symbol: 'box' as const,
    lights: [light],
  }))
  let field: ReturnType<typeof illumination> | undefined
  const candidates = tokens
    .flatMap((actor, index) => {
      const role =
        actor.enemyId &&
        !preserved.has(actor.id) &&
        actor.lights === undefined &&
        lightPreference(enemies.get(actor.enemyId) ?? '')
      return role ? [{ index, role, order: random() }] : []
    })
    .sort((a, b) => a.order - b.order)
  let count = 0
  for (const { index, role } of candidates) {
    if (count >= Math.ceil(candidates.length / 3)) break
    const actor = tokens[index]
    if (random() > (role === 'lantern' ? 0.68 : 0.43)) continue
    field ??= illumination(
      board.columns,
      board.rows,
      [...tokens, ...placed],
      board.relief,
      lighting.ambient,
      lighting.dim,
    )
    if (field.at(actor).condition !== 'dark') continue
    const light: GmLightSource = {
      id: role === 'lantern' || random() < 0.29 ? 'hooded-lantern' : 'torch-basic',
      on: true,
    }
    tokens[index] = { ...actor, lights: [light] }
    count++
    field = undefined
  }
  return count ? { ...board, tokens } : board
}
