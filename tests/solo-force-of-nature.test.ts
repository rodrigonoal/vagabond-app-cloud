import { describe, expect, it } from 'vitest'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import { serializeSheet } from '../apps/web/src/export/sheet'
import { advance, initialState } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { exportCampaign, importCampaign, replay } from '../apps/web/src/solo/library'
import type { CampaignRecord, Library } from '../apps/web/src/solo/library'
import { forceOfNatureAvailable, forceOfNatureOffers } from '../apps/web/src/solo/force-of-nature'
import { initialOpposition } from '../apps/web/src/solo/opposition'
import { shiftMinutes } from '../apps/web/src/solo/journey'
import { advancedPlayClass } from './fixtures/class-play'

const hero = 'iria'
const offer = { type: 'offerForceOfNature', heroes: [hero] } as const
const decline: Command = { type: 'forceOfNature', hero }
const accept: Command = { ...decline, choice: { form: { profileId: 'wolf-dire', variant: 0 }, hp: 22 } }
const party = { ...initialState(), party: [hero] }
const board = placeParticipant({ ...newEncounter(1), heroIds: [1], time: { round: 2, scene: 0, shift: 0 },
  acted: { heroIds: [1], enemyIds: [] } }, { type: 'hero', id: 1 }, 5, 3)
const offered = (state: SoloState) => advance(state, { ...offer, heroes: [hero] })!

describe('Força da natureza na Mesa Solo', () => {
  it('requires a new fall, supports declining, and renews only in another Shift', () => {
    expect(advance(party, accept)).toBeUndefined()
    const triggered = offered(party)
    expect(forceOfNatureOffers(triggered)).toEqual([hero])
    expect(advance(triggered, { ...offer, heroes: [hero] })).toBeUndefined()
    const declined = advance(triggered, decline)!
    expect(forceOfNatureOffers(declined)).toEqual([])
    expect(forceOfNatureAvailable(declined, hero)).toBe(true)
    const revived = advance(offered(declined), accept)!
    expect(advance(revived, accept)).toBeUndefined()
    expect(forceOfNatureAvailable(revived, hero)).toBe(false)
    expect(forceOfNatureAvailable({ ...revived, minute: revived.minute + shiftMinutes }, hero)).toBe(true)
    expect(forceOfNatureOffers({ ...triggered, minute: triggered.minute + shiftMinutes })).toEqual([])
  })

  it('validates the chosen footprint and HP, preserves the current turn, and can revert', () => {
    const opposition = { ...initialOpposition, turn: { round: 2, damage: 8 } }
    const combat = offered({ ...party, pending: { id: 'event', tactical: board, opposition } })
    const revived = advance(combat, accept)!
    expect(revived.pending?.opposition).toEqual(opposition)
    expect(revived.pending?.tactical?.acted).toEqual(board.acted)
    expect(gmHeroForm(revived.pending!.tactical!, 1)).toMatchObject({ profileId: 'wolf-dire', continual: true, usesCastingSkill: true })
    expect(revived.pending?.tactical?.tokens[0]).toMatchObject({ size: 'large', width: 2, height: 2 })
    const blocked = offered({ ...party, pending: { id: 'event', tactical: board, movement: {
      round: 2, spent: {}, terrain: { '4,2': 'wall' },
    } } })
    expect(advance(blocked, accept)).toBeUndefined()
    expect(advance(combat, { ...decline, choice: { form: { profileId: 'dragon-hatchling', variant: 0 }, hp: 5 } })).toBeUndefined()
    expect(advance(combat, { ...decline, choice: { form: { profileId: 'wolf-dire', variant: 0 }, hp: 23 } })).toBeUndefined()
    const reverted = advance({ ...revived, pending: undefined }, { type: 'endPolymorph', actor: 1 })!
    expect(reverted.continualForms).toHaveLength(0)
    expect(forceOfNatureAvailable(reverted, hero)).toBe(false)
  })

  it('retains the chosen form and Shift use when the campaign and its sheet are imported', () => {
    const campaign: CampaignRecord = { id: 'solo', archived: false, name: 'Druidas',
      commands: [{ type: 'link', hero }, { ...offer, heroes: [hero] }, accept] }
    const sheet = { ...advancedPlayClass('druid', 10), name: 'Iria', tracking: { hp: 22 } }
    const library: Library = { campaigns: [campaign], heroes: [{ id: hero, content: serializeSheet(sheet, false) }] }
    const ids = ['new-iria', 'new-campaign']
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => ids.shift()!)!
    const resumed = replay(imported.campaigns[0]!.commands)
    expect(resumed.continualForms).toEqual([{ hero: 'new-iria', form: { profileId: 'wolf-dire', variant: 0, continual: true }, forceOfNature: true }])
    expect(forceOfNatureAvailable(resumed, 'new-iria')).toBe(false)
  })
})
