import { maxBeastHitDice } from '@vagabond/rulebook/beasts'
import { creatureVariants, gmCreatureById, gmCreatures } from '@vagabond/rulebook/gm-creatures'
import { statusRules } from '@vagabond/rulebook/status'
import { isBeastType } from '@vagabond/rulebook/creature-profiles'
import { eligibleBestiaryCreature } from './player-creatures'
import { gmCreatureSpeeds } from './gm-speed'
import type { GmCondition, GmDruidForm, GmEncounterState, GmHero, GmSession } from './gm-table'

export const gmDruidBeasts = gmCreatures.filter((profile) => eligibleBestiaryCreature(profile, 'druid'))
export const gmDruidDamageTypes = ['acid', 'blunt', 'cold', 'fire', 'magic', 'pierce', 'poison', 'shock', 'slash'] as const
export type GmDruidDamageType = typeof gmDruidDamageTypes[number]
const physical = new Set<GmDruidDamageType>(['blunt', 'pierce', 'slash'])
type DruidIdentity = Pick<GmHero, 'level' | 'combat'> & { heroClass?: string }

export function gmDruidDamageDefense(hero: DruidIdentity, form: GmDruidForm | undefined, type: GmDruidDamageType | undefined, relic: boolean) {
  const shape = gmDruidProfile(form)
  const matches = (printed?: string) => !!type && (printed ?? '').split(/[,;]\s*/).some((entry) => {
    const [damage, restriction] = entry.toLowerCase().split(' from ')
    return (!restriction || restriction === 'non-relics' && !relic) &&
      (damage === type || damage === 'physical' && physical.has(type))
  })
  return {
    immune: matches(shape?.profile.stats.Immune), weak: matches(shape?.profile.stats.Weak),
    reduction: type === 'cold' || type === 'fire' || type === 'shock' ? gmDruidFeatures(hero).tempest : 0,
  }
}

export function soloDruidDamageDefense(hero: DruidIdentity, form: GmDruidForm | undefined, type: GmDruidDamageType | undefined, relic: boolean) {
  const { immune, weak } = gmDruidDamageDefense(hero, form, type, relic)
  return { immune, weak, perDie: type === 'cold' || type === 'fire' || type === 'shock' ? Math.floor(gmDruidLevel(hero) / 4) : 0 }
}

export function gmDruidLevel(hero: DruidIdentity) {
  const druid = hero.combat?.classId === 'druid' || /^(druida?|druidess)$/i.test(hero.heroClass?.trim() ?? '')
  return druid ? hero.level ?? 1 : 0
}

export function gmDruidForms(hero: GmHero, upcast = 0) {
  const level = gmDruidLevel(hero)
  return level > 0 && Number.isSafeInteger(upcast) && upcast >= 0
    ? gmCreatures.filter((profile) => isBeastType(profile) && profile.hd <= maxBeastHitDice(level) + upcast) : []
}

const conditionNames = new Map(Object.entries(statusRules).map(([id, translations]) =>
  [translations.en.name.toLowerCase(), id as GmCondition]))

export function gmDruidProfile(form?: Pick<GmDruidForm, 'profileId' | 'variant'>) {
  if (!form) return
  const profile = gmCreatureById.get(form.profileId)
  const variant = profile && creatureVariants(profile)[form.variant]
  if (!profile || !variant || !isBeastType(profile)) return
  const immunities = (profile.stats['Status Immunities'] ?? '').split(/[,;]\s*/).flatMap((name) => {
    const condition = conditionNames.get(name.trim().toLowerCase())
    return condition ? [condition] : []
  })
  return { profile, variant, speeds: gmCreatureSpeeds(profile.stats.Speed ?? '', form.variant), immunities }
}

export const gmHeroForm = (encounter: Pick<GmEncounterState, 'druidForms'>, heroId?: number) =>
  encounter.druidForms?.find((form) => form.heroId === heroId)

export function gmFormConditions<Condition extends GmCondition>(conditions: Condition[], form?: GmDruidForm) {
  const profile = gmDruidProfile(form)
  return profile?.immunities.length ? conditions.filter((id) => !profile.immunities.includes(id)) : conditions
}

export function gmDruidFeatures(hero: DruidIdentity) {
  const level = gmDruidLevel(hero)
  return {
    savagery: Math.floor(level / 4),
    tempest: Math.floor((level + 2) / 4),
    beastMode: level >= 6,
    forceOfNature: level >= 10,
  }
}

export function gmFormHero(hero: GmHero, form?: GmDruidForm): GmHero {
  const shape = gmDruidProfile(form)
  if (!shape) return hero
  const combat = hero.combat && {
    ...hero.combat,
    rushBlockedByLoad: form?.ownActions ? hero.combat.rushBlockedByLoad : undefined,
    immunities: shape.immunities,
    attacks: form?.ownActions ? hero.combat.attacks : [],
  }
  return { ...hero, armor: shape.profile.armor, conditions: gmFormConditions(hero.conditions, form), combat }
}

export function gmCanUseForceOfNature(hero: GmHero, session: Pick<GmSession, 'id' | 'time'>) {
  const use = hero.forceOfNature
  return gmDruidFeatures(hero).forceOfNature && hero.hp === 0 && !!hero.maxHp &&
    (use?.sessionId !== session.id || use.shift !== (session.time?.shift ?? 0))
}
