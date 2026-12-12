import type { GmHero } from '@vagabond/domain/gm-table'
import type { DeskSnapshot } from '@vagabond/domain/gm-cloud'
export type CampaignRole = 'owner' | 'gm' | 'player'
export type CampaignSummary = {
  id: string
  name: string
  description: string
  role: CampaignRole
  revision: number
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}
export type CampaignDesk = { campaign: CampaignSummary; desk: DeskSnapshot }
export type CampaignMember = { userId: string; role: Exclude<CampaignRole, 'owner'>; username?: string }

export type CampaignPartyHero = Pick<GmHero, 'hp' | 'maxHp' | 'mana' | 'maxMana' | 'armor' | 'saves' | 'speed' | 'travelSpeed' | 'combat'>
  & Partial<Pick<GmHero, 'conditions'>> & {
  id: string
  name: string
  ancestry: string
  heroClass: string
  gender?: 'masculine' | 'feminine'
  level: number
}
