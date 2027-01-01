import { releaseObjects } from './spell-animate'
import { gmMoraleStatus, gmRecordMorale } from '@vagabond/domain/gm-tactical-events'
import { leagueDice } from './league-dice'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmCreatureFootprint, gmSizeFootprint, gmFitFootprint } from '@vagabond/domain/gm-size'
import { canPlaceToken, gmInitialMovement, gmLimits, gmSizes, linkedToken, nextGmId, type GmEncounter, type GmToken } from '@vagabond/domain/gm-table'
import { profilesForCreature } from '@vagabond/domain/play-creatures'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import type { LeagueBattle } from './combat-round'
import { leagueAntimagicCoverage, leagueCombatTerrain, leagueHeroInAntimagic } from './enemy-antimagic'
import { nearestLeagueEnemyMarker } from './enemy-placement'
import type { CastRequest } from './hero-spell'
import { isAreaDelivery, leagueAreaPredicate } from './spell-area'

type BeingSpell = NonNullable<GmEncounter['enemies'][number]['conjured']>['spell']
export const summonsBeing = (spell: unknown): spell is BeingSpell => spell === 'beast' || spell === 'raise' || spell === 'hand' || spell === 'animate'
export const castBeing = (spell: unknown, mode: unknown) => summonsBeing(spell) && spell !== 'animate' && (spell !== 'hand' || mode === 'effect' || mode === 'both')
export type SummonReceipt = { spell: BeingSpell; ids: number[] }
export const objectHP = [1, 4, 16, 50, 200, 1000]
const hands = gmSizes.map((key, index) => ({ key, profile: '', variant: 0, name: 'Mão · ' +
  ['Pequena', 'Média', 'Grande', 'Enorme', 'Gigante', 'Colossal'][index],
  original: 'Hand · ' + key, hp: objectHP[index], hd: 1, corpse: undefined }))

const beasts = profilesForCreature('beasts', 30).map(p => ({
  key: p.id, profile: p.id.startsWith('dog-') ? 'dog' : p.id, variant: Number(p.id === 'dog-medium'),
  name: p.name, original: p.original, hp: p.hp, hd: p.hd, corpse: undefined,
})).sort((a, b) => a.hd - b.hd || a.name.localeCompare(b.name))

export function summonOptions(board: GmEncounter, spell: string) {
  if (spell === 'hand') return hands
  if (spell === 'beast') return beasts
  return board.enemies.flatMap(body => {
    const profile = body.profileId && gmReferenceProfileById.get(body.profileId)
    if (!profile || !profile.hd || body.hp || body.undead || body.raisedBy || body.kind === 'npc' || !body.remains ||
      body.remains === 'fire' || body.remains === 'acid' || profile.types.some(t => t === 'Artificial' || t === 'Undead')) return []
    const token = linkedToken(board, { type: 'creature', id: body.id })
    if (!token || token.publication?.visible === false) return []
    return [{ key: String(body.id), profile: profile.id, variant: body.variant, name: body.name, original: profile.original,
      hp: body.maxHp, hd: profile.hd, corpse: body.id }]
  })
}

