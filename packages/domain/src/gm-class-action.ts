import { gmLimits, nextGmId, type GmHero, type GmEncounter, type GmTable } from './gm-table'
import type { CombatEffect } from './gm-combat-effect'
import { gmImmobile } from './gm-movement'

export const benefits = {
  inspiration: ['Inspiração · +1d6 de cura', 'Inspiration · +1d6 healing'],
  resolve: ['Resolução · Vantagem em Resistências', 'Resolve · Favor on Saves'],
  valor: ['Valor · Vantagem em ataques e Conjuração', 'Valor · Favor on attacks and Casts'],
  'step-up': ['Passo · Ação extra', 'Step Up · extra Action'],
  'revelator-lay-on-hands': ['Imposição das mãos', 'Lay on Hands'],
} as const
export type ClassReport = { heroId:number; benefit:keyof typeof benefits; recipient?:number; roll?:number; english:boolean }

export function classReports(hero:GmHero) {
  const features = hero.combat?.features ?? []
  const available = (id:string) => features.some(feature => feature.id === id)
  const actions: ClassReport['benefit'][] = []
  if (available('virtuoso') || hero.combat?.classId === 'bard') actions.push('inspiration','resolve','valor')
  if (available('step-up') || hero.combat?.classId === 'dancer') actions.push('step-up')
  if (available('revelator-lay-on-hands')) actions.push('revelator-lay-on-hands')
  return actions
}

export function planClassReport(table:GmTable, board:GmEncounter, report:ClassReport) {
  const { benefit, recipient, roll, english } = report
  const actor = table.heroes.find(hero => hero.id === report.heroId)
  const source = board.tokens.find(token => token.heroId === report.heroId)
  if (!actor || !source || !classReports(actor).includes(benefit) || actor.hp === 0 || gmImmobile(actor.conditions) ||
      !table.sessions.some(session => session.encounters.includes(board))) return
  const healing = benefit === 'revelator-lay-on-hands'
  const step = benefit === 'step-up'
  if (healing && (!actor.mana || !Number.isSafeInteger(roll) || roll! < 1 || roll! > gmLimits.number)) return
  if (step && recipient === actor.id) return
  const recipients = table.heroes.filter(hero => board.heroIds.includes(hero.id) && !hero.archived && hero.hp !== 0 &&
    (!(healing || step) || hero.id === recipient))
  if (!recipients.length || recipients.some(hero => !healing && (hero.effects?.length ?? 0) >= gmLimits.counters)) return
  const effects:CombatEffect[] = []
  const name = benefits[benefit][english ? 1 : 0]
  const heroes = table.heroes.map(hero => {
    let next = hero
    if (actor === hero && healing) next = {...hero,mana:actor.mana! - 1}
    if (!recipients.includes(hero)) return next
    const target = board.tokens.find(token => token.heroId === hero.id)
    const recovered = healing && hero.hp != null && hero.maxHp != null ? Math.max(0,Math.min(roll!,hero.maxHp - hero.hp)) : 0
    if (target && (!healing || recovered)) effects.push({attacker:source.id,targets:[target.id],damageType:'magic',result:'contact',
      cues:healing ? [benefit,'heal'] : [benefit], ...(recovered && {recovered})})
    if (healing) {
      if (!recovered) return next
      const cleanses = actor.combat?.features?.some(({ id }) => id === 'revelator-paragon-s-aura')
      const removed = new Set(['blinded', 'paralyzed', 'sickened'])
      return { ...next, hp: hero.hp! + recovered, ...(cleanses && {
        conditions: hero.conditions.filter(id => !removed.has(id)),
        effects: hero.effects?.filter(effect => !effect.condition || !removed.has(effect.condition)),
      }) }
    }
    const active = (hero.effects ?? []).filter(effect => effect.sourceFeature !== benefit || effect.featureOwner !== actor.id)
    return {...next,effects:[...active,{id:nextGmId(active),name,timing:'round' as const,remaining:1,sourceFeature:benefit,featureOwner:actor.id}]}
  })
  if (healing && !effects.length) return
  if (step && table.heroes.some(hero => hero.effects?.some(effect => effect.sourceFeature === benefit && effect.featureOwner === actor.id))) return
  return {next:{...table,heroes},effects,name}
}