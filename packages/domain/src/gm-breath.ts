import type { GmHeroCombat } from './gm-hero-combat'
import type { GmHero, GmTable } from './gm-table'

export function gmBreath(hero?: GmHero): GmHeroCombat['attacks'][number] | undefined {
  if (!hero) return
  const recorded = hero.combat?.attacks.find((a) => a.cone)
  if (!recorded && hero.combat?.sprite?.ancestry !== 'draken' && !/^(draken|draconat[oa])$/i.test(hero.ancestry.trim()))
    return
  const { fortitude, will } = hero.saves
  const difficulty = fortitude == null ? will : will == null ? fortitude : Math.min(fortitude, will)
  return {
    names: ['Sopro do Dragão', 'Breath Attack'],
    range: 15,
    damage: '2d6!',
    cone: true,
    ...recorded,
    difficulty: difficulty ?? undefined,
  }
}

export function prepareGmBreath(hero: GmHero): GmHero {
  if (!gmBreath(hero) || hero.conditions.includes('incapacitated') || hero.combat?.breathPrepared) return hero
  const combat = hero.combat ?? { attacks: [], spells: [], perks: [], modes: [], modifiers: [], luck: null, fatigue: 0 }
  return { ...hero, combat: { ...combat, breathPrepared: true } }
}

export function expireGmBreath(table: GmTable): GmTable {
  if (!table.heroes.some((h) => h.combat?.breathPrepared)) return table
  return {
    ...table,
    heroes: table.heroes.map((h) =>
      h.combat?.breathPrepared ? { ...h, combat: { ...h.combat, breathPrepared: false } } : h,
    ),
  }
}