export function summonPlan(board: GmEncounter, caster: number, draft: CastRequest, level: number, difficulty: number) {
  const { spell, summons, delivery } = draft
  const actor = linkedToken(board, { type: 'hero', id: caster })
  if (!summonsBeing(spell) || spell === 'animate' || !actor || !Array.isArray(summons) || !summons.length || summons.length > 22 ||
    draft.targets.length && !(spell === 'hand' && draft.mode === 'both') || leagueHeroInAntimagic(board, caster) ||
    board.enemies.some(e => e.conjured?.caster === caster && e.conjured.spell === spell)) return
  const origins = gmFootprintCells(actor)
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const suppressed = leagueAntimagicCoverage(board)
  const area = isAreaDelivery(delivery) ? leagueAreaPredicate(board, actor, draft) : undefined
  const struck = spell === 'hand' && draft.mode === 'both' && !area && board.tokens.find(t => t.enemyId === draft.targets[0])
  const center = struck || draft.aim || actor
  const inReach = (p: typeof origins[number]) => (delivery !== 'touch' || gmActionCellDistance(origins, p) <= rangeLimits.close)
    && origins.some(c => visible(c, p))
  if (isAreaDelivery(delivery) ? !area : draft.areaSteps || draft.lineWidthSteps || draft.lineHeightSteps ||
    !canPlaceToken(board, center.x, center.y) || !inReach(center)) return
  const options = summonOptions(board, spell)
  const ids: number[] = []
  const cells: typeof origins = []
  let encounter = board
  let hd = 0
  for (const key of summons) {
    const choice = options.find(o => o.key === key)
    if (!choice || (hd += choice.hd) > (spell === 'hand' ? 1 : level) + (draft.effectSteps ?? 0)) return
    const conjured = { caster, spell, difficulty, source: draft.source, round: draft.focus ? undefined : board.time.round } as const
    if (choice.corpse) {
      const body = encounter.enemies.find(e => e.id === choice.corpse)
      const marker = body && linkedToken(encounter, { type: 'creature', id: body.id })
      if (!body || body.hp || !marker || !gmFootprintCells(marker).some(area ?? inReach) ||
        suppressed && gmFootprintCells(marker).some(suppressed)) return
      ids.push(body.id)
      cells.push(...gmFootprintCells(marker))
      encounter = { ...encounter, enemies: encounter.enemies.map(e => e !== body ? e : { ...e, hp: e.maxHp, remains: undefined,
        conditions: [], effects: undefined, kind: 'npc', undead: true, raisedBy: caster, conjured }),
        tokens: encounter.tokens.map(t => t !== marker ? t : { ...t, kind: 'npc', side: 'party' }) }
      continue
    }
    if (spell === 'hand') {
      const size = gmSizes.find(s => s === key)
      if (!size || !area && size !== 'small' || encounter.tokens.length >= gmLimits.tokens || encounter.enemies.length >= gmLimits.enemies) return
      const id = nextGmId([...encounter.enemies, ...encounter.heroIds.map(hero => ({ id: hero }))])
      const name = choice.name
      const token: GmToken = { id: nextGmId(encounter.tokens), enemyId: id, name, x: 0, y: 0,
        ...gmSizeFootprint(size), size, kind: 'npc', movementMode: 'fly', speeds: { fly: 30 }, side: 'party', color: 'cyan', symbol: 'wind' }
      const marker = nearestLeagueEnemyMarker(encounter, { ...actor, x: center.x, y: center.y, width: 1, height: 1 }, token,
        candidate => gmFootprintCells(candidate).every(p => !suppressed?.(p) && (area ? area(p) : visible(center, p))))
      if (!marker) return
      ids.push(id)
      cells.push(...gmFootprintCells(marker))
      encounter = { ...encounter, tokens: [...encounter.tokens, marker], enemies: [...encounter.enemies, { id, name, kind: 'npc',
        color: 'cyan', symbol: 'wind', conditions: [], morale: null, hp: choice.hp, maxHp: choice.hp, attacks: '', armor: 0, conjured }] }
      continue
    }
    const roster = addProfileEnemies(encounter, choice.profile, choice.name, 1, choice.variant, { ally: true })
    if (roster === encounter || encounter.tokens.length >= gmLimits.tokens) return
    const enemy = roster.enemies.at(-1)!
    enemy.id = nextGmId([...encounter.enemies, ...encounter.heroIds.map(id => ({ id }))])
    enemy.conjured = conjured
    enemy.group = 'beast-' + caster
    const fit = gmFitFootprint(board, { x: 0, y: 0 }, gmCreatureFootprint(enemy) ?? { width: 1, height: 1 })
    if (!fit) return
    const token: GmToken = { ...fit, id: nextGmId(encounter.tokens), enemyId: enemy.id, name: enemy.name,
      kind: 'npc', movementMode: gmInitialMovement(enemy), side: 'party', color: 'green', symbol: 'person' }
    const origin = { ...actor, x: center.x, y: center.y, width: 1, height: 1 }
    const marker = nearestLeagueEnemyMarker(encounter, origin, token, candidate => gmFootprintCells(candidate).every(p =>
      !suppressed?.(p) && (area ? area(p) : visible(center, p))))
    if (!marker) return
    ids.push(enemy.id)
    cells.push(...gmFootprintCells(marker))
    encounter = { ...roster, tokens: [...roster.tokens, marker] }
  }
  return { encounter, receipt: { spell, ids } as SummonReceipt, cells }
}

