import { creatureVariants, gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import type { GmFootprintFamily, gmFootprintTemplates } from '@vagabond/rulebook/gm-footprint-templates'
import { boardLevels } from './gm-relief'
import { gmFootprintCells, gmFootprintDistance, gmGridSteps } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { gmFacings, gmTokenFacing, gmTurnFacing } from './gm-facing'
import type { GmFacing } from './gm-facing'
import { gmDefaultFootprint, gmFootprintFacing, gmRotateFootprint } from './gm-footprint'
import type { GmFootprintLayout } from './gm-footprint'
import { gmCenterAnchor, gmFootprintCenter } from './gm-path'
import { gmSizes, patchGmEncounter, placeParticipant } from './gm-table'
import { gmCanUseForceOfNature, gmDruidFeatures, gmDruidForms, gmDruidProfile, gmHeroForm } from './gm-druid'
import type { GmDruidChoice, GmDruidMarker, GmEncounter, GmEnemy, GmHero, GmLink, GmSize, GmTable, GmToken } from './gm-table'

export function gmProfileSize(enemy?: Pick<GmEnemy, 'profileId' | 'variant'>): GmSize | undefined {
  const profile = gmEncounterCreatureById.get(enemy?.profileId ?? '')
  const printed = profile ? creatureVariants(profile)[enemy?.variant ?? 0]?.size ?? profile.size : undefined
  return gmSizes.find((size) => size === printed?.trim().toLowerCase())
}

export function gmSizeFootprint(size: GmSize, elongated = false) {
  if (size === 'small' || size === 'medium') return { width: 1, height: 1 }
  if (size === 'large') return elongated ? { width: 3, height: 1 } : { width: 2, height: 2 }
  if (size === 'huge') return elongated ? { width: 4, height: 2 } : { width: 3, height: 3 }
  if (size === 'giant') return elongated ? { width: 5, height: 3 } : { width: 4, height: 4 }
  return elongated ? { width: 6, height: 3 } : { width: 5, height: 5 }
}

const bodyPatterns: ReadonlyArray<readonly [RegExp, GmFootprintFamily]> = [
  [/\bdragon turtle\b/i, 'bulky'],
  [/\b(?:dragon|wyvern|griffon|hippogriff|bat|eagle|hawk|roc|moth|quetzalcoatlus|pteranodon|peryton)\b/i, 'broad'],
  [/\b(?:snake|serpent|eel|worm|centipede|boa|python|alligator|crocodile|slug|shark|whale|leech)\b/i, 'elongated'],
  [/\b(?:tarrasque|bear|toad|frog|turtle|tortoise|snail|hound|wolf|lion|tiger|horse|elk|deer|boar|rhinoceros|elephant|mammoth|mastodon|triceratops|bison|lizard)\b/i, 'bulky'],
]
const dragonOvals: Partial<Record<GmSize, keyof typeof gmFootprintTemplates>> = { huge: 'ovalEight', giant: 'ovalSixteen' }

export type GmSizedFootprint = GmFootprintLayout & { width: number; height: number; facing?: GmFacing }

export function gmOrientFootprint(footprint: GmSizedFootprint, facing: GmFacing): GmSizedFootprint {
  const turns = (gmFacings.indexOf(facing) - gmFacings.indexOf(gmTokenFacing(footprint)) + gmFacings.length) % gmFacings.length
  let oriented = footprint
  for (let turn = 0; turn < turns; turn++) oriented = gmRotateFootprint(oriented, 1)
  return { ...oriented, facing }
}

export function gmCreatureFootprint(enemy?: Pick<GmEnemy, 'profileId' | 'variant'>): GmSizedFootprint | undefined {
  const size = gmProfileSize(enemy)
  if (!size) return undefined
  const profile = gmEncounterCreatureById.get(enemy?.profileId ?? '')
  const original = profile?.original ?? ''
  if (size === 'small' || size === 'medium') return gmSizeFootprint(size)
  const dragon = /\bdragon\b/i.test(original) && !/\bdragon turtle\b/i.test(original)
  const family = profile?.id === 'roper' || (dragon && size === 'large') ? 'simple' : dragon ? 'elongated'
    : bodyPatterns.find(([pattern]) => pattern.test(original))?.[1] ?? 'compact'
  const template = profile?.id === 'sea-serpent' && size === 'huge' ? 'narrowEight' : dragon ? dragonOvals[size] : undefined
  const facing = dragon ? 'north' : profile?.id === 'elephant' ? 'east' : gmFootprintFacing(family)
  return gmOrientFootprint({ ...gmDefaultFootprint(family, size, template), facing: 'north' }, facing)
}

export function gmFitFootprint(board: Pick<GmEncounter, 'columns' | 'rows'>, point: GmPoint, footprint: GmSizedFootprint) {
  const { width, height } = footprint
  const oriented = width <= board.columns && height <= board.rows ? footprint
    : height <= board.columns && width <= board.rows ? { ...gmRotateFootprint(footprint, 1),
      facing: gmTurnFacing(gmTokenFacing(footprint), 1) } : undefined
  if (!oriented) return undefined
  return { ...oriented, x: Math.max(0, Math.min(point.x, board.columns - oriented.width)),
    y: Math.max(0, Math.min(point.y, board.rows - oriented.height)) }
}

export function gmParticipantFootprint(encounter: GmEncounter, link: GmLink, hero?: Pick<GmHero, 'id' | 'ancestry'>): GmSizedFootprint | undefined {
  if (encounter.grid?.mode === 'hex') return
  if (link.type === 'creature') return gmCreatureFootprint(encounter.enemies.find(({ id }) => id === link.id))
  const form = gmHeroForm(encounter, link.id)
  if (form) return gmCreatureFootprint(form)
  if (hero?.id === link.id && /^(centaur[oa]?)$/i.test(hero.ancestry.trim())) return { width: 1, height: 2, facing: 'north' }
}

export function gmPlaceSizedParticipant(encounter: GmEncounter, link: GmLink, point: GmPoint, hero?: Pick<GmHero, 'id' | 'ancestry'>) {
  const form = link.type === 'hero' ? gmHeroForm(encounter, link.id) : undefined
  const footprint = gmParticipantFootprint(encounter, link, hero)
  if (!footprint || footprint.width * footprint.height === 1) {
    const placed = placeParticipant(encounter, link, point.x, point.y)
    if (placed === encounter || link.type !== 'hero' || !form) return placed
    return { ...placed, druidForms: placed.druidForms?.map((row) => row.heroId === link.id
      ? { ...row, centerOffset: undefined } : row) }
  }
  const fitted = gmFitFootprint(encounter, point, footprint)
  if (!fitted) return encounter
  const position = { ...fitted, ...gmCenterAnchor(point, fitted, encounter) }
  const placed = placeParticipant(encounter, link, position.x, position.y)
  if (placed === encounter) return placed
  const center = gmFootprintCenter(position)
  return { ...placed, tokens: placed.tokens.map((token) => (link.type === 'hero' ? token.heroId : token.enemyId) === link.id
    ? { ...token, ...position, facing: token.facing, ...(link.type === 'hero' && { size: gmProfileSize(form) }) } : token),
  ...(link.type === 'hero' && { druidForms: placed.druidForms?.map((row) => row.heroId === link.id
    ? { ...row, centerOffset: { x: point.x - center.x, y: point.y - center.y } } : row) }) }
}

const markerShape = ({ width, height, footprint, size, shape, facing, movementMode }: GmToken): GmDruidMarker =>
  ({ width, height, footprint, size, shape, facing, movementMode })
const defaultShape: GmDruidMarker = { width: undefined, height: undefined, footprint: undefined, size: undefined, shape: undefined, facing: undefined, movementMode: undefined }

export function gmSetDruidForm(encounter: GmEncounter, hero: GmHero, choice?: GmDruidChoice, spellLimit?: number) {
  const prior = gmHeroForm(encounter, hero.id)
  const token = encounter.tokens.find(({ heroId }) => heroId === hero.id)
  if (!encounter.heroIds.includes(hero.id) || !choice && !prior) return encounter
  const profile = gmDruidProfile(choice)
  if (choice && (!profile || (spellLimit !== undefined ? profile.profile.hd > spellLimit : !gmDruidForms(hero, choice.upcast).includes(profile.profile)))) return encounter
  const originalMarker = prior ? prior.originalMarker : token && markerShape(token.shrunk ? { ...token, ...token.shrunk } : token)
  const forms = (encounter.druidForms ?? []).filter(({ heroId }) => heroId !== hero.id)
  const footprint = gmCreatureFootprint(choice)
  const marker = choice
    ? { width: footprint?.width, height: footprint?.height, footprint: footprint?.footprint, size: gmProfileSize(choice),
      shape: 'circle' as const, facing: footprint?.facing, movementMode: profile?.speeds.fly ? 'fly' as const : undefined }
    : originalMarker ?? {}
  const geometry = encounter.grid?.mode === 'hex' ? { ...marker, width: undefined, height: undefined, footprint: undefined } : marker
  const width = geometry.width ?? 1
  const height = geometry.height ?? 1
  if (token && (width > encounter.columns || height > encounter.rows)) return encounter
  let transformed: GmToken | undefined
  let centerOffset: { x: number; y: number } | undefined
  if (token) {
    const center = gmFootprintCenter(token)
    const origin = { x: center.x + (prior?.centerOffset?.x ?? 0), y: center.y + (prior?.centerOffset?.y ?? 0) }
    const position = gmCenterAnchor(origin, { width, height }, encounter)
    transformed = { ...token, ...defaultShape, ...geometry, ...position, ...(token.shrunk && { shrunk: undefined }) }
    const resized = gmFootprintCenter(transformed)
    if (resized.x !== origin.x || resized.y !== origin.y) centerOffset = { x: origin.x - resized.x, y: origin.y - resized.y }
  }
  if (choice) forms.push({ profileId: choice.profileId, variant: choice.variant, ownActions: true,
    continual: choice.continual && gmDruidFeatures(hero).beastMode, heroId: hero.id, originalMarker, centerOffset })
  const tokens = transformed ? encounter.tokens.map((item) => item.id === transformed.id ? transformed : item) : encounter.tokens
  return { ...encounter, tokens, druidForms: forms.length ? forms : undefined }
}

export function gmApplyDruidForm(table: GmTable, sessionId: number, encounterId: number, heroId: number,
  choice?: GmDruidChoice, force = false): GmTable {
  const session = table.sessions.find(({ id }) => id === sessionId)
  const hero = table.heroes.find(({ id }) => id === heroId)
  const encounter = session?.encounters.find(({ id }) => id === encounterId)
  if (!session || !hero || !encounter) return table
  const shape = gmDruidProfile(choice)
  if (force && (!shape || choice?.upcast || !gmCanUseForceOfNature(hero, session))) return table
  if (!force && choice && hero.hp === 0) return table
  const next = gmSetDruidForm(encounter, hero, choice)
  if (next === encounter) return table
  const changed = patchGmEncounter(table, sessionId, encounterId, () => next)
  if (!force || !shape || hero.maxHp === null) return changed
  const hp = Math.min(hero.maxHp, shape.variant.hp)
  return { ...changed, heroes: changed.heroes.map((entry) => entry === hero
    ? { ...hero, hp, forceOfNature: { sessionId, shift: session.time?.shift ?? 0 } } : entry) }
}

export function gmTokenSize(token: GmToken, enemies: readonly GmEnemy[], heroes: readonly GmHero[]) {
  if (token.size) return gmSizes.indexOf(token.size)
  const size = gmProfileSize(enemies.find(({ id }) => id === token.enemyId))
  if (size) return gmSizes.indexOf(size)
  const heroSize = heroes.find(({ id }) => id === token.heroId)?.combat?.size
  if (heroSize !== undefined) return heroSize
  const cells = token.footprint?.count ?? (token.width ?? 1) * (token.height ?? 1)
  return cells >= 17 ? 5 : cells >= 10 ? 4 : cells >= 5 ? 3 : cells >= 2 ? 2 : 1
}

export const gmTokenSide = (token: GmToken) => token.side ?? (token.kind === 'hero' ? 'party' : token.kind === 'enemy' ? 'opposition' : 'neutral')

export function gmOpposingTokens(first: GmToken, second: GmToken) {
  const firstSide = gmTokenSide(first)
  const secondSide = gmTokenSide(second)
  return firstSide !== 'neutral' && secondSide !== 'neutral' && firstSide !== secondSide
}

// Positioning (pp. 12–13). Close is one step, regardless of weapon reach.
// Both allies may stand on the same side. Check each one's size separately.
function standing(board: GmEncounter, heroes: readonly GmHero[]) {
  const foes = new Map(board.enemies.map((t) => [t.id, t]))
  const party = new Map(heroes.map((t) => [t.id, t]))
  return (t: GmToken) =>
    t.kind !== 'object' &&
    gmTokenSide(t) !== 'neutral' &&
    (t.heroId === undefined || party.get(t.heroId)?.hp !== 0) &&
    (t.enemyId === undefined || (foes.get(t.enemyId)?.hp !== 0 && !foes.get(t.enemyId)?.remains))
}

function flankSize(board: GmEncounter, t: GmToken, heroes: readonly GmHero[]) {
  const size = gmProfileSize(gmHeroForm(board, t.heroId))
  return size ? gmSizes.indexOf(size) : gmTokenSize(t, board.enemies, heroes)
}
export function gmFlankers(board: GmEncounter, target: GmToken, heroes: readonly GmHero[]) {
  const active = standing(board, heroes)
  if (board.grid?.mode === 'hex' || !active(target)) return []
  const at = boardLevels(board),
    size = flankSize(board, target, heroes)
  const allies = board.tokens.filter(
    (t) =>
      gmOpposingTokens(t, target) &&
      active(t) &&
      size <= flankSize(board, t, heroes) + 1 &&
      gmFootprintDistance(t, target, false, at) <= 1,
  )
  return allies.length >= 2 ? allies : []
}

// A single neighborhood index for an entire frame, including a tentative move.
// A large combatant contributes once even if multiple occupied cells touch.
export function gmBattleFlanks(board: GmEncounter, heroes: readonly GmHero[]) {
  const result = new Map<number, GmToken[]>()
  if (board.grid?.mode === 'hex') return result
  const at = boardLevels(board)
  const actors = board.tokens
    .filter(standing(board, heroes))
    .map((t) => ({ t, size: flankSize(board, t, heroes), cells: gmFootprintCells(t) }))
  if (actors.length < 3) return result
  const index = new Map<string, typeof actors>()
  for (const actor of actors)
    for (const p of actor.cells) {
      const key = p.x + ',' + p.y,
        list = index.get(key)
      if (list) list.push(actor)
      else index.set(key, [actor])
    }
  for (const a of actors) {
    const allies = new Set<GmToken>()
    for (const p of a.cells)
      for (let y = p.y - 1; y <= p.y + 1; y++)
        for (let x = p.x - 1; x <= p.x + 1; x++) {
          const close = index.get(x + ',' + y)
          if (!close || gmGridSteps(p, { x, y }, false, at) > 1) continue
          for (const b of close) if (a.size <= b.size + 1 && gmOpposingTokens(a.t, b.t)) allies.add(b.t)
        }
    if (allies.size >= 2) result.set(a.t.id, [...allies])
  }
  return result
}

export function gmFlankVulnerable(hero?: GmHero) {
  return !hero?.combat?.perks.includes('situational-awareness')
}

// Bravado concerns this attack only. It never creates a persistent map condition.
export function gmAttackFlank(
  board: GmEncounter,
  heroes: readonly GmHero[],
  source: GmToken | undefined,
  target: GmToken,
) {
  const allies = gmFlankers(board, target, heroes)
  if (
    allies.length ||
    !source?.heroId ||
    !heroes.find((h) => h.id === source.heroId)?.combat?.perks.includes('bravado') ||
    !gmOpposingTokens(source, target) ||
    board.grid?.mode === 'hex'
  )
    return allies
  const at = boardLevels(board),
    active = standing(board, heroes)
  if (!active(target) || !active(source) || gmFootprintDistance(source, target, false, at) > 1) return []
  const supported = board.tokens.some(
    (t) =>
      t.id !== target.id &&
      active(t) &&
      gmTokenSide(t) === gmTokenSide(target) &&
      gmFootprintDistance(t, target, false, at) <= 1,
  )
  return supported ? [] : [source]
}
