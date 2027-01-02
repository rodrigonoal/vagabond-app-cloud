import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import type { SheetConditionId } from '@vagabond/domain/sheet-tracking'
import { leagueCombatHero } from './combat-hero'
import type { PartyHero } from './party-save'
import { isAreaDelivery, leagueSpellArea } from './spell-area'
import type { CastGeometry } from './spell-area'
import { leagueCombatTerrain } from './enemy-antimagic'

const restorativeConditions: Readonly<Record<string, readonly SheetConditionId[]>> = {
  cure: ['blinded', 'sickened'],
  hymn: ['berserk', 'frightened'],
  life: [],
}

export function leagueRestoration(spell: string) {
  return Object.hasOwn(restorativeConditions, spell) ? restorativeConditions[spell] : undefined
}

export const isLeagueEnfleshEffect = (spell: unknown, mode: unknown) => spell === 'enflesh' && mode === 'effect'
export const isLeagueSupportSpell = (spell: string, mode?: unknown) =>
  spell === 'animate' || spell === 'forge' || spell === 'enchant' || spell === 'junk' || spell === 'mend' || spell === 'disintegrate' && mode === 'effect' || spell === 'polymorph' || spell === 'bless' || spell === 'blink' || spell === 'fade' || spell === 'ward' || !!leagueRestoration(spell) || isLeagueEnfleshEffect(spell, mode)

export function leagueRestorationCandidates(encounter: GmEncounter, hero: PartyHero, geometry: CastGeometry, allies: readonly PartyHero[],
  deaths?: readonly number[], petrified?: readonly number[]) {
  const { delivery } = geometry
  const area = isAreaDelivery(delivery)
  const actor = linkedToken(encounter, { type: 'hero', id: hero.id })
  if (!actor) return
  const shape = area ? leagueSpellArea(encounter, hero.id, geometry) : undefined
  if (area && !shape || !area && (geometry.aim || geometry.areaSteps || geometry.lineWidthSteps || geometry.lineHeightSteps)) return
  const visible = gmSquareVisibility(leagueCombatTerrain(encounter))
  const origins = gmFootprintCells(actor)
  const tokens = shape ? shape.tokens : encounter.tokens.filter((token) => gmFootprintCells(token).some((cell) => origins.some((origin) =>
    (delivery === 'remote' || gmActionCellDistance([origin], cell) <= rangeLimits.close) && visible(origin, cell))))
  if (!deaths && !petrified && area && delivery !== 'aura'
    && tokens.some(({ enemyId }) => encounter.enemies.some(({ id, hp }) => id === enemyId && hp > 0))) return
  return tokens.flatMap(({ heroId, publication }) => {
    if (heroId === undefined || publication?.visible === false || petrified && !petrified.includes(heroId)) return []
    const target = heroId === hero.id ? hero : allies.find(({ id }) => id === heroId)
    const viewed = target && leagueCombatHero(target)
    if (!viewed) return []
    const eligible = deaths ? target?.fallen && deaths.includes(heroId) && (viewed.combat?.fatigue ?? 0) < 5
      : viewed.hp && (petrified || !viewed.conditions.includes('unconscious'))
    return eligible ? [{ id: viewed.id, name: viewed.name, kind: 'hero' as const }] : []
  })
}
