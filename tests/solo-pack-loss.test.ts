import { describe, expect, it } from 'vitest'
import sample from '../docs/example-hazel.json'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { advance, huntingTerrain, packLossScene, preview, wildernessResult } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { icemarkAdjacent, icemarkLocationHex, icemarkRoute, isNamedIcemarkPlace } from '../apps/web/src/solo/icemark-world'
import { exportCampaign, importCampaign, replay } from '../apps/web/src/solo/library'
import { lostPackItem, removePackItem, rollPackSlot } from '../apps/web/src/solo/icemark-pack-loss'
import type { PackLoss } from '../apps/web/src/solo/icemark-pack-loss'

const hero = 'hazel'
const companion = 'rowan'
const origin = 'hex-35-33'
const confirm: Command = { type: 'confirm' }
const note = 'Histórico já registrado'

function play(state: SoloState, ...commands: Command[]) {
  for (const command of commands) {
    const next = advance(state, command)
    if (!next) throw new Error('Rejected command ' + JSON.stringify(command))
    state = next
  }
  return state
}

function outdoorCommands(terrain: 'plains' | 'forest' = 'plains'): Command[] {
  const initial: Command[] = [{ type: 'startIcemark', site: origin }, { type: 'link', hero }, { type: 'link', hero: companion }]
  const start = replay(initial)
  const nearby = [...new Set(icemarkAdjacent(origin).flatMap(id => [id, ...icemarkAdjacent(id)]))]
  const destination = nearby.find(id => huntingTerrain(start, id) === terrain && !isNamedIcemarkPlace(icemarkLocationHex(id)!))!
  return [...initial, { type: 'begin', id: 'travel', pace: 'normal', navigator: hero, speed: 100, target: destination, route: icemarkRoute(origin, destination) }, confirm]
}

function beggarCommands(): Command[] {
  return [...outdoorCommands(), { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 1] }, confirm,
    { type: 'begin', id: 'event', target: 'wilderness', guided: true }, { type: 'rollPool', faces: [5, 6] }]
}

describe('Mochila de Icemark na carga de Vagabond', () => {
  const parsed = readCharacterBackup(JSON.stringify(sample))
  if (!('backup' in parsed)) throw new Error('Invalid character fixture')
  const choices = { ...parsed.backup.state, pack: '', purchases: [], armor: '', clothing: 'casual-clothes', backpack: '',
    weapons: [{ item: 'dagger', copy: 2, grip: '1h' as const }], stored: { dagger: 1, pouch: 1 },
    tracking: { inventory: [{ id: 'dagger', quantity: 3 }, { id: 'rations', quantity: 3 }, { id: 'torch-basic', quantity: 2 }],
      customInventory: [{ id: 1, name: 'Bandagem', quantity: 2, carried: 2, slots: 0, note: '' }] } }

  it('removes one packed copy and preserves equipped copies, supplies and stored units', () => {
    const slot = rollPackSlot(choices, () => 0)
    expect(slot).toMatchObject({ face: 1, sides: 5, item: { id: 'dagger' } })
    expect(rollPackSlot(choices, () => .9)).toEqual({ face: 5, sides: 5, item: undefined })
    const loss = { actor: hero, ...slot, key: 'weapon-loss' }
    const updated = removePackItem(choices, loss)!
    const sheet = deriveCharacter(updated)
    expect(sheet.gear.lines.find(line => line.key === 'dagger')).toMatchObject({ quantity: 2, carried: 1 })
    expect(sheet.gear.equipped).toMatchObject([{ copy: 1, line: { key: 'dagger' } }])
    expect(sheet.gear.lines.find(line => line.key === 'rations')?.carried).toBe(3)
    expect(sheet.gear.lines.find(line => line.key === 'torch-basic')?.carried).toBe(2)
    expect(sheet.gear.customItems[0]?.carried).toBe(2)
    expect(updated.stored.dagger).toBe(1)
    expect(removePackItem(updated, loss)).toBeUndefined()
  })

  it('includes every eligible line when Vagabond carries more than five and keeps a stored custom unit', () => {
    const stock = [...choices.tracking.customInventory, ...Array.from({ length: 6 }, (_, index) =>
      ({ id: index + 2, name: 'Item ' + (index + 2), quantity: 2, carried: 1, slots: 0, note: '' }))]
    const full = { ...choices, tracking: { ...choices.tracking, customInventory: stock } }
    const slot = rollPackSlot(full, () => .99)
    expect(slot).toMatchObject({ face: 7, sides: 7, item: { id: 'custom:7' } })
    expect(lostPackItem(full, 5, 5)).toBeUndefined()
    const updated = removePackItem(full, { actor: hero, ...slot, key: 'custom-loss' })!
    expect(updated.tracking?.customInventory?.find(item => item.id === 7)).toMatchObject({ quantity: 1, carried: 0 })
  })
})

