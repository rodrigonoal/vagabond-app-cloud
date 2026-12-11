import type { Decisions } from '@vagabond/domain/choices'
import type { LevelChoices } from '@vagabond/domain/progress'
import type { schemaVersion, rulesetVersion, legacyRulesetVersion } from '@vagabond/domain/backup'

export const heroPortraitSize = 384
export const heroPortraitMaxBytes = 96 * 1024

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
  gender?: Decisions['gender']
  portraitVersion?: string | null
}
export type HeroPortraitResult = { version: string | null }
export type HeroGmShare = { id: string; username: string; shared: boolean }
export type HeroDirectoryEntry = HeroSummary & { ownerId: string; ownerUsername: string | null }
export type HeroRecord = HeroSummary & {
  rulesetVersion: typeof rulesetVersion | typeof legacyRulesetVersion
  schemaVersion: typeof schemaVersion
  estado: Decisions
}
export type HeroInput = Pick<HeroRecord, 'estado'>
export type HeroUpdate = HeroInput & { revision: number }
export type HeroLevelUp = { revision: number; level: number; choices: LevelChoices; method?: 'manual' | 'configured' }
export type HeroBackup = Pick<HeroRecord, 'schemaVersion' | 'rulesetVersion' | 'estado'>
