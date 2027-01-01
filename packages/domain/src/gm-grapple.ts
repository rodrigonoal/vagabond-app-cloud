import { gmHeroForm } from './gm-druid'
import { gmFootprintDistance, gmFootprintsOverlap } from './gm-grid'
import { boardLevels } from './gm-relief'
import { resolveEnemyDeath } from './gm-remains'
import { gmTokenSize } from './gm-size'
import { patchGmEncounter, type GmEncounterState, type GmHero, type GmTable, type GmToken } from './gm-table'
import { gmParticipantMovement, newGmMovement } from './gm-movement'
import { gmActionDistance, gmCreatureActions, type GmTacticalAction } from './gm-action-range'

export type GrappleChange = { by: number; target: number; mode: 'grapple' | 'wield' | 'release' | 'escape' }
export type ActorAttachment = { parent: number; pose: 'two-handed' | 'grapple' | 'reach' }

function distance(board: GmEncounterState, a: GmToken, b: GmToken) {
  const levels = boardLevels(board)
  return board.grid?.mode === 'hex' ? 5 * gmFootprintDistance(a, b, true, levels) : gmActionDistance(a, b, levels)
}

// Alpha 6 pp. 13, 67. These are reported results, never rolls made on the player's behalf.
export function grapplePair(board: GmEncounterState, heroes: readonly GmHero[], by: number, target: number) {
  const carrier = board.tokens.find(t => t.id === by)
  const held = board.tokens.find(t => t.id === target)
  if (!carrier || !held || carrier === held || carrier.grapple || held.kind === 'object'
    || gmHeroForm(board, carrier.heroId) || gmHeroForm(board, held.heroId)) return
  const hero = heroes.find(h => h.id === carrier.heroId)
  const enemy = board.enemies.find(e => e.id === carrier.enemyId)
  const holder = hero ?? enemy
  const being = held.enemyId === undefined ? heroes.find(h => h.id === held.heroId)
    : board.enemies.find(e => e.id === held.enemyId)
  if (!holder || hero?.archived || enemy?.remains || holder.hp === 0 || !being || being.hp === 0
    || ('archived' in being && being.archived) || ('remains' in being && being.remains)
    || holder.conditions.some(c => ['incapacitated','paralyzed','unconscious','petrified'].includes(c))
    || board.tokens.some(t => t.grapple?.by === target || t !== held && t.grapple?.by === by)
    || held.grapple && held.grapple.by !== by) return
  const difference = gmTokenSize(held, board.enemies, heroes) - gmTokenSize(carrier, board.enemies, heroes)
  if (difference > 1) return
  const feet = distance(board, carrier, held)
  if (feet > 5) {
    const reach = enemy ? gmCreatureActions(enemy).filter(a => a.kind === 'melee' && /restrain|grapple/i.test(a.procedure ?? '')).map(a => a.range?.feet ?? 5)
      : hero?.combat?.attacks.filter(a => a.grapple && !a.ranged).map(a => a.range ?? 5) ?? []
    if (feet > Math.max(5, ...reach)) return
  }
  const bully = !!hero?.combat?.perks.includes('bully')
  return { carrier, held, holder, hero, being, smaller: difference < 0, close: feet <= 5,
    favored: bully && difference < 0, canWield: bully && difference <= 0 && feet <= 5 }
}

export function currentGrapple(board: GmEncounterState, heroes: readonly GmHero[], by: number) {
  const held = board.tokens.find(t => t.grapple?.by === by)
  const pair = held && grapplePair(board, heroes, by, held.id)
  return pair?.being.conditions.includes('restrained') ? pair : undefined
}

export function wieldedBeing(board: GmEncounterState, heroes: readonly GmHero[], by: number) {
  const pair = currentGrapple(board, heroes, by)
  return pair?.hero && pair.canWield && pair.held.grapple?.wielded ? { ...pair, hero: pair.hero } : undefined
}

export function actorAttachments(board: GmEncounterState, heroes: readonly GmHero[]) {
  const result = new Map<number, ActorAttachment>()
  for (const token of board.tokens) {
    if (token.grapple) {
      const pair = currentGrapple(board, heroes, token.grapple.by)
      if (pair?.held === token) result.set(token.id, { parent: pair.carrier.id,
        pose: token.grapple.wielded && pair.canWield ? 'two-handed' : pair.close ? 'grapple' : 'reach' })
      continue
    }
    // League reports the source and reach of a successful grab separately from webs and other restraints.
    if (token.heroId === undefined) continue
    const hero = heroes.find(h => h.id === token.heroId)
    if (!hero?.hp || !hero.conditions.includes('restrained')) continue
    const source = hero.effects?.find(e => e.restraintSource)?.restraintSource
    if (!source || !board.enemies.find(e => e.id === source.enemy)?.hp) continue
    const parent = board.tokens.find(t => t.enemyId === source.enemy)
    if (!parent || parent.grapple) continue
    const feet = distance(board, parent, token)
    // Sticky binds an adjacent hero without moving them into the Cube's damaging footprint.
    const outsideCube = board.enemies.some(e => e.id === source.enemy && e.profileId === 'gelatinous-cube')
      && !gmFootprintsOverlap(token, parent)
    if (feet <= source.reach) result.set(token.id, { parent: parent.id, pose: feet <= 5 && !outsideCube ? 'grapple' : 'reach' })
  }
  return result
}