describe('Consequências de perda na mochila', () => {
  const empty: PackLoss = { actor: companion, members: [hero, companion], memberFace: 2, sides: 5, face: 5, key: 'empty-slot' }
  const theft: Command = { type: 'rollPackLoss', loss: empty }
  const refusal: Command = { type: 'refuseBeggarRations', face: 6 }

  it('records a donation, a refusal without loss, and a refusal that requires checking the load', () => {
    const found = replay(beggarCommands())
    expect(wildernessResult(found)?.number).toBe(104)
    expect(advance(found, confirm)).toBeUndefined()
    const gave = play(found, { type: 'giveBeggarRations', hero: companion, amount: 2, key: 'gift' })
    expect(gave.journal.at(-1)).toMatchObject({ actor: companion, effectKey: 'gift' })
    expect(gave.minute).toBe(found.minute)
    const cleared = play(found, { type: 'refuseBeggarRations', face: 4 }, confirm)
    expect(cleared.pending).toBeUndefined()
    expect(cleared.journal.at(-1)?.wildernessRisk).toBe(4)
    const refused = play(found, refusal)
    expect(advance(refused, confirm)).toBeUndefined()
    expect(advance(refused, { type: 'giveBeggarRations', hero, amount: 1, key: 'late-gift' })).toBeUndefined()
    expect(advance(refused, { type: 'rollPackLoss', loss: { ...empty, actor: hero } })).toBeUndefined()
    const check = play(refused, theft)
    expect(advance(check, theft)).toBeUndefined()
    expect(play(check, confirm).journal.at(-1)).toMatchObject({ wildernessRisk: 6, packLoss: empty, actor: companion })
  })

  it('reimports the selected member and the result of the same pack draw', () => {
    const campaign = { id: 'pack-loss', name: 'Pack loss', archived: false, commands: [...beggarCommands(), refusal, theft] }
    const source = { campaigns: [campaign], heroes: [hero, companion].map(id => ({ id, content: JSON.stringify(sample) })) }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, source), () => 'pack-import-' + ++id)!
    const saved = replay(imported.campaigns[0]!.commands)
    expect(saved.pending?.packLoss).toMatchObject({ actor: saved.party[1], members: saved.party, face: 5, key: 'empty-slot' })
    expect(play(saved, confirm).pending).toBeUndefined()
  })

  it('requires a backpack check for T16 #28 even with a fully equipped company', () => {
    const found = replay([...outdoorCommands('forest'), { type: 'begin', id: 'checkTravel' },
      { type: 'rollPool', faces: [1, 1] }, confirm, { type: 'begin', id: 'event', target: 'wilderness', guided: true },
      { type: 'rollPool', faces: [2, 1] }])
    expect(wildernessResult(found)?.number).toBe(28)
    expect(advance(found, confirm)).toBeUndefined()
    const done = play(found, theft, confirm)
    expect(done.minute).toBe(found.minute)
    expect(done.journal.at(-1)).toMatchObject({ wilderness: { number: 28 }, packLoss: empty })
  })

  it('uses the forager’s bag and keeps earlier manually resolved histories valid', () => {
    const outdoors = replay(outdoorCommands())
    const gathering = { ...outdoors, travelCheck: undefined,
      wildernessGathering: { event: 97 as const, site: outdoors.current!, until: outdoors.minute + 360 } }
    const failed = play(gathering, { type: 'begin', id: 'forage', target: 'herbs' },
      { type: 'checkRoll', roll: { kind: 'foraging', actor: hero, d20: 1, difficulty: 13, adjustment: 0 } },
      { type: 'forageTrouble', face: 8 })
    expect(packLossScene(failed)).toBe('forage')
    expect(preview(failed)).toBeUndefined()
    expect(advance(failed, theft)).toBeUndefined()
    const loss = { actor: hero, face: 1, sides: 5, item: { id: 'rope', name: ['Corda', 'Rope'] as const }, key: 'foraging-loss' }
    const resolved = play(failed, { type: 'rollPackLoss', loss }, confirm)
    expect(resolved.minute).toBe(failed.minute + 360)
    expect(resolved.journal.at(-1)).toMatchObject({ face: 8, packLoss: loss })
    const legacy = play(failed, { type: 'forageNote', note }, confirm)
    expect(legacy.journal.at(-1)?.note).toBe(note)
  })

  it('checks the pack during a night camp and still requires the regular camp review', () => {
    const opening = replay(outdoorCommands().slice(0, 3))
    const gate = { ...opening, current: 'hex-54-38', minute: 1080 }
    const atCamp = play(gate, { type: 'begin', id: 'enterTunnel', target: 'hex-59-35' }, confirm,
      { type: 'begin', id: 'tunnelTravel', companySize: 2, managedJourney: true }, { type: 'roll', face: 6 },
      { type: 'journeyReview', review: { key: 'tunnel-walk', effects: [hero, companion].map(hero => ({ hero, result: 'travel', fatigue: 0 })) } }, confirm)
    expect(atCamp.tunnel?.campDue).toBe(true)
    const stolen = play(atCamp, { type: 'begin', id: 'tunnelCamp', companySize: 2, managedJourney: true },
      { type: 'checkRoll', roll: { kind: 'tunnelCamp', actor: hero, d20: 1, difficulty: 8, adjustment: 0 } }, { type: 'roll', face: 10 })
    expect(packLossScene(stolen)).toBe('tunnel')
    expect(advance(stolen, confirm)).toBeUndefined()
    const found = play(stolen, theft)
    expect(advance(found, confirm)).toBeUndefined()
    const camped = play(found, { type: 'journeyReview', review: { key: 'camp-night', effects: [hero, companion].map(hero =>
      ({ hero, result: 'vigil', food: 'ration', fatigue: 0 })) } }, confirm)
    expect(camped.tunnel?.campDue).toBeUndefined()
    expect(camped.journal.at(-1)).toMatchObject({ face: 10, actor: companion, packLoss: empty })
  })
})
