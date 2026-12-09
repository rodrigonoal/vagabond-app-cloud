import { describe, expect, it } from 'vitest'
import example from '../../docs/example-hazel.json'
import { addHeroFile, append, copyCampaign, createCampaign, decodeLibrary, draftLink, emptyLibrary, exportCampaign, importCampaign,
  readLibrary, replay, storageKey, writeLibrary } from '../../apps/web/src/solo/library'
import type { CampaignRecord } from '../../apps/web/src/solo/library'
import type { Command } from '../../apps/web/src/solo/engine'
import { geographicRoute } from '../../apps/web/src/solo/engine'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { coin } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { applyRewardShares, automaticRewardShares, creditRewards, outstandingRewards } from '../../apps/web/src/solo/rewards'
import { createRecruit } from '../../apps/web/src/solo/recruits'
import { serializeSheet } from '../../apps/web/src/export/sheet'

function memoryStorage() {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, data: string) => { values.set(key, data) } }
}

function apply(campaign: CampaignRecord, ...commands: Command[]) {
  return commands.reduce((record, command) => append(record, command)!, campaign)
}

describe('solo persistence', () => {
  it('repairs repeated starting perks on previously hired sheets when loading or importing a campaign', () => {
    let count = 0
    const makeId = () => 'id-' + ++count
    const storage = memoryStorage()
    const blank = readLibrary(storage)
    const draw = { id: 'offer', ancestry: 'human', names: [49, 74, 67] as [number, number, number], profile: 8, quirk: 40 }
    const { choices } = createRecruit(draw)!
    const content = serializeSheet({ ...choices, perks: { initial: { id: 'skirmisher' }, ancestry: { id: 'skirmisher' } },
      tracking: { currency: 750 } }, true)
    expect('backup' in readCharacterBackup(content)).toBe(true)
    const heroes = [{ id: 'lead', content: JSON.stringify(example) }, { id: 'hired', content }, { id: 'ordinary', content }]
    const campaign = apply({ id: 'old-recruit', name: 'Old company', archived: false, commands: [] },
      { type: 'startIcemark', site: 'hex-35-33' }, { type: 'link', hero: 'lead' },
      { type: 'begin', id: 'recruit' }, { type: 'recruitSearch', draw }, { type: 'recruitAccept', offer: draw.id, hero: 'hired' },
      { type: 'link', hero: 'ordinary' })
    const library = { campaigns: [campaign], heroes, active: campaign.id }
    const inspect = (files: typeof heroes) => {
      expect(files.filter(file => file.content === content)).toHaveLength(1)
      const repaired = files.find(file => file.content !== content && file.content !== heroes[0]!.content)!
      const parsed = readCharacterBackup(repaired.content)
      if (!('backup' in parsed)) throw new Error('Expected a repaired recruit')
      expect(parsed.backup.character.countPerk('skirmisher')).toBe(1)
      expect(parsed.backup.state.perks.initial?.id).toBe('skirmisher')
      expect(parsed.backup.state.tracking?.currency).toBe(750)
      expect(JSON.parse(repaired.content).idioma).toBe('en')
    }

    writeLibrary(storage, blank, library)
    inspect(readLibrary(storage).data.heroes)
    inspect(importCampaign(emptyLibrary(), exportCampaign(campaign, library), makeId)!.heroes)
  })

  it('opens and duplicates a serialized campaign with a pending roll and only one copy of a linked sheet', () => {
    let count = 0
    const makeId = () => 'id-' + ++count
    const storage = memoryStorage()
    const base = readLibrary(storage)
    const heroBackup = JSON.stringify(example)
    const withHero = addHeroFile(base.data, heroBackup, makeId)!
    const withCampaign = createCampaign(withHero, 'Low Crossing', makeId)!
    const original = apply(withCampaign.campaigns[0]!, { type: 'link', hero: withHero.heroes[0]!.id },
      { type: 'note', text: 'Start on the bridge' }, { type: 'clock', name: 'Search', segments: 4 },
      { type: 'tick', index: 0, filled: 3 }, { type: 'begin', id: 'settle' }, { type: 'roll', face: 5 })
    const saved = writeLibrary(storage, base, { ...withCampaign, campaigns: [original] })
    expect(saved).toBeDefined()
    const reopened = readLibrary(storage)
    expect(replay(reopened.data.campaigns[0]!.commands)).toMatchObject({
      pending: { id: 'settle', face: 5 }, locations: [], clocks: [{ filled: 3 }], journal: [{ note: 'Start on the bridge' }],
    })
    const archive = exportCampaign(original, reopened.data)
    const imported = importCampaign(reopened.data, archive, makeId)!
    expect(imported.heroes).toHaveLength(1)
    expect(imported.campaigns).toHaveLength(2)
    expect(imported.campaigns[1]!.commands).toEqual(original.commands)
    const copy = copyCampaign(imported, original, 'Duplicate', makeId)!
    expect(copy.active).not.toBe(original.id)
    expect(replay(apply(copy.campaigns[2]!, { type: 'confirm' }).commands).current).toBe('home')
    expect(replay(original.commands).pending?.face).toBe(5)
    expect(importCampaign(reopened.data, archive.replace('"face": 5', '"face": 9'), makeId)).toBeUndefined()
  })

  it('keeps a local character portable and remaps preparation and travel without replacing another campaign', () => {
    let count = 0
    const makeId = () => 'portable-id-' + ++count
    const content = JSON.stringify(example)
    const source = createCampaign(emptyLibrary(), 'Trip', makeId)!
    const campaign = apply(source.campaigns[0]!, { type: 'link', hero: draftLink },
      { type: 'begin', id: 'settle' }, { type: 'roll', face: 1 }, { type: 'confirm' },
      { type: 'begin', id: 'prepare', target: draftLink }, { type: 'confirm' },
      { type: 'begin', id: 'travel', target: 'crossing', navigator: draftLink, speed: 35, pace: 'normal' }, { type: 'confirm' },
      { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' },
      { type: 'begin', id: 'travel', target: 'home', navigator: draftLink, speed: 35, pace: 'normal' })
    const archive = exportCampaign(campaign, source, { id: draftLink, content })
    const existing = createCampaign(emptyLibrary(), 'Existing', makeId)!
    const imported = importCampaign(existing, archive, makeId)!
    expect(imported.campaigns.map(entry => entry.name)).toEqual(['Existing', 'Trip'])
    expect(imported.heroes).toHaveLength(1)
    const restored = imported.campaigns[1]!
    const hero = imported.heroes[0]!.id
    expect(replay(restored.commands)).toMatchObject({
      current: 'crossing', party: [hero], navigator: hero, pending: { id: 'travel', navigator: hero },
    })
    expect(replay(apply(restored, { type: 'confirm' }).commands).current).toBe('home')
    const storage = memoryStorage()
    const saved = writeLibrary(storage, readLibrary(storage), imported)
    expect(saved).toBeDefined()
    expect(readLibrary(storage).data).toEqual(saved!.data)
    expect(replay(campaign.commands).party).toEqual([draftLink])
    expect(source.heroes).toHaveLength(0)
  })

  it('retains the chosen reputation rules in a copy and in a new browser', () => {
    let count = 0
    const makeId = () => 'rules-' + ++count
    const library = createCampaign(emptyLibrary(), 'Icemark', makeId, true)!
    const original = apply(library.campaigns[0]!, { type: 'begin', id: 'settle' }, { type: 'roll', face: 1 },
      { type: 'confirm' }, { type: 'begin', id: 'mission' }, { type: 'roll', face: 2 }, { type: 'confirm' })
    const archive = exportCampaign(original, library)
    const imported = importCampaign(emptyLibrary(), archive, makeId)!
    const restored = imported.campaigns[0]!
    const copy = copyCampaign(imported, restored, 'Journey copy', makeId)!.campaigns[1]!
    for (const campaign of [restored, copy]) {
      expect(campaign.icemarkReputation).toBe(true)
      expect(replay(campaign.commands, campaign.icemarkReputation).missions[0]?.reward).toEqual({ silver: 20, reputation: 1 })
    }
  })

  it('keeps legacy mission receipts stable through remapping and records already collected silver without crediting it again', () => {
    let count = 0
    const makeId = () => 'receipt-' + ++count
    const original = createCampaign(emptyLibrary(), 'Earnings', makeId)!
    const withHero = addHeroFile(original, JSON.stringify(example), makeId)!
    const hero = withHero.heroes[0]!
    const accepted = apply(withHero.campaigns[0]!, { type: 'startIcemark', site: 'hex-35-33' }, { type: 'link', hero: hero.id },
      { type: 'begin', id: 'dispatch' }, { type: 'rollPool', faces: [1, 1] }, { type: 'confirm' })
    const target = 'hex-32-34'
    const beforeReward = apply(accepted, { type: 'begin', id: 'travel', target, navigator: hero.id, pace: 'fast', speed: 35,
      route: geographicRoute(replay(accepted.commands), target) }, { type: 'confirm' }, { type: 'begin', id: 'checkTravel' },
    { type: 'rollPool', faces: [3, 2, 2] }, { type: 'confirm' }, { type: 'begin', id: 'success' })
    const complete = apply(beforeReward, { type: 'confirm' })
    const state = replay(complete.commands)
    const silver = outstandingRewards(complete, state, hero.id, 'silver', new Set())
    const xp = outstandingRewards(complete, state, hero.id, 'xp', new Set())
    expect(silver).toHaveLength(1)
    expect(silver[0]?.amount).toBe(20)
    expect(xp[0]?.amount).toBe(2)
    const imported = importCampaign(emptyLibrary(), exportCampaign(complete, withHero), makeId)!
    const restored = imported.campaigns[0]!
    const copied = copyCampaign(imported, restored, 'Branch', makeId)!.campaigns[1]!
    for (const campaign of [restored, copied]) {
      const row = outstandingRewards(campaign, replay(campaign.commands), imported.heroes[0]!.id, 'silver', new Set())[0]
      expect(row?.key).toBe(silver[0]?.key)
    }
    const decoded = readCharacterBackup(hero.content)
    if (!('backup' in decoded)) throw new Error('Invalid character fixture')
    const { state: sheet, character } = decoded.backup
    const recorded = creditRewards(sheet, character, 'silver', silver, [silver[0]!.key], true)!
    expect(currentResources(character, recorded.tracking).currency).toBe(currentResources(character, sheet.tracking).currency)
    expect(outstandingRewards(complete, state, hero.id, 'silver', new Set(recorded.tracking?.soloReceipts))).toEqual([])
    expect(creditRewards(recorded, character, 'silver', silver, [silver[0]!.key], false)).toBeUndefined()
    const advanced = creditRewards(recorded, character, 'xp', xp, [xp[0]!.key], false)
    expect(advanced?.progress?.xp).toBe((sheet.progress?.xp ?? 0) + 2)

    const legacyClose: Command = { type: 'closeSession', key: 'wrap-up', session: 1, answers: ['quest'], party: [hero.id] }
    expect(append(complete, legacyClose)).toBeUndefined()
    const carriedOver = apply(complete, { ...legacyClose, answers: ['discovery'] })
    expect(outstandingRewards(carriedOver, replay(carriedOver.commands), hero.id, 'xp', new Set()).map(entry => entry.amount)).toEqual([2, 1])

    const native = apply(beforeReward, { type: 'confirm', sessionXp: true })
    const ready = replay(native.commands)
    expect(outstandingRewards(native, ready, hero.id, 'xp', new Set())).toEqual([])
    expect(outstandingRewards(native, ready, hero.id, 'silver', new Set())).toEqual(silver)
    expect(append(beforeReward, legacyClose)).toBeUndefined()
    expect(append(native, { ...legacyClose, answers: ['quest', 'quest'] })).toBeUndefined()
    expect(append(native, { ...legacyClose, party: ['unknown-sheet'] })).toBeUndefined()
    const closed = apply(native, { ...legacyClose, answers: ['quest', 'discovery', 'hindered'] })
    expect(replay(closed.commands)).toMatchObject({ session: 2, reputation: state.reputation,
      sessionAwards: [{ key: 'wrap-up', session: 1, answers: ['quest', 'discovery', 'hindered'], party: [hero.id] }] })
    expect(append(closed, legacyClose)).toBeUndefined()
    const secondSession = apply(closed, { type: 'note', text: 'Continued after the wrap-up' })
    expect(append(secondSession, { ...legacyClose, session: 2 })).toBeUndefined()

    const portable = importCampaign(emptyLibrary(), exportCampaign(closed, withHero), makeId)!
    const remapped = portable.campaigns[0]!
    const remappedHero = portable.heroes[0]!.id
    expect(remappedHero).not.toBe(hero.id)
    const reopened = replay(remapped.commands)
    const sessionXp = outstandingRewards(remapped, reopened, remappedHero, 'xp', new Set())
    expect(sessionXp).toMatchObject([{ key: 'xp:session-wrap-up', amount: 3 }])
    const credited = creditRewards(sheet, character, 'xp', sessionXp, ['xp:session-wrap-up'], false)!
    expect(credited.progress?.xp).toBe((sheet.progress?.xp ?? 0) + 3)
    expect(outstandingRewards(remapped, reopened, remappedHero, 'xp', new Set(credited.tracking?.soloReceipts))).toEqual([])
  })

  it('splits the full pools, preserves the draw on import and keeps later sheet adjustments', () => {
    let next = 0
    const makeId = () => 'split-' + ++next
    const original = createCampaign(emptyLibrary(), 'Company rewards', makeId)!
    const parsed = readCharacterBackup(JSON.stringify(example))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const { state: sheet, character } = parsed.backup
    const library = ['Hazel', 'Nina', 'Liz'].reduce((data, name) =>
      addHeroFile(data, serializeSheet({ ...sheet, name }), makeId)!, original)
    const party = library.heroes.map(hero => hero.id)
    const navigator = party[0]!
    const accepted = apply(library.campaigns[0]!, { type: 'startIcemark', site: 'hex-35-33' },
      ...party.map((hero): Command => ({ type: 'link', hero })),
      { type: 'begin', id: 'dispatch' }, { type: 'rollPool', faces: [1, 1] }, { type: 'confirm' })
    const target = 'hex-32-34'
    const complete = apply(accepted, { type: 'begin', id: 'travel', target, navigator, pace: 'fast', speed: 35,
      route: geographicRoute(replay(accepted.commands), target) }, { type: 'confirm' }, { type: 'begin', id: 'checkTravel' },
    { type: 'rollPool', faces: [3, 2, 2] }, { type: 'confirm' }, { type: 'begin', id: 'success' },
    { type: 'confirm', rewardId: 'company-prize', sessionXp: true },
    { type: 'closeSession', key: 'company-wrap-up', session: 1, answers: ['quest', 'discovery'], party })
    const state = replay(complete.commands)
    const shares = automaticRewardShares(complete, state, new Set())
    expect(shares.filter(share => share.kind === 'silver').map(share => share.amount).sort()).toEqual([6, 7, 7])
    expect(shares.filter(share => share.kind === 'xp').map(share => share.amount)).toEqual([1, 1])
    expect(automaticRewardShares(complete, state, new Set(['silver:company-prize'])))
      .toEqual(shares.filter(share => share.kind === 'xp'))
    const imported = importCampaign(emptyLibrary(), exportCampaign(complete, library), makeId)!
    const restored = imported.campaigns[0]!
    const importedShares = automaticRewardShares(restored, replay(restored.commands), new Set())
    expect(importedShares).toEqual(shares.map(share => ({ ...share, hero: imported.heroes[party.indexOf(share.hero)]!.id })))

    const share = shares.filter(entry => entry.hero === navigator)
    const credited = applyRewardShares(sheet, character, share)!
    const silver = share.find(entry => entry.kind === 'silver')!
    expect(credited.tracking?.currency).toBe(currentResources(character, sheet.tracking).currency + silver.amount * coin.silver)
    const edited = { ...credited, tracking: { ...credited.tracking, currency: 0 } }
    const restoredSheet = readCharacterBackup(serializeSheet(edited))
    if (!('backup' in restoredSheet)) throw new Error('Invalid reward backup')
    expect(applyRewardShares(restoredSheet.backup.state, character, share)).toEqual(restoredSheet.backup.state)
    expect(restoredSheet.backup.state.tracking?.currency).toBe(0)
  })

  it('keeps damaged saves, rejects invalid imports and refuses a stale concurrent write', () => {
    const storage = memoryStorage()
    let count = 0
    const makeId = () => 'id-' + ++count
    const first = readLibrary(storage)
    expect(writeLibrary(storage, first, createCampaign(first.data, 'A', makeId)!)).toBeDefined()
    expect(writeLibrary(storage, first, createCampaign(first.data, 'B', makeId)!)).toBeUndefined()
    expect(readLibrary(storage).data.campaigns[0]?.name).toBe('A')
    expect(addHeroFile(emptyLibrary(), '{"kind":"gm-backup"}', makeId)).toBeUndefined()
    expect(importCampaign(emptyLibrary(), '{"version":2}', makeId)).toBeUndefined()
    expect(decodeLibrary('bad data')).toBeUndefined()
    storage.setItem(storageKey, 'preserve this original')
    const corrupt = readLibrary(storage)
    expect(corrupt.issue).toBe('unreadable')
    expect(writeLibrary(storage, corrupt, emptyLibrary())).toBeUndefined()
    expect(storage.getItem(storageKey)).toBe('preserve this original')
  })
})

