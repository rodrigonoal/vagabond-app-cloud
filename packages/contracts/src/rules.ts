export const ruleCatalogs = [
  'classes', 'ancestries', 'attributes', 'skills', 'perks', 'spells', 'deliveries', 'alchemy', 'equipment',
  'metals', 'starting-packs', 'relics', 'conditions', 'creatures', 'gm-creatures', 'tables', 'player-guide', 'gm-guide',
] as const
export type RuleCatalog = typeof ruleCatalogs[number]
export type RuleEntry = {
  id: string
  catalog: RuleCatalog
  name: string
  pages: readonly number[]
  data: unknown
}
export type RuleSummary = Omit<RuleEntry, 'data'>
