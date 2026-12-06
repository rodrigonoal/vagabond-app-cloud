import type { Decisions } from '@vagabond/domain/choices'
import type { LevelChoices } from '@vagabond/domain/progress'
import type { schemaVersion, rulesetVersion } from '@vagabond/domain/backup'

export type HeroSummary = {
  id: string
  name: string
  ancestry: string
  heroClass: string
  level: number
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  revision: number
}
export type HeroRecord = HeroSummary & {
  rulesetVersion: typeof rulesetVersion
  schemaVersion: typeof schemaVersion
  estado: Decisions
}
export type HeroInput = Pick<HeroRecord, 'estado'>
export type HeroUpdate = HeroInput & { revision: number }
export type HeroLevelUp = { revision: number; level: number; choices: LevelChoices; method?: 'manual' | 'configured' }
export type HeroBackup = Pick<HeroRecord, 'schemaVersion' | 'rulesetVersion' | 'estado'>
