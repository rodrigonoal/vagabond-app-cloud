
import type { GmPublicScene, PublicToken } from '@vagabond/domain/gm-presentation'

export type LiveRoom = {
  id: string
  title: string
  campaign: string
  movement: boolean
  gmAway?: boolean
}

import type { GmActionRange, GmTacticalAction } from '@vagabond/domain/gm-action-range'
import type { GmMovementMode } from '@vagabond/domain/gm-speed'

export type LiveMovement = {
  tracked: boolean
  maximum?: number
  remaining?: number
  range?: number
  rush?: number
  rushDeclared?: number
  mode?: GmMovementMode
  treadsLightly?: boolean
  modes: { id: GmMovementMode; speed: number }[]
  restriction?: 'prone' | 'immobile'
}

type Bilingual = [string, string]
export type LiveAttack = {
  id: string; names: Bilingual; kind: GmTacticalAction['kind']; range?: GmActionRange
  detail?: Bilingual; notes?: Bilingual[]; critical?: number; skill?: { names: Bilingual; difficulty: number | null }
}
export type LiveParticipant = {
  ancestry?: string; heroClass?: string; level?: number; creatureType?: string
  hp?: { current: number; maximum: number }; armor?: number
  actions: LiveAttack[]
  abilities?: { names: Bilingual; detail: Bilingual }[]
  casting?: {
    spells: { id: string; discount: number; elven: boolean }[]
    classId?: string; level: number; resonant: boolean; snareroot: boolean
    mana?: number; maximumMana?: number; limit?: number; blocked?: boolean
  }
}

export type LivePawn = Omit<PublicToken, 'id' | 'health' | 'conditions' | 'effects'> & {
  id: string
  control?: number
  rollerHero?: string
  rollerName?: string
  moveVersion?: string
  movement?: LiveMovement
  participant?: LiveParticipant
}

export type LiveScene = LiveRoom & {
  boardVersion: number
  grid: GmPublicScene['grid']
  background?: GmPublicScene['background']
  tokens: LivePawn[]
  discoveries?: GmPublicScene['discoveries']
  overlays: GmPublicScene['overlays']
}

export type LiveGrant = { tokenId: number; heroId?: string; vitals?: boolean }
export type LivePublication = { background: boolean; pawns: LiveGrant[]; areas: number[] }

export type LiveOperatorState = {
  previous?: LivePublication
  room?: LiveRoom & LivePublication & {
    sessionKey: number
    encounterKey: number
    version: number
    motion: number
    activePlayers: string[]
    away: boolean
    operator: boolean
  }
  heroes: { id: string; name: string; username: string }[]
}

export type LivePawnRevision = { pawn: string; pawnVersion: number; boardVersion: number }

export type LiveMove = LivePawnRevision & {
  x: number
  y: number
  moveVersion?: string
}

export type LiveMoveConfirmation = { pawn: string; x: number; y: number; pawnVersion: number; movement: LiveMovement; moveVersion?: string }
