import { gmProfileActions } from '@vagabond/domain/gm-action-range'
import { gmDruidProfile, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmCountdownFace, gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import type { GmCountdownFace, GmDruidForm, GmEncounter } from '@vagabond/domain/gm-table'
import type { DamageBase } from '@vagabond/rulebook/magic'

export type BeastRecharge = { actor: number; profileId: string; weapon: string; die: GmCountdownFace }

const elements: Partial<Record<string, DamageBase>> =
  { acid: 'Ácido', cold: 'Frio', fire: 'Fogo', poison: 'Veneno', shock: 'Choque', blunt: 'Contusão' }

export function beastAttacks(form: GmDruidForm) {
  if (!gmDruidProfile(form)) return []
  return gmProfileActions(form.profileId).flatMap(action => {
    if (action.kind !== 'melee' && action.kind !== 'ranged' || !action.range || action.range.area) return []
    const printed = /^(\d+(?:\/\d+)*)\s*(?:\(([^)]+)\))?/.exec(action.procedure ?? '')
    if (!printed) return []
    const fixed = printed[1]!.split('/')
    const variants = printed[2]?.split('/')
    const notation = variants?.[form.variant] ?? variants?.[0]
    const die = notation && /^(\d*)d(3|4|6|8|10|12)(!)?$/.exec(notation)
    if (notation && !die && !/^\d+$/.test(notation)) return []
    const base = Number(die ? die[2] : notation ?? fixed[form.variant] ?? fixed[0])
    if (!base) return []
    const count = die ? Number(die[1] || 1) : 1
    const recharge = gmCountdownFace(action.recharge)
    if (action.recharge && !recharge) return []
    const acidBurn = form.profileId === 'slug-giant' && action.names[1] === 'Acid Spit'
    const element = /^(acid|cold|fire|poison|shock|blunt)\b/i.exec(action.procedure!.slice(printed[0].length).trim())?.[1]?.toLowerCase()
    return [{ weapon: 'beast-' + action.id, names: action.names, base, count, die: !!die, exploding: !!(die && die[3]),
      range: action.range.feet, ranged: action.kind === 'ranged', recharge,
      element: acidBurn ? 'Ácido' as const : element ? elements[element] : undefined, acidBurn }]
  })
}

export function beastRecharge(recharges: readonly BeastRecharge[] | undefined, form: GmDruidForm | undefined, weapon: string) {
  return form && recharges?.find(entry => entry.actor === form.heroId && entry.profileId === form.profileId && entry.weapon === weapon)
}

export function recordBeastRecharge(recharges: BeastRecharge[] | undefined, board: GmEncounter, actor: number,
  weapon: string, die: GmCountdownFace) {
  const form = gmHeroForm(board, actor)
  if (!form) return recharges
  const prior = beastRecharge(recharges, form, weapon)
  return [...recharges?.filter(entry => entry !== prior) ?? [], { actor, profileId: form.profileId, weapon, die }]
}

export function beastRechargeDice(recharges: readonly BeastRecharge[] | undefined, before: GmEncounter | undefined, after: GmEncounter) {
  return before && after.time.round > before.time.round ? recharges?.map(entry => entry.die) ?? [] : []
}

export function validBeastRechargeRolls(recharges: readonly BeastRecharge[] | undefined, before: GmEncounter | undefined,
  after: GmEncounter, faces: readonly number[]) {
  const dice = beastRechargeDice(recharges, before, after)
  return dice.length === faces.length && (!dice.length || after.time.round === before!.time.round + 1)
    && dice.every((die, index) => Number.isInteger(faces[index]) && faces[index]! >= 1 && faces[index]! <= die)
}

export function stepBeastRecharges(recharges: BeastRecharge[] | undefined, faces: readonly number[]) {
  if (!faces.length) return recharges
  const remaining = recharges?.flatMap((entry, index) => {
    const die = gmStepCountdown(entry.die, faces[index]!)
    return die ? [{ ...entry, die }] : []
  })
  return remaining?.length ? remaining : undefined
}