export function bullyWeapon(hero: GmHero): NonNullable<GmHero['combat']>['attacks'][number] {
  const difficulty = hero.combat?.brawl ?? hero.combat?.attacks.find(a => a.names[1] === 'Unarmed')?.difficulty
  return { names: ['Marreta Orgânica', 'Organic Maul'] as [string, string], difficulty, defense: difficulty, damage: 'd4', range: 5 }
}

export function bullyAction(hero: GmHero, held: GmToken): GmTacticalAction {
  return { id: 'bully-' + held.id, names: bullyWeapon(hero).names, kind: 'melee', range: { feet: 5 },
    detail: ['d4 · Briga · 2M · Defesa', 'd4 · Brawl · 2H · Defense'] }
}

export function changeGrapple(table: GmTable, sessionId: number, boardId: number, change: GrappleChange) {
  let heroes = table.heroes
  const next = patchGmEncounter(table, sessionId, boardId, board => {
    const { by, target, mode } = change
    const held = board.tokens.find(t => t.id === target)
    if (!held) return board
    const pair = grapplePair(board, heroes, by, target)
    const previous = held.grapple
    const release = mode === 'release' || mode === 'escape'
    if (release ? previous?.by !== by : !pair || (mode === 'wield' &&
      (!pair.canWield || previous?.by !== by || !pair.being.conditions.includes('restrained')))) return board
    const impose = mode === 'grapple' && !previous && !pair?.being.conditions.includes('restrained')
    const clear = release && previous?.imposed
    const update = <T extends { conditions: GmHero['conditions']; effects?: GmHero['effects'] }>(entry: T): T =>
      impose ? { ...entry, conditions: [...entry.conditions, 'restrained'] }
        : clear && !entry.effects?.some(e => e.condition === 'restrained')
          ? { ...entry, conditions: entry.conditions.filter(c => c !== 'restrained') } : entry
    const grapple: GmToken['grapple'] = release ? undefined : {
      by, ...(mode === 'wield' && { wielded: true }), ...((impose || previous?.imposed) && { imposed: true }),
    }
    if (held.heroId && (impose || clear)) heroes = heroes.map(h => h.id === held.heroId ? update(h) : h)
    const targetToken = { ...held, grapple }
    if (mode === 'escape' && pair) {
      const free = update(pair.being)
      const rules = gmParticipantMovement(held, 'heroClass' in free ? free : undefined, 'attacks' in free ? free : undefined)
      if (rules.effective) {
        const log = held.movement ?? newGmMovement(held)
        targetToken.movement = { ...log, enabled: true, spent: Math.max(log.spent, rules.effective / 2 + log.extra) }
      }
    }
    return { ...board, tokens: board.tokens.map(t => t === held ? targetToken : t),
      enemies: held.enemyId && (impose || clear) ? board.enemies.map(e => e.id === held.enemyId ? update(e) : e) : board.enemies }
  })
  return heroes === table.heroes ? next : { ...next, heroes }
}

// Terminate lost grips on the actual edit so revival or a later move can't revive the link.
export function reconcileGrapples(table: GmTable) {
  let next = table
  for (const session of table.sessions) for (const board of session.encounters) for (const t of board.tokens) {
    if (!t.grapple) continue
    const { by, wielded } = t.grapple
    const pair = currentGrapple(board, table.heroes, by)
    if (!pair || pair.held !== t || wielded && !pair.canWield)
      next = changeGrapple(next, session.id, board.id, { by, target: t.id, mode: 'release' })
  }
  return next
}

export function damageHeld(table: GmTable, sessionId: number, boardId: number, held: GmToken, amount: number) {
  if (held.heroId !== undefined) return { ...table, heroes: table.heroes.map(h =>
    h.id === held.heroId && h.hp !== null ? { ...h, hp: Math.max(0, h.hp - amount) } : h) }
  return patchGmEncounter(table, sessionId, boardId, board => ({ ...board, enemies: board.enemies.map(e =>
    e.id === held.enemyId ? resolveEnemyDeath(e, { ...e, hp: Math.max(0, e.hp - amount) }, 'blunt') : e) }))
}