// The GM checks hostile groups. Project only this caster's pack into
// that procedure, keeping its rolls separate from the opposing force.
export function checkBeastMorale(state: LeagueBattle, endOfRound = false) {
  let { encounter } = state
  const dice = leagueDice(state.random)
  let packCheck = state.packCheck
  for (const caster of state.heroes) {
    const group = 'beast-' + caster.id
    const members = encounter.enemies.filter(e => e.conjured?.spell === 'beast' && e.conjured.caster === caster.id)
    if (!members.length) continue
    const pack = members.map(e => ({ ...e, group, kind: 'enemy' as const }))
    const view = { ...encounter, enemies: pack }
    const quiet = endOfRound && !pack.some(e => e.conjured?.dealtDamage === encounter.time.round)
    const status = gmMoraleStatus(view, pack[0], quiet)
    if (!status.triggers.length || status.target === undefined || (status.prior?.passes ?? 0) >= 3) continue
    const roll = status.guaranteed ? undefined : dice.roll([{ sides: 6, count: 2 }]).groups[0].dice.flat().reduce((a, b) => a + b, 0)
    const { moraleRecords } = gmRecordMorale(view, pack[0], quiet, roll)
    const failed = roll !== undefined && roll > status.target
    if (roll !== undefined) packCheck = { caster: caster.id, roll, target: status.target, passed: !failed }
    encounter = { ...encounter, moraleRecords, enemies: !failed ? encounter.enemies : encounter.enemies.map(e =>
      members.includes(e) && e.morale !== null && !e.conditions.includes('berserk') ? { ...e, hp: 0 } : e) }
  }
  return encounter === state.encounter ? state : { ...state, packCheck, random: dice.state, encounter }
}

export function syncSummons(state: LeagueBattle): LeagueBattle {
  let { encounter } = state
  const { phase } = state
  for (const mount of encounter.enemies) {
    const rider = mount.conjured?.rider
    if (!rider) continue
    const a = linkedToken(encounter, { type: 'hero', id: rider })
    const b = linkedToken(encounter, { type: 'creature', id: mount.id })
    if (!a || !b || a.x !== b.x || a.y !== b.y || !state.heroes.some(h => h.id === rider && !h.fallen)) {
      encounter = { ...encounter, enemies: encounter.enemies.map(e => e !== mount ? e :
        { ...mount, conjured: { ...mount.conjured!, rider: undefined } }) }
    }
  }
  if (state.encounter !== encounter) state = { ...state, encounter }
  const ended = encounter.enemies.filter(({ hp, conjured: c }) => c && (!hp ||
    phase !== 'heroes' && phase !== 'enemies' || !state.heroes.some(h => h.id === c.caster && !h.fallen)
    || (c.round !== undefined ? c.round !== encounter.time.round : !state.focus?.[c.caster]?.some(f => f.spell === c.spell))))
  if (!ended.length) return state
  const gone = (id?: number) => ended.some(e => e.id === id)
  const vanished = encounter.tokens.filter(t => gone(t.enemyId)).map(t => t.id)
  const enemies = encounter.enemies.filter(e => !gone(e.id) || e.raisedBy).map(e => !gone(e.id) ? e :
    { ...e, kind: undefined, hp: 0, conditions: [], effects: undefined, conjured: undefined, raisedBy: undefined,
      undead: undefined, remains: e.remains ?? 'natural' as const })
  const tokens = encounter.tokens.filter(t => !gone(t.enemyId) || enemies.some(e => e.id === t.enemyId)).map(t =>
    gone(t.enemyId) ? { ...t, kind: 'enemy' as const, side: undefined, grapple: undefined } : t.grapple && vanished.includes(t.grapple.by) ? { ...t, grapple: undefined } : t)
  const moraleRecords = encounter.moraleRecords?.filter(r => !ended.some(e => e.conjured?.spell === 'beast' && e.group === r.group)
    || enemies.some(e => e.group === r.group))
  const focus = Object.fromEntries(Object.entries(state.focus ?? {}).map(([id, entries]) => [id, entries.filter(f =>
    !summonsBeing(f.spell) || enemies.some(e => e.conjured?.caster === Number(id) && e.conjured.spell === f.spell))] as const)
    .filter(([, entries]) => entries.length))
  state = releaseObjects(state, ended, tokens)
  return { ...state, focus: Object.keys(focus).length ? focus : undefined, encounter: { ...encounter, tokens, enemies, moraleRecords,
    acted: encounter.acted && { ...encounter.acted, enemyIds: encounter.acted.enemyIds.filter(id => !gone(id)) } } }
}
