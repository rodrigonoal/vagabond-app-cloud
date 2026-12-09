import { describe, expect, it } from 'vitest'
import sample from '../docs/example-hazel.json'
import { activeWildernessGathering, advance, available, banditWithdrawalOptions, luckRollTarget, dayEncounterDice, dayNpc, dungeonRoll, encounterAllies, geographicRoute, huntingTerrain, icemarkMistAt, krakuulWaitsOutside, locationFor, miningDice, miningOutcome, mistHindersHero, mistTravelEncounter, nightTravelEncounter,
  procedureDice, procedureDieSides, prompt, retreatDestinations, territorialPatrolHere, travelingInForeignTerritory, wildernessResult,
  forestGuides, hasWildernessConflictBattle, vapoursHinderHero, wildernessConflictDice, wildernessConflictOutcome, wildernessCraftMaterials, wildernessConflictSpec, wildernessConflictTransfer, wildernessTerrain, wildernessSupplyDice, wildernessSupplyReview,
  requiresOpeningSurprise, roadsideWildernessLots, wildernessAlly, wildernessHazardSpec, wildernessWanderRoutes, warnedEncounterTarget, woodGathered } from '../apps/web/src/solo/engine'
import { weaponOptions } from '../apps/web/src/solo/hero-attack'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { linkedToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import { addProfileEnemies } from '../apps/web/src/sheet/GmEnemies'
import { createRecruit } from '../apps/web/src/solo/recruits'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { serializeSheet } from '../apps/web/src/export/sheet'
import { addSupportingCreature, placeStartingEnemies } from '../apps/web/src/solo/tactical-setup'
import { actEnemy, defenseResult, enemyStrike, finishDefense, initialOpposition, resolveWallDefenders, resolveWallRetaliation, wallRetaliation } from '../apps/web/src/solo/opposition'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import type { HuntTerrain } from '../apps/web/src/solo/hunting'
import { harvestYield } from '../apps/web/src/solo/hunting'
import { dungeonDiscovery, icemarkAdjacent, icemarkCampSite, icemarkLocationHex, icemarkRoute, isNamedIcemarkPlace, ordinaryDungeonType } from '../apps/web/src/solo/icemark-world'
import { miningDifficulty, miningOre, miningTrouble } from '../apps/web/src/solo/mining'
import { applyFieldDispatch, carriesFieldDispatch, fieldDispatchDuration } from '../apps/web/src/solo/icemark-field-dispatch'
import { carriesFeyCharm, collectFeyCharm } from '../apps/web/src/solo/icemark-blood-trails'
import { canHelpMireEscape, hungryMireSides, mireEscapeDifficulty } from '../apps/web/src/solo/icemark-hungry-mire'
import { houndTamingDifficulty, tamedBeastName } from '../apps/web/src/solo/icemark-animal-companions'
import { merchantChestDie, merchantChestReward } from '../apps/web/src/solo/icemark-merchant-chest'
import { applyDragonScaleSale, applyMerchantPayment, applyRoadMarketSale, dragonScaleInventory, dwarvenRoadLots, isRoadsideBlackMarket, merchantDice, merchantLot, merchantPayment, roadMarketSaleSilver, secondPaymentDay } from '../apps/web/src/solo/icemark-commerce'
import { usableRemedies } from '../apps/web/src/solo/combat-alchemy'
import { woundSupplies } from '../apps/web/src/solo/icemark-urban'
import { lostChildDestination } from '../apps/web/src/solo/icemark-lost-child'
import { activeMerchantRaids } from '../apps/web/src/solo/icemark-merchant-raid'
import { collectTreantAxes, deliverTreantAxes, treantCampSite } from '../apps/web/src/solo/icemark-treant'
import { carriedAxes } from '../apps/web/src/solo/woodcutting'
import { gmFootprintDistance } from '@vagabond/domain/gm-grid'
import { krakuulId, krakuulMaxHp, krakuulRansom } from '../apps/web/src/solo/icemark-krakuul'
import { applySettlementEffect } from '../apps/web/src/solo/icemark-settlement-events'
import { youngUlrokProfile } from '../apps/web/src/solo/icemark-ulrok-trial'
import { skeletonWarriorProfile } from '../apps/web/src/solo/icemark-caravan-of-bones'
import { skeletonServantProfile, vengefulProfile } from '../apps/web/src/solo/icemark-vengeful'
import { hungerCrowSpoils } from '../apps/web/src/solo/icemark-hunger-crows'
import { fangrimTreant, farornTreant, icemarkTreantSpoils, isFarornForest, leastAgileTraveler } from '../apps/web/src/solo/icemark-treant-hand'
import { runeAt } from '../apps/web/src/solo/icemark-runes'
import { covertSkillDifficulty } from '../apps/web/src/solo/icemark-wilderness-conflicts'
import { icemarkWildernessEvent } from '../apps/web/src/solo/icemark-wilderness'
import { applyWildernessSupply, endStoneSleep, wildernessHazardEvents, wildernessHazardFatigue } from '../apps/web/src/solo/icemark-wilderness-supplies'
import { hazardEffects, hazardSummary, nextHazardActor } from '../apps/web/src/solo/hazards'
import { nightKind } from '../apps/web/src/solo/icemark-night'
import { icemarkTerritory } from '../apps/web/src/solo/icemark-territories'
import { icemarkDistance, readIcemarkHex } from '../apps/web/src/solo/icemark-geometry'
import { append, decodeCommand, exportCampaign, importCampaign, replay } from '../apps/web/src/solo/library'

const origin = 'hex-35-33'
const hero = 'hazel'
const check = (faces: number[]): Command[] => [
  { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces }, { type: 'confirm' },
]
const event = (faces: number[]): Command[] => [
  { type: 'begin', id: 'event', target: 'wilderness', guided: true }, { type: 'rollPool', faces },
]
const travel = (from: string, to: string, wanderFace?: number, speed = 300): Command => ({
  type: 'begin', id: 'travel', navigator: hero, pace: 'normal', target: to, route: icemarkRoute(from, to), speed, wanderFace,
})

function throughTerrain(terrain: HuntTerrain, travelFaces = [1, 1]) {
  const starting: Command[] = [{ type: 'startIcemark', site: origin }, { type: 'link', hero }]
  const initial = replay(starting)
  let candidates = [origin]
  for (let radius = 1; radius <= 3; radius++) {
    candidates = [...new Set(candidates.flatMap(icemarkAdjacent))]
    const destination = candidates.find(id => huntingTerrain(initial, id) === terrain && !isNamedIcemarkPlace(icemarkLocationHex(id)!))
    if (destination) return [...starting, travel(origin, destination), { type: 'confirm' }, ...check(travelFaces)] as Command[]
  }
  throw new Error('Missing local ' + terrain + ' fixture')
}

function play(state: SoloState, ...commands: Command[]) {
  return commands.reduce((next, command) => {
    const updated = advance(next, command)
    if (!updated) throw new Error('Rejected command ' + JSON.stringify(command))
    return updated
  }, state)
}

describe('Icemark T16 #123 Caravan of Bones', () => {
  const opening = [...throughTerrain('hill'), { type: 'link', hero: 'rowan' }, ...event([3, 1])] satisfies Command[]
  const found = replay(opening)
  const investigate = { type: 'beginWildernessConflict', approach: 'enter', actors: [{ id: hero, difficulty: 10 }] } as const
  const checked = (state: SoloState, d20: number) => play(state, { ...investigate, actors: [...investigate.actors] },
    { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, d20, adjustment: 0 } },
    { type: 'recordWildernessCheck' })

  it('lets the company ignore the wreckage or search it with Detect', () => {
    expect(wildernessResult(found)?.number).toBe(123)
    expect(wildernessConflictSpec(found)?.check).toEqual({ attribute: 'detect' })
    expect(advance(found, { ...investigate, actors: [] })).toBeUndefined()
    const ignored = play({ ...found, minute: 18 * 60 }, { type: 'beginWildernessConflict', approach: 'ignore', actors: [] })
    expect(wildernessConflictOutcome(ignored)).toBe('pass')
    expect(wildernessConflictTransfer(ignored)).toBeUndefined()
    const failed = checked({ ...found, minute: 18 * 60 - 1 }, 1)
    expect(wildernessConflictOutcome(failed)).toBe('pass')
    expect(hasWildernessConflictBattle(failed)).toBe(false)
    expect(play(failed, { type: 'confirm' }).journal.at(-1)?.detail?.[1]).toContain('yielded no supplies')
    const passed = checked({ ...found, minute: 18 * 60 }, 19)
    expect(wildernessConflictDice(passed)).toMatchObject({ step: 'reward', count: 1, sides: 10 })
    const reward = play(passed, { type: 'roll', face: 7 })
    expect(wildernessConflictTransfer(reward)).toMatchObject({ kind: 'rations', amount: 7 })
    const received = play(reward, { type: 'settleWildernessConflict', hero })
    expect(advance(received, { type: 'settleWildernessConflict', hero })).toBeUndefined()
    expect(play(received, { type: 'confirm' }).journal.at(-1)?.detail?.[1]).toContain('7 rations')
  })

  it('raises one skeleton warrior per company member in darkness and recomputes Bone Guard after movement and death', () => {
    for (const minute of [0, 6 * 60 - 1, 18 * 60, 23 * 60 + 59])
      expect(hasWildernessConflictBattle(checked({ ...found, minute }, 1))).toBe(true)
    const awake = checked({ ...found, minute: 18 * 60 }, 1)
    expect(wildernessConflictDice(awake)).toBeUndefined()
    const roster = prompt(awake)!.encounter!.roster!
    expect(roster).toEqual([{ profile: skeletonWarriorProfile, name: ['Guerreiro Esqueleto', 'Skeleton Warrior'], count: 2, morale: null }])
    const base = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } },
      skeletonWarriorProfile, roster[0]!.name[0], roster[0]!.count)
    const [first, second] = base.enemies
    expect(first).toMatchObject({ hp: 15, armor: 1, morale: null, counters: [{ name: 'Fortificado', value: 1 }] })
    const separated = placeParticipant(placeParticipant(base, { type: 'creature', id: first!.id }, 4, 4), { type: 'creature', id: second!.id }, 7, 4)
    const deployed = play(awake, { type: 'tactical', board: separated })
    const move = (state: SoloState, x: number) => {
      const current = state.pending!.tactical!
      const board = { ...current, tokens: current.tokens.map(token => token.enemyId === second!.id ? { ...token, x } : token) }
      return play(state, { type: 'tactical', board })
    }
    const adjacent = move(deployed, 5)
    expect(adjacent.pending?.tactical?.enemies.map(enemy => enemy.armor)).toEqual([2, 2])
    expect(move(adjacent, 7).pending?.tactical?.enemies.map(enemy => enemy.armor)).toEqual([1, 1])
    const guarded = adjacent.pending!.tactical!
    const dead = play(adjacent, { type: 'tactical', board: {
      ...guarded, enemies: guarded.enemies.map(enemy => enemy.id === second!.id ? { ...enemy, hp: 0 } : enemy),
    } })
    expect(dead.pending?.tactical?.enemies.map(enemy => enemy.armor)).toEqual([1, 1])
  })
})

describe('Icemark Ulrok rites #112 and #114', () => {
  const opening = (faces: number[]) => [...throughTerrain('mountain'), { type: 'link', hero: 'rowan' }, ...event(faces)] satisfies Command[]
  const victory = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } } as const
  const defeat = { type: 'review', resolution: { ending: 'defeat', outcome: 'failure', note: '' } } as const
  const retreat = { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } } as const
  const duel = { type: 'chooseUlrokChampion', hero: 'rowan' } as const
  const championBoard = () => addProfileEnemies({ ...newEncounter(1), heroIds: [2], time: { round: 1, scene: 0, shift: 0 } },
    youngUlrokProfile, 'Jovem Ulrok', 1, 0, { morale: null })

  it('lets the company withdraw from the totems, and awards exactly two reputation for winning the Ulrok fight', () => {
    const scene = { ...replay(opening([6, 5])), icemarkReputation: true }
    expect(wildernessResult(scene)?.number).toBe(112)
    const passed = play(scene, { type: 'beginWildernessConflict', approach: 'ignore', actors: [] }, { type: 'confirm' })
    expect(passed.reputation).toBe(0)
    expect(passed.minute).toBe(scene.minute)
    const summoned = play(scene, { type: 'beginWildernessConflict', approach: 'desecrate', actors: [] })
    expect(wildernessConflictDice(summoned)).toMatchObject({ count: 2, sides: 10, step: 'roster' })
    const prepared = play(summoned, { type: 'rollPool', faces: [1, 1] })
    const roster = prompt(prepared)!.encounter!.roster!
    const board = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const fighting = play(prepared, { type: 'tactical', board })
    expect(advance(fighting, victory)).toBeUndefined()
    const won = play(fighting, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      victory, { type: 'confirm' })
    expect(won.reputation).toBe(2)
    expect(won.journal.at(-1)?.detail?.[0]).toContain('Reputação +2')
    expect(advance(won, { type: 'confirm' })).toBeUndefined()
  })

  it('uses the nominated hero’s original party slot, excludes allies and persists the winner’s right of passage', () => {
    const scene = { ...replay(opening([6, 6])), icemarkReputation: true, krakuulHp: 16 }
    expect(wildernessResult(scene)?.number).toBe(114)
    expect(advance(scene, { type: 'beginWildernessConflict', approach: 'duel', actors: [] })).toBeUndefined()
    expect(advance(scene, { ...duel, hero: 'outsider' })).toBeUndefined()
    const ready = play(scene, decodeCommand(JSON.parse(JSON.stringify(duel)))!)
    expect(ready.pending?.trialChampion).toBe('rowan')
    expect(encounterAllies(ready)).toEqual([])
    expect(prompt(ready)?.encounter?.roster).toEqual([{ profile: youngUlrokProfile, name: ['Jovem Ulrok', 'Young Ulrok'], count: 1, morale: null }])
    const board = championBoard()
    expect(board.enemies[0]).toMatchObject({ hp: 10, armor: 1, counters: [{ name: 'Fortificado', value: 1 }] })
    expect(advance(ready, { type: 'tactical', board: { ...board, heroIds: [1] } })).toBeUndefined()
    expect(advance(ready, { type: 'tactical', board: { ...board, heroIds: [1, 2] } })).toBeUndefined()
    const fighting = play(ready, { type: 'tactical', board })
    expect(advance(fighting, retreat)).toBeUndefined()
    expect(advance(fighting, victory)).toBeUndefined()
    expect(advance(fighting, { type: 'tactical', board: addProfileEnemies(board, 'bandit', 'Espectador', 1) })).toBeUndefined()
    const won = play(fighting, { type: 'tactical', board: { ...board, enemies: [{ ...board.enemies[0]!, hp: 0 }] } }, victory, { type: 'confirm' })
    expect(won.party).toEqual(scene.party)
    expect(won.reputation).toBe(2)
    expect(won.ulrokTrialPassage).toBe(true)
    expect(won.journal.at(-1)).toMatchObject({ actor: 'rowan', wilderness: { number: 114 }, ending: 'victory' })
    const frontier = { ...replay(opening([6, 3])), ulrokTrialPassage: won.ulrokTrialPassage }
    expect(wildernessResult(frontier)?.number).toBe(111)
    expect(wildernessConflictSpec(frontier)?.choices).toEqual(['ignore'])
    const passed = play(frontier, { type: 'beginWildernessConflict', approach: 'ignore', actors: [] }, { type: 'confirm' })
    expect(passed.journal.at(-1)?.detail?.[0]).toContain('liberaram a passagem')
  })

  it('preserves the original duel champion across backup aliases and grants no passage on defeat', () => {
    const board = championBoard()
    const commands = [...opening([6, 6]), duel, { type: 'tactical', board }, defeat, { type: 'confirm' }] satisfies Command[]
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const campaign = { id: 'ulrok-trial', name: 'Prova de Força', archived: false, commands }
    const backup = exportCampaign(campaign, { campaigns: [campaign], heroes: [{ id: hero, content: JSON.stringify(sample) },
      { id: 'rowan', content: serializeSheet({ ...parsed.backup.state, name: 'Rowan', tracking: { hp: 0 } }) }] })
    let index = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, backup, () => 'restored-' + ++index)!
    const state = replay(imported.campaigns[0]!.commands)
    expect(state.ulrokTrialPassage).toBeUndefined()
    expect(state.reputation).toBe(0)
    expect(state.journal.at(-1)).toMatchObject({ actor: state.party[1], ending: 'defeat' })
  })

  it('applies Savage Momentum when Reflex misses by at least five', () => {
    const board = placeParticipant(placeParticipant(championBoard(), { type: 'hero', id: 2 }, 1, 0),
      { type: 'creature', id: 1 }, 0, 0)
    const strike = enemyStrike(board.enemies[0]!)!
    expect(strike).toMatchObject({ sides: 6, special: 'ulrok-momentum' })
    for (const [natural, prone] of [[5, true], [6, false], [20, false]] as const) {
      const incoming = { id: 'ulrok-blow', hero: 2, enemy: 1, strike, circumstances: 0,
        roll: { d20: [natural], armor: 0, difficulty: 10, hp: 20, luck: 0, harm: [1] } }
      const result = finishDefense(board, { ...initialOpposition, turn: { round: 1, damage: 0, incoming } },
        { id: 'rowan', name: 'Rowan', hp: 20, maxHp: 20, luck: 0 } as Parameters<typeof finishDefense>[2], 'normal')
      expect(!!result.effect.conditions?.some(condition => condition.id === 'prone')).toBe(prone)
    }
  })
})

describe('Icemark T16 #109 · The Wolf-Menace', () => {
  const opening = () => [...throughTerrain('plains'), { type: 'link', hero: 'rowan' }, ...event([6, 2])] satisfies Command[]
  const tracking = (d20: number): Command => ({ type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 13, adjustment: 0, d20 } })
  const record: Command = { type: 'confirm' }

  it('lets the company walk away or fail, and allows Luck before recording the check', () => {
    const offer = replay(opening())
    expect(wildernessResult(offer)?.number).toBe(109)
    expect(advance(offer, record)).toBeUndefined()
    const declined = play(offer, { type: 'wildernessChoice' })
    expect(declined.wolfMenaces).toBeUndefined()
    const legacy = play(offer, { type: 'wildernessChoice', note: 'Os pastores mostraram as marcas.' })
    expect(legacy.journal.at(-1)).toMatchObject({ wilderness: { number: 109 }, note: 'Os pastores mostraram as marcas.' })
    const missed = play(offer, tracking(1))
    expect(advance(missed, { type: 'wildernessChoice' })).toBeUndefined()
    expect(play(missed, record).wolfMenaces).toBeUndefined()
    const rerolled = play(missed, { type: 'luckRoll', key: 'wolf-tracks-luck', face: 20 },
      { type: 'luckApply', key: 'wolf-tracks-luck' }, record)
    expect(rerolled.wolfMenaces).toHaveLength(1)
    expect(rerolled.journal.at(-1)?.check).toMatchObject({ d20: 20, actor: hero })
  })

  it('finds a nearest mountain and preserves another active mission and a pending hunt on repeat visits', () => {
    const offer = replay(opening())
    const primary = { id: 'existing', kind: 'border', issuer: origin, destination: offer.current!,
      objectiveDone: false, status: 'active', reward: { silver: 30, reputation: 5 } } as const
    const accepted = play({ ...offer, missions: [primary] }, tracking(19), record)
    expect(accepted.missions).toEqual([primary])
    const hunt = accepted.wolfMenaces![0]!
    expect(hunt.origin).toBe(offer.current)
    const extraNote = play(offer, { type: 'note', text: 'Os animais ficaram para trás.' })
    expect(play(extraNote, tracking(19), record).wolfMenaces?.[0]?.key).toBe(hunt.key)
    const start = icemarkLocationHex(hunt.origin)!
    const distance = icemarkDistance(start, icemarkLocationHex(hunt.mountain)!)
    let closer = [hunt.origin]
    for (let radius = 0; radius < distance; radius++) {
      expect(closer.some(hex => huntingTerrain(offer, hex) === 'mountain')).toBe(false)
      closer = [...new Set(closer.flatMap(icemarkAdjacent))]
    }
    expect(huntingTerrain(accepted, hunt.mountain)).toBe('mountain')
    const revisit = { ...offer, wolfMenaces: accepted.wolfMenaces, journal: accepted.journal }
    expect(advance(revisit, tracking(19))).toBeUndefined()
    expect(play(revisit, { type: 'wildernessChoice' }).wolfMenaces).toEqual(accepted.wolfMenaces)
  })

  it('resumes the same pack after withdrawal, resolves spoils, and pays only on return to the herders', () => {
    const accepted = play(replay(opening()), tracking(19), record)
    const hunt = accepted.wolfMenaces![0]!
    const engage = { type: 'wolfMenace', action: 'hunt', key: hunt.key } as const
    const claim = { type: 'wolfMenace', action: 'claim', key: hunt.key, hero, receipt: 'wolf-reward' } as const
    expect(advance(accepted, engage)).toBeUndefined()
    expect(advance(accepted, claim)).toBeUndefined()
    const approach = [travel(hunt.origin, hunt.mountain), record, ...check([2, 1])] as Command[]
    const reached = play(accepted, ...approach)
    const prepared = play(reached, engage, { type: 'rollPool', faces: [10, 10] })
    expect(wildernessConflictDice(prepared)).toMatchObject({ count: 1, sides: 10, step: 'roster' })
    const scene = play(prepared, { type: 'roll', face: 2 })
    const roster = prompt(scene)!.encounter!.roster!
    expect(roster.map(group => group.profile)).toEqual(['wolf-icemark', 'wolf-icemark-dire'])
    const board = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const wounded = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.profileId === 'wolf-icemark' ? 0 : 1 })) }
    const escaped = play(scene, { type: 'tactical', board }, { type: 'tactical', board: wounded },
      { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, record)
    expect(escaped.wolfMenaces?.[0]?.defeated).toBeUndefined()
    expect(advance(escaped, claim)).toBeUndefined()
    const reopened = play(escaped, engage)
    expect(reopened.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual([0, board.enemies[1]!.maxHp])
    expect(wildernessConflictDice(reopened)).toBeUndefined()
    const dead = { ...reopened.pending!.tactical!, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const victory = play(reopened, { type: 'tactical', board: dead }, { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    expect(advance(victory, record)).toBeUndefined()
    const spoils = play(victory, { type: 'rollPool', faces: [1, 5] })
    expect(wildernessCraftMaterials(wildernessConflictTransfer(spoils))?.map(item => item.name[0])).toEqual(['Sangue de lobo', 'Pele de lobo'])
    const defeated = play(spoils, { type: 'settleWildernessConflict' }, record)
    expect(defeated.wolfMenaces?.[0]).toMatchObject({ defeated: true })
    expect(advance(defeated, claim)).toBeUndefined()
    const home = play(defeated, travel(hunt.mountain, hunt.origin), record, ...check([2, 1]))
    const paid = play(home, decodeCommand(JSON.parse(JSON.stringify(claim)))!)
    expect(paid.wolfMenaces?.[0]).toMatchObject({ claimed: true })
    expect(paid.journal.at(-1)).toMatchObject({ actor: hero, effectKey: 'wolf-reward', wilderness: { number: 109 }, detail: [
      'Os pastores pagaram 15 pratas pela derrota da matilha.', 'The herders paid 15 silver for defeating the pack.',
    ] })
    expect(advance(paid, claim)).toBeUndefined()
  })
})

describe('Icemark T16 #106 and #107', () => {
  const opening = () => [...throughTerrain('hill'), ...event([5, 4])]
  const hire = { type: 'resolveShackledStrength', decision: 'recruit', hero, key: 'krakuul-ransom-test' } as const

  it('resolves all three choices once, preserves older records and ignores repeated offers', () => {
    const found = replay(opening())
    expect(wildernessResult(found)?.number).toBe(106)
    expect(advance(found, { type: 'confirm' })).toBeUndefined()
    expect(advance(found, { ...hire, hero: 'unlinked' })).toBeUndefined()
    expect(advance(found, { ...hire, key: undefined })).toBeUndefined()
    expect(advance(found, { type: 'resolveShackledStrength', decision: 'pass' })).toBeUndefined()
    for (const decision of ['free', 'recruit', 'decline'] as const) {
      const command: Command = decision === 'decline' ? { type: 'resolveShackledStrength', decision } as const : { ...hire, decision }
      const done = play(found, command)
      expect(done.shackledStrength).toBe(decision)
      expect(done.krakuulHp).toBe(decision === 'recruit' ? krakuulMaxHp : undefined)
      expect(done.minute).toBe(found.minute)
      expect(done.journal.at(-1)).toMatchObject({ wilderness: { number: 106 }, actor: command.hero, effectKey: command.key })
      const revisited = { ...found, shackledStrength: done.shackledStrength, krakuulHp: done.krakuulHp, journal: done.journal }
      expect(advance(revisited, hire)).toBeUndefined()
      const passed = play(revisited, { type: 'resolveShackledStrength', decision: 'pass' })
      expect(passed.krakuulHp).toBe(done.krakuulHp)
      expect(passed.journal.filter(entry => entry.effectKey === hire.key)).toHaveLength(decision === 'decline' ? 0 : 1)
    }
    const legacy = play(found, { type: 'wildernessChoice', note: 'O grupo falou com o viajante.' })
    expect(legacy.shackledStrength).toBe('recorded')
    expect(legacy.journal.at(-1)?.note).toBe('O grupo falou com o viajante.')
  })

  it('keeps the paid ransom and companion across an exported backup with remapped character IDs', () => {
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = { ...parsed.backup.state, tracking: { currency: 21 * coin.silver } }
    const paid = applySettlementEffect(choices, { silver: -krakuulRansom }, hire.key)!
    expect(currentResources(deriveCharacter(paid), paid.tracking).currency).toBe(coin.silver)
    expect(applySettlementEffect(paid, { silver: -krakuulRansom }, hire.key)).toBe(paid)
    expect(applySettlementEffect({ ...choices, tracking: { currency: 19 * coin.silver } }, { silver: -krakuulRansom }, hire.key)).toBeUndefined()
    const campaign = { id: 'krakuul-test', name: 'O resgate de Krakuul', archived: false, commands: [...opening(), hire] }
    const backup = exportCampaign(campaign, { campaigns: [campaign], heroes: [{ id: hero, content: serializeSheet(paid) }] })
    let index = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, backup, () => 'restored-' + ++index)!
    const state = replay(imported.campaigns[0]!.commands)
    expect(state.krakuulHp).toBe(krakuulMaxHp)
    expect(state.journal.at(-1)).toMatchObject({ effectKey: hire.key, actor: imported.heroes[0]!.id })
    const restored = readCharacterBackup(imported.heroes[0]!.content)
    expect(restored).toMatchObject({ backup: { state: { tracking: { currency: coin.silver } } } })
  })

  it('adds Krakuul to native tactical opposition, preserves his wounds and enforces city access', () => {
    const recruited = play(replay(opening()), hire)
    const wild = replay([...throughTerrain('plains'), ...event([6, 1]), { type: 'beginWildernessConflict', approach: 'continue', actors: [] }])
    const encounter = { ...wild, krakuulHp: recruited.krakuulHp }
    expect(encounterAllies(encounter)).toEqual([expect.objectContaining({ namedId: krakuulId, hp: 16, armor: 0 })])
    const enemy = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      vengefulProfile, 'O Vingativo', 1)
    const board = addSupportingCreature(enemy, { ...encounterAllies(encounter)[0]!, name: 'Krakuul' })
    const positions = placeParticipant(placeParticipant(placeParticipant(board, { type: 'hero', id: 1 }, 5, 6),
      { type: 'creature', id: 1 }, 4, 4), { type: 'creature', id: 2 }, 3, 4)
    const fight = play(encounter, { type: 'tactical', board: positions },
      { type: 'tactical', board: positions, opposition: { ...initialOpposition, turn: { round: 1, damage: 0 } } })
    expect(fight.pending?.opposition?.log.some(entry => entry.text[1].includes('Krakuul'))).toBe(true)
    const won = fight.pending!.tactical!
    const finished = play(fight, { type: 'tactical', board: { ...won, enemies: won.enemies.map(enemy => ({ ...enemy, hp: enemy.kind === 'npc' ? 9 : 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } },
      { type: 'settleWildernessConflict' }, { type: 'confirm' })
    expect(finished.krakuulHp).toBe(9)
    const city = { ...encounter, current: origin, travel: undefined }
    expect(locationFor(city, city.current)?.settlementType).toBe('city')
    expect(krakuulWaitsOutside(city)).toBe(true)
    expect(encounterAllies(city)).toEqual([])
    expect(krakuulWaitsOutside({ ...city, inside: true })).toBe(false)
    expect(encounterAllies({ ...city, inside: true })).toHaveLength(1)
    const fortress = { ...city, locations: [{ ...locationFor(city, city.current)!, settlementType: 'fortress' as const }] }
    expect(krakuulWaitsOutside(fortress)).toBe(true)
    expect(encounterAllies(fortress)).toEqual([])
    expect(encounterAllies({ ...encounter, krakuulHp: 0 })).toEqual([])
  })

  it('passes under the hanging cages and records the sight without requiring a note', () => {
    const found = replay([...throughTerrain('forest'), ...event([6, 1])])
    expect(prompt(found)).toMatchObject({ title: ['As gaiolas suspensas', 'The Hanging Cages'] })
    const passed = play(found, { type: 'confirm' })
    expect(passed.pending).toBeUndefined()
    expect(passed.minute).toBe(found.minute)
    expect(passed.journal.at(-1)).toMatchObject({ wilderness: { number: 107 } })
  })
})

describe('Icemark T16 #105 · The Vengeful', () => {
  const opening = [...throughTerrain('plains'), { type: 'link', hero: 'rowan' }, ...event([6, 1]),
    { type: 'beginWildernessConflict', approach: 'continue', actors: [] }] satisfies Command[]

  function battle() {
    const scene = replay(opening)
    expect(wildernessResult(scene)?.number).toBe(105)
    const roster = prompt(scene)!.encounter!.roster!
    expect(roster.map(group => [group.profile, group.count])).toEqual([[vengefulProfile, 1], [skeletonServantProfile, 1]])
    const base = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const [ruler, guard] = base.enemies
    expect(ruler).toMatchObject({ hp: 18, armor: 1, morale: null, counters: [{ name: 'Fortificado', value: 2 }] })
    expect(guard).toMatchObject({ hp: 8, armor: 0, morale: null })
    const deployed = placeParticipant(placeParticipant(base, { type: 'creature', id: ruler!.id }, 4, 4),
      { type: 'creature', id: guard!.id }, 5, 5)
    return { deployed, ruler: ruler!, guard: guard! }
  }

  it('replays the guard queue, spawns a new servant adjacent on the following round and awards the helm once', () => {
    const { deployed, ruler, guard } = battle()
    const injured = { ...deployed, enemies: [ruler, { ...guard, hp: 0 }] }
    const started = append({ id: 'vengeful', name: 'O Vingativo', archived: false, commands: opening }, { type: 'tactical', board: deployed })!
    const recorded = append(started, { type: 'tactical', board: injured })!
    const fight = replay(recorded.commands.map(command => decodeCommand(JSON.parse(JSON.stringify(command)))!))
    expect(fight.pending?.tactical?.enemies).toHaveLength(2)
    expect(fight.pending?.wildernessConflict?.guardReturns).toEqual([{ enemy: guard.id, round: 2 }])
    const nextRound = { ...injured, time: { ...injured.time, round: 2 } }
    const returned = replay(append(recorded, { type: 'tactical', board: nextRound })!.commands)
    const board = returned.pending!.tactical!
    const replacement = board.enemies.find(enemy => enemy.profileId === skeletonServantProfile)!
    expect(replacement).toMatchObject({ hp: 8, conditions: [] })
    expect(replacement.id).not.toBe(guard.id)
    expect(linkedToken(board, { type: 'creature', id: replacement.id })?.id)
      .not.toBe(linkedToken(deployed, { type: 'creature', id: guard.id })?.id)
    expect(gmFootprintDistance(linkedToken(board, { type: 'creature', id: ruler.id })!,
      linkedToken(board, { type: 'creature', id: replacement.id })!, false)).toBe(1)
    expect(returned.pending?.opposition?.log.at(-1)?.text[1]).toBe('A Skeleton Servant rose beside the Vengeful.')
    expect(returned.pending?.wildernessConflict?.guardReturns).toBeUndefined()
    const victory = play(returned, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    expect(wildernessConflictTransfer(victory)).toEqual({ kind: 'equipment', item: 'vengeful-helmet', amount: 1 })
    expect(advance(victory, { type: 'confirm' })).toBeUndefined()
    const done = play(victory, { type: 'settleWildernessConflict', hero }, { type: 'confirm' })
    expect(done.vengefulDefeated).toBe(true)
    expect(done.journal.at(-1)).toMatchObject({ wilderness: { number: 105 }, actor: hero, ending: 'victory' })
    const later = { ...replay(opening.slice(0, -1)), vengefulDefeated: done.vengefulDefeated }
    expect(advance(later, opening.at(-1)!)).toBeUndefined()
    const passed = play(later, { type: 'beginWildernessConflict', approach: 'ignore', actors: [] }, { type: 'confirm' })
    expect(passed.pending).toBeUndefined()
    expect(wildernessConflictTransfer(passed)).toBeUndefined()
  })

  it('drops the guard return when every neighboring cell is blocked', () => {
    const { deployed, ruler, guard } = battle()
    const fight = play(replay(opening), { type: 'tactical', board: deployed })
    const wall = Object.fromEntries([3, 4, 5].flatMap(y => [3, 4, 5].map(x => [x + ',' + y, 'wall' as const])))
    const trapped = { ...fight, pending: { ...fight.pending!, movement: { round: 1, terrain: wall, spent: {} } } }
    const fallen = { ...deployed, enemies: [ruler, { ...guard, hp: 0 }] }
    const second = play(trapped, { type: 'tactical', board: fallen },
      { type: 'tactical', board: { ...fallen, time: { ...fallen.time, round: 2 } } })
    expect(second.pending?.tactical?.enemies).toEqual(fallen.enemies)
    expect(second.pending?.wildernessConflict?.guardReturns).toBeUndefined()
    const clear = { ...second, pending: { ...second.pending!, movement: undefined } }
    const third = play(clear, { type: 'tactical', board: { ...fallen, time: { ...fallen.time, round: 3 } } })
    expect(third.pending?.tactical?.enemies).toEqual(fallen.enemies)
  })

  it('preserves older diary-only resolutions and treats a slain ruler as final even on withdrawal', () => {
    const legacy = play(replay(opening.slice(0, -1)), { type: 'wildernessChoice', note: 'O encontro foi resolvido à mesa.' })
    expect(legacy.journal.at(-1)).toMatchObject({ wilderness: { number: 105 } })
    expect(legacy.pending).toBeUndefined()
    const { deployed, ruler, guard } = battle()
    const fight = play(replay(opening), { type: 'tactical', board: deployed },
      { type: 'tactical', board: { ...deployed, enemies: [{ ...ruler, hp: 0 }, guard] } })
    const escaped = play(fight, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } },
      { type: 'confirm' })
    expect(escaped.vengefulDefeated).toBe(true)
    expect(escaped.journal.at(-1)?.ending).toBe('escape')
    expect(wildernessConflictTransfer(escaped)).toBeUndefined()
  })

  it('equips the recovered helmet together with body armor and preserves it when importing the sheet', () => {
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = parsed.backup.state
    const base = deriveCharacter(choices)
    const reward = planInventoryChange(choices, base, { id: 'vengeful-helmet', quantity: 1, carried: 1 })
    expect(reward.error).toBeUndefined()
    const acquired = { ...choices, ...reward.patch }
    const worn = { ...acquired, helmet: 'vengeful-helmet' }
    expect(deriveCharacter(acquired).gear.armorRating).toBe(base.gear.armorRating)
    expect(deriveCharacter(worn).gear).toMatchObject({
      armorRating: base.gear.armorRating + 1, wornHelmet: { key: 'vengeful-helmet' }, wornArmor: { key: base.gear.wornArmor?.key },
    })
    expect(readCharacterBackup(serializeSheet(worn))).toMatchObject({ backup: { state: { helmet: 'vengeful-helmet' } } })
    const stored = planInventoryChange(worn, deriveCharacter(worn), { id: 'vengeful-helmet', quantity: 1, carried: 0 })
    expect(stored.patch).toHaveProperty('helmet', undefined)
  })
})

describe('Icemark T16 #61 · The Broken Banner', () => {
  const opening = () => replay([...throughTerrain('hill'), { type: 'link', hero: 'rowan' }, ...event([3, 5])])
  const excavate: Command = { type: 'beginSupply', members: [hero, 'rowan'], actors: [] }
  const roll = (face: number): Command => ({ type: 'roll', face })
  const review = { key: 'banner-axe', hero: 'rowan' }

  it('can leave the banner before digging and spends no time or supplies', () => {
    const start = opening()
    expect(wildernessResult(start)?.number).toBe(61)
    const continued = play(start, { type: 'wildernessChoice' })
    expect(continued.pending).toBeUndefined()
    expect(continued.minute).toBe(start.minute)
    expect(continued.journal.at(-1)).toMatchObject({ wilderness: { number: 61 }, faces: [3, 5] })
  })

  it('rolls once, awards a one-handed weapon with Defense and +2 damage, and persists the carrier', () => {
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = { ...parsed.backup.state, name: 'Rowan' }
    for (const face of [1, 2]) {
      const dug = play(opening(), excavate, roll(face))
      expect(advance(dug, roll(3))).toBeUndefined()
      const outcome = wildernessSupplyReview(dug)!
      expect(outcome).toMatchObject({ effects: { hazel: { fatigue: 0 }, rowan: { fatigue: 0 } },
        loot: { equipment: { items: [{ id: 'broken-banner-axe', quantity: 1 }] } } })
      const acquired = applyWildernessSupply(choices, 'rowan', outcome, review, false)!
      expect(applyWildernessSupply(acquired, 'rowan', outcome, review, false)).toBe(acquired)
      const equipped = deriveCharacter({ ...acquired, weapons: [{ item: 'broken-banner-axe', copy: 1, grip: '1h' }] })
      expect(weaponOptions(equipped).find(weapon => weapon.id === 'broken-banner-axe-1')).toMatchObject({
        damage: 'd8 + 2', roll: { bonus: 2 },
      })
      expect(equipped.gear.attacks.find(attack => attack.id === 'broken-banner-axe-1')).toMatchObject({
        grip: 'Uma mão', properties: [expect.objectContaining({ id: 'defense' })],
      })
      const complete = play(dug, { type: 'supplyReview', review }, { type: 'supplyApply', key: review.key })
      expect(complete.journal.at(-1)).toMatchObject({ faces: [3, 5], wildernessSearch: face, actor: 'rowan', effectKey: review.key })
      expect(advance(complete, { type: 'supplyApply', key: review.key })).toBeUndefined()
    }
  })

  it('gives two Fatigue to each active sheet when the dig yields only bones', () => {
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    for (const face of [3, 4, 5, 6]) {
      const dug = play(opening(), excavate, roll(face))
      const outcome = wildernessSupplyReview(dug)!
      expect(outcome.loot.equipment).toBeUndefined()
      const outcomeReview = { key: 'banner-fatigue' }
      for (const member of [hero, 'rowan']) {
        const choices = { ...parsed.backup.state, tracking: { ...parsed.backup.state.tracking, fatigue: 1 } }
        const updated = applyWildernessSupply(choices, member, outcome, outcomeReview, false)!
        expect(updated.tracking?.fatigue).toBe(3)
        expect(applyWildernessSupply(updated, member, outcome, outcomeReview, false)).toBe(updated)
      }
      const recorded = play(dug, { type: 'supplyReview', review: outcomeReview }, { type: 'supplyApply', key: outcomeReview.key })
      expect(recorded.journal.at(-1)?.detail?.[0]).toContain('2 Fadiga')
    }
  })
})

describe('Icemark T16 #62 · The Merchant’s Folly', () => {
  const commands: Command[] = [...throughTerrain('mountain'), { type: 'link', hero: 'rowan' }, ...event([3, 5])]
  const start = () => replay(commands)
  const open: Command = { type: 'openMerchantChest', actor: hero }
  const roll = (face: number): Command => ({ type: 'roll', face })
  const decline: Command = { type: 'claimMerchantChest' }
  const claim: Command = { type: 'claimMerchantChest', hero: 'rowan', key: 'chest-contents' }
  const opener = { hero, hp: 6, maxHp: 6, luck: 3, armor: 1, reflex: 10, autoFail: true as const }
  const bite: Command = { type: 'beginHazard', hazard: { name: 'Snake', count: 1, sides: 6, actors: [opener], faces: [3] } }
  const review: Command = { type: 'hazardReview', key: 'snake-bite', survive: [] }
  const confirm: Command = { type: 'confirm' }

  it('lets the company leave or open the chest once, then rolls silver separately', () => {
    expect(wildernessResult(start())?.number).toBe(62)
    const ignored = play(start(), { type: 'wildernessChoice' })
    expect(ignored.pending).toBeUndefined()
    expect(ignored.journal.at(-1)).toMatchObject({ wilderness: { number: 62 }, faces: [3, 5] })
    expect(advance(start(), { ...open, actor: 'outsider' })).toBeUndefined()
    const opening = play(start(), open)
    expect(advance(opening, open)).toBeUndefined()
    expect(advance(opening, { type: 'unlink', hero })).toBeUndefined()
    expect(advance(opening, { type: 'cancel' })).toBeUndefined()
    expect(advance(opening, claim)).toBeUndefined()
    expect(advance(opening, roll(7))).toBeUndefined()
    for (const face of [1, 2, 3]) {
      const revealed = play(opening, roll(face))
      expect(merchantChestDie(revealed.pending?.merchantChest)).toBe(6)
      const reward = play(revealed, roll(5))
      expect(merchantChestReward(reward.pending?.merchantChest)).toEqual({ silver: 5 })
      expect(advance(reward, roll(3))).toBeUndefined()
      const done = play(reward, claim)
      expect(done.pending).toBeUndefined()
      expect(done.travelCheck).toBeUndefined()
      expect(done.journal.at(-1)).toMatchObject({ actor: 'rowan', effectKey: 'chest-contents', faces: [3, 5],
        merchantChest: { opening: face, silver: 5 } })
      expect(advance(done, claim)).toBeUndefined()
      expect(play(reward, decline).journal.at(-1)?.effectKey).toBeUndefined()
    }
  })

  it('applies the snake bite only to the opener and keeps the separate silver draw after recovery', () => {
    for (const face of [4, 5]) {
      const snake = play(start(), open, roll(face))
      expect(wildernessHazardSpec(snake)).toMatchObject({ victim: hero, directHit: true, venom: true })
      expect(advance(snake, roll(3))).toBeUndefined()
      expect(advance(snake, decline)).toBeUndefined()
      expect(advance(snake, { ...bite, hazard: { ...bite.hazard, faces: undefined } })).toBeUndefined()
      expect(advance(snake, { ...bite, hazard: { ...bite.hazard, actors: [{ ...opener, hero: 'rowan' }] } })).toBeUndefined()
      const reviewed = play(snake, bite, review)
      expect(nextHazardActor(reviewed.pending!.hazard!)).toBeUndefined()
      expect(hazardEffects(reviewed.pending!.hazard!)).toMatchObject([{ hero, nextHp: 4, sickened: true }])
      const resumed = play(reviewed, confirm)
      expect(resumed.pending?.hazard).toBeUndefined()
      expect(resumed.pending?.merchantChest).toMatchObject({ opener: hero, face, biteResolved: true })
      expect(resumed.journal.at(-1)?.hazard).toMatchObject({ directHit: true, faces: [3], members: [{ hero, harm: 2, sickened: true }] })
      expect(advance(resumed, bite)).toBeUndefined()
      const completed = play(resumed, roll(6), claim)
      expect(completed.journal.at(-1)?.merchantChest).toMatchObject({ opening: face, silver: 6 })
    }
    const immune = play(start(), open, roll(4), { ...bite, hazard: { ...bite.hazard, actors: [{ ...opener, immuneToSickness: true }] } }, review)
    expect(hazardEffects(immune.pending!.hazard!)).toMatchObject([{ hero, nextHp: 4 }])
    expect(hazardEffects(immune.pending!.hazard!)[0]?.sickened).toBeUndefined()
  })

  it('persists the T26 roll in a campaign backup and transfers it as a free native inventory item', () => {
    const chest = play(start(), open, roll(6))
    expect(merchantChestDie(chest.pending?.merchantChest)).toBe(10)
    expect(advance(chest, roll(11))).toBeUndefined()
    const potion = play(chest, roll(2))
    const payment = merchantChestReward(potion.pending?.merchantChest)!
    expect(payment).toMatchObject({ silver: 0, lot: { key: 'T26-2' } })
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = parsed.backup.state
    const collected = applyMerchantPayment(choices, payment, false)!
    expect(deriveCharacter(collected).gear.customItems).toContainEqual(expect.objectContaining({ note: expect.stringContaining('Icemark T26-2') }))
    const campaign = { id: 'merchant-chest', name: 'Merchant chest', archived: false, commands: [...commands, open, roll(6), roll(2), claim] }
    const backup = exportCampaign(campaign, { campaigns: [campaign], heroes: [{ id: hero, content: JSON.stringify(sample) },
      { id: 'rowan', content: serializeSheet({ ...collected, name: 'Rowan' }, false) }] })
    let nextId = 0
    const restored = importCampaign({ campaigns: [], heroes: [] }, backup, () => 'chest-import-' + ++nextId)!
    const replayed = replay(restored.campaigns[0]!.commands)
    expect(replayed.journal.at(-1)).toMatchObject({ actor: replayed.party[1], merchantChest: { opening: 6, potion: 2 }, effectKey: 'chest-contents' })
    expect(replayed.party).not.toContain('rowan')
    expect(decodeCommand(open)).toEqual(open)
    expect(decodeCommand(claim)).toEqual(claim)
    expect(decodeCommand({ type: 'claimMerchantChest', hero })).toBeUndefined()
    expect(play(potion, claim).journal.at(-1)).toMatchObject({ merchantChest: { opening: 6, potion: 2 }, effectKey: 'chest-contents' })
  })
})

describe('Icemark T16 #44 · Wolf Trap', () => {
  const commands: Command[] = [...throughTerrain('forest'), { type: 'link', hero: 'rowan' }, ...event([2, 5])]
  const start = () => replay(commands)
  const open: Command = { type: 'beginWolfTrap', actor: hero, difficulty: 10 }
  const ration: Command = { type: 'offerWolfRation', actor: 'rowan', difficulty: 11, payer: hero, key: 'ration-trap' }
  const roll = (actor: string, difficulty: number, d20: number): Command =>
    ({ type: 'checkRoll', roll: { kind: 'wildernessSkill', actor, difficulty, d20, adjustment: 0 } })
  const record: Command = { type: 'recordWolfCheck' }
  const leave: Command = { type: 'wildernessChoice' }
  const freed = () => play(start(), open, roll(hero, 10, 15), record)

  it('lets the company ignore or release the wolf and limits d3 damage to the character who failed Might', () => {
    expect(wildernessResult(start())?.number).toBe(44)
    expect(play(start(), leave).animalCompanions).toBeUndefined()
    expect(play(freed(), leave).animalCompanions).toBeUndefined()
    const opening = play(start(), open)
    expect(advance(opening, roll('rowan', 10, 1))).toBeUndefined()
    const missed = play(opening, roll(hero, 10, 1), record)
    expect(advance(missed, leave)).toBeUndefined()
    expect(advance(missed, ration)).toBeUndefined()
    expect(wildernessHazardSpec(missed)).toMatchObject({ sides: 3, directHit: true, victim: hero })
    const actor = { hero, hp: 6, maxHp: 6, luck: 1, armor: 1, reflex: 10, autoFail: true as const }
    expect(advance(missed, { type: 'beginHazard', hazard: { name: 'Bite', count: 1, sides: 3, actors: [{ ...actor, hero: 'rowan' }], faces: [3] } })).toBeUndefined()
    const hurt = play(missed, { type: 'beginHazard', hazard: { name: 'Bite', count: 1, sides: 3, actors: [actor], faces: [3] } },
      { type: 'hazardReview', key: 'bite-1', survive: [] })
    expect(nextHazardActor(hurt.pending!.hazard!)).toBeUndefined()
    expect(hazardEffects(hurt.pending!.hazard!)).toMatchObject([{ hero, nextHp: 4 }])
    expect(play(hurt, { type: 'confirm' }).journal.at(-1)).toMatchObject({ wilderness: { number: 44 },
      wildernessChecks: [{ actor: hero, d20: 1 }], hazard: { sides: 3, members: [{ hero, harm: 2 }] } })
  })

  it('records both checks and keeps companions and injuries in campaign replay', () => {
    const offered = play(freed(), ration)
    expect(advance(offered, ration)).toBeUndefined()
    expect(advance(offered, leave)).toBeUndefined()
    expect(advance(offered, { type: 'cancel' })).toBeUndefined()
    const loss = play(offered, roll('rowan', 11, 1), record)
    expect(loss.animalCompanions).toBeUndefined()
    expect(loss.journal.at(-1)).toMatchObject({ effectKey: 'ration-trap', wildernessChecks: [{ actor: hero }, { actor: 'rowan' }] })

    const history = [...commands, open, roll(hero, 10, 15), record, ration, roll('rowan', 11, 18), record]
    const recruited = replay(history.map(command => decodeCommand(command)!))
    expect(recruited.animalCompanions).toEqual([{ namedId: 'wolf-ration-trap', hp: 9 }])
    const hunt: Command[] = [{ type: 'begin', id: 'hunt', habitat: 'forest' },
      { type: 'checkRoll', roll: { kind: 'hunting', actor: hero, d20: 20, adjustment: 0, difficulty: 10 } },
      { type: 'huntSelect', game: 'boar' }]
    const hunting = play(recruited, ...hunt)
    const wolf = encounterAllies(hunting)[0]!
    expect(wolf).toMatchObject({ profileId: 'wolf', armor: 1 })
    const foes = addProfileEnemies({ ...newEncounter(1), time: { round: 1, scene: 0, shift: 0 }, heroIds: [1, 2] }, 'boar', 'Boar', 1)
    expect(advance(hunting, { type: 'tactical', board: foes })).toBeUndefined()
    const cast = addSupportingCreature(foes, { ...wolf, name: wolf.name[1] })
    const board = placeParticipant(placeParticipant(cast, { type: 'creature', id: 2 }, 0, 3), { type: 'creature', id: 1 }, 6, 3)
    const alliedTurn = resolveWallDefenders(board, initialOpposition, [wolf.namedId])
    expect(linkedToken(alliedTurn.board, { type: 'creature', id: 2 })?.x).toBeGreaterThanOrEqual(4)
    expect(alliedTurn.board.enemies[0]!.hp).toBeLessThan(foes.enemies[0]!.hp)
    expect(alliedTurn.board.enemies[0]!.conditions).toContain('prone')
    const foe = alliedTurn.board.enemies[0]!
    const retaliate = wallRetaliation(alliedTurn.board, foe, [wolf.namedId], false)!
    expect(resolveWallRetaliation(alliedTurn.board, alliedTurn.opposition, foe, retaliate).board.enemies[1]!.hp).toBeLessThan(wolf.hp!)
    const finish: Command[] = [{ type: 'tactical', board }, { type: 'tactical', board: { ...board,
      enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.kind === 'npc' ? 3 : 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }]
    const reviewed = play(hunting, ...finish)
    expect(encounterAllies(reviewed)).toHaveLength(1)
    const ending: Command[] = [{ type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, { type: 'confirm' }]
    const confirmed = play(hunting, ...finish.slice(0, 2), ...ending)
    expect(confirmed.animalCompanions).toEqual([{ namedId: 'wolf-ration-trap', hp: 3 }])
    const campaign = { id: 'wolf-trap', name: 'Wolf trap', archived: false, commands: [...history, ...hunt, ...finish.slice(0, 2), ...ending] }
    const library = { campaigns: [campaign], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify(sample) })) }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'wolf-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(restored.animalCompanions).toEqual(confirmed.animalCompanions)
    expect(restored.journal.find(entry => entry.effectKey === 'ration-trap')?.wildernessChecks?.map(check => check.actor))
      .toEqual(restored.party)
  })
})

describe('Icemark T16 #68 · The Starved Hound', () => {
  const commands: Command[] = [...throughTerrain('plains'), { type: 'link', hero: 'rowan' }, ...event([3, 6])]
  const start = () => replay(commands)
  const difficulty = houndTamingDifficulty(12)
  const ration: Command = { type: 'offerHoundRation', actor: hero, payer: 'rowan', difficulty, key: 'ration-hound' }
  const check = (d20: number): Command =>
    ({ type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, d20, difficulty, adjustment: 0 } })
  const record: Command = { type: 'recordHoundCheck' }
  const adopt: Command = { type: 'adoptHound', generated: true }
  const draw: Command = { type: 'rollPool', faces: [2, 2] }

  it('lets the company walk on or spend a ration before the Survival Check', () => {
    expect(wildernessResult(start())?.number).toBe(68)
    expect(difficulty).toBe(10)
    expect(play(start(), { type: 'wildernessChoice' }).animalCompanions).toBeUndefined()
    expect(advance(start(), { ...ration, payer: 'outsider' })).toBeUndefined()
    expect(advance(start(), { ...ration, type: 'offerWolfRation' })).toBeUndefined()
    const fed = play(start(), ration)
    expect(advance(fed, ration)).toBeUndefined()
    expect(advance(fed, { type: 'wildernessChoice' })).toBeUndefined()
    const failed = play(fed, check(1), record)
    expect(failed.pending).toBeUndefined()
    expect(failed.animalCompanions).toBeUndefined()
    expect(failed.journal.at(-1)).toMatchObject({ effectKey: 'ration-hound', wildernessChecks: [{ actor: hero, d20: 1 }] })
  })

  it('uses the T25 draw once, replays adoption, and adds a dog that can attack in combat', () => {
    const accepted = play(start(), ration, check(16), record)
    expect(advance(accepted, adopt)).toBeUndefined()
    expect(advance(accepted, { type: 'rollPool', faces: [2, 11] })).toBeUndefined()
    expect(tamedBeastName([2, 2])).toEqual(['Garra de Gelo', 'Frostclaw'])
    const named = play(accepted, draw)
    expect(advance(named, draw)).toBeUndefined()
    const unnamed = play(accepted, { type: 'adoptHound' })
    expect(encounterAllies(unnamed)[0]?.name).toEqual(['Cão resgatado', 'Rescued hound'])
    const done = play(named, adopt)
    expect(done.pending).toBeUndefined()
    expect(done.journal.at(-1)).toMatchObject({ effectKey: 'ration-hound', faces: [3, 6], animalNameRoll: [2, 2] })
    const hound = encounterAllies(done)[0]!
    expect(hound).toMatchObject({ profileId: 'dog', variant: 1, hp: 8, maxHp: 8, name: ['Garra de Gelo', 'Frostclaw'] })
    const foes = addProfileEnemies({ ...newEncounter(1), time: { round: 1, scene: 0, shift: 0 }, heroIds: [1, 2] }, 'boar', 'Boar', 1)
    const cast = addSupportingCreature(foes, { ...hound, name: hound.name[1] })
    const board = placeParticipant(placeParticipant(cast, { type: 'creature', id: 2 }, 0, 3), { type: 'creature', id: 1 }, 4, 3)
    const turn = resolveWallDefenders(board, initialOpposition, [hound.namedId])
    expect(linkedToken(turn.board, { type: 'creature', id: 2 })?.x).toBeGreaterThan(0)
    expect(turn.board.enemies[0]!.hp).toBeLessThan(foes.enemies[0]!.hp)
    const hunt: Command[] = [{ type: 'begin', id: 'hunt', habitat: 'plains' },
      { type: 'checkRoll', roll: { kind: 'hunting', actor: hero, d20: 20, adjustment: 0, difficulty: 10 } },
      { type: 'huntSelect', game: 'boar' }]
    const hunting = play(done, ...hunt)
    expect(advance(hunting, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy =>
      enemy.namedId === hound.namedId ? { ...enemy, variant: 0 } : enemy) } })).toBeUndefined()
    const encounter: Command[] = [{ type: 'tactical', board }, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy =>
      ({ ...enemy, hp: enemy.kind === 'npc' ? 5 : 0 })) } },
      { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, { type: 'confirm' }]
    const finished = play(hunting, ...encounter)
    expect(finished.animalCompanions?.[0]?.hp).toBe(5)
    const campaign = { id: 'starved-hound', name: 'Starved hound', archived: false,
      commands: [...commands, ration, check(16), record, draw, adopt, ...hunt, ...encounter] }
    const library = { campaigns: [campaign], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify(sample) })) }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'hound-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(restored.animalCompanions).toEqual(finished.animalCompanions)
    expect(restored.journal.find(entry => entry.effectKey === 'ration-hound')?.wildernessChecks?.[0]?.actor).toBe(restored.party[0])
  })
})

describe('Icemark T16 #70 · The Hungry Mire', () => {
  const commands: Command[] = [...throughTerrain('forest'), { type: 'link', hero: 'rowan' }, ...event([3, 5])]
  const start = () => replay(commands)
  const drawn: Command = { type: 'mireVictim', members: [hero, 'rowan'], face: 1 }
  const attempt = (d20: number): Command => ({ type: 'mireAttempt', helpers: ['rowan'],
    roll: { kind: 'wildernessSkill', actor: hero, difficulty: mireEscapeDifficulty(16, 1), d20, adjustment: 0 } })
  const record: Command = { type: 'recordMireCheck' }
  const thorns = (hp: number): Command => ({ type: 'beginHazard', hazard: { name: 'Thorns', count: 1, sides: 3, faces: [3],
    actors: [{ hero, hp, maxHp: 8, luck: 3, armor: 1, reflex: 10, autoFail: true }] } })
  const confirm: Command = { type: 'confirm' }

  it('draws one member from the active roster and allows helpers with Might 6 or higher', () => {
    expect(wildernessResult(start())?.number).toBe(70)
    expect(hungryMireSides(Array(6))).toBe(6)
    expect(hungryMireSides(Array(7))).toBe(12)
    expect(canHelpMireEscape(15)).toBe(false)
    expect(canHelpMireEscape(14)).toBe(true)
    expect(mireEscapeDifficulty(16, 2)).toBe(14)
    expect(advance(start(), { ...drawn, face: 3 })).toBeUndefined()
    expect(advance(start(), { ...drawn, members: ['rowan', hero] })).toBeUndefined()
    const trapped = play(start(), drawn)
    expect(trapped.pending?.hungryMire).toMatchObject({ victim: hero, face: 1, sides: 6 })
    expect(advance(trapped, drawn)).toBeUndefined()
    expect(advance(trapped, { type: 'unlink', hero })).toBeUndefined()
    expect(advance(trapped, { ...attempt(20), helpers: [hero] } as Command)).toBeUndefined()
    expect(advance(trapped, thorns(6))).toBeUndefined()
    expect(advance(trapped, { type: 'wildernessChoice' })).toBeUndefined()
    const seven = [hero, 'rowan', 'member-3', 'member-4', 'member-5', 'member-6', 'member-7']
    const large = play({ ...start(), party: seven }, { type: 'mireVictim', members: seven, face: 7 })
    expect(large.pending?.hungryMire).toMatchObject({ victim: 'member-7', face: 7, sides: 12 })
  })

  it('lets the victim use Luck before damage and keeps the selected help in the journal', () => {
    const trapped = play(start(), drawn, attempt(1))
    expect(luckRollTarget(trapped)).toMatchObject({ hero, sides: 20, before: 1 })
    const saved = play(trapped, { type: 'luckRoll', key: 'mire-luck', face: 20 })
    expect(advance(saved, record)).toBeUndefined()
    const escaped = play(saved, { type: 'luckApply', key: 'mire-luck' }, record)
    expect(escaped.pending).toBeUndefined()
    expect(escaped.travelCheck).toBeUndefined()
    expect(escaped.journal.at(-1)).toMatchObject({ mireDraw: { victim: hero, face: 1, sides: 6 }, supplyAssistants: ['rowan'],
      check: { d20: 20, difficulty: 15 }, faces: [3, 5] })
  })

  it('resumes after each damaging failure and remaps the victim and helpers when imported', () => {
    const damage: Command[] = [thorns(6), { type: 'hazardReview', key: 'mire-thorns-first', survive: [] }, confirm]
    const first = play(start(), drawn, attempt(1), record)
    expect(wildernessHazardSpec(first)).toMatchObject({ directHit: true, sides: 3, victim: hero })
    expect(advance(first, attempt(20))).toBeUndefined()
    const continued = play(first, ...damage)
    expect(continued.pending?.hazard).toBeUndefined()
    expect(continued.pending?.hungryMire).toEqual({ victim: hero, face: 1, sides: 6 })
    expect(continued.journal.at(-1)).toMatchObject({ check: { d20: 1 }, supplyAssistants: ['rowan'],
      hazard: { faces: [3], members: [{ hero, hp: 6, nextHp: 4 }] } })
    const second = play(continued, attempt(2), record, thorns(4), { type: 'hazardReview', key: 'mire-thorns-second', survive: [] }, confirm)
    expect(second.journal.at(-1)?.hazard?.members[0]?.nextHp).toBe(2)
    const lethal = play(continued, attempt(1), record, thorns(2), { type: 'hazardReview', key: 'mire-thorns-fall', survive: [] }, confirm)
    expect(lethal.pending).toBeUndefined()
    expect(lethal.journal.at(-1)?.hazard?.members[0]?.nextHp).toBe(0)
    const survived = play(continued, attempt(1), record, thorns(2), { type: 'hazardReview', key: 'mire-thorns-survive', survive: [hero] }, confirm)
    expect(survived.pending?.hungryMire?.victim).toBe(hero)
    expect(survived.journal.at(-1)?.hazard?.members[0]).toMatchObject({ nextHp: 2, plotArmor: true })
    const campaign = { id: 'mire', name: 'The Hungry Mire', archived: false, commands: [...commands, drawn, attempt(1), record, ...damage] }
    const library = { campaigns: [campaign], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify(sample) })) }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'mire-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(restored.pending?.hungryMire?.victim).toBe(restored.party[0])
    expect(restored.journal.at(-1)).toMatchObject({ effectKey: 'mire-thorns-first', supplyAssistants: [restored.party[1]], hazard: { members: [{ hero: restored.party[0] }] } })
  })
})

describe('Icemark T16 #75 · The Desperate Merchants', () => {
  const commands: Command[] = [...throughTerrain('plains'), { type: 'link', hero: 'rowan' }, ...event([4, 3])]
  const start = () => replay(commands)
  const accept: Command = { type: 'merchantRaid', action: 'accept', key: 'raid-test', distance: 1, direction: 1 }
  const battle: Command = { type: 'merchantRaid', action: 'battle', key: 'raid-test' }
  const confirm: Command = { type: 'confirm' }
  const roles: Command = { type: 'rollPool', faces: [1, 1] }
  const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
  const escape: Command = { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }

  it('lets the company refuse or accept, and keeps the family and the camp across backup import', () => {
    const found = start()
    expect(wildernessResult(found)?.number).toBe(75)
    expect(wildernessConflictSpec(found)).toBeUndefined()
    expect(play(found, { type: 'wildernessChoice' }).merchantRaids).toBeUndefined()
    const joined = play(found, accept)
    expect(joined.pending).toBeUndefined()
    expect(joined.travel).toBeUndefined()
    const camp = icemarkCampSite(found.current!, 1, 1)
    expect(activeMerchantRaids(joined)).toEqual([{ key: 'raid-test', camp, eventFaces: [4, 3] }])
    expect(joined.journal.at(-1)).toMatchObject({ wilderness: { number: 75 }, faces: [4, 3], supplyFaces: [1, 1] })
    expect(advance(joined, battle)).toBeUndefined()
    const campaign = { id: 'merchants', name: 'Merchant rescue', archived: false, commands: [...commands, accept] }
    const source = { campaigns: [campaign], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify(sample) })) }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, source), () => 'merchant-import-' + ++id)!
    expect(replay(imported.campaigns[0]!.commands).merchantRaids).toEqual(joined.merchantRaids)
  })

  it('generates the bandits once, restores the camp after retreat, and resolves a 2d6 reward only after victory', () => {
    const found = start()
    const joined = play(found, accept)
    const camp = joined.merchantRaids![0]!.camp
    const arrived = play(joined, travel(found.current!, camp), confirm, ...check([2, 1]))
    const assembling = play(arrived, battle)
    expect(wildernessResult(assembling)?.number).toBe(75)
    expect(wildernessConflictDice(assembling)).toMatchObject({ count: 2, sides: 10, step: 'roster' })
    const prepared = play(assembling, roles)
    const group = prompt(prepared)?.encounter?.roster?.[0]
    expect(group).toMatchObject({ profile: 'bandit', count: 2 })
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } },
      group!.profile, group!.name[0], group!.count)
    const fought = play(prepared, { type: 'tactical', board })
    expect(advance(fought, victory)).toBeUndefined()
    const oneDown = { ...board, enemies: board.enemies.map((foe, index) => index ? foe : { ...foe, hp: 0 }) }
    const withdrawal: Command[] = [{ type: 'tactical', board: oneDown }, escape, confirm]
    const retreated = play(fought, ...withdrawal)
    expect(activeMerchantRaids(retreated)).toHaveLength(1)
    const campaign = { id: 'merchant-retreat', name: 'Merchant rescue', archived: false,
      commands: [...commands, accept, travel(found.current!, camp), confirm, ...check([2, 1]), battle, roles,
        { type: 'tactical', board } as const, ...withdrawal] }
    const source = { campaigns: [campaign], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify(sample) })) }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, source), () => 'merchant-retreat-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(activeMerchantRaids(restored)[0]?.held?.tactical?.enemies.map(foe => foe.hp)).toEqual([0, board.enemies[1]!.maxHp])
    expect(activeMerchantRaids(restored)[0]?.held?.tacticalParty).toEqual(restored.party)
    const returned = play(retreated, battle)
    expect(returned.pending?.tactical?.enemies.map(foe => foe.hp)).toEqual([0, board.enemies[1]!.maxHp])
    expect(returned.pending?.warband?.followers).toEqual([1, 1])
    const defeated = { ...returned.pending!.tactical!, enemies: returned.pending!.tactical!.enemies.map(foe => ({ ...foe, hp: 0 })) }
    const won = play(returned, { type: 'tactical', board: defeated }, victory)
    expect(wildernessConflictDice(won)).toMatchObject({ count: 2, sides: 6, step: 'reward' })
    expect(advance(won, confirm)).toBeUndefined()
    const offered = play(won, { type: 'rollPool', faces: [3, 5] })
    expect(wildernessConflictTransfer(offered)).toMatchObject({ kind: 'silver', amount: 8 })
    const done = play(offered, { type: 'settleWildernessConflict', hero: 'rowan' }, confirm)
    expect(activeMerchantRaids(done)).toHaveLength(0)
    expect(done.merchantRaids?.[0]).toMatchObject({ recovered: true, camp })
    expect(done.journal.at(-1)).toMatchObject({ wilderness: { number: 75 }, wildernessRewards: [3, 5], actor: 'rowan' })
    expect(advance(done, battle)).toBeUndefined()
  })
})

describe('Icemark T16 #94 · The Dust Dealers', () => {
  const commands = () => [...throughTerrain('plains'), ...event([5, 2])]
  const start = () => replay(commands())
  const inspect: Command = { type: 'inspectDustDealers' }
  const purchase: Command = { type: 'merchantDeal', action: 'buy', hero, key: 'dust-sale' }
  const roll: Command = { type: 'rollPool', faces: [10, 10] }

  it('shows the direct T28 offer for five silver and never offers credit', () => {
    expect(wildernessResult(start())?.number).toBe(94)
    expect(play(start(), { type: 'wildernessChoice' }).pending).toBeUndefined()
    const inspected = play(start(), inspect)
    expect(merchantDice(inspected.pending?.merchantStock)).toEqual({ count: 2, table: 'T28' })
    expect(advance(inspected, purchase)).toBeUndefined()
    expect(advance(inspected, inspect)).toBeUndefined()
    const stock = play(inspected, roll)
    expect(merchantPayment(stock, purchase)).toMatchObject({ silver: -5, lot: { key: 'T28-100' } })
    expect(advance(stock, { ...purchase, action: 'borrow' })).toBeUndefined()
    expect(advance(stock, roll)).toBeUndefined()
    const left = play(stock, { type: 'merchantDeal', action: 'leave' })
    expect(left.pending).toBeUndefined()
    expect(left.journal.at(-1)).toMatchObject({ wilderness: { number: 94 }, merchantDust: 100 })
    const paid = play(stock, purchase)
    expect(paid.pending).toBeUndefined()
    expect(paid.marketDebt).toBeUndefined()
    expect(advance(paid, purchase)).toBeUndefined()
    expect(paid.journal.at(-1)).toMatchObject({ wilderness: { number: 94 }, faces: [5, 2], merchantDust: 100, effectKey: 'dust-sale' })
  })

  it('preserves the offer on reload and credits the T28 item to the selected sheet', () => {
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = { ...parsed.backup.state, tracking: { ...parsed.backup.state.tracking, currency: 5 * coin.silver } }
    const campaign = { id: 'dust-dealer', name: 'Dust dealer', archived: false, commands: [...commands(), inspect, roll] }
    const source = { campaigns: [campaign], heroes: [{ id: hero, content: serializeSheet(choices, false) }] }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, source), () => 'dust-dealer-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(restored.pending?.merchantStock).toMatchObject({ kind: 'dustDealers', dust: 100 })
    const payment = merchantPayment(restored, { ...purchase, hero: restored.party[0]! })!
    const bought = applyMerchantPayment(choices, payment, false)!
    expect(bought.tracking?.currency).toBe(0)
    expect(deriveCharacter(bought).gear.customItems).toContainEqual(expect.objectContaining({ name: 'Pó de Impulso', carried: 1 }))
    expect(applyMerchantPayment({ ...choices, tracking: { ...choices.tracking, currency: 4 * coin.silver } }, payment, false)).toBeUndefined()
  })
})

describe('Icemark T16 #95 · The Wanderer’s Warning', () => {
  const commands = () => [...throughTerrain('hill'), ...event([5, 1])]
  const start = () => replay(commands())
  const decline: Command = { type: 'wildernessChoice' }
  const pay: Command = { type: 'wildernessChoice', payer: hero, key: 'warned-safe-passage' }
  const confirm: Command = { type: 'confirm' }
  const quiet: Record<HuntTerrain, number[]> = { plains: [5, 2], forest: [1, 6], hill: [3, 5], mountain: [3, 5] }

  function routeFrom(state: SoloState) {
    const start = state.current!
    const outdoors = (site: string) => !!huntingTerrain(state, site) && locationFor(state, site)?.kind === 'outdoors'
      && !isNamedIcemarkPlace(icemarkLocationHex(site)!) && icemarkTerritory(icemarkLocationHex(site)!) === 'dwarf'
    const candidates = [...new Set(icemarkAdjacent(start).flatMap(icemarkAdjacent))]
    const route = candidates.map(site => icemarkRoute(start, site)).find(path => path.length === 3 && path.slice(1).every(outdoors))
    if (!route) throw new Error('Missing open route for the warning')
    return route
  }

  it('uses the same quarter for both choices and suppresses checks only for protected entries', () => {
    const found = start()
    expect(wildernessResult(found)?.number).toBe(95)
    expect(advance(found, { type: 'wildernessChoice', payer: hero })).toBeUndefined()
    const paid = play(found, pay)
    expect(paid.wandererWarning).toEqual({ safe: true, until: 1080 })
    expect(paid.journal.at(-1)).toMatchObject({ wilderness: { number: 95 }, actor: hero, effectKey: 'warned-safe-passage' })
    const route = routeFrom(paid)
    const march = travel(route[0]!, route.at(-1)!)
    const arrived = play(paid, march, confirm)
    expect(arrived.current).toBe(route[2])
    expect(arrived.travelCheck).toBeUndefined()
    expect(arrived.eventDue).toBe(false)
    expect(arrived.wandererWarning).toBeUndefined()
    const tooLate = play({ ...paid, minute: 1079 }, march, confirm)
    expect(tooLate.travelCheck).toBeDefined()
    expect(tooLate.travelCheck?.warned).toBeUndefined()
  })

  it('halts at each qualifying hex, preserves the route after import, and charges the Shift once', () => {
    const found = start()
    const refusal = play(found, decline)
    const route = routeFrom(refusal)
    const march = travel(route[0]!, route.at(-1)!)
    const first = play(refusal, march, confirm)
    expect(first.current).toBe(route[1])
    expect(first.enteredFrom).toBe(route[0])
    expect(first.travel?.warnedShift?.spent).toBeGreaterThan(0)
    expect(first.travelCheck).toMatchObject({ code: 11, warned: true })
    expect(first.eventDue).toBe(true)
    expect(first.minute).toBeLessThan(1080)
    expect(locationFor(first, route[2])?.visited).not.toBe(true)
    expect(warnedEncounterTarget(first)).toBe('wilderness')
    expect(advance(first, { type: 'begin', id: 'event', target: 'encounter', guided: true })).toBeUndefined()
    expect(warnedEncounterTarget({ ...first, minute: 60 })).toBe('night')
    const campaign = { id: 'wanderer', name: 'Warned travel', archived: false, commands: [...commands(), decline, march, confirm] }
    const source = { campaigns: [campaign], heroes: [{ id: hero, content: JSON.stringify(sample) }] }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, source), () => 'wanderer-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(restored.travel).toEqual(first.travel)
    expect(restored.travelCheck?.warned).toBe(true)
    const cleared = play(first, ...event(quiet[wildernessTerrain(first)!]), decline)
    expect(cleared.eventDue).toBe(false)
    if (march.type !== 'begin') throw new Error('Invalid travel fixture')
    expect(advance(cleared, { ...march, pace: 'fast' })).toBeUndefined()
    const second = play(cleared, march, confirm)
    expect(second.current).toBe(route[2])
    expect(second.travelCheck?.warned).toBe(true)
    expect(second.travelShifts).toBe(first.travelShifts)
    expect(second.minute).toBeGreaterThan(first.minute)
    const done = play(second, ...event(quiet[wildernessTerrain(second)!]), decline)
    expect(done.eventDue).toBe(false)
    expect(done.current).toBe(route[2])
    expect(done.travel).toBeUndefined()
  })
})

describe('Icemark T16 #101 · Dragon Hunters', () => {
  const opening = () => replay([...throughTerrain('plains'), ...event([5, 5])])
  const sale: Command = { type: 'sellDragonScales', hero, item: 'custom:3', name: 'Dragon Scale', amount: 2, key: 'dragon-sale' }

  it('records each sale and the Xarthuun rumor without consuming travel time', () => {
    const found = opening()
    expect(wildernessResult(found)?.number).toBe(101)
    const sold = play(found, sale)
    expect(sold.pending).toEqual(found.pending)
    expect(sold.journal.at(-1)).toMatchObject({ actor: hero, effectKey: 'dragon-sale', wilderness: { number: 101 }, detail: expect.arrayContaining([expect.stringContaining('40 pratas')]) })
    expect(advance(sold, sale)).toBeUndefined()
    expect(advance(sold, { ...sale, name: 'Rope', key: 'other-sale' })).toBeUndefined()
    const done = play(sold, { type: 'wildernessChoice' })
    expect(done.pending).toBeUndefined()
    expect(done.minute).toBe(found.minute)
    expect(done.journal.at(-1)?.detail?.[0]).toContain('Xarthuun')
  })

  it('sells only carried scales, preserving scales stored outside the load', () => {
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = { ...parsed.backup.state, tracking: { ...parsed.backup.state.tracking, currency: 0, customInventory: [
      { id: 3, name: 'Dragon Scale', quantity: 3, carried: 2, slots: 1, note: 'dragon-scale-t4' },
      { id: 4, name: 'Escama de dragão negro', quantity: 2, carried: 1, slots: 1, note: 'Icemark p. 339' },
      { id: 5, name: 'Rope', quantity: 1, carried: 1, slots: 1, note: '' },
    ] } }
    expect(dragonScaleInventory(choices).map(item => item.key)).toEqual(['custom:3', 'custom:4'])
    expect(applyDragonScaleSale(choices, 'custom:3', 3)).toBeUndefined()
    expect(applyDragonScaleSale(choices, 'custom:5', 1)).toBeUndefined()
    const sold = applyDragonScaleSale(choices, 'custom:3', 2)!
    expect(sold.tracking?.currency).toBe(40 * coin.silver)
    expect(sold.tracking?.customInventory).toContainEqual(expect.objectContaining({ id: 3, quantity: 1, carried: 0 }))
    expect(sold.tracking?.customInventory?.find(item => item.id === 4)).toEqual(choices.tracking.customInventory[1])
  })
})

describe('Icemark T16 #103 · The Hollow Tree', () => {
  const commands = () => [...throughTerrain('forest'), { type: 'link', hero: 'rowan' } as const, ...event([5, 3])]
  const start = () => replay(commands())
  const search: Command = { type: 'searchHollowTree' }
  const roll = (face: number): Command => ({ type: 'roll', face })
  const choose: Command = { type: 'resolveHollowTree', hero: 'rowan', key: 'hollow-tree' }

  it('allows declining the search and uses a separate d6 to find the silver in the box', () => {
    expect(wildernessResult(start())?.number).toBe(103)
    expect(play(start(), { type: 'wildernessChoice' }).pending).toBeUndefined()
    const found = play(start(), search, roll(5), roll(4))
    expect(found.pending?.hollowTree).toEqual({ face: 5, silver: 4 })
    expect(advance(found, roll(5))).toBeUndefined()
    expect(play(found, { type: 'resolveHollowTree' }).pending).toBeUndefined()
    const collected = play(found, choose)
    expect(collected.journal.at(-1)).toMatchObject({ actor: 'rowan', effectKey: 'hollow-tree', wildernessSearch: 5, wildernessRewards: [4] })
    expect(advance(collected, choose)).toBeUndefined()
  })

  it('preserves the mandatory selection after import when the scorpion stings', () => {
    const recorded = [...commands(), search, roll(6)]
    const sting = replay(recorded)
    expect(advance(sting, roll(1))).toBeUndefined()
    expect(advance(sting, { type: 'wildernessChoice' })).toBeUndefined()
    expect(advance(sting, { type: 'resolveHollowTree' })).toBeUndefined()
    const campaign = { id: 'hollow-tree-test', name: 'Sting', archived: false, commands: [...recorded, choose] }
    const source = { campaigns: [campaign], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify(sample) })) }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, source), () => 'tree-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(restored.pending).toBeUndefined()
    expect(restored.journal.at(-1)).toMatchObject({ actor: restored.party[1], wildernessSearch: 6, effectKey: 'hollow-tree' })
    expect(restored.journal.at(-1)?.detail?.[0]).toContain('escorpião')
  })
})

describe('Icemark T16 #102 and #115 · The Treant’s Hand', () => {
  const opening = () => replay([...throughTerrain('forest'), { type: 'link', hero: 'rowan' }, ...event([6, 2])])
  const northernCommands = (iceguard = false): Command[] => {
    const home = origin
    const destination = 'hex-30-10'
    return [{ type: 'startIcemark', site: home }, { type: 'link', hero },
      ...(iceguard ? [{ type: 'iceguardStatus', hero, iceguard: true } as const] : []),
      { type: 'begin', id: 'travel', navigator: hero, pace: 'fast', target: destination, route: icemarkRoute(home, destination), speed: 300 },
      { type: 'confirm' }, ...check([1, 1, 6]), ...event([6, 2])]
  }
  const north = (iceguard = false) => play(replay([]), ...northernCommands(iceguard))
  const meet = { type: 'meetTreant', actor: hero, difficulty: 13 } as const
  const talk = (d20: number): Command[] => [
    { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 13, d20, adjustment: 0 } },
    { type: 'recordWildernessCheck' },
  ]

  it('uses the mapped canopy and favors the earlier traveler when Reflex difficulties tie', () => {
    expect(isFarornForest('hex-31-11')).toBe(true)
    expect(isFarornForest('hex-30-10')).toBe(true)
    expect(isFarornForest('hex-52-10')).toBe(false)
    expect(isFarornForest('hex-59-58')).toBe(false)
    const travelers = [{ id: hero, saves: { reflex: 10 } }, { id: 'rowan', saves: { reflex: 13 } }, { id: 'orla', saves: { reflex: 13 } }]
    expect(leastAgileTraveler(travelers)?.id).toBe('rowan')
    expect(wildernessResult(opening())?.number).toBe(102)
    expect(wildernessResult(north())?.number).toBe(115)
    const friendly = play(replay([]), ...northernCommands(true).slice(0, -2))
    expect(travelingInForeignTerritory(friendly)).toBeUndefined()
    const oldPatrol = play(friendly, { type: 'begin', id: 'event', target: 'territory', guided: true, companySize: 1, geographicRetreat: true })
    expect(prompt(oldPatrol)?.title[1]).toBe('Frozen Empire')
  })

  it('recognizes the rescued Fey in Fangrim and the rescued Iceguard in Farorn', () => {
    const greetedFey = play(opening(), { type: 'meetTreant', actor: 'rowan', fey: true })
    expect(greetedFey.pending).toBeUndefined()
    expect(greetedFey.journal.at(-1)).toMatchObject({ actor: 'rowan', wilderness: { number: 102 } })
    const greetedIceguard = play(north(true), { type: 'meetTreant', actor: hero })
    expect(greetedIceguard.pending).toBeUndefined()
    expect(greetedIceguard.journal.at(-1)).toMatchObject({ actor: hero, wilderness: { number: 115 } })
    const foreign = north()
    expect(advance(foreign, { type: 'meetTreant', actor: hero, fey: true })).toBeUndefined()
    expect(advance(opening(), { type: 'beginWildernessConflict', approach: 'continue', actors: [{ id: hero, difficulty: 13 }] })).toBeUndefined()
    const old = play(foreign, { type: 'wildernessChoice', note: 'Resolução antiga' })
    expect(old.journal.at(-1)).toMatchObject({ wilderness: { number: 102 }, note: 'Resolução antiga' })
  })

  it('keeps the rescued traveler as speaker and records both the peaceful and hostile outcomes', () => {
    const greeted = play(opening(), meet)
    expect(advance(greeted, { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: 'rowan', difficulty: 13, d20: 20, adjustment: 0 } })).toBeUndefined()
    const peaceful = play(greeted, ...talk(15), { type: 'confirm' })
    expect(peaceful.journal.at(-1)).toMatchObject({ actor: hero, wilderness: { number: 102 }, wildernessChecks: [{ actor: hero, d20: 15 }] })
    const fangrim = play(greeted, ...talk(1))
    expect(prompt(fangrim)?.encounter?.roster).toMatchObject([{ profile: fangrimTreant, count: 2, morale: null }])
    const farorn = play(north(), meet, ...talk(1))
    expect(prompt(farorn)?.encounter?.roster).toMatchObject([{ profile: farornTreant, count: 1, morale: null }])
  })

  it('rolls one persistent d10 per defeated Treant and distinguishes the three materials', () => {
    const state = play(opening(), meet, ...talk(1))
    const group = prompt(state)!.encounter!.roster![0]!
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } },
      group.profile, group.name[0], group.count, 0, { morale: null })
    expect(board.enemies[0]).toMatchObject({ hp: 16, armor: 1, morale: null, counters: [{ value: 2 }] })
    const tactical = placeStartingEnemies(board, () => 0)
    const victory = play(state, { type: 'tactical', board: tactical },
      { type: 'tactical', board: { ...tactical, enemies: tactical.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    expect(wildernessConflictDice(victory)).toEqual({ count: 2, sides: 10, step: 'reward' })
    expect(advance(victory, { type: 'confirm' })).toBeUndefined()
    const review = play(victory, { type: 'rollPool', faces: [3, 10] })
    expect(wildernessConflictTransfer(review)).toMatchObject({ kind: 'treantSpoils', amount: 2, faces: [3, 10] })
    expect(icemarkTreantSpoils([3, 4, 8]).map(entry => entry.quantity)).toEqual([1, 1, 1])
    const finished = play(review, { type: 'settleWildernessConflict', hero: 'rowan' }, { type: 'confirm' })
    expect(finished.journal.at(-1)).toMatchObject({ wildernessRewards: [3, 10], wilderness: { number: 102 } })
    expect(finished.journal.at(-1)?.detail?.[0]).toContain('1 × Resina de ente · 1 × Cerne de ente')
  })

  it('regenerates at the start of the enemy turn and applies the correct defense margin', () => {
    for (const profile of [fangrimTreant, farornTreant]) {
      const board = addProfileEnemies(newEncounter(1), profile, 'Treant', 1)
      const creature = { ...board.enemies[0]!, hp: 10 }
      const wounded = { ...board, enemies: [creature] }
      const healed = actEnemy(wounded, { ...initialOpposition, turn: { round: 1, damage: 0 } }, creature, { kind: 'manual' }, 'treant-turn')
      expect(healed.board.enemies[0]?.hp).toBe(11)
      const strike = enemyStrike(creature)!
      const roll = { d20: [8], difficulty: 13, armor: 0, hp: 10, luck: 3, harm: [2, 3] }
      const incoming = { id: 'treant-strike', enemy: creature.id, hero: 1, strike, roll, circumstances: 0 }
      const result = defenseResult(incoming)
      expect(result.wardenBlow).toBe(profile === fangrimTreant)
      expect(result.corruptedSlam).toBe(profile === farornTreant)
      expect(result.damage).toBe(profile === farornTreant ? 6 : 5)
      const defense = { ...initialOpposition, turn: { round: 1, damage: 0, incoming } }
      const defender = { id: hero, name: 'Hazel', hp: 10, maxHp: 10, luck: 3, fatigue: 0, speed: 20, level: 1 }
      expect(finishDefense(wounded, defense, defender, 'normal').effect.conditions?.[0]?.id)
        .toBe(profile === farornTreant ? 'sickened' : 'prone')
    }
  })
})

describe('Icemark T16 #93 · The Fallen Fey', () => {
  const opening = () => replay([...throughTerrain('plains'), { type: 'link', hero: 'rowan' }, ...event([5, 1])])
  const treat = (d20: number): Command => ({ type: 'bloodTrailMedicine', payer: 'rowan', key: 'fey-bandage',
    roll: { kind: 'wildernessSkill', actor: hero, difficulty: 13, d20, adjustment: 0 } })
  const record: Command = { type: 'recordBloodTrail' }

  it('lets the company pass by or use one bandage to attempt Medicine directly', () => {
    const start = opening()
    expect(wildernessResult(start)?.number).toBe(93)
    expect(play(start, { type: 'wildernessChoice' }).pending).toBeUndefined()
    const treating = play(start, treat(1))
    expect(advance(treating, treat(20))).toBeUndefined()
    const lost = play(treating, record)
    expect(lost.pending).toBeUndefined()
    expect(lost.journal.at(-1)?.detail?.[0]).toContain('morreu')
    const rescued = play(start, treat(20), record)
    expect(rescued.pending).toBeUndefined()
    expect(rescued.journal.at(-1)).toMatchObject({ wilderness: { number: 93 }, faces: [5, 1],
      effectKey: 'fey-bandage', actor: hero, wildernessChecks: [{ actor: hero, d20: 20 }] })
    expect(rescued.journal.at(-1)?.detail?.[0]).toContain('Amuleto Feérico')
  })

  it('adds a charm to carried gear and reduces Sneak difficulty while it remains carried', () => {
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = parsed.backup.state
    const base = deriveCharacter(choices)
    const rewarded = collectFeyCharm(choices, false)!
    const sheet = deriveCharacter(rewarded)
    expect(carriesFeyCharm(sheet)).toBe(true)
    const charm = sheet.gear.customItems.find(item => item.name === 'Amuleto Feérico')!
    expect(charm).toMatchObject({ carried: 1, slots: 0 })
    expect(covertSkillDifficulty(sheet, 'sneak')).toBe(covertSkillDifficulty(base, 'sneak')! - 1)
    expect(covertSkillDifficulty(sheet, 'finesse')).toBe(covertSkillDifficulty(base, 'finesse')! - 1)
    const stored = planCustomInventoryChange(rewarded, sheet, { ...charm, carried: 0 })
    expect(stored.error).toBeUndefined()
    const without = deriveCharacter({ ...rewarded, ...stored.patch })
    expect(covertSkillDifficulty(without, 'sneak')).toBe(covertSkillDifficulty(base, 'sneak'))
  })
})

describe('Wounded travelers on the Icemark T16 table', () => {
  const follow: Command = { type: 'followBloodTrail' }
  const record: Command = { type: 'recordBloodTrail' }
  const aid = (d20: number): Command => ({ type: 'bloodTrailMedicine', payer: 'rowan', key: 'aid-traveler',
    roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, d20, adjustment: 0 } })
  const consequence = (face: number): Command => ({ type: 'bloodTrailDie', face })
  const start = (faces: number[]) => [...throughTerrain('hill'), { type: 'link' as const, hero: 'rowan' }, ...event(faces)]
  const leave: Command = { type: 'wildernessChoice' }

  it('lets the company ignore either trail or leave after finding the patient', () => {
    for (const [faces, number] of [[[3, 3], 58], [[4, 1], 71]] as const) {
      const encountered = replay(start([...faces]))
      expect(wildernessResult(encountered)?.number).toBe(number)
      expect(advance(encountered, aid(20))).toBeUndefined()
      expect(play(encountered, leave).pending).toBeUndefined()
      expect(play(encountered, follow, leave).journal.at(-1)?.detail?.[0]).toContain('viajante ferido')
      const attempted = play(encountered, follow, aid(20))
      expect(advance(attempted, aid(20))).toBeUndefined()
      expect(advance(attempted, leave)).toBeUndefined()
      expect(advance(attempted, { type: 'confirm' })).toBeUndefined()
    }
  })

  it('pays the fixed reward in #58 and sends a failed treatment to the crow encounter only on 1–3', () => {
    const found = play(replay(start([3, 3])), follow)
    const success = play(found, aid(20), record)
    expect(success.journal.at(-1)).toMatchObject({ wilderness: { number: 58 }, effectKey: 'aid-traveler',
      wildernessChecks: [{ actor: hero, d20: 20 }] })
    expect(success.journal.at(-1)?.detail?.[0]).toContain('10 pratas')
    const death = play(found, aid(1), record)
    expect(advance(death, { type: 'confirm' })).toBeUndefined()
    for (const face of [4, 5, 6]) {
      const done = play(death, consequence(face))
      expect(done.pending).toBeUndefined()
      expect(done.journal.at(-1)).toMatchObject({ wildernessRisk: face, wildernessChecks: [{ d20: 1 }] })
    }
    const arrived = play(death, consequence(3))
    expect(advance(arrived, consequence(6))).toBeUndefined()
    expect(wildernessConflictDice(arrived)).toEqual({ count: 2, sides: 10, step: 'roster' })
    const composed = play(arrived, { type: 'rollPool', faces: [1, 10] })
    const roster = prompt(composed)?.encounter?.roster!
    expect(roster.map(({ profile, count }) => [profile, count])).toEqual([['hunger-crow', 1], ['gorecrow', 1]])
    const board = roster.reduce((current, group) => addProfileEnemies(current, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const battle = play(composed, { type: 'tactical', board }, { type: 'tactical',
      board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    const done = play(battle, { type: 'rollPool', faces: [1, 6] }, { type: 'settleWildernessConflict' }, { type: 'confirm' })
    expect(done.journal.at(-1)).toMatchObject({ wilderness: { number: 58 }, wildernessRisk: 3, ending: 'victory',
      wildernessRewards: [1, 6], wildernessChecks: [{ d20: 1 }] })
  })

  it('preserves the successful #71 check and the payer through campaign import before rolling the purse', () => {
    const first = [...start([4, 1]), follow]
    const failure = play(replay(first), aid(1), record)
    expect(failure.pending).toBeUndefined()
    expect(failure.journal.at(-1)?.detail?.[0]).toContain('mandou a companhia embora')
    const campaign = { id: 'blood-trail', name: 'Rastro de sangue', archived: false, commands: [...first, aid(20), record] }
    const library = { campaigns: [campaign], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify(sample) })) }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'blood-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(restored.pending?.bloodTrail).toMatchObject({ aid: { payer: restored.party[1] },
      medicine: { actor: restored.party[0], d20: 20 } })
    expect(advance(restored, { type: 'confirm' })).toBeUndefined()
    const done = play(restored, consequence(5))
    expect(done.journal.at(-1)).toMatchObject({ wilderness: { number: 71 }, wildernessRisk: 5, actor: restored.party[0] })
    expect(done.journal.at(-1)?.detail?.[0]).toContain('5 pratas')
    expect(advance(done, consequence(5))).toBeUndefined()
  })
})

describe('Dwarven roadside merchants in T16 #56', () => {
  const opening = [...throughTerrain('hill'), ...event([3, 2])]
  const buy: Command = { type: 'npcTrade', hero, lot: 'T16-56-bandages', key: 'dwarf-purchase' }
  const again: Command = { type: 'npcTrade', hero, lot: 'T16-56-lockpick', key: 'dwarf-purchase-2' }

  it('records hospitality at the first valid purchase and preserves it when importing an open shop', () => {
    const shop = replay(opening)
    expect(wildernessResult(shop)?.number).toBe(56)
    expect(roadsideWildernessLots(shop)).toHaveLength(11)
    expect(advance(shop, { ...buy, lot: 'T19-rations' })).toBeUndefined()
    expect(advance(shop, { type: 'roadMarketQuote', hero, item: 'dagger', name: ['Adaga', 'Dagger'], origin: 'used', face: 4 })).toBeUndefined()
    expect(play(shop, { type: 'wildernessChoice' }).pending).toBeUndefined()
    const first = play(shop, buy)
    expect(advance(first, buy)).toBeUndefined()
    expect(first.pending?.dwarvenHospitality).toBe(true)
    const campaign = { id: 'dwarf-roadside', name: 'Dwarven merchants', archived: false, commands: [...opening, buy] }
    const library = { campaigns: [campaign], heroes: [{ id: hero, content: JSON.stringify(sample) }] }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'dwarf-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    expect(restored.pending?.dwarvenHospitality).toBe(true)
    const second = play(restored, { ...again, hero: restored.party[0]! })
    expect(second.journal.filter(entry => entry.detail?.[0].includes('hospitalidade'))).toHaveLength(1)
    expect(second.journal.at(-1)).toMatchObject({ wilderness: { number: 56 }, actor: restored.party[0] })
  })

  it('delivers every offered lot as usable stock at the printed price', () => {
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const { state, character } = parsed.backup
    const balance = 60 * coin.silver
    const unloaded = { ...state, weapons: [], armor: '', stored: Object.fromEntries(character.gear.lines.map(line => [line.key, line.quantity])),
      tracking: { ...state.tracking, hp: 1, currency: balance } }
    for (const lot of dwarvenRoadLots) {
      const paid = applyMerchantPayment(unloaded, { silver: -lot.silver, lot }, false)!
      const sheet = deriveCharacter(paid)
      expect(currentResources(sheet, paid.tracking).currency, lot.key).toBe(balance - lot.silver * coin.silver)
      for (const item of lot.items ?? []) expect(sheet.gear.lines.find(line => line.key === item.id)?.carried).toBe(item.quantity)
      if (lot.supply === 'bandage') expect(woundSupplies(sheet, 'bandage')[0]?.carried).toBe(5)
      if (lot.supply === 'lumber-axe') expect(carriedAxes(sheet)).toBe(1)
      if (lot.key === 'T26-2') expect(usableRemedies(sheet, paid).map(remedy => remedy.item)).toContain('t26-2')
    }
    const lot = dwarvenRoadLots[0]!
    const emptyPurse = { ...unloaded, tracking: { ...unloaded.tracking, currency: 0 } }
    expect(applyMerchantPayment(emptyPurse, { silver: -lot.silver, lot }, false)).toBeUndefined()
    expect(woundSupplies(deriveCharacter(emptyPurse), 'bandage')).toHaveLength(0)
  })
})

describe('Wandering Pilgrims in T16 #57', () => {
  const opening = [...throughTerrain('plains'), ...event([3, 5])]
  const talk: Command = { type: 'beginWildernessConflict', approach: 'negotiate', actors: [{ id: hero, difficulty: 10 }] }
  const negotiate = (d20: number): Command[] => [talk, { type: 'checkRoll',
    roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, adjustment: 0, d20 } }, { type: 'recordWildernessCheck' }]
  const roll = (face: number): Command => ({ type: 'roll', face })
  const offer = (faces: number[]): Command => ({ type: 'rollPool', faces })

  it('lets the company leave, confront the pilgrims, or make Influence followed by the failure d6', () => {
    const pilgrims = replay(opening)
    expect(wildernessResult(pilgrims)?.number).toBe(57)
    const leave = play(pilgrims, { type: 'beginWildernessConflict', approach: 'ignore', actors: [] }, { type: 'confirm' })
    expect(leave.pending).toBeUndefined()
    const confrontation = play(pilgrims, { type: 'beginWildernessConflict', approach: 'refuse', actors: [] })
    expect(wildernessConflictDice(confrontation)).toMatchObject({ step: 'roster', count: 1, sides: 10 })
    const listening = play(pilgrims, talk)
    expect(advance(listening, roll(3))).toBeUndefined()
    const refused = play(pilgrims, ...negotiate(1))
    expect(wildernessConflictDice(refused)).toEqual({ step: 'risk', sides: 6, count: 1 })
    expect(advance(refused, { type: 'confirm' })).toBeUndefined()
    const attack = play(refused, roll(3))
    expect(wildernessConflictDice(attack)).toMatchObject({ step: 'roster', count: 1, sides: 10 })
    expect(prompt(play(attack, roll(1)))?.encounter?.roster).toMatchObject([{ profile: 'bandit', count: 1 }])
    const safe = play(refused, roll(4), { type: 'confirm' })
    expect(safe.pending).toBeUndefined()
    expect(safe.journal.at(-1)).toMatchObject({ wilderness: { number: 57 }, wildernessRisk: 4, wildernessChecks: [{ d20: 1 }] })
  })

  it('imports the roadside stock and records T16, Influence, T20 and T28 on a single purchase', () => {
    const history = [...opening, ...negotiate(20), offer([7, 1])]
    const travelers = replay(history)
    expect(isRoadsideBlackMarket(travelers)).toBe(true)
    expect(merchantDice(travelers.pending?.merchantStock)).toMatchObject({ table: 'T28' })
    expect(advance(travelers, { type: 'confirm' })).toBeUndefined()
    const campaign = { id: 'pilgrims-road', name: 'Pilgrims', archived: false, commands: history }
    const library = { campaigns: [campaign], heroes: [{ id: hero, content: JSON.stringify(sample) }] }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'pilgrim-import-' + ++id)!
    const restored = replay(imported.campaigns[0]!.commands)
    const selected = play(restored, offer([1, 2]))
    expect(merchantLot(selected.pending?.merchantStock)).toMatchObject({ key: 'T28-12' })
    const buy: Command = { type: 'merchantDeal', action: 'buy', hero: restored.party[0]!, key: 'pilgrim-dust' }
    expect(merchantPayment(selected, buy)).toMatchObject({ silver: -10 })
    const done = play(selected, buy)
    expect(done).toMatchObject({ eventDue: false, travelCheck: undefined, pending: undefined })
    expect(done.journal.at(-1)).toMatchObject({ wilderness: { number: 57 }, faces: [3, 5], wildernessChecks: [{ actor: restored.party[0] }],
      percentile: 71, merchantDust: 12, effectKey: 'pilgrim-dust' })
    expect(advance(done, buy)).toBeUndefined()
  })

  it('uses the issuing hex for repayment and replaces roadside offers with collectors while overdue', () => {
    const known = replay(opening)
    const lender = play(known, ...negotiate(20), offer([10, 10]))
    const loan: Command = { type: 'merchantDeal', action: 'borrow', hero, key: 'pilgrim-loan' }
    expect(merchantPayment(lender, loan)).toEqual({ silver: 20 })
    const borrowed = play(lender, loan)
    const due = secondPaymentDay(borrowed.minute)
    expect(borrowed.marketDebt).toEqual({ site: borrowed.current, due, roadside: true })
    expect(available({ ...borrowed, current: origin })).not.toContain('repayMarketDebt')
    const onward = { ...borrowed, travel: { target: origin, distance: 0 } }
    expect(available(onward)).toContain('repayMarketDebt')
    const repayment: Command = { type: 'merchantDeal', action: 'repay', hero, key: 'pilgrim-repayment' }
    const repaying = play(onward, { type: 'begin', id: 'repayMarketDebt' })
    expect(merchantPayment(repaying, repayment)).toEqual({ silver: -25 })
    expect(play(repaying, repayment)).toMatchObject({ marketDebt: undefined, travel: onward.travel })

    const overdue = play({ ...borrowed, minute: due }, { type: 'note', text: 'Day of payment' })
    const collectors = play({ ...known, minute: due, marketDebt: overdue.marketDebt, marketLoanBarred: overdue.marketLoanBarred }, ...negotiate(20))
    expect(isRoadsideBlackMarket(collectors)).toBe(false)
    expect(wildernessConflictDice(collectors)).toMatchObject({ step: 'roster', count: 1, sides: 10 })
    const payingLate = play(overdue, { type: 'begin', id: 'repayMarketDebt' })
    expect(merchantPayment(payingLate, repayment)).toEqual({ silver: -30 })
    expect(play(payingLate, repayment).marketDebt).toBeUndefined()
  })
})

describe('Icemark territorial patrols', () => {
  const thoriel = 'hex-30-56'
  const start: Command = { type: 'begin', id: 'event', target: 'territory', guided: true, companySize: 2, geographicRetreat: true }
  const approach: Command[] = [{ type: 'startIcemark', site: origin }, { type: 'link', hero }, { type: 'link', hero: 'rowan' },
    travel(origin, thoriel), { type: 'confirm' }, ...check([1, 1])]
  const roll = (face: number): Command => ({ type: 'roll', face })

  it('uses the five printed dominions and excludes settlements and the home realm from travel encounters', () => {
    expect(['10:20', '57:08', '40:47', '13:63', '53:67', '30:56']
      .map(label => icemarkTerritory(readIcemarkHex(label)!))).toEqual(['giant', 'iceguard', 'dwarf', 'barbarian', 'fey', 'fey'])
    const arriving = replay(approach)
    expect(travelingInForeignTerritory(arriving)).toBe('fey')
    for (const current of [origin, 'hex-40-47', 'hex-30-57', 'hex-31-59']) {
      expect(travelingInForeignTerritory({ ...arriving, current })).toBeUndefined()
    }
    expect(travelingInForeignTerritory({ ...arriving, minute: 1800 })).toBeUndefined()
    expect(travelingInForeignTerritory({ ...arriving, missions: [{ id: 'border', kind: 'border', issuer: origin,
      destination: thoriel, objectiveDone: false, status: 'active', reward: { silver: 30, reputation: 5 } }] })).toBeUndefined()
    expect(travelingInForeignTerritory({ ...arriving, weather: [{ code: 13, origin: thoriel, affected: [thoriel],
      sides: 6, next: arriving.minute + 360, mist: true }] })).toBeUndefined()
    const six = play(arriving, start, roll(6))
    expect(procedureDice(six, six.pending!)).toBe(6)
  })

  it('replays the survivors at full PV, then records the named defeat permanently', () => {
    const first = [...approach, start, roll(1), { type: 'rollPool', faces: [1, 10] }, roll(1)] as Command[]
    const composed = replay(first)
    const roster = prompt(composed)!.encounter!.roster!
    expect(roster.map(group => [group.profile, group.count, group.namedId])).toEqual([['guard', 1, undefined], ['knight', 1, 'fey-1']])
    const board = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const injured = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.namedId ? 1 : 0 })) }
    const retreatTo = retreatDestinations(composed, 'event')[0]!.id
    const retreated: Command[] = [...first, { type: 'tactical', board }, { type: 'tactical', board: injured },
      { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } },
      { type: 'confirm' }, travel(retreatTo, thoriel), { type: 'confirm' }]
    const decoded = (JSON.parse(JSON.stringify(retreated)) as unknown[]).map(decodeCommand)
    expect(decoded.every(Boolean)).toBe(true)
    const returned = replay(decoded.filter((command): command is Command => !!command))
    expect(returned.current).toBe(thoriel)
    expect(available(returned)).toEqual(['event'])
    expect(territorialPatrolHere(returned)?.roster).toEqual([roster[1]])
    expect(advance(returned, { type: 'begin', id: 'event' })).toBeUndefined()
    const rematch = play(returned, start)
    expect(procedureDice(rematch, rematch.pending!)).toBe(0)
    const restored = addProfileEnemies({ ...board, enemies: [] }, roster[1]!.profile, roster[1]!.name[0], 1, 0, roster[1])
    expect(restored.enemies[0]).toMatchObject({ hp: restored.enemies[0]!.maxHp, namedId: 'fey-1', conditions: [] })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    const finished = play(rematch, { type: 'tactical', board: restored },
      { type: 'tactical', board: { ...restored, enemies: restored.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory, { type: 'confirm' })
    expect(territorialPatrolHere(finished)).toBeUndefined()
    expect(finished.namedWarbands?.['fey-1']?.defeatedAt).toBe(finished.minute)
    expect(finished.journal.at(-1)).toMatchObject({ territory: true, ending: 'victory' })
  })
})

describe('Icemark wilderness encounters from travel', () => {
  it('resolves both rolls at the battlefield and records direct damage to only the chosen company member', () => {
    const opening = throughTerrain('hill')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const arrived = play(replay(opening), ...event([1, 4]))
    expect(wildernessResult(arrived)?.number).toBe(15)
    expect(play(arrived, { type: 'wildernessChoice' }).journal.at(-1)?.detail?.[0]).toContain('seguiu viagem')
    const searching = play(arrived, { type: 'beginSupply', members: [hero, 'rowan'], actors: [] })
    const search = (face: number): Command => ({ type: 'roll', face })
    for (const face of [1, 2, 3, 4, 5]) {
      const prepared = play(searching, search(face))
      expect(wildernessSupplyDice(prepared).map(roll => roll.kind)).toEqual(['silver', 'rations'])
      expect(wildernessSupplyReview(play(prepared, { type: 'rollPool', faces: [5, 3] }))?.loot).toMatchObject({ silver: 5, rations: 3 })
    }
    const attack = play(searching, search(6))
    expect(wildernessSupplyReview(attack)).toBeUndefined()
    expect(wildernessHazardSpec(attack)?.directHit).toBe(true)
    const begin: Extract<Command, { type: 'beginHazard' }> = { type: 'beginHazard', hazard: {
      name: 'O último golpe', count: 1, sides: 6, faces: [6],
      actors: [{ hero: 'rowan', hp: 4, maxHp: 8, armor: 1, reflex: 10, luck: 3, autoFail: true }],
    } }
    expect(advance(searching, begin)).toBeUndefined()
    expect(advance(attack, { ...begin, hazard: { ...begin.hazard, actors: [{ ...begin.hazard.actors[0]!, autoFail: undefined }] } })).toBeUndefined()
    const recorded = play(attack, decodeCommand(begin)!, { type: 'hazardReview', key: 'battlefield-hit', survive: ['rowan'] })
    const hazard = recorded.pending!.hazard!
    expect(nextHazardActor(hazard)).toBeUndefined()
    expect(hazardEffects(hazard)).toEqual([{ hero: 'rowan', key: 'battlefield-hit-0',
      hp: 4, nextHp: 2, luck: 3, nextLuck: 2, loseFocus: undefined }])
    const finished = play(recorded, { type: 'confirm' })
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 15 }, wildernessSearch: 6,
      effectKey: 'battlefield-hit', hazard: { directHit: true, faces: [6], members: [{ hero: 'rowan', harm: 5, plotArmor: true }] } })
    expect(advance(finished, { type: 'confirm' })).toBeUndefined()
  })

  it('tracks a Will Save for each exposed traveler and applies each cold-wind failure to the whole company', () => {
    const opening = throughTerrain('mountain')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' }, { type: 'link', hero: 'sage' })
    const cold = play(replay(opening), ...event([2, 3]))
    expect(wildernessResult(cold)?.number).toBe(29)
    const begin: Extract<Command, { type: 'beginSupply' }> = { type: 'beginSupply', members: [hero, 'rowan', 'sage'],
      actors: [{ id: hero, difficulty: 10 }, { id: 'sage', difficulty: 11 }] }
    const will = (actor: string, difficulty: number, d20: number): Command =>
      ({ type: 'checkRoll', roll: { kind: 'wildernessWill', actor, difficulty, d20, adjustment: 0 } })
    const exposed = play(cold, begin)
    expect(advance(exposed, will('rowan', 10, 4))).toBeUndefined()
    const result = play(exposed, will(hero, 10, 2), { type: 'supplyCheckRecord' },
      will('sage', 11, 3), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyReview(result)?.effects).toMatchObject({
      [hero]: { fatigue: 2 }, rowan: { fatigue: 2 }, sage: { fatigue: 2 },
    })
    expect(wildernessSupplyReview(play(cold, { ...begin, actors: [] }))?.effects[hero]?.fatigue).toBe(0)
    const finished = play(result, { type: 'supplyReview', review: { key: 'cold-wind' } }, { type: 'supplyApply', key: 'cold-wind' })
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 29 }, effectKey: 'cold-wind',
      supplyChecks: [{ actor: hero, d20: 2 }, { actor: 'sage', d20: 3 }] })
  })

  it('exempts the whole company from thicket Fatigue when a Fey member is present', () => {
    const opening = throughTerrain('forest')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const thicket = play(replay(opening), ...event([2, 2]))
    expect(wildernessResult(thicket)?.number).toBe(33)
    const begin: Extract<Command, { type: 'beginSupply' }> = { type: 'beginSupply', members: [hero, 'rowan'], actors: [] }
    expect(wildernessSupplyReview(play(thicket, begin))?.effects).toMatchObject({ [hero]: { fatigue: 4 }, rowan: { fatigue: 4 } })
    expect(advance(thicket, { ...begin, feyGuides: ['stranger'] })).toBeUndefined()
    const guided = play(thicket, decodeCommand({ ...begin, feyGuides: ['rowan'] })!)
    expect(wildernessSupplyReview(guided)?.effects).toMatchObject({ [hero]: { fatigue: 0 }, rowan: { fatigue: 0 } })
  })

  it('persists the forest benefit for Fey Survival only and ends it on departure or at midnight', () => {
    const opening = throughTerrain('forest')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const start: Command[] = [...opening, ...event([2, 3]),
      { type: 'beginSupply', members: [hero, 'rowan'], actors: [], feyGuides: ['rowan'] },
      { type: 'supplyReview', review: { key: 'forest-embrace' } }, { type: 'supplyApply', key: 'forest-embrace' }]
    const restored = start.map(command => decodeCommand(JSON.parse(JSON.stringify(command))))
    expect(restored.every(Boolean)).toBe(true)
    const blessed = replay(restored.filter((command): command is Command => !!command))
    expect(blessed.journal.at(-1)).toMatchObject({ wilderness: { number: 37 } })
    expect(forestGuides(blessed)).toEqual(['rowan'])
    expect(forestGuides({ ...blessed, inside: true })).toEqual([])
    expect(forestGuides({ ...blessed, minute: blessed.forestEmbrace!.until })).toEqual([])

    const hunting = play(blessed, { type: 'begin', id: 'hunt', habitat: 'forest' })
    const auto: Extract<Command, { type: 'checkRoll' }> = { type: 'checkRoll', roll: {
      kind: 'hunting', actor: 'rowan', difficulty: 11, d20: 0, adjustment: 0, automatic: 'forest',
    } }
    expect(decodeCommand(auto)).toMatchObject(auto)
    expect(decodeCommand({ type: 'childMedicine', key: 'forest-healing', roll: { ...auto.roll, kind: 'childMedicine' } })).toBeUndefined()
    expect(advance(hunting, { ...auto, roll: { ...auto.roll, actor: hero } })).toBeUndefined()
    expect(advance(hunting, { ...auto, roll: { ...auto.roll, kind: 'sneak' } })).toBeUndefined()
    const tracks = play(hunting, auto)
    expect(tracks.pending?.check).toMatchObject({ automatic: 'forest' })
    expect(procedureDice(tracks, tracks.pending!)).toBe(2)
    expect(advance(tracks, { type: 'huntSelect', game: 'boar' })).toBeUndefined()

    const collecting = play(blessed, { type: 'begin', id: 'forage', target: 'rations' })
    const foraged = play(collecting, { ...auto, roll: { ...auto.roll, kind: 'foraging' } })
    expect(foraged.pending?.check).toMatchObject({ automatic: 'forest' })

    const nearby = icemarkAdjacent(blessed.current)
    const forest = nearby.find(id => huntingTerrain(blessed, id) === 'forest' && !locationFor(blessed, id)?.settlementType)!
    const clearing = nearby.find(id => huntingTerrain(blessed, id) !== 'forest' && !locationFor(blessed, id)?.settlementType)!
    expect(forest).toBeTruthy()
    expect(clearing).toBeTruthy()
    const deeper = play(blessed, travel(blessed.current!, forest), { type: 'confirm' })
    expect(forestGuides(deeper)).toEqual(['rowan'])
    const lost = play(blessed, { ...travel(blessed.current!, forest), navigator: 'rowan' } as Command,
      { type: 'confirm' }, ...check([1, 2]), { type: 'begin', id: 'event' })
    expect(play(lost, { ...auto, roll: { ...auto.roll, kind: 'survival' } }).pending?.check).toMatchObject({ automatic: 'forest' })
    const departed = play(blessed, travel(blessed.current!, clearing), { type: 'confirm' })
    expect(departed.current).toBe(clearing)
    expect(departed.forestEmbrace).toBeUndefined()
  })

  it('forms N+1 frost rats and unlocks all three battlefield finds only after victory', () => {
    const opening = throughTerrain('hill')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const found = play(replay(opening), ...event([2, 3]))
    expect(wildernessResult(found)?.number).toBe(36)
    const ready = play(found, { type: 'beginWildernessConflict', approach: 'continue', actors: [] })
    expect(wildernessConflictDice(ready)).toEqual({ step: 'roster', sides: 10, count: 3 })
    const fight = play(ready, { type: 'rollPool', faces: [1, 4, 10] })
    const roster = prompt(fight)!.encounter!.roster!
    expect(roster.map(({ profile, count }) => [profile, count])).toEqual([['frost-rat', 2], ['frost-rat-matron', 1]])
    const board = roster.reduce((current, group) => addProfileEnemies(current, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    const inBattle = play(fight, { type: 'tactical', board })
    expect(advance(inBattle, victory)).toBeUndefined()
    expect(wildernessConflictDice(inBattle)).toBeUndefined()
    const won = play(inBattle, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory)
    expect(wildernessConflictDice(won)).toEqual({ step: 'search', sides: 6, count: 1 })
    expect(advance(won, { type: 'confirm' })).toBeUndefined()
    expect(advance(won, { type: 'settleWildernessConflict', hero })).toBeUndefined()
    for (const face of [1, 2, 3, 4, 5, 6]) {
      let search = play(won, { type: 'roll', face })
      if (face <= 2) {
        expect(wildernessConflictTransfer(search)).toBeUndefined()
      } else {
        if (face <= 4) expect(wildernessConflictTransfer(search)).toEqual({ kind: 'equipment', item: 'light-armor', amount: 1 })
        else {
          expect(wildernessConflictDice(search)).toEqual({ step: 'reward', sides: 10, count: 1 })
          expect(advance(search, { type: 'confirm' })).toBeUndefined()
          search = play(search, { type: 'roll', face: 10 })
          expect(wildernessConflictTransfer(search)).toMatchObject({ kind: 'silver', amount: 10 })
        }
        search = play(search, { type: 'settleWildernessConflict', hero })
        expect(advance(search, { type: 'settleWildernessConflict', hero })).toBeUndefined()
      }
      const resolved = play(search, { type: 'confirm' })
      expect(resolved.journal.at(-1)).toMatchObject({ wilderness: { number: 36 }, wildernessSearch: face, ending: 'victory' })
      if (face > 4) expect(resolved.journal.at(-1)?.wildernessRewards).toEqual([10])
    }
  })

  it('lets an Iceguard captain pass and gives each fallen crow its own spoils die', () => {
    const opening = replay(throughTerrain('plains'))
    const exempt = play(opening, { type: 'iceguardStatus', hero, iceguard: true }, ...event([2, 5]))
    expect(wildernessResult(exempt)?.number).toBe(38)
    expect(advance(exempt, { type: 'beginWildernessConflict', approach: 'continue', actors: [] })).toBeUndefined()
    const passed = play(exempt, { type: 'beginWildernessConflict', approach: 'ignore', actors: [] }, { type: 'confirm' })
    expect(passed.pending).toBeUndefined()
    expect(passed.journal.at(-1)?.detail?.[0]).toContain('se dispersaram')
    const fight = play(opening, ...event([2, 5]), { type: 'beginWildernessConflict', approach: 'continue', actors: [] })
    expect(wildernessConflictDice(fight)).toEqual({ step: 'roster', sides: 10, count: 4 })
    const flock = play(fight, { type: 'rollPool', faces: [1, 9, 10, 10] })
    const roster = prompt(flock)!.encounter!.roster!
    expect(roster.map(({ profile, count }) => [profile, count])).toEqual([['hunger-crow', 2], ['gorecrow', 2]])
    const board = roster.reduce((current, group) => addProfileEnemies(current, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } })
    const pending = play(flock, { type: 'tactical', board: placeStartingEnemies(board, () => 0) })
    const caller = board.enemies.find(enemy => enemy.profileId === 'gorecrow')!
    const called = { ...initialOpposition, crowCalls: [{ source: caller.id, round: 2 }] }
    const roundTwo = { ...pending.pending!.tactical!, time: { ...board.time, round: 2 } }
    const reinforced = play(pending, { type: 'tactical', board: roundTwo, opposition: called })
    expect(reinforced.pending?.wildernessConflict?.reinforcements).toBe(1)
    const five = reinforced.pending!.tactical!
    expect(five.enemies).toHaveLength(5)
    expect(five.tokens).toHaveLength(5)
    const won = play(reinforced,
      { type: 'tactical', board: { ...five, enemies: five.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    expect(wildernessConflictDice(won)).toEqual({ count: 5, sides: 6, step: 'reward' })
    expect(advance(won, { type: 'confirm' })).toBeUndefined()
    expect(advance(won, { type: 'rollPool', faces: [1, 2, 4, 6] })).toBeUndefined()
    const faces = [1, 2, 3, 4, 6]
    const searched = play(won, { type: 'rollPool', faces })
    expect(hungerCrowSpoils(faces).map(({ quantity }) => quantity)).toEqual([3, 2])
    expect(wildernessConflictTransfer(searched)).toMatchObject({ kind: 'crowSpoils', amount: 5 })
    const finished = play(searched, { type: 'settleWildernessConflict', hero }, { type: 'confirm' })
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 38 }, wildernessRewards: faces })
    expect(finished.journal.at(-1)?.detail?.[0]).toContain('3 × Pena de Corvo · 2 × Olho de Corvo')
  })

  it('finds the Skulkrin totem only after a victory and only on a 5 or 6', () => {
    const found = play(replay(throughTerrain('mountain')), ...event([2, 5]))
    expect(wildernessResult(found)?.number).toBe(45)
    const ready = play(found, { type: 'beginWildernessConflict', approach: 'continue', actors: [] })
    expect(wildernessConflictDice(ready)).toEqual({ step: 'roster', sides: 10, count: 1 })
    const fight = play(ready, { type: 'roll', face: 2 })
    const roster = prompt(fight)!.encounter!.roster!
    const board = roster.reduce((current, group) => addProfileEnemies(current, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } })
    expect(board.enemies).toHaveLength(1)
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    const inBattle = play(fight, { type: 'tactical', board })
    expect(advance(inBattle, victory)).toBeUndefined()
    const won = play(inBattle, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory)
    expect(wildernessConflictDice(won)).toEqual({ step: 'search', sides: 6, count: 1 })
    expect(advance(won, { type: 'confirm' })).toBeUndefined()
    for (const face of [1, 2, 3, 4, 5, 6]) {
      let searched = play(won, { type: 'roll', face })
      if (face < 5) expect(wildernessConflictTransfer(searched)).toBeUndefined()
      else {
        expect(wildernessConflictTransfer(searched)).toEqual({ kind: 'equipment', item: 'skulkrin-totem', amount: 1 })
        searched = play(searched, { type: 'settleWildernessConflict', hero })
        expect(advance(searched, { type: 'settleWildernessConflict', hero })).toBeUndefined()
      }
      const finished = play(searched, { type: 'confirm' })
      expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 45 }, wildernessSearch: face })
    }
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = parsed.backup.state
    const original = deriveCharacter(choices)
    const carried = planInventoryChange(choices, original, { id: 'skulkrin-totem', quantity: 2, carried: 2 })
    expect(carried.error).toBeUndefined()
    const bearing = { ...choices, ...carried.patch }
    const withTotem = deriveCharacter(bearing)
    const stored = planInventoryChange(bearing, withTotem, { id: 'skulkrin-totem', quantity: 2, carried: 0 })
    const noTotem = deriveCharacter({ ...bearing, ...stored.patch })
    for (const skill of ['sneak', 'finesse'] as const) {
      expect(covertSkillDifficulty(withTotem, skill)).toBe(covertSkillDifficulty(original, skill)! - 1)
      expect(covertSkillDifficulty(noTotem, skill)).toBe(covertSkillDifficulty(original, skill))
    }
  })

  it('finds only remains by day and awards the poison dagger after the nighttime rescue', () => {
    const opening = throughTerrain('forest')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const arrived = replay(opening)
    const intervene: Command = { type: 'beginWildernessConflict', approach: 'intervene', actors: [] }
    const ignore: Command = { type: 'beginWildernessConflict', approach: 'ignore', actors: [] }
    const day = play(arrived, ...event([1, 4]))
    expect(wildernessResult(day)?.number).toBe(19)
    expect(advance(day, intervene)).toBeUndefined()
    expect(play(day, ignore, { type: 'confirm' }).journal.at(-1)?.detail?.[0]).toContain('apenas os restos')

    const dusk = play({ ...arrived, minute: 18 * 60 }, ...event([1, 4]))
    expect(play(dusk, ignore, { type: 'confirm' }).journal.at(-1)?.detail?.[0]).toContain('deixou os Skraeth’khar')
    const fight = play(dusk, intervene)
    const group = prompt(fight)!.encounter!.roster![0]!
    expect(group).toMatchObject({ profile: 'leech-giant', count: 2 })
    expect(wildernessConflictTransfer(fight)).toBeUndefined()
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } },
      group.profile, group.name[0], group.count)
    const won = play(fight, { type: 'tactical', board },
      { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    expect(wildernessConflictTransfer(won)).toEqual({ kind: 'equipment', item: 'skraeth-poison-dagger', amount: 1 })
    const rescued = play(won, { type: 'settleWildernessConflict', hero }, { type: 'confirm' })
    expect(rescued.journal.at(-1)?.detail?.[0]).toMatch(/sobreviveram.*Adaga Venenosa/)
  })

  it('lets the company pass the cries or approach and leave Baraldak to his fate', () => {
    const heard = play(replay(throughTerrain('mountain')), ...event([1, 4]))
    expect(wildernessResult(heard)?.number).toBe(18)
    expect(prompt(heard)?.encounter).toBeUndefined()
    const intervene: Command = { type: 'beginWildernessConflict', approach: 'intervene', actors: [] }
    expect(advance(heard, intervene)).toBeUndefined()
    expect(play(heard, { type: 'wildernessChoice' }).baraldakOutcome).toBe('left')
    const investigate = decodeCommand({ type: 'wildernessChoice', investigate: true })
    expect(investigate).toEqual({ type: 'wildernessChoice', investigate: true })
    const seen = play(heard, investigate!)
    expect(advance(seen, investigate!)).toBeUndefined()
    const left = play(seen, { type: 'beginWildernessConflict', approach: 'ignore', actors: [] }, { type: 'confirm' })
    expect(left).toMatchObject({ baraldakOutcome: 'left', eventDue: false })
    expect(left.journal.at(-1)).toMatchObject({ wilderness: { number: 18 } })
  })

  it('starts with an allied Baraldak surrounded by one dire wolf per hero and carries his injuries into recruitment', () => {
    const starting = throughTerrain('mountain')
    starting.splice(2, 0, { type: 'link', hero: 'rowan' })
    const hearing: Command[] = [...starting, ...event([1, 4]), { type: 'wildernessChoice', investigate: true },
      { type: 'beginWildernessConflict', approach: 'intervene', actors: [] }]
    const fight = replay(hearing)
    const roster = prompt(fight)!.encounter!.roster!
    expect(roster).toEqual([{ profile: 'wolf-icemark-dire', name: ['Lobo atroz', 'Dire Wolf'], count: 2 }])
    const ally = wildernessAlly(fight)!
    const foes = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } },
      roster[0]!.profile, roster[0]!.name[0], roster[0]!.count)
    expect(advance(fight, { type: 'tactical', board: foes })).toBeUndefined()
    const cast = addProfileEnemies(foes, ally.profileId, ally.name[0], 1, 0, { ...ally, morale: null })
    const board = placeStartingEnemies({ ...cast, enemies: cast.enemies.map(enemy => enemy.namedId === ally.namedId
      ? { ...enemy, kind: 'npc', hp: ally.hp, maxHp: ally.maxHp } : enemy) }, () => 0, ally.namedId)
    const dwarf = board.enemies.find(enemy => enemy.namedId === ally.namedId)!
    const marker = linkedToken(board, { type: 'creature', id: dwarf.id })!
    for (const wolf of foes.enemies) {
      const token = linkedToken(board, { type: 'creature', id: wolf.id })!
      expect(Math.abs(token.x - marker.x) + Math.abs(token.y - marker.y)).toBe(1)
      expect(wallRetaliation(board, wolf, [ally.namedId], false)?.target).toMatchObject({ id: dwarf.id })
    }
    const alliesAct = resolveWallDefenders(board, initialOpposition, [ally.namedId])
    expect(alliesAct.board.enemies.some(enemy => !enemy.namedId && enemy.hp < enemy.maxHp)).toBe(true)

    const finish = (hp: number): Command[] => [{ type: 'tactical', board },
      { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.namedId ? hp : 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, { type: 'confirm' }]
    const campaign = finish(2).reduce((record, command) => {
      const updated = append(record, command)
      if (!updated) throw new Error('Rejected Baraldak history update')
      return updated
    }, { id: 'baraldak-rescue', name: 'O massacre', archived: false, commands: hearing })
    const save = JSON.parse(JSON.stringify(campaign.commands)) as unknown[]
    const commands = save.map(decodeCommand)
    expect(commands.every(Boolean)).toBe(true)
    const saved = replay(commands.filter((command): command is Command => !!command))
    const offer = saved.pending!.recruit!
    expect(offer).toMatchObject({ id: ally.namedId, kind: 'baraldak', hp: 2, silver: 0 })
    const candidate = createRecruit(offer)!
    expect(candidate.choices).toMatchObject({ name: 'Baraldak', tracking: { hp: 2 }, weapons: [{ item: 'warhammer' }] })
    expect(readCharacterBackup(serializeSheet({ ...candidate.choices, notes: candidate.quirk[0] })))
      .toMatchObject({ backup: { state: { name: 'Baraldak', tracking: { hp: 2 } } } })
    const accept = decodeCommand({ type: 'recruitAccept', offer: offer.id, hero: 'saved-dwarf', captainAncestry: 'human' })
    expect(accept?.type).toBe('recruitAccept')
    if (accept?.type !== 'recruitAccept') throw new Error('Rejected Baraldak recruitment command')
    expect(advance(saved, { ...accept, captainAncestry: 'elf' })).toBeUndefined()
    expect(play(saved, accept)).toMatchObject({ party: [hero, 'rowan', 'saved-dwarf'], baraldakOutcome: 'joined', pending: undefined })
    expect(play(saved, { type: 'recruitDecline', offer: offer.id })).toMatchObject({ baraldakOutcome: 'left', pending: undefined })
    expect(play(fight, ...finish(0))).toMatchObject({ baraldakOutcome: 'died', pending: undefined })
    expect(play({ ...fight, iceguards: [hero] }, ...finish(2))).toMatchObject({ baraldakOutcome: 'left', pending: undefined })
  })

  it('waits out the Crimson Feast until dawn or faces exactly one Red Dragon per company member', () => {
    const opening = throughTerrain('plains')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const sighting = play(replay(opening), ...event([1, 3]))
    expect(wildernessResult(sighting)?.number).toBe(3)
    const hide: Command = { type: 'beginWildernessConflict', approach: 'wait', actors: [] }
    const waiting = play(sighting, hide)
    expect(wildernessConflictOutcome(waiting)).toBe('pass')
    expect(prompt(waiting)?.encounter).toBeUndefined()
    const sheltered = play(waiting, { type: 'confirm' })
    expect(sheltered).toMatchObject({ minute: 1800, current: sighting.current, eventDue: false, travelShifts: sighting.travelShifts })
    expect(sheltered.pending).toBeUndefined()
    expect(sheltered.travel).toBeUndefined()
    const late = play({ ...sighting, minute: 1560 }, hide, { type: 'confirm' })
    expect(late.minute).toBe(1800)
    const hunt = play(sighting, { type: 'beginWildernessConflict', approach: 'intervene', actors: [] })
    expect(wildernessConflictDice(hunt)).toBeUndefined()
    expect(prompt(hunt)?.encounter?.roster).toMatchObject([{ profile: 'dragon-hatchling', morale: null, count: 2, name: ['Dragão vermelho', 'Red Dragon'] }])
  })

  it('charges each Ice-Bound Caravan attempt a Shift, records its helpers, and continues the weather while awaiting a retry', () => {
    const opening = throughTerrain('plains')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const approach = play(replay(opening), ...event([1, 4]))
    expect(wildernessResult(approach)?.number).toBe(7)
    const begin: Command = { type: 'beginSupply', members: [hero, 'rowan'], actors: [{ id: hero, difficulty: 13 }], assistants: ['rowan'] }
    expect(decodeCommand(JSON.parse(JSON.stringify(begin)))).toEqual(begin)
    expect(advance(approach, { ...begin, assistants: [hero] })).toBeUndefined()
    const withWeather: SoloState = { ...approach, weather: [{ code: 13, origin: approach.current!, affected: [approach.current!],
      sides: 4, next: approach.minute + 60, mist: true }] }
    const check = (d20: number): Command => ({ type: 'checkRoll',
      roll: { kind: 'wildernessSkill', actor: hero, difficulty: 13, adjustment: 0, d20 } })
    const failed = play(withWeather, begin, check(1), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyReview(failed)?.effects).toMatchObject({ [hero]: { fatigue: 3 }, rowan: { fatigue: 3 } })
    const consequence: Command = { type: 'supplyApply', key: 'frozen-carts-1' }
    const retry = play(failed, { type: 'supplyReview', review: { key: consequence.key } }, consequence)
    expect(retry).toMatchObject({ minute: approach.minute + 360, pending: { supplyRetries: 1 } })
    expect(retry.journal.at(-1)).toMatchObject({ elapsed: 360, supplyAssistants: ['rowan'], supplyChecks: [{ d20: 1 }] })
    expect(advance(retry, consequence)).toBeUndefined()
    expect(advance(retry, begin)).toBeUndefined()
    const ready = play(retry, { type: 'weatherRolls', faces: [1] })
    expect(ready.pending).toEqual(retry.pending)
    expect(ready.weather).toEqual([])
    const next = play(ready, begin, check(19), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyDice(next).map(die => die.sides)).toEqual([10, 6])
    const rewarded = play(next, { type: 'rollPool', faces: [8, 3] })
    expect(wildernessSupplyReview(rewarded)?.loot).toMatchObject({ rations: 3, silver: 8 })
    const success = play(rewarded, { type: 'supplyReview', review: { key: 'frozen-carts-2', hero } },
      { type: 'supplyApply', key: 'frozen-carts-2' })
    expect(success).toMatchObject({ minute: approach.minute + 720, eventDue: false })
    expect(success.pending).toBeUndefined()
    expect(play(ready, { type: 'wildernessChoice' }).minute).toBe(retry.minute)
  })

  it('rolls Forest Feast toxicity before testing Will, and sickens only members who fail', () => {
    const opening = throughTerrain('forest')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const approach = play(replay(opening), ...event([1, 6]))
    expect(wildernessResult(approach)?.number).toBe(21)
    expect(play(approach, { type: 'wildernessChoice' }).pending).toBeUndefined()
    const begin: Command = { type: 'beginSupply', members: [hero, 'rowan'], actors: [hero, 'rowan'].map(id => ({ id, difficulty: 10 })) }
    const eating = play(approach, begin)
    const check = (actor: string, d20: number): Command => ({ type: 'checkRoll',
      roll: { kind: 'wildernessWill', actor, difficulty: 10, adjustment: 0, d20 } })
    expect(advance(eating, check(hero, 1))).toBeUndefined()
    const safe = play(eating, { type: 'roll', face: 5 })
    expect(wildernessSupplyDice(safe)).toMatchObject([{ kind: 'rations', sides: 6 }])
    const gathered = play(safe, { type: 'roll', face: 4 })
    expect(wildernessSupplyReview(gathered)?.loot).toMatchObject({ rations: 4 })
    const poisoned = play(eating, { type: 'roll', face: 6 })
    expect(wildernessSupplyDice(poisoned)).toEqual([])
    expect(wildernessSupplyReview(poisoned)).toBeUndefined()
    const illness = play(poisoned, check(hero, 1), { type: 'supplyCheckRecord' }, check('rowan', 19), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyReview(illness)?.effects).toEqual({
      [hero]: { hp: 0, fatigue: 0, sickened: true }, rowan: { hp: 0, fatigue: 0, sickened: undefined },
    })
    const confirmed = play(illness, { type: 'supplyReview', review: { key: 'forest-berries' } }, { type: 'supplyApply', key: 'forest-berries' })
    expect(confirmed.journal.at(-1)).toMatchObject({ supplyBerries: 6, supplyChecks: [{ d20: 1 }, { d20: 19 }] })
  })

  it('opens the optional cave, or draws its native defenders before camping', () => {
    const commands = [...throughTerrain('mountain'), ...event([4, 4])]
    const initial = replay(commands)
    expect(wildernessResult(initial)?.number).toBe(80)
    const ignored = play(initial, { type: 'wildernessChoice' })
    expect(ignored.pending).toBeUndefined()
    expect(locationFor(ignored, ignored.current)?.discoveredCavern).toBeUndefined()
    const descending = play(initial, { type: 'wildernessChoice', descend: true })
    expect(descending.pending).toMatchObject({ id: 'enter', survey: { entrance: true } })
    expect(locationFor(descending, descending.current)).toMatchObject({ discoveredCavern: true })
    expect(locationFor(descending, descending.current)?.oneWayCave).toBeUndefined()

    const camp = decodeCommand(JSON.parse(JSON.stringify({ type: 'wildernessChoice', camp: true })))!
    const disrupted = play(initial, camp)
    expect(wildernessConflictDice(disrupted)).toMatchObject({ count: 1, sides: 6, step: 'risk' })
    for (const [face, profile] of [[1, 'bandit'], [2, 'bandit'], [3, 'brigand'], [4, 'brigand'], [5, 'goblin'], [6, 'goblin']] as const) {
      const intruders = play(disrupted, { type: 'roll', face }, { type: 'roll', face: 1 })
      expect(prompt(intruders)?.encounter?.roster).toMatchObject([{ profile, count: 1 }])
    }
    const intruders = play(disrupted, { type: 'roll', face: 1 }, { type: 'roll', face: 1 })
    const group = prompt(intruders)!.encounter!.roster![0]!
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      group.profile, group.name[0], group.count, 0, group)
    const victory = play(intruders, { type: 'tactical', board }, {
      type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) },
    }, { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, { type: 'confirm' })
    expect(victory.pending).toMatchObject({ id: 'rest', managedJourney: true })
    expect(victory.minute).toBe(initial.minute + 10)
    expect(victory.journal.at(-1)).toMatchObject({ wilderness: { number: 80 }, wildernessRisk: 1, ending: 'victory' })
  })

  it('charges a flat bridge toll of 10 silver, reduced to 5 or increased to 15 after Influence', () => {
    const commands = throughTerrain('mountain')
    commands.splice(2, 0, { type: 'link', hero: 'rowan' })
    const approach = play(replay(commands), ...event([3, 1]))
    expect(wildernessResult(approach)?.number).toBe(50)
    const direct = play(approach, { type: 'beginWildernessConflict', approach: 'pay', actors: [] })
    expect(wildernessConflictTransfer(direct)).toEqual({ kind: 'silver', amount: -10 })
    const haggling = play(approach, { type: 'beginWildernessConflict', approach: 'negotiate', actors: [{ id: hero, difficulty: 10 }] })
    expect(wildernessConflictTransfer(haggling)).toBeUndefined()
    for (const [d20, cost] of [[16, 5], [2, 15]] as const) {
      const offer = play(haggling,
        { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, adjustment: 0, d20 } },
        { type: 'recordWildernessCheck' })
      expect(wildernessConflictTransfer(offer)).toEqual({ kind: 'silver', amount: -cost })
      expect(advance(offer, { type: 'confirm' })).toBeUndefined()
      const paid = play(offer, { type: 'settleWildernessConflict', hero }, { type: 'confirm' })
      expect(paid.current).toBe(approach.current)
      expect(paid.bridgeTolls).toBeUndefined()
      expect(paid.journal.at(-1)).toMatchObject({ wilderness: { number: 50 }, wildernessChecks: [{ d20 }], actor: hero,
        detail: expect.arrayContaining([expect.stringContaining(cost + ' pratas')]) })
    }
  })

  it('routes around the blocked bridge, preserves the guard after escape, and reopens the hex on victory', () => {
    const opening = throughTerrain('mountain')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const negotiation: Command = { type: 'beginWildernessConflict', approach: 'negotiate', actors: [{ id: hero, difficulty: 10 }] }
    const commands: Command[] = [...opening, ...event([3, 1]), negotiation,
      { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, adjustment: 0, d20: 2 } },
      { type: 'recordWildernessCheck' }, { type: 'refuseWildernessToll', retreat: true }, { type: 'confirm' }]
    const before = replay(commands.slice(0, -2))
    const site = before.current!
    const back = before.enteredFrom!
    const file = exportCampaign({ id: 'bridge', name: 'Bridge', archived: false, commands }, {
      campaigns: [], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify(sample) })),
    })
    let key = 0
    const portable = importCampaign({ campaigns: [], heroes: [] }, file, () => 'bridge-' + ++key)!
    const retreated = replay(portable.campaigns[0]!.commands)
    expect(retreated).toMatchObject({ current: back, minute: before.minute, bridgeTolls: { [site]: { companySize: 2 } } })
    const far = icemarkAdjacent(site).find(id => icemarkRoute(back, id).slice(1, -1).includes(site))!
    expect(geographicRoute(retreated, far)).not.toContain(site)
    expect(geographicRoute(retreated, site)).toEqual([back, site])
    const approach: Command = { type: 'begin', id: 'travel', navigator: retreated.party[0], pace: 'normal', speed: 300, target: far, route: [back, site, far] }
    const arrived = play(retreated, approach, { type: 'confirm' })
    expect(arrived.current).toBe(site)
    expect(available(arrived)).toEqual(['event'])
    expect(advance(arrived, { type: 'begin', id: 'event' })).toBeUndefined()
    const reopen: Command = { type: 'begin', id: 'event', target: 'wilderness', guided: true, geographicRetreat: true }
    const fight: Command = { type: 'beginWildernessConflict', approach: 'refuse', actors: [] }
    const posted = play(arrived, reopen)
    expect(procedureDice(posted, posted.pending!)).toBe(0)
    expect(advance(posted, { type: 'beginWildernessConflict', approach: 'pay', actors: [] })).toBeUndefined()
    const composed = play(posted, fight, { type: 'rollPool', faces: [1, 2] })
    const roster = prompt(composed)!.encounter!.roster!
    const board = roster.reduce((value, group) => addProfileEnemies(value, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const damaged = { ...board, enemies: board.enemies.map((enemy, index) => ({ ...enemy, hp: index === 0 ? 0 : 1 })) }
    const active = play(composed, { type: 'tactical', board }, { type: 'tactical', board: damaged })
    expect(advance(active, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo: far } })).toBeUndefined()
    const escaped = play(active, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo: back } }, { type: 'confirm' })
    const returned = play(escaped, approach, { type: 'confirm' }, reopen, fight)
    expect(wildernessConflictDice(returned)).toBeUndefined()
    expect(returned.pending?.tactical?.enemies.map(enemy => [enemy.name, enemy.hp])).toEqual(
      board.enemies.map((enemy, index) => [enemy.name, index === 0 ? 0 : enemy.maxHp]))
    const victory = play(returned, { type: 'tactical', board: {
      ...returned.pending!.tactical!, enemies: returned.pending!.tactical!.enemies.map(enemy => ({ ...enemy, hp: 0 })),
    } }, { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, { type: 'confirm' })
    expect(victory).toMatchObject({ current: site, bridgeTolls: { [site]: 'cleared' } })
    expect(geographicRoute({ ...victory, current: back }, far)).toEqual([back, site, far])
    expect(available(victory)).toContain('travel')
  })

  it('seals the Hidden Cave, restores the descent from a backup, and reopens it at the final chamber', () => {
    const descend: Command = { type: 'wildernessChoice', descend: true }
    const commands = [...throughTerrain('mountain'), ...event([1, 6]), descend]
    const before = replay(commands.slice(0, -1))
    expect(wildernessResult(before)?.number).toBe(23)
    expect(locationFor(play(before, { type: 'wildernessChoice' }), before.current)?.discoveredCavern).toBeUndefined()
    const file = exportCampaign({ id: 'hidden-cave', name: 'Hidden Cave', archived: false, commands }, {
      campaigns: [], heroes: [{ id: hero, content: JSON.stringify(sample) }],
    })
    let key = 0
    const portable = importCampaign({ campaigns: [], heroes: [] }, file, () => 'cave-' + ++key)!
    const descending = replay(portable.campaigns[0]!.commands)
    expect(descending.pending).toMatchObject({ id: 'enter', survey: { entrance: true } })
    expect(advance(descending, { type: 'cancel' })).toBeUndefined()
    const draw = (faces: number[]): Command => faces.length === 1 ? { type: 'roll', face: faces[0]! } : { type: 'rollPool', faces }
    const entrance = play(descending, draw([2]), draw([2]), draw([6, 1, 1, 1]), draw([10]), draw([6]), { type: 'confirm' })
    expect(entrance.inside).toBe(true)
    expect(available(entrance)).not.toContain('leave')
    expect(advance(entrance, { type: 'begin', id: 'leave' })).toBeUndefined()
    const chamber = play(entrance, { type: 'begin', id: 'explore', target: 'passage-0', dungeonBacktrack: true },
      draw([1]), draw([1]), draw([10]), draw([6]), { type: 'confirm' })
    expect(locationFor(chamber, chamber.current)?.dungeon?.special?.final).toBe(0)
    const surfaced = play(chamber, { type: 'begin', id: 'leave' }, { type: 'confirm' })
    expect(surfaced).toMatchObject({ current: before.current, inside: false })
    expect(locationFor(surfaced, surfaced.current)?.oneWayCave).toBe('exit')
    const revisit = play(surfaced, { type: 'begin', id: 'enter', sourceWorld: true })
    expect(revisit.pending?.survey?.known).toBe(0)
  })

  it('uses the Rockfall Refuge Detect result to reveal an optional one-way shaft', () => {
    const shelter = replay([...throughTerrain('mountain'), ...event([1, 3])])
    expect(wildernessResult(shelter)?.number).toBe(73)
    const descend: Command = { type: 'wildernessChoice', descend: true }
    expect(advance(shelter, descend)).toBeUndefined()
    const searching = play(shelter, { type: 'beginSupply', members: [hero], actors: [{ id: hero, difficulty: 10 }] })
    const search = (d20: number) => play(searching,
      { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, adjustment: 0, d20 } },
      { type: 'supplyCheckRecord' })
    const success = search(17)
    const fail = search(1)
    expect(advance(fail, descend)).toBeUndefined()
    expect(locationFor(play(fail, { type: 'wildernessChoice' }), shelter.current)?.discoveredCavern).toBeUndefined()
    const marked = play(success, { type: 'wildernessChoice' })
    expect(locationFor(marked, marked.current)).toMatchObject({ discoveredCavern: true, oneWayCave: 'sealed' })
    expect(marked.journal.at(-1)).toMatchObject({ wilderness: { number: 73 }, supplyChecks: [{ d20: 17 }] })
    expect(play(success, descend).pending).toMatchObject({ id: 'enter', survey: { entrance: true } })
  })

  it('lets the company hide or run from the Skulkrin drums and preserves every exposed Reflex save', () => {
    const opening = throughTerrain('mountain')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const arrived = [...opening, ...event([4, 1])]
    const threat = replay(arrived)
    expect(wildernessResult(threat)?.number).toBe(124)
    const actors = [hero, 'rowan'].map(id => ({ id, difficulty: 10 }))
    const choose: Command = { type: 'beginWildernessConflict', approach: 'run', actors }
    const reflex = (actor: string, d20: number): Command =>
      ({ type: 'checkRoll', roll: { kind: 'wildernessReflex', actor, difficulty: 10, adjustment: 0, d20 } })
    const record: Command = { type: 'recordWildernessCheck' }
    const commands = [...arrived, choose, reflex(hero, 15), record, reflex('rowan', 2)] as Command[]
    const encoded = exportCampaign({ id: 'drums', name: 'Drums', archived: false, commands }, {
      campaigns: [], heroes: [hero, 'rowan'].map(id => ({ id, content: JSON.stringify({ ...sample, estado: { ...sample.estado, name: id } }) })),
    })
    let id = 0
    const portable = importCampaign({ campaigns: [], heroes: [] }, encoded, () => 'imported-' + ++id)!
    const resumed = replay(portable.campaigns[0]!.commands)
    expect(resumed.pending?.check).toMatchObject({ actor: 'imported-2', kind: 'wildernessReflex' })
    expect(wildernessConflictOutcome(resumed)).toBeUndefined()
    const intercepted = play(resumed, record)
    expect(wildernessConflictDice(intercepted)).toMatchObject({ count: 2, sides: 10 })
    const fight = play(intercepted, { type: 'rollPool', faces: [1, 6] })
    expect(prompt(fight)?.encounter?.roster).toMatchObject([{ profile: 'goblin', count: 1 }, { profile: 'archer', count: 1 }])
    expect(advance(fight, { type: 'confirm' })).toBeUndefined()

    const hidden = play(threat, { type: 'beginWildernessConflict', approach: 'hide', actors: [actors[0]!] },
      { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, adjustment: 0, d20: 17 } }, record)
    const escaped = play(hidden, { type: 'confirm' })
    expect(escaped.pending).toBeUndefined()
    expect(escaped.journal.at(-1)).toMatchObject({ wilderness: { number: 124 }, wildernessChecks: [{ actor: hero, d20: 17 }] })
  })

  it('guarantees the Ulrok Beastmaster and wolf at #113, and only records victory after defeating the group', () => {
    const intercepted = play(replay(throughTerrain('mountain')), ...event([6, 4]),
      { type: 'beginWildernessConflict', approach: 'continue', actors: [{ id: hero, difficulty: 10 }] },
      { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, d20: 2, adjustment: 0 } },
      { type: 'recordWildernessCheck' })
    expect(wildernessResult(intercepted)?.number).toBe(113)
    expect(wildernessConflictDice(intercepted)).toBeUndefined()
    const groups = prompt(intercepted)!.encounter!.roster!
    expect(groups.map(group => [group.profile, group.count])).toEqual([['bandit', 1], ['wolf', 1]])
    const board = groups.reduce((s, group) => addProfileEnemies(s, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } })
    const active = play(intercepted, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(active, victory)).toBeUndefined()
    const finished = play(active, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory, { type: 'confirm' })
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 113 }, ending: 'victory' })
  })

  it('records a named Ice Troll from the full d10 list and excludes it after its defeat', () => {
    const opening = replay(throughTerrain('mountain'))
    const trigger = (state: SoloState) => play(state, ...event([2, 2]),
      { type: 'beginWildernessConflict', approach: 'continue', actors: [{ id: hero, difficulty: 10 }] },
      { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 10, adjustment: 0, d20: 1 } },
      { type: 'recordWildernessCheck' }, { type: 'roll', face: 10 })
    const encounter = trigger(opening)
    expect(wildernessConflictDice(encounter)).toMatchObject({ step: 'name', sides: 10 })
    const identified = play(encounter, { type: 'roll', face: 10 })
    const troll = prompt(identified)!.encounter!.roster![0]!
    expect(troll.namedId).toBe('troll-10')
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      troll.profile, troll.name[0], troll.count, 0, troll)
    const defeated = play(identified, { type: 'tactical', board },
      { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, { type: 'confirm' })
    expect(defeated.namedWarbands?.['troll-10']?.defeatedAt).toBe(defeated.minute)
    const later = trigger({ ...opening, namedWarbands: defeated.namedWarbands })
    const rerolled = play(later, { type: 'roll', face: 10 })
    expect(wildernessConflictDice(rerolled)).toMatchObject({ step: 'name', sides: 10 })
    expect(prompt(rerolled)?.encounter).toBeUndefined()
  })

  it('requires Detect before the Skulkrin hunter ambush and keeps the original event separate from the surprise roll', () => {
    const threat = play(replay(throughTerrain('forest')), ...event([5, 2]),
      { type: 'beginWildernessConflict', approach: 'continue', actors: [] })
    expect(wildernessResult(threat)?.number).toBe(100)
    const enemy = prompt(threat)!.encounter!.roster![0]!
    expect(enemy).toMatchObject({ profile: 'archer', name: ['Caçador Skulkrin', 'Skulkrin Hunter'] })
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      enemy.profile, enemy.name[0], enemy.count, 0, enemy)
    expect(advance(threat, { type: 'tactical', board })).toBeUndefined()
    const attacked = play(threat, { type: 'beginSurprise', actors: [{ id: hero, difficulty: 12 }] },
      { type: 'checkRoll', roll: { kind: 'surprise', actor: hero, difficulty: 12, d20: 2, adjustment: 0 } },
      { type: 'recordSurprise' }, { type: 'tactical', board })
    expect(attacked.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(attacked.pending?.faces).toEqual([5, 2])
    expect(hasWildernessConflictBattle(attacked)).toBe(true)
  })

  it('resolves daylight, fixed opponents and a voluntary intervention without opening a manual result form', () => {
    const wolves = replay([...throughTerrain('forest'), ...event([3, 3])])
    expect(wildernessResult(wolves)?.number).toBe(64)
    const begin: Command = { type: 'beginWildernessConflict', approach: 'continue', actors: [] }
    const daylight = play({ ...wolves, minute: 12 * 60 }, begin)
    expect(wildernessConflictOutcome(daylight)).toBe('pass')
    const afterDark = play({ ...wolves, minute: 18 * 60 }, begin)
    expect(wildernessConflictDice(afterDark)).toMatchObject({ sides: 10, count: 1 })

    const rimehorns = play(replay(throughTerrain('mountain')), ...event([4, 2]), begin)
    expect(wildernessResult(rimehorns)?.number).toBe(72)
    expect(prompt(rimehorns)?.encounter?.roster).toMatchObject([{ profile: 'rimehorn', count: 1 }])

    const captives = replay([...throughTerrain('hill'), ...event([4, 2])])
    expect(wildernessResult(captives)?.number).toBe(74)
    const left = play(captives, { type: 'beginWildernessConflict', approach: 'ignore', actors: [] }, { type: 'confirm' })
    expect(left.journal.at(-1)?.detail?.[0]).toContain('levaram os dois cativos')
    const intervened = play(captives, { type: 'beginWildernessConflict', approach: 'intervene', actors: [] }, { type: 'roll', face: 1 })
    const roster = prompt(intervened)!.encounter!.roster!
    const battlefield = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      roster[0]!.profile, roster[0]!.name[0], roster[0]!.count, 0, roster[0])
    const freed = play(intervened, { type: 'tactical', board: battlefield },
      { type: 'tactical', board: { ...battlefield, enemies: battlefield.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, { type: 'confirm' })
    expect(freed.journal.at(-1)?.detail?.[0]).toContain('Os dois cativos foram libertados.')
  })

  const recordOutdoorCheck = (d20: number): Command[] => [
    { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 13, adjustment: 0, d20 } },
    { type: 'recordWildernessCheck' },
  ]

  it('raises the bandit toll after failed negotiation and always fields one chief when refused', () => {
    const opening = throughTerrain('plains')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const drawn = play(replay(opening), ...event([1, 1]))
    expect(wildernessResult(drawn)?.number).toBe(1)
    const paid = play(drawn, { type: 'beginWildernessConflict', approach: 'pay', actors: [] })
    expect(wildernessConflictTransfer(paid)).toMatchObject({ kind: 'silver', amount: -4 })
    expect(advance(paid, { type: 'settleWildernessConflict' })).toBeUndefined()
    const negotiated = play(drawn, { type: 'beginWildernessConflict', approach: 'negotiate', actors: [{ id: hero, difficulty: 13 }] })
    const refused = play(negotiated, ...recordOutdoorCheck(12))
    expect(wildernessConflictTransfer(refused)?.amount).toBe(-6)
    expect(advance(refused, { type: 'confirm' })).toBeUndefined()
    const payment = play(refused, { type: 'settleWildernessConflict', hero })
    expect(advance(payment, { type: 'settleWildernessConflict', hero })).toBeUndefined()
    expect(play(payment, { type: 'confirm' }).journal.at(-1)?.detail?.[0]).toContain('pagou 6 pratas')
    const fight = play(refused, { type: 'refuseWildernessToll' }, { type: 'roll', face: 2 })
    expect(prompt(fight)?.encounter?.roster).toMatchObject([{ profile: 'commander', count: 1 }, { profile: 'bandit', count: 1 }])
    const waived = play(negotiated, ...recordOutdoorCheck(15), { type: 'confirm' })
    expect(waived.journal.at(-1)?.wildernessChecks?.[0]?.d20).toBe(15)
  })

  it('distinguishes the lone rider’s toll from the ordered ambush roll', () => {
    const drawn = play(replay(throughTerrain('hill')), ...event([1, 2]))
    expect(wildernessResult(drawn)?.number).toBe(8)
    const paid = play(drawn, { type: 'beginWildernessConflict', approach: 'pay', actors: [] })
    expect(wildernessConflictTransfer(paid)?.amount).toBe(-5)
    const refuse = play(paid, { type: 'refuseWildernessToll' })
    expect(wildernessConflictDice(refuse)).toMatchObject({ step: 'risk', sides: 6 })
    const avoided = play(refuse, { type: 'roll', face: 3 }, { type: 'confirm' })
    expect(avoided.journal.at(-1)).toMatchObject({ wildernessRisk: 3, faces: [1, 2] })
    const ambush = play(refuse, { type: 'roll', face: 2 }, { type: 'roll', face: 2 })
    expect(prompt(ambush)?.encounter?.roster).toMatchObject([{ profile: 'bandit', count: 1 }])
  })

  it('exposes Frost Rats on a failed cavern check and distinguishes coins from the hunters’ rations', () => {
    const cavern = play(replay(throughTerrain('mountain')), ...event([3, 6]),
      { type: 'beginWildernessConflict', approach: 'enter', actors: [{ id: hero, difficulty: 13 }] })
    expect(wildernessResult(cavern)?.number).toBe(63)
    const failed = play(cavern, ...recordOutdoorCheck(7), { type: 'roll', face: 10 })
    expect(prompt(failed)?.encounter?.roster).toMatchObject([{ profile: 'frost-rat-matron', count: 1 }])
    const coins = play(cavern, ...recordOutdoorCheck(15))
    expect(advance(coins, { type: 'confirm' })).toBeUndefined()
    expect(wildernessConflictDice(coins)).toMatchObject({ step: 'reward', count: 1, sides: 6 })
    const collected = play(coins, { type: 'roll', face: 4 }, { type: 'settleWildernessConflict', hero }, { type: 'confirm' })
    expect(collected.journal.at(-1)).toMatchObject({ wildernessRewards: [4], actor: hero, detail: ['A companhia recolheu 4 pratas.', 'The company collected 4 silver.'] })

    const campfire = play(replay(throughTerrain('forest')), ...event([4, 6]),
      { type: 'beginWildernessConflict', approach: 'wait', actors: [{ id: hero, difficulty: 13 }] })
    expect(wildernessResult(campfire)?.number).toBe(87)
    expect(wildernessConflictTransfer(play(campfire, ...recordOutdoorCheck(15)))).toEqual({ kind: 'rations', amount: 3 })
    expect(wildernessConflictDice(play(campfire, ...recordOutdoorCheck(7)))).toMatchObject({ step: 'roster' })
  })

  it('makes the scout’s reward available only after victory over the full wolf pack', () => {
    const state = play(replay(throughTerrain('forest')), ...event([5, 1]),
      { type: 'beginWildernessConflict', approach: 'dig', actors: [] }, { type: 'rollPool', faces: [2, 3] })
    expect(wildernessResult(state)?.number).toBe(90)
    expect(wildernessConflictTransfer(state)).toBeUndefined()
    const roster = prompt(state)!.encounter!.roster!
    expect(roster.reduce((count, group) => count + group.count, 0)).toBe(2)
    const board = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } })
    const dead = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const victory = play(state, { type: 'tactical', board }, { type: 'tactical', board: dead },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    expect(wildernessConflictDice(victory)).toMatchObject({ step: 'reward', count: 2, sides: 10 })
    expect(advance(victory, { type: 'confirm' })).toBeUndefined()
    const prize = play(victory, { type: 'rollPool', faces: [4, 7] }, { type: 'settleWildernessConflict', hero }, { type: 'confirm' })
    expect(prize.journal.at(-1)).toMatchObject({ wilderness: { number: 90 }, wildernessRewards: [4, 7], ending: 'victory' })
  })

  const startMine: Command = { type: 'begin', id: 'mine', companySize: 1 }
  const miningCheck = (d20: number): Command =>
    ({ type: 'miningCheck', assistants: [], roll: { kind: 'mining', actor: hero, difficulty: 10, adjustment: 0, d20 } })
  const roll = (face: number): Command => ({ type: 'roll', face })
  const resolveMine = (state: SoloState, key: string) => play(state, { type: 'miningReview', key }, { type: 'confirm' })

  it('resumes #126 with its critical, ore and Rune Dust rolls intact', () => {
    const opening = [...throughTerrain('mountain'), ...event([5, 2])]
    const arrive = play(replay(opening), { type: 'wildernessChoice', gather: true })
    expect(available(arrive)).toContain('mine')
    const commands: Command[] = [{ type: 'wildernessChoice', gather: true }, startMine, miningCheck(20),
      { type: 'rollPool', faces: [9, 9] }, roll(2), { type: 'miningReview', key: 'rich-veins', dust: 1 }]
    const decoded = [...opening, ...commands].map(command => decodeCommand(JSON.parse(JSON.stringify(command))))
    expect(decoded.every(Boolean)).toBe(true)
    const resumed = replay(decoded.filter((command): command is Command => !!command))
    expect(miningOutcome(resumed)).toMatchObject({ ore: [100, 'gold', ['Ouro', 'Gold']], quantity: 8 })
    expect(advance(resumed, { type: 'cancel' })).toBeUndefined()
    const done = play(resumed, { type: 'confirm' })
    expect(done.minute - arrive.minute).toBe(360)
    expect(done.journal.at(-1)).toMatchObject({ id: 'mine', effectKey: 'rich-veins', percentile: 99 })
    expect(done.journal.at(-1)?.detail?.[0]).toBe('8 × Ouro · Pó de Runa de Permanência')
    expect(activeWildernessGathering(done)).toBeUndefined()
    expect(miningDifficulty(12, 2)).toBe(6)
  })

  it('announces rock damage first, lets the miner reroll Reflex and applies fumes only until the next boundary', () => {
    const at = play(replay(throughTerrain('mountain', [2, 1])), startMine, miningCheck(1))
    const ledge = play(at, roll(4))
    const reflex = { kind: 'miningReflex', actor: hero, difficulty: 10, adjustment: 0, d20: 1 } as const
    expect(advance(ledge, { type: 'checkRoll', roll: reflex })).toBeUndefined()
    const failed = play(ledge, roll(4), { type: 'checkRoll', roll: reflex })
    expect(miningOutcome(failed)?.damage).toBe(3)
    const saved = play(failed, { type: 'luckRoll', key: 'mining-luck', actor: hero, face: 20 },
      { type: 'luckApply', key: 'mining-luck' })
    expect(miningOutcome(saved)).toMatchObject({ damage: 0, critical: true })
    const withGas = play(at, roll(2), { type: 'checkRoll', roll: { ...reflex, kind: 'miningWill' } })
    const resolved = resolveMine(withGas, 'gas')
    const expiry = resolved.miningVapours?.[hero]!
    expect(vapoursHinderHero(resolved, hero)).toBe(true)
    expect(vapoursHinderHero({ ...resolved, minute: expiry }, hero)).toBe(false)
  })

  it('dispatches every mining incident and persists the hidden entrance as a T31 cavern', () => {
    const at = play(replay(throughTerrain('mountain', [2, 1])), startMine, miningCheck(1))
    expect(Array.from({ length: 10 }, (_, index) => miningTrouble(index + 1)?.kind)).toEqual([
      'ambush', 'vapour', 'pickaxe', 'collapse', 'mica', 'crevice', 'cave', 'shards', 'lost', 'lost',
    ])
    expect(miningOutcome(play(at, roll(3)))?.incident?.kind).toBe('pickaxe')
    expect(miningOutcome(play(at, roll(5)))?.fatigue).toBe(2)
    expect(miningOutcome(play(at, roll(9)))?.fatigue).toBe(4)
    expect(miningDice(play(at, roll(8)))?.sides).toBe(3)
    expect(miningOutcome(play(at, roll(8), roll(3)))?.damage).toBe(3)
    const ambush = play(at, roll(1), roll(2))
    expect(prompt(ambush)?.encounter?.roster).toMatchObject([{ profile: 'spider-giant', count: 1 }])
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      'spider-giant', 'Icemark Spider', 1, 0)
    expect(advance(ambush, { type: 'tactical', board })).toBeUndefined()
    const attacked = play(ambush, { type: 'beginSurprise', actors: [{ id: hero, difficulty: 10 }] },
      { type: 'checkRoll', roll: { kind: 'surprise', actor: hero, d20: 1, adjustment: 0, difficulty: 10 } },
      { type: 'recordSurprise' }, { type: 'tactical', board })
    expect(attacked.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(attacked.pending?.check?.kind).toBe('mining')
    expect(miningOutcome(play(at, roll(1), roll(3)))?.damage).toBe(0)
    const cave = resolveMine(play(at, roll(7)), 'cave')
    expect(ordinaryDungeonType(cave.current, dungeonDiscovery(locationFor(cave, cave.current)))).toBe('cavern')
    const entered = play(cave, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 })
    expect(dungeonRoll(entered, entered.pending!)).toMatchObject({ key: 'overview', sides: 10 })
    expect([[5, 5], [5, 6], [7, 6], [9, 1], [9, 6], [10, 10]].map(faces => miningOre(faces)?.[1]))
      .toEqual(['iron', 'bronze', 'silver', 'mithril', 'adamant', 'gold'])
  })

  it('keeps #88 local and doubles the wood from a successful critical after reload', () => {
    const opening = [...throughTerrain('forest'), ...event([4, 3])]
    const restHere: Command = { type: 'wildernessChoice', gather: true }
    const found = play(replay(opening), restHere)
    expect(available(found)).toContain('woodcut')
    expect(activeWildernessGathering(found)?.action).toBe('woodcut')
    expect(activeWildernessGathering(play(replay(opening), { type: 'wildernessChoice' }))).toBeUndefined()
    const commands: Command[] = [{ type: 'begin', id: 'woodcut', companySize: 1 },
      { type: 'woodCheck', assistants: [], roll: { kind: 'woodcutting', actor: hero, difficulty: 10, adjustment: 0, d20: 20 } },
      { type: 'rollPool', faces: [1, 1] }, { type: 'roll', face: 3 }]
    const cutting = replay([...opening, restHere, ...commands])
    expect(woodGathered(cutting)).toBe(12)
    const done = play(cutting, { type: 'woodReview', key: 'rich-forest', dust: 0 }, { type: 'confirm' })
    expect(activeWildernessGathering(done)).toBeUndefined()
    expect(done.minute - found.minute).toBe(360)
  })

  it('keeps #92 active in a hunt after the search consumes its Shift and only doubles food', () => {
    const found = play(replay(throughTerrain('plains')), ...event([4, 5]), { type: 'wildernessChoice', gather: true })
    const started = play(found, { type: 'begin', id: 'hunt', habitat: 'plains' },
      { type: 'checkRoll', roll: { kind: 'hunting', actor: hero, d20: 20, adjustment: 0, difficulty: 10 } },
      { type: 'huntSelect', game: 'hare' })
    expect(activeWildernessGathering(started)).toBeUndefined()
    expect(started.pending?.gatheringBonus).toBe(true)
    expect(harvestYield('hare', 'rations', true)).toBe(harvestYield('hare', 'rations') * 2)
    expect(harvestYield('hare', 'meat', true)).toBe(harvestYield('hare', 'meat') * 2)
    expect(harvestYield('hare', 'materials', true)).toBe(harvestYield('hare', 'materials'))
  })

  it('permits a T17 harvest without a quest at #97 and discards the bonus on departure', () => {
    const opening = replay(throughTerrain('hill'))
    const discovered = play(opening, ...event([4, 5]), { type: 'wildernessChoice', gather: true })
    const left = play(discovered, travel(discovered.current!, origin), { type: 'confirm' })
    expect(left.wildernessGathering).toBeUndefined()
    const gathered = play(discovered, { type: 'begin', id: 'forage', target: 'herbs' },
      { type: 'checkRoll', roll: { kind: 'foraging', actor: hero, d20: 19, adjustment: 0, difficulty: 10 } },
      { type: 'forageHerb', faces: [1, 1] }, { type: 'forageYield', key: 'rich-herbs', face: 2, dust: 0 })
    expect(gathered.pending?.harvest).toMatchObject({ quantity: 4, dust: 0 })
    const finished = play(gathered, { type: 'confirm' })
    expect(finished.journal.at(-1)?.detail?.[0]).toContain('Folha de Chama Doce · 4')
    expect(activeWildernessGathering(finished)).toBeUndefined()
  })

  it('resumes the Frozen Mire and journals the actual loss of carried rations once', () => {
    const opening = [...throughTerrain('plains'), ...event([1, 2])]
    const resolution: Command[] = [{ type: 'beginSupply', members: [hero], actors: [] }, { type: 'roll', face: 1 },
      { type: 'supplyReview', review: { key: 'frozen-mire', losses: [{ hero, amount: 2 }] } }]
    const decoded = [...opening, ...resolution].map(command => decodeCommand(JSON.parse(JSON.stringify(command))))
    expect(decoded.every(Boolean)).toBe(true)
    const resumed = replay(decoded.filter((command): command is Command => !!command))
    expect(wildernessSupplyReview(resumed)).toMatchObject({ effects: { hazel: { fatigue: 2 } }, loot: { spoiled: 3 } })
    expect(advance(resumed, { type: 'cancel' })).toBeUndefined()
    const apply: Command = { type: 'supplyApply', key: 'frozen-mire' }
    const campaign = { id: 'mire', name: 'Frozen Mire', archived: false, commands: [...opening, ...resolution] }
    const contents = exportCampaign(campaign, { campaigns: [campaign], heroes: [{ id: hero, content: JSON.stringify(sample) }] })
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, contents, () => 'imported-' + ++id)!
    const importedState = replay(imported.campaigns[0]!.commands)
    expect(importedState.pending?.wildernessSupply?.review?.losses).toEqual([{ hero: 'imported-1', amount: 2 }])
    expect(play(importedState, apply).journal.at(-1)).toMatchObject({ effectKey: 'frozen-mire' })
    const finished = play(resumed, apply)
    expect(finished.minute).toBe(resumed.minute)
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 2 }, supplyFaces: [1], effectKey: 'frozen-mire' })
    expect(finished.journal.at(-1)?.detail?.[0]).toContain('2 rações perdidas.')
    expect(advance(finished, apply)).toBeUndefined()
  })

  it('uses the company member’s own Will for the Resolve check', () => {
    const state = play(replay(throughTerrain('mountain')), ...event([2, 1]),
      { type: 'beginSupply', members: [hero], actors: [{ id: hero, difficulty: 12 }] })
    const roll = { actor: hero, difficulty: 12, d20: 2, adjustment: 0 }
    expect(advance(state, { type: 'checkRoll', roll: { ...roll, kind: 'wildernessSkill' } })).toBeUndefined()
    const failed = play(state, { type: 'checkRoll', roll: { ...roll, kind: 'wildernessWill' } }, { type: 'supplyCheckRecord' })
    expect(wildernessSupplyDice(failed)).toEqual([])
    expect(wildernessSupplyReview(failed)?.effects[hero]?.fatigue).toBe(1)
  })

  it('announces one shared ledge damage roll and applies the majority rule after Reflex Saves', () => {
    const opening = throughTerrain('mountain')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' }, { type: 'link', hero: 'sage' })
    const state = play(replay(opening), ...event([1, 2]), { type: 'beginHazard', hazard: {
      name: 'A saliência desmorona', count: 1, sides: 6, faces: [4],
      actors: [hero, 'rowan', 'sage'].map(id => ({ hero: id, hp: 8, maxHp: 8, armor: 1, reflex: 10, luck: 3 })),
    } })
    expect(state.pending?.hazard?.announcedDamage).toBe(true)
    const reflex = (actor: string, d20: number): Command =>
      ({ type: 'checkRoll', roll: { kind: 'hazard', actor, difficulty: 10, d20, adjustment: 0 } })
    const tested = play(state, reflex(hero, 3), reflex('rowan', 2), reflex('sage', 15))
    const hazard = tested.pending!.hazard!
    expect(hazardSummary(hazard).map(actor => actor.harm)).toEqual([3, 3, 0])
    expect(wildernessHazardFatigue(wildernessHazardEvents[11], hazard)).toBe(5)
    expect(wildernessHazardFatigue(wildernessHazardEvents[59], { ...hazard, saves: hazard.saves.slice(0, 1) })).toBe(2)
    const finished = play(tested, { type: 'hazardReview', key: 'ledge', survive: [] }, { type: 'confirm' })
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 11 } })
    expect(finished.journal.at(-1)?.detail?.[0]).toContain('5 Fadiga')
  })

  const hutCommands = () => [...throughTerrain('forest'), ...event([6, 5])]
  const enterHut: Command = { type: 'enterSilentHut' }
  const checkHut: Command = { type: 'beginSupply', members: [hero], actors: [{ id: hero, difficulty: 13 }] }
  const supplyCheck = (d20: number): Command =>
    ({ type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 13, adjustment: 0, d20 } })

  it('records the clearing rations before the wolf check and preserves them even when a fight follows', () => {
    const entered = play(replay(throughTerrain('forest')), ...event([1, 3]),
      { type: 'beginSupply', members: [hero], actors: [] }, roll(4))
    expect(wildernessResult(entered)?.number).toBe(10)
    expect(wildernessSupplyReview(entered)?.loot.rations).toBe(4)
    const collected = play(entered, { type: 'supplyReview', review: { key: 'clearing-rations', hero } },
      { type: 'supplyApply', key: 'clearing-rations' })
    expect(collected.journal.at(-1)).toMatchObject({ wilderness: { number: 10 }, supplyFaces: [4], effectKey: 'clearing-rations' })
    expect(advance(collected, { type: 'supplyApply', key: 'clearing-rations' })).toBeUndefined()
    expect(wildernessConflictDice(collected)).toMatchObject({ step: 'risk', sides: 6 })
    expect(advance(collected, { type: 'confirm' })).toBeUndefined()
    const wolf = play(collected, roll(1), roll(3))
    expect(prompt(wolf)?.encounter?.roster).toMatchObject([{ profile: 'wolf-icemark', count: 1 }])
    expect(play(collected, roll(2), { type: 'confirm' }).journal.at(-1))
      .toMatchObject({ wilderness: { number: 10 }, wildernessRisk: 2, faces: [1, 3] })
  })

  it('opens the day or night T2 after a failed camp search, including optional T4 NPCs by day', () => {
    const camp = play(replay(throughTerrain('hill')), ...event([2, 5]), checkHut)
    expect(wildernessResult(camp)?.number).toBe(43)
    const successful = play(camp, supplyCheck(16), { type: 'supplyCheckRecord' }, { type: 'rollPool', faces: [3, 5] })
    expect(wildernessSupplyReview(successful)?.loot).toMatchObject({ rations: 3, silver: 5 })
    const interrupted = play(camp, supplyCheck(1), { type: 'supplyCheckRecord' })
    expect(interrupted.pending?.target).toBe('day')
    expect(interrupted.pending?.wildernessFollowup).toMatchObject({ faces: [2, 5], checks: [{ actor: hero, d20: 1 }] })
    expect(advance(interrupted, { type: 'cancel' })).toBeUndefined()
    expect(advance(interrupted, { type: 'wildernessChoice' })).toBeUndefined()
    const drawnNpc = play(interrupted, roll(2))
    expect(dayEncounterDice(drawnNpc)).toMatchObject({ step: 'identity', count: 4 })
    expect(dayNpc(play(drawnNpc, { type: 'rollPool', faces: [1, 1, 1, 1] }))).toBeDefined()
    const overnight = play({ ...camp, minute: 7 * 60 }, supplyCheck(1), { type: 'supplyCheckRecord' })
    expect(overnight.pending?.target).toBe('night')
    expect(wildernessResult(overnight)?.number).toBe(43)
    expect(procedureDice(overnight, overnight.pending!)).toBe(1)
  })

  it('opens combat when the Skulkrins return and keeps the separate supplies on success', () => {
    const camp = play(replay(throughTerrain('hill')), ...event([3, 4]), checkHut)
    expect(wildernessResult(camp)?.number).toBe(60)
    const loot = play(camp, supplyCheck(16), { type: 'supplyCheckRecord' }, { type: 'rollPool', faces: [2, 3, 4] })
    expect(wildernessSupplyReview(loot)?.loot).toMatchObject({ rations: 2, bandages: 3, torches: 4 })
    const returned = play(camp, supplyCheck(1), { type: 'supplyCheckRecord' }, roll(6))
    expect(prompt(returned)?.encounter?.roster).toMatchObject([{ profile: 'archer', count: 1 }])
    expect(returned.pending?.wildernessConflict?.checks).toMatchObject([{ actor: hero, d20: 1 }])
  })

  it('keeps the corpse search separate from the T2 and discards NPC results without opening T4', () => {
    const corpse = play(replay(throughTerrain('hill')), ...event([5, 2]), { type: 'beginSupply', members: [hero], actors: [] })
    expect(wildernessResult(corpse)?.number).toBe(96)
    expect(wildernessSupplyDice(corpse)).toMatchObject([{ kind: 'search', sides: 6 }])
    expect(wildernessSupplyReview(play(corpse, roll(1)))?.loot.silver).toBe(0)
    expect(wildernessSupplyReview(play(corpse, roll(4), roll(5)))?.loot.silver).toBe(5)
    const disturbed = play(corpse, roll(6), roll(2), roll(2))
    expect(dayEncounterDice(disturbed)).toMatchObject({ step: 'terrain', sides: 10 })
    expect(disturbed.pending?.wildernessFollowup).toMatchObject({ faces: [5, 2], searchRoll: 6, npcRerolls: 2 })
    const hounds = play(disturbed, roll(4))
    const group = prompt(hounds)!.encounter!.roster![0]!
    expect(group).toMatchObject({ profile: 'frost-hound', count: 3 })
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      group.profile, group.name[0], group.count, 0, group)
    const won = play(hounds, { type: 'tactical', board }, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, { type: 'confirm' })
    expect(won.journal.at(-1)).toMatchObject({ wilderness: { number: 96 }, faces: [5, 2],
      wildernessSearch: 6, wildernessT2: { face: 4, npcRerolls: 2 } })
  })

  it('reveals the persuasion amulet on a successful search or brings only Skulkrin hunters on failure', () => {
    const hollow = play(replay(throughTerrain('forest')), ...event([1, 2]), checkHut)
    expect(wildernessResult(hollow)?.number).toBe(9)
    const found = play(hollow, supplyCheck(13), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyReview(found)?.loot.persuasionAmulet).toBe(true)
    const hunters = play(hollow, supplyCheck(3), { type: 'supplyCheckRecord' })
    expect(wildernessConflictDice(hunters)).toBeUndefined()
    expect(prompt(hunters)?.encounter?.roster).toMatchObject([{ profile: 'archer', name: ['Caçador Skulkrin', 'Skulkrin Hunter'], count: 1 }])
  })

  it('replays all six Silent Hut branches and records the nested roll without replacing the original d66', () => {
    const opening = replay(hutCommands())
    expect(wildernessResult(opening)?.number).toBe(120)
    const choice = play(opening, { type: 'wildernessChoice' })
    expect(choice.pending).toBeUndefined()
    expect(choice.journal.at(-1)).toMatchObject({ wilderness: { number: 120 }, faces: [6, 5] })
    expect(decodeCommand(enterHut)).toEqual(enterHut)
    const entered = play(opening, enterHut)
    expect(advance(entered, { type: 'roll', face: 7 })).toBeUndefined()
    expect(advance(entered, { type: 'enterSilentHut' })).toBeUndefined()
    expect([1, 2, 3, 4, 5, 6].map(face => wildernessResult(play(entered, roll(face)))?.number))
      .toEqual([32, 40, 52, 67, 76, 85])
    const cache = play(entered, roll(3), checkHut, supplyCheck(17), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyDice(cache)).toEqual([{ kind: 'silver', sides: 6 }, { kind: 'rations', sides: 6 }])
    const found = play(cache, { type: 'rollPool', faces: [5, 3] })
    expect(wildernessSupplyReview(found)?.loot).toMatchObject({ silver: 5, rations: 3 })
    const saved = play(found, { type: 'supplyReview', review: { key: 'secret-cache', hero } }, { type: 'supplyApply', key: 'secret-cache' })
    expect(saved.journal.at(-1)).toMatchObject({ wilderness: { number: 52 }, silentHut: 3, faces: [6, 5], supplyFaces: [5, 3] })
    const empty = play(entered, roll(1), { type: 'beginSupply', members: [hero], actors: [] })
    expect(wildernessSupplyReview(empty)?.loot).toMatchObject({ rations: 0, bandages: 0, silver: 0 })
  })

  it('confirms the hut trap once and opens the d6 bandages only after the Reflex outcome', () => {
    const entered = play(replay(hutCommands()), enterHut, roll(4))
    expect(wildernessHazardSpec(entered)?.title[0]).toBe('A porta armadilhada')
    expect(advance(entered, { type: 'beginSupply', members: [hero], actors: [] })).toBeUndefined()
    const active = play(entered, { type: 'beginHazard', hazard: { name: 'A porta armadilhada', count: 1, sides: 6, faces: [3],
      actors: [{ hero, hp: 8, maxHp: 8, armor: 1, reflex: 10, luck: 3 }] } })
    const survived = play(active, { type: 'checkRoll', roll: { kind: 'hazard', actor: hero, difficulty: 10, d20: 1, adjustment: 0 } },
      { type: 'hazardReview', key: 'hut-trap', survive: [] }, { type: 'confirm' })
    expect(survived.pending?.hazard).toBeUndefined()
    expect(wildernessHazardSpec(survived)).toBeUndefined()
    expect(survived.journal.at(-1)).toMatchObject({ wilderness: { number: 67 }, silentHut: 4, effectKey: 'hut-trap' })
    const loot = play(survived, { type: 'beginSupply', members: [hero], actors: [] }, roll(4))
    expect(wildernessSupplyReview(loot)?.loot.bandages).toBe(4)
    const done = play(loot, { type: 'supplyReview', review: { key: 'hut-bandages', hero } }, { type: 'supplyApply', key: 'hut-bandages' })
    expect(done.pending).toBeUndefined()
    expect(done.journal.slice(-2).map(entry => entry.effectKey)).toEqual(['hut-trap', 'hut-bandages'])
  })

  it('uses ordinary tactics for the hut bands and treats only one hermit patient', () => {
    const opening = hutCommands()
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const hut = play(replay(opening), enterHut)
    const begin: Command = { type: 'beginWildernessConflict', approach: 'continue', actors: [] }
    const skulkrins = play(hut, roll(2), begin, { type: 'rollPool', faces: [1, 6] })
    expect(hasWildernessConflictBattle(skulkrins)).toBe(true)
    expect(prompt(skulkrins)?.encounter?.roster).toMatchObject([{ profile: 'goblin', count: 1 }, { profile: 'archer', count: 1 }])
    const hunters = play(hut, roll(6), begin)
    expect(wildernessConflictDice(hunters)).toMatchObject({ step: 'risk' })
    expect(wildernessConflictDice(play(hunters, roll(2)))).toMatchObject({ step: 'reward' })
    expect(wildernessConflictDice(play(hunters, roll(6)))).toMatchObject({ step: 'roster', count: 2 })

    const hermit = play(hut, roll(5))
    expect(advance(hermit, { type: 'beginSupply', members: [hero, 'rowan'], actors: [] })).toBeUndefined()
    const treated = play(hermit, { type: 'beginSupply', members: ['rowan'], actors: [] }, roll(5))
    expect(wildernessSupplyReview(treated)?.effects).toEqual({ rowan: { hp: 5, fatigue: 0 } })
    const patrol = play(replay(throughTerrain('plains')), ...event([4, 4]), checkHut)
    expect(wildernessResult(patrol)?.number).toBe(79)
    expect(wildernessSupplyReview(play(patrol, supplyCheck(17), { type: 'supplyCheckRecord' }))?.loot.rations).toBe(5)
    expect(wildernessSupplyReview(play(patrol, supplyCheck(4), { type: 'supplyCheckRecord' }))?.loot.rations).toBe(0)
    const spoiledAmbush = play(replay(throughTerrain('mountain')), ...event([5, 5]), begin, roll(1))
    expect(wildernessResult(spoiledAmbush)?.number).toBe(108)
    expect(hasWildernessConflictBattle(spoiledAmbush)).toBe(true)
    expect(requiresOpeningSurprise(spoiledAmbush)).toBe(false)
  })

  it('handles the broken cart’s optional help and records herbs by the T17 result and the current hour', () => {
    const cart = play(replay(throughTerrain('hill')), ...event([1, 5]))
    expect(wildernessResult(cart)?.number).toBe(17)
    expect(play(cart, { type: 'wildernessChoice' }).pending).toBeUndefined()
    const tryCart = play(cart, checkHut)
    const failed = play(tryCart, supplyCheck(4), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyReview(failed)?.effects[hero]?.fatigue).toBe(2)
    const repaired = play(tryCart, supplyCheck(16), { type: 'supplyCheckRecord' }, roll(4))
    expect(wildernessSupplyReview(repaired)?.loot.rations).toBe(4)
    const plants = play(replay(throughTerrain('plains')), ...event([2, 1]), { type: 'beginSupply', members: [hero], actors: [] })
    expect(wildernessResult(plants)?.number).toBe(27)
    const found = play(plants, { type: 'rollPool', faces: [4, 2, 1] })
    expect(wildernessSupplyReview(found)?.loot.herbs).toEqual({ herb: 'sweetflame', quantity: 4 })
    const daylight = play({ ...plants, minute: 7 * 60 }, { type: 'rollPool', faces: [4, 10, 10] })
    expect(wildernessSupplyReview(daylight)).toBeUndefined()
    expect(wildernessSupplyDice(daylight)).toEqual([{ kind: 'herbType', sides: 10 }, { kind: 'herbType', sides: 10 }])
    const rerolled = play(daylight, { type: 'rollPool', faces: [4, 2] })
    expect(wildernessSupplyReview(rerolled)?.loot.herbs).toEqual({ herb: 'frostberry', quantity: 4 })
    expect(rerolled.pending?.wildernessSupply?.previousHerbRolls).toEqual([[10, 10]])
  })

  it('tracks a bloodstained dispatch independently of missions and honors the five-day arrival deadline', () => {
    const opening = [...throughTerrain('hill'), ...event([2, 1])]
    const encounter = replay(opening)
    const take: Command = { type: 'fieldDispatch', action: 'take', hero, key: 'note-soldier' }
    const arrive: Command = { ...take, action: 'arrive' }
    const deliver: Command = { ...take, action: 'deliver' }
    expect(wildernessResult(encounter)?.number).toBe(30)
    expect(play(encounter, { type: 'wildernessChoice' }).fieldDispatches).toBeUndefined()
    const accepted = play(encounter, take)
    expect(accepted.missions).toEqual(encounter.missions)
    expect(accepted.fieldDispatches).toEqual([{ key: take.key, destination: 'hex-30-43', deadline: accepted.minute + fieldDispatchDuration }])
    expect(advance(accepted, deliver)).toBeUndefined()
    const atCapital = play(accepted, travel(accepted.current!, 'hex-30-43', undefined, 300), { type: 'confirm' })
    expect(advance(atCapital, arrive)).toBeUndefined()
    const arrivalReady = play(atCapital, ...check([2, 1]))
    const deadline = accepted.minute + fieldDispatchDuration
    const onTime = play({ ...arrivalReady, minute: deadline }, arrive)
    const lateButArrived = play({ ...onTime, minute: deadline + 60 }, deliver)
    expect(lateButArrived.reputation).toBe(2)
    expect(lateButArrived.journal.at(-1)).toMatchObject({ effectKey: 'deliver-note-soldier' })
    expect(advance(lateButArrived, deliver)).toBeUndefined()
    expect(advance({ ...arrivalReady, minute: deadline + 1 }, deliver)).toBeUndefined()
    const expired = play({ ...arrivalReady, minute: deadline }, { type: 'begin', id: 'rest' }, { type: 'confirm' })
    expect(expired.journal.filter(entry => entry.effectKey === 'expire-note-soldier')).toHaveLength(1)
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Invalid character fixture')
    const choices = parsed.backup.state
    expect(applyFieldDispatch(choices, take.key, false, false)).toBeUndefined()
    const carrying = applyFieldDispatch(choices, take.key, true, false)!
    expect(carriesFieldDispatch(carrying, take.key)).toBe(true)
    expect(applyFieldDispatch(carrying, take.key, true, false)).toBeUndefined()
    const paid = applyFieldDispatch(carrying, take.key, false, false)!
    expect(carriesFieldDispatch(paid, take.key)).toBe(false)
    expect(applyFieldDispatch(paid, take.key, false, false)).toBeUndefined()
    const campaign = { id: 'dispatch', name: 'Dispatch', archived: false, commands: [...opening, take,
      travel(accepted.current!, 'hex-30-43', undefined, 300), { type: 'confirm' } as const, ...check([2, 1]), arrive] }
    const contents = exportCampaign(campaign, { campaigns: [campaign], heroes: [{ id: hero, content: serializeSheet(carrying) }] })
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, contents, () => 'imported-' + ++id)!
    const resumed = replay(imported.campaigns[0]!.commands)
    expect(resumed.fieldDispatches?.[0]?.arrivedAt).toBe(arrivalReady.minute)
    expect(advance(resumed, { ...deliver, hero: 'imported-1' })?.reputation).toBe(2)
  })

  it('interrupts a journey for the lost child and accepts the reward only at the nearest allied settlement', () => {
    const opening = [...throughTerrain('plains'), ...event([3, 3])]
    const found = replay(opening)
    expect(wildernessResult(found)?.number).toBe(51)
    const destination = lostChildDestination(found)!
    const ignore = play({ ...found, reputation: 4 }, { type: 'wildernessChoice' })
    expect(ignore.reputation).toBe(3)
    expect(ignore.lostChildren).toBeUndefined()
    const key = 'lost-child-test'
    const escort: Command = { type: 'lostChild', action: 'escort', key }
    const offered: Command = { type: 'lostChild', action: 'roll', key, face: 7 }
    const finish: Command = { type: 'lostChild', action: 'deliver', key, hero }
    const contract = { kind: 'provisions' as const, id: 'existing-contract', issuer: origin,
      status: 'active' as const, objectiveDone: false, reward: { silver: 20, reputation: 1 } }
    const interrupted = { ...found, missions: [contract], travel: { target: origin, route: icemarkRoute(found.current, origin), distance: 0 } }
    const carrying = play(interrupted, escort)
    expect(carrying.travel).toBeUndefined()
    expect(carrying.missions).toEqual([contract])
    expect(carrying.lostChildren).toEqual([{ key, destination: destination.id }])
    expect(advance(carrying, offered)).toBeUndefined()
    const journey = travel(found.current!, destination.id)
    const unsettled = play(carrying, journey, { type: 'confirm' })
    expect(advance(unsettled, offered)).toBeUndefined()
    const arrived = play(unsettled, ...check([2, 1]))
    expect(arrived.current).toBe(destination.id)
    expect(available(arrived)).not.toContain('travel')
    const settled = play(arrived, offered)
    expect(advance(settled, { ...offered, face: 9 })).toBeUndefined()
    const completed = play(settled, finish)
    expect(completed.reputation).toBe(1)
    expect(completed.journal.at(-1)).toMatchObject({ face: 7, actor: hero, effectKey: 'deliver-' + key })
    expect(available(completed)).toContain('travel')
    expect(advance(completed, finish)).toBeUndefined()
    const campaign = { id: 'child-test', name: 'Escort', archived: false,
      commands: [...opening, escort, journey, { type: 'confirm' } as const, ...check([2, 1]), offered, finish] }
    const encoded = exportCampaign(campaign, { campaigns: [campaign], heroes: [{ id: hero, content: JSON.stringify(sample) }] })
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, encoded, () => 'child-import-' + ++id)!
    const replayed = replay(imported.campaigns[0]!.commands)
    expect(replayed.reputation).toBe(1)
    expect(replayed.journal.at(-1)).toMatchObject({ actor: 'child-import-1', face: 7 })
  })

  it('applies one shared healing die to the paid song or Fatigue to the whole company on refusal', () => {
    const opening = throughTerrain('plains')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const scene = play(replay(opening), ...event([3, 2]))
    expect(wildernessResult(scene)?.number).toBe(49)
    expect(advance(scene, { type: 'wildernessChoice' })).toBeUndefined()
    const supply: Command = { type: 'beginSupply', members: [hero, 'rowan'], actors: [] }
    const refused = play(scene, { ...supply, decline: true })
    expect(wildernessSupplyReview(refused)).toMatchObject({ price: 0, effects: { hazel: { fatigue: 5, hp: 0 }, rowan: { fatigue: 5, hp: 0 } } })
    expect(wildernessSupplyDice(refused)).toEqual([])
    const healed = play(scene, supply, roll(4))
    expect(wildernessSupplyReview(healed)).toMatchObject({ price: 5, effects: { hazel: { fatigue: 0, hp: 4 }, rowan: { fatigue: 0, hp: 4 } } })
    expect(advance(healed, { type: 'supplyReview', review: { key: 'no-payer' } })).toBeUndefined()
    expect(decodeCommand({ ...supply, decline: true })).toEqual({ ...supply, decline: true })
  })

  it('keeps the captain as the only combatant in the accepted mad bandit duel', () => {
    const opening = throughTerrain('mountain')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const found = play(replay(opening), ...event([3, 2]))
    expect(wildernessResult(found)?.number).toBe(54)
    expect(advance(found, { type: 'wildernessChoice', note: 'Ignored' })).toBeUndefined()
    const duel = play(found, { type: 'beginWildernessConflict', approach: 'duel', actors: [] })
    expect(prompt(duel)?.encounter).toMatchObject({ count: 1, roster: [{ profile: 'commander', count: 1 }] })
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }, 'commander', 'Chefe Bandido', 1)
    expect(advance(duel, { type: 'tactical', board: { ...board, heroIds: [1, 2] } })).toBeUndefined()
    const withSpectator = placeParticipant({ ...board, heroIds: [1, 2] }, { type: 'hero', id: 2 }, 0, 0)
    expect(advance(duel, { type: 'tactical', board: { ...withSpectator, heroIds: [1] } })).toBeUndefined()
    const deployed = placeParticipant(board, { type: 'hero', id: 1 }, board.columns - 2, 1)
    const wide = { ...deployed, tokens: deployed.tokens.map(token => token.heroId === 1 ? { ...token, width: 2 } : token) }
    expect(banditWithdrawalOptions(play(duel, { type: 'tactical', board: wide }))).toEqual([1])
    const fought = play(duel, { type: 'tactical', board })
    expect(fought.party).toEqual([hero, 'rowan'])
    expect(fought.pending?.tactical?.heroIds).toEqual([1])
    const defeated = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const victory = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } } as const
    expect(advance(fought, victory)).toBeUndefined()
    const finished = play(fought, { type: 'tactical', board: defeated }, victory, { type: 'confirm' })
    expect(finished.party).toEqual([hero, 'rowan'])
    expect(finished.journal.at(-1)?.detail?.[0]).toContain('demais bandidos fugiram')
  })

  it('tracks individual withdrawal, leaves the hex and restores the surviving mad bandit gang on return', () => {
    const opening = throughTerrain('mountain')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const found = { ...play(replay(opening), ...event([3, 2])), reputation: 4 }
    const battle = play(found, { type: 'beginWildernessConflict', approach: 'refuse', actors: [] })
    expect(prompt(battle)?.encounter).toMatchObject({ count: 5, roster: [{ profile: 'commander', count: 1 }, { profile: 'bandit', count: 4 }] })
    const blank = { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } }
    const party = placeParticipant(placeParticipant(blank, { id: 1, type: 'hero' }, 0, 3), { id: 2, type: 'hero' }, 1, 3)
    const board = addProfileEnemies(addProfileEnemies(party, 'commander', 'Chefe Bandido', 1), 'bandit', 'Bandido', 4)
    const fought = play(battle, { type: 'tactical', board })
    const retreatTo = retreatDestinations(fought, 'event')[0]!.id
    const retreat = { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } } as const
    expect(advance(fought, retreat)).toBeUndefined()
    expect(banditWithdrawalOptions(fought)).toEqual([1])
    const escaped = play(fought, { type: 'banditWithdraw', actor: 1 })
    expect(escaped.pending?.tactical?.heroIds).toEqual([2])
    expect(advance(escaped, { type: 'tactical', board })).toBeUndefined()
    expect(advance(escaped, { type: 'banditWithdraw', actor: 2 })).toBeUndefined()
    const firstDown = escaped.pending!.tactical!
    const marked = { ...firstDown, enemies: firstDown.enemies.map((enemy, index) => index === 1 ? { ...enemy, hp: 0 } : enemy),
      tokens: firstDown.tokens.map(token => token.heroId === 2 ? { ...token, x: 0 } : token) }
    const finished = play(escaped, { type: 'tactical', board: marked }, { type: 'banditWithdraw', actor: 2 }, retreat, { type: 'confirm' })
    expect(finished.current).toBe(retreatTo)
    expect(finished.reputation).toBe(2)
    expect(finished.banditChallenges?.[found.current!]).toEqual({ chief: true, followers: 3 })
    const returned = play(finished, travel(retreatTo, found.current!), { type: 'confirm' })
    expect(available(returned)).toEqual(['event'])
    const rematch = play(returned, { type: 'begin', id: 'event', target: 'wilderness', guided: true },
      { type: 'beginWildernessConflict', approach: 'refuse', actors: [] })
    expect(wildernessResult(rematch)?.number).toBe(54)
    expect(prompt(rematch)?.encounter?.count).toBe(4)
    expect(decodeCommand({ type: 'banditWithdraw', actor: 1 })).toEqual({ type: 'banditWithdraw', actor: 1 })
  })

  it('carries the Treant request through travel, a persistent camp, split axes and one native mace', () => {
    const opening = throughTerrain('forest')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const found = play(replay(opening), ...event([3, 1]))
    expect(wildernessResult(found)?.number).toBe(55)
    expect(play(found, { type: 'wildernessChoice' }).pending).toBeUndefined()
    const camp = treantCampSite(found.current!, 1, 1)!
    const key = 'treant-test'
    const accept = { type: 'treantRequest', action: 'accept', key, distance: 1, direction: 1 } as const
    const battle = { type: 'treantRequest', action: 'battle', key } as const
    const accepted = play(found, accept)
    expect(accepted.treantRequest).toMatchObject({ bandits: 2, camp, origin: found.current })
    expect(advance(accepted, battle)).toBeUndefined()
    const toCamp = travel(found.current!, camp)
    const hops: Command[] = [toCamp, { type: 'confirm' }, ...check([2, 1])]
    const arrived = play(accepted, ...hops)
    const equipped = { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } }
    const board = addProfileEnemies(equipped, 'bandit', 'Bandido', 2)
    const combat = play(arrived, battle, { type: 'tactical', board })
    expect(prompt(combat)?.encounter?.count).toBe(2)
    const victory = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } } as const
    expect(advance(combat, victory)).toBeUndefined()
    const firstDown = { ...board, enemies: board.enemies.map((enemy, index) => index ? enemy : { ...enemy, hp: 0 }) }
    const retreat: Command[] = [{ type: 'tactical', board: firstDown },
      { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, { type: 'confirm' }]
    const held = play(combat, ...retreat, battle)
    expect(held.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual([0, board.enemies[1]!.maxHp])
    const defeated = { ...held.pending!.tactical!, enemies: held.pending!.tactical!.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const clear: Command[] = [{ type: 'tactical', board: defeated }, victory, { type: 'confirm' }]
    const cleared = play(held, ...clear)
    const first = { type: 'treantRequest', action: 'collect', key, hero, amount: 1, collected: 0 } as const
    const second = { ...first, hero: 'rowan', collected: 1 }
    const firstCollected = play(cleared, first)
    expect(advance(firstCollected, first)).toBeUndefined()
    const returnTrip: Command[] = [travel(camp, found.current!), { type: 'confirm' }, ...check([2, 1])]
    const returned = play(firstCollected, second, ...returnTrip)
    const deliver: Extract<Command, { type: 'treantRequest'; action: 'deliver' }> = {
      type: 'treantRequest', action: 'deliver', key, hero: 'rowan', shares: [{ hero, amount: 1 }, { hero: 'rowan', amount: 1 }],
    }
    expect(advance(returned, { ...deliver, shares: [{ hero, amount: 1 }] })).toBeUndefined()
    expect(advance(returned, deliver)?.treantRequest?.delivered).toBe(true)
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Missing test sheet')
    const hazel = collectTreantAxes(parsed.backup.state, first)!
    const rowan = collectTreantAxes(parsed.backup.state, second)!
    expect(carriedAxes(deriveCharacter(hazel))).toBe(1)
    expect(collectTreantAxes(hazel, first)).toBe(hazel)
    expect(carriedAxes(deriveCharacter(deliverTreantAxes(hazel, hero, deliver)!))).toBe(0)
    const paid = deliverTreantAxes(rowan, 'rowan', deliver)!
    expect(carriedAxes(deriveCharacter(paid))).toBe(0)
    expect(deriveCharacter(paid).gear.lines).toContainEqual(expect.objectContaining({ item: expect.objectContaining({ id: 'treant-mace' }), carried: 1 }))
    expect(deliverTreantAxes(paid, 'rowan', deliver)).toBe(paid)
    const commands: Command[] = [...opening, ...event([3, 1]), accept, ...hops, battle, { type: 'tactical', board },
      ...retreat, battle, ...clear, first, second, ...returnTrip]
    const campaign = { id: 'treant-campaign', name: 'Treant', archived: false, commands }
    const library = { campaigns: [campaign], heroes: [{ id: hero, content: serializeSheet(hazel) }, { id: 'rowan', content: serializeSheet(rowan) }] }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'treant-import-' + ++id)!
    expect(replay(imported.campaigns[0]!.commands).treantRequest).toMatchObject({ collected: 2, cleared: true })
  })

  it('draws the tower rune from T27 and keeps it as portable crafting stock once', () => {
    const opening = throughTerrain('mountain')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const scene = play(replay(opening), ...event([2, 6]))
    expect(wildernessResult(scene)?.number).toBe(48)
    expect(play(scene, { type: 'wildernessChoice' }).pending).toBeUndefined()
    expect(wildernessHazardSpec(scene)).toBeUndefined()
    const begin: Command = { type: 'beginSupply', members: [hero, 'rowan'], actors: [{ id: hero, difficulty: 12 }] }
    const test: Command = { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 12, d20: 17, adjustment: 0 } }
    const tested = play(scene, begin, test, { type: 'supplyCheckRecord' })
    expect(wildernessHazardSpec(tested)).toBeUndefined()
    expect(wildernessSupplyDice(tested)).toEqual([{ kind: 'rune', sides: 10 }, { kind: 'rune', sides: 10 }])
    const rolled = play(tested, { type: 'rollPool', faces: [10, 10] })
    const review = { key: 'tower-rune', hero: 'rowan' }
    const outcome = wildernessSupplyReview(rolled)!
    expect(outcome.loot.rune?.id).toBe('true-strike')
    const final = play(rolled, { type: 'supplyReview', review }, { type: 'supplyApply', key: review.key })
    expect(final.journal.at(-1)).toMatchObject({ wilderness: { number: 48 }, percentile: 100, supplyFaces: [10, 10], actor: 'rowan' })
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Missing test sheet')
    const receiver = applyWildernessSupply(parsed.backup.state, 'rowan', outcome, review, false)!
    expect(deriveCharacter(receiver).gear.customItems).toContainEqual(expect.objectContaining({
      name: 'Runa do Golpe Certeiro', note: expect.stringContaining('Icemark T27 · true-strike ·'), carried: 1, slots: 0,
    }))
    expect(applyWildernessSupply(receiver, 'rowan', outcome, review, false)).toBe(receiver)
    const repeat = applyWildernessSupply(receiver, 'rowan', outcome, { ...review, key: 'second-tower-rune' }, true)!
    expect(deriveCharacter(repeat).gear.customItems.filter(item => item.note.startsWith('Icemark T27 · true-strike ·')))
      .toEqual([expect.objectContaining({ quantity: 2, carried: 2 })])
    const ignored = applyWildernessSupply(parsed.backup.state, hero, outcome, review, false)!
    expect(deriveCharacter(ignored).gear.customItems).toEqual(deriveCharacter(parsed.backup.state).gear.customItems)
    const endpoints = [6, 12, 18, 24, 30, 33, 36, 42, 48, 54, 60, 66, 72, 79, 86, 93, 100]
    const ids = endpoints.map(face => runeAt(face)?.id)
    expect(new Set(ids).size).toBe(17)
    expect(endpoints.slice(0, -1).map(face => runeAt(face + 1)?.id)).toEqual(ids.slice(1))
    expect(runeAt(0)).toBeUndefined()
  })

  it('requires all living companions to face the Broken Tower collapse after failed Detect', () => {
    const opening = throughTerrain('mountain')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' })
    const scene = play(replay(opening), ...event([2, 6]))
    const begin: Command = { type: 'beginSupply', members: [hero, 'rowan'], actors: [{ id: hero, difficulty: 12 }] }
    const test: Command = { type: 'checkRoll', roll: { kind: 'wildernessSkill', actor: hero, difficulty: 12, d20: 3, adjustment: 0 } }
    const unstable = play(scene, begin, test, { type: 'supplyCheckRecord' })
    expect(wildernessSupplyReview(unstable)).toBeUndefined()
    expect(wildernessHazardSpec(unstable)?.exposesSearchParty).toBe(true)
    expect(advance(unstable, { type: 'wildernessChoice' })).toBeUndefined()
    const actor = { hp: 7, maxHp: 7, luck: 3, armor: 1, reflex: 11 }
    const hazard = { name: 'Tower collapse', count: 1, sides: 6 as const, faces: [5], actors: [
      { hero, ...actor }, { hero: 'rowan', ...actor },
    ] }
    expect(advance(scene, { type: 'beginHazard', hazard })).toBeUndefined()
    expect(advance(unstable, { type: 'beginHazard', hazard: { ...hazard, actors: hazard.actors.slice(0, 1) } })).toBeUndefined()
    const save = (id: string, d20: number): Command =>
      ({ type: 'checkRoll', roll: { kind: 'hazard', actor: id, difficulty: actor.reflex, d20, adjustment: 0 } })
    const faced = play(unstable, { type: 'beginHazard', hazard }, save(hero, 16), save('rowan', 3),
      { type: 'hazardReview', key: 'tower-collapse', survive: [] })
    expect(hazardEffects(faced.pending!.hazard!)).toEqual([expect.objectContaining({ hero: 'rowan', hp: 7, nextHp: 3 })])
    const final = play(faced, { type: 'confirm' })
    expect(final.pending).toBeUndefined()
    expect(final.journal.at(-1)).toMatchObject({ wilderness: { number: 48 },
      supplyChecks: [{ actor: hero, d20: 3 }], hazard: { faces: [5], members: [{ harm: 0 }, { harm: 4 }] } })
  })

  it('resolves the Whispering Stones independently and preserves their brief condition until the party continues', () => {
    const opening = throughTerrain('plains')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' }, { type: 'link', hero: 'sage' })
    const scene = play(replay(opening), ...event([3, 1]))
    expect(wildernessResult(scene)?.number).toBe(47)
    expect(play(scene, { type: 'wildernessChoice' }).pending).toBeUndefined()
    const begin: Command = { type: 'beginSupply', members: [hero, 'sage'], actors: [{ id: hero, difficulty: 13 }, { id: 'sage', difficulty: 12 }] }
    const will = (actor: string, difficulty: number, d20: number): Command =>
      ({ type: 'checkRoll', roll: { kind: 'wildernessWill', actor, difficulty, d20, adjustment: 0 } })
    const record = { type: 'supplyCheckRecord' } as const
    const ready = play(scene, begin, will(hero, 13, 17), record)
    expect(wildernessSupplyReview(ready)).toBeUndefined()
    expect(advance(ready, will('rowan', 12, 1))).toBeUndefined()
    const tested = play(ready, will('sage', 12, 1), record)
    expect(wildernessSupplyDice(tested)).toEqual([
      { kind: 'stoneHealing', sides: 10, actor: hero }, { kind: 'stoneLoss', sides: 3, actor: 'sage' },
    ])
    expect(advance(tested, { type: 'rollPool', faces: [8, 4] })).toBeUndefined()
    const rolled = play(tested, { type: 'rollPool', faces: [8, 3] })
    const outcome = wildernessSupplyReview(rolled)!
    expect(outcome.effects).toEqual({ hazel: { hp: 8, stoneSleep: true }, sage: { hp: -3 } })
    const parsed = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in parsed)) throw new Error('Missing test sheet')
    const choices = { ...parsed.backup.state, tracking: { ...parsed.backup.state.tracking, hp: 1, conditions: [{ id: 'sickened' as const, note: 'Previous encounter' }] } }
    const review = { key: 'whispering-stones' }
    const healed = applyWildernessSupply(choices, hero, outcome, review, false)!
    expect(healed.tracking?.hp).toBe(deriveCharacter(choices).hp)
    expect(healed.tracking?.conditions?.map(condition => condition.id)).toEqual(['sickened', 'unconscious'])
    expect(applyWildernessSupply(healed, hero, outcome, review, false)).toBe(healed)
    expect(applyWildernessSupply(choices, 'sage', outcome, review, false)?.tracking?.hp).toBe(0)
    expect(endStoneSleep(healed, review.key).tracking?.conditions).toEqual(choices.tracking.conditions)
    expect(endStoneSleep(healed, 'different-source')).toBe(healed)
    const apply: Command = { type: 'supplyApply', key: review.key }
    const recover: Command = { type: 'recoverStoneTouch', key: review.key }
    const resolved = play(rolled, { type: 'supplyReview', review }, apply)
    expect(resolved.pending?.wildernessSupply?.stoneRecovery).toBe(true)
    expect(advance(resolved, apply)).toBeUndefined()
    expect(advance(resolved, { ...recover, key: 'different-source' })).toBeUndefined()
    const finished = play(resolved, recover)
    expect(finished.pending).toBeUndefined()
    expect(finished.minute).toBe(scene.minute)
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 47 }, supplyFaces: [8, 3] })
    const campaign = { id: 'stone-campaign', name: 'Stones', archived: false,
      commands: [...opening, ...event([3, 1]), begin, will(hero, 13, 17), record, will('sage', 12, 1), record,
        { type: 'rollPool', faces: [8, 3] } as const, { type: 'supplyReview', review } as const, apply] }
    const library = { campaigns: [campaign], heroes: [
      { id: hero, content: serializeSheet(healed) }, { id: 'rowan', content: serializeSheet(choices) },
      { id: 'sage', content: serializeSheet(applyWildernessSupply(choices, 'sage', outcome, review, false)!) },
    ] }
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, exportCampaign(campaign, library), () => 'stone-import-' + ++id)!
    const resumed = replay(imported.campaigns[0]!.commands)
    expect(resumed.pending?.wildernessSupply?.stoneRecovery).toBe(true)
    expect(resumed.pending?.wildernessSupply?.members).toEqual(['stone-import-1', 'stone-import-3'])
    expect(play(resumed, recover).pending).toBeUndefined()
    const importedSheet = readCharacterBackup(imported.heroes[0]!.content)
    if (!('backup' in importedSheet)) throw new Error('Missing imported sheet')
    expect(endStoneSleep(importedSheet.backup.state, review.key).tracking?.conditions).toEqual(choices.tracking.conditions)
    expect(decodeCommand(recover)).toEqual(recover)
  })

  it('uses the Silent Pool for chosen drinkers only, with individual healing or Will Saves', () => {
    const opening = throughTerrain('forest')
    opening.splice(2, 0, { type: 'link', hero: 'rowan' }, { type: 'link', hero: 'sage' })
    const pool = play(replay(opening), ...event([2, 4]))
    expect(wildernessResult(pool)?.number).toBe(39)
    expect(play(pool, { type: 'wildernessChoice' }).pending).toBeUndefined()
    const participants = [{ id: hero, difficulty: 13 }, { id: 'sage', difficulty: 12 }]
    const drinking = play(pool, { type: 'beginSupply', members: [hero, 'sage'], actors: participants })
    const will = (actor: string, difficulty: number, d20: number): Command => ({ type: 'checkRoll', roll: { kind: 'wildernessWill', actor, difficulty, d20, adjustment: 0 } })
    expect(advance(drinking, will(hero, 13, 1))).toBeUndefined()
    for (const face of [1, 2, 3, 4, 5]) {
      const safe = play(drinking, roll(face))
      expect(wildernessSupplyDice(safe)).toEqual([{ kind: 'healing', sides: 6 }, { kind: 'healing', sides: 6 }])
      expect(advance(safe, will(hero, 13, 1))).toBeUndefined()
      const healed = play(safe, { type: 'rollPool', faces: [3, 2] })
      expect(wildernessSupplyReview(healed)?.effects).toEqual({ hazel: { fatigue: 0, hp: 3, sickened: undefined }, sage: { fatigue: 0, hp: 2, sickened: undefined } })
    }
    const venom = play(drinking, roll(6))
    expect(advance(venom, will('rowan', 12, 1))).toBeUndefined()
    const tested = play(venom, will(hero, 13, 1), { type: 'supplyCheckRecord' }, will('sage', 12, 20), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyReview(tested)?.effects).toEqual({ hazel: { fatigue: 0, hp: 0, sickened: true }, sage: { fatigue: 0, hp: 0, sickened: undefined } })
    const finished = play(tested, { type: 'supplyReview', review: { key: 'pool-water' } }, { type: 'supplyApply', key: 'pool-water' })
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 39 }, supplyWater: { face: 6, members: [hero, 'sage'] } })
  })

  it('keeps the paid minstrels with the company until the end of the day', () => {
    const scene = play(replay(throughTerrain('plains')), ...event([1, 6]))
    expect(wildernessResult(scene)?.number).toBe(16)
    expect(play(scene, { type: 'wildernessChoice' }).wildernessMinstrelsUntil).toBeUndefined()
    const prepared = play(scene, { type: 'beginSupply', members: [hero], actors: [] }, roll(7))
    expect(wildernessSupplyReview(prepared)).toMatchObject({ price: 5, effects: { hazel: { fatigue: -7 } } })
    expect(advance(prepared, { type: 'supplyReview', review: { key: 'no-payer' } })).toBeUndefined()
    const paid = play(prepared, { type: 'supplyReview', review: { key: 'minstrels', hero } }, { type: 'supplyApply', key: 'minstrels' })
    const until = paid.wildernessMinstrelsUntil!
    expect(until).toBeGreaterThan(paid.minute)
    expect(play({ ...paid, minute: until - 1 }, { type: 'begin', id: 'rest' }, { type: 'confirm' }).wildernessMinstrelsUntil).toBeUndefined()
  })

  it('resolves the cairn with one Might check and preserves the published T11 gap', () => {
    const cairn = play(replay(throughTerrain('hill')), ...event([1, 3]))
    expect(wildernessResult(cairn)?.number).toBe(13)
    expect(play(cairn, { type: 'wildernessChoice' }).pending).toBeUndefined()
    const prepared = play(cairn, checkHut)
    const failed = play(prepared, supplyCheck(3), { type: 'supplyCheckRecord' })
    expect(wildernessSupplyReview(failed)?.effects[hero]?.fatigue).toBe(2)
    expect(wildernessSupplyDice(failed)).toEqual([])
    const rolls = play(prepared, supplyCheck(20), { type: 'supplyCheckRecord' }, { type: 'rollPool', faces: [2, 9] })
    expect(rolls.pending?.wildernessSupply?.equipmentMisses).toBe(1)
    expect(wildernessSupplyReview(rolls)).toBeUndefined()
    const found = play(rolls, { type: 'rollPool', faces: [4, 7] })
    expect(wildernessSupplyReview(found)?.loot.equipment?.key).toBe('T11-pickaxe')
    expect(advance(found, { type: 'supplyReview', review: { key: 'cairn-no-carrier' } })).toBeUndefined()
    const finished = play(found, { type: 'supplyReview', review: { key: 'cairn-pickaxe', hero } }, { type: 'supplyApply', key: 'cairn-pickaxe' })
    expect(finished.journal.at(-1)).toMatchObject({ wilderness: { number: 13 }, supplyFaces: [4, 7], supplyEquipmentMisses: 1 })
    expect(advance(finished, { type: 'supplyApply', key: 'cairn-pickaxe' })).toBeUndefined()
  })

  it('replays a roadside market quote with the imported seller and settles only once', () => {
    const opening = [...throughTerrain('plains'), ...event([2, 3])]
    const quote = { type: 'roadMarketQuote', hero, item: 'dagger', name: ['Adaga', 'Dagger'], origin: 'used', face: 4 } as const
    const sale = { type: 'roadMarketSale', key: 'market-sale' } as const
    const market = replay(opening)
    expect(wildernessResult(market)?.number).toBe(34)
    expect(advance(market, { ...quote, origin: 'gathered' })).toBeUndefined()
    expect(roadMarketSaleSilver({ ...quote, origin: 'crafted', face: 9 })).toBe(9)
    expect(roadMarketSaleSilver({ ...quote, origin: 'gathered', face: undefined })).toBe(3)
    const sheet = readCharacterBackup(JSON.stringify(sample))
    if (!('backup' in sheet)) throw new Error('Invalid character fixture')
    expect(applyRoadMarketSale(sheet.backup.state, { ...quote, item: 'not-carried' })).toBeUndefined()
    const campaign = { id: 'market', name: 'Caravan', archived: false, commands: [...opening, quote] }
    const contents = exportCampaign(campaign, { campaigns: [campaign], heroes: [{ id: hero, content: JSON.stringify(sample) }] })
    let id = 0
    const imported = importCampaign({ campaigns: [], heroes: [] }, contents, () => 'imported-' + ++id)!
    const pending = replay(imported.campaigns[0]!.commands)
    expect(pending.pending?.roadMarketQuote).toMatchObject({ hero: 'imported-1', face: 4 })
    const sold = play(pending, sale)
    expect(sold.journal.at(-1)).toMatchObject({ effectKey: 'market-sale', actor: 'imported-1', face: 4 })
    expect(advance(sold, sale)).toBeUndefined()
    expect(play(sold, { type: 'wildernessChoice' }).pending).toBeUndefined()
  })

  it('uses the ordered d66 and every terrain column in T16', () => {
    expect(['plains', 'mountain', 'hill', 'forest'].map(terrain =>
      icemarkWildernessEvent(terrain as HuntTerrain, [1, 1])?.number)).toEqual([1, 5, 6, 4])
    expect(icemarkWildernessEvent('mountain', [4, 6])).toMatchObject({ number: 125, page: 316 })
    expect(icemarkWildernessEvent('mountain', [6, 4])?.number).toBe(113)
    expect(icemarkWildernessEvent('hill', [5, 6])?.number).toBe(41)
    expect(icemarkWildernessEvent('forest', [1, 7])).toBeUndefined()
  })

  it('persists the woods detour through a partial leg, and stops after one new hex', () => {
    const commands = [...throughTerrain('forest'), ...event([1, 1])]
    const drawn = replay(commands)
    expect(wildernessResult(drawn)?.number).toBe(4)
    expect(advance(drawn, { type: 'cancel' })).toBeUndefined()
    expect(advance(drawn, { type: 'confirm' })).toBeUndefined()
    expect(advance(drawn, { type: 'wildernessChoice', fey: true })?.wildernessWander).toBeUndefined()
    const wandering = play(drawn, { type: 'wildernessChoice' })
    const [forced, other] = wildernessWanderRoutes(wandering)
    expect(advance(wandering, travel(wandering.current!, other!.destination))).toBeUndefined()
    expect(advance(wandering, travel(wandering.current!, other!.destination, forced!.face))).toBeUndefined()
    const short = play(wandering, travel(wandering.current!, forced!.destination, forced!.face, 1))
    expect(advance(short, { type: 'cancel' })).toBeUndefined()
    const partial = play(short, { type: 'confirm' }, ...check([2, 1]))
    expect(partial).toMatchObject({ current: wandering.current, wildernessWander: { face: forced!.face },
      travel: { target: forced!.destination } })
    const arrived = play(partial, travel(wandering.current!, forced!.destination, forced!.face), { type: 'confirm' })
    expect(arrived.current).toBe(forced!.destination)
    expect(arrived.travel).toBeUndefined()
    expect(arrived.wildernessWander).toBeUndefined()
    expect(arrived.journal.at(-1)?.wanderFace).toBe(forced!.face)
  })

  it('restores a named ruin from commands and uses T33/T38 with its published spiders', () => {
    const commands = [...throughTerrain('hill'), ...event([5, 6]), { type: 'wildernessChoice', name: 'Arco da Névoa' } as const]
    const decoded = (JSON.parse(JSON.stringify(commands)) as unknown[]).map(decodeCommand)
    expect(decoded.every(Boolean)).toBe(true)
    const found = replay(decoded.filter((command): command is Command => !!command))
    expect(locationFor(found, found.current)).toMatchObject({ name: ['Arco da Névoa', 'Arco da Névoa'], discoveredRuin: true, kind: 'site' })
    expect(found.journal.at(-1)?.wilderness).toEqual({ number: 41, page: 285 })
    expect(available(found)).toContain('enter')
    const entrance = play(found, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 })
    expect(entrance.pending?.survey?.overviewTable).toBe('T33')
    const shape = play(entrance, { type: 'roll', face: 1 }, { type: 'roll', face: 1 })
    expect(dungeonRoll(shape)).toEqual({ key: 'size', count: 4, sides: 6 })
    const creatures = play(shape, { type: 'rollPool', faces: [6, 6, 6, 6] }, { type: 'roll', face: 1 }, { type: 'roll', face: 1 })
    expect(prompt(creatures)?.encounter?.roster).toEqual([{ name: ['Aranha de Icemark', 'Icemark spider'], profile: 'spider-giant', count: 1 }])
  })

  it('uses the shared hazard review for T16 avalanche even after a different base complication', () => {
    const base = replay(throughTerrain('mountain'))
    const drawn = play({ ...base, travelCheck: { ...base.travelCheck!, code: 14 } }, ...event([1, 1]))
    const faced = play(drawn, { type: 'beginHazard', hazard: { name: 'Avalanche', count: 1, sides: 6, avalanche: true,
      faces: [4], actors: [{ hero, hp: 6, maxHp: 6, armor: 1, reflex: 10, luck: 0 }] } })
    expect(faced.pending?.hazard?.faces).toEqual([4])
    const recorded = play(faced, { type: 'checkRoll', roll: { kind: 'hazard', actor: hero, difficulty: 10, d20: 2, adjustment: 0 } },
      { type: 'hazardReview', key: 'avalanche-test', survive: [] }, { type: 'confirm' })
    expect(recorded.journal.at(-1)).toMatchObject({ faces: [1, 1], wilderness: { number: 5, page: 273 },
      hazard: { faces: [4], members: [{ hero, harm: 3 }] } })
    expect(recorded.weather).toEqual([])
  })

  it('clears only orientation checks begun before the hired scout expires', () => {
    const drawn = replay([...throughTerrain('mountain'), ...event([4, 6])])
    expect(advance(drawn, { type: 'wildernessChoice', payer: 'stranger', key: 'test' })).toBeUndefined()
    const hired = play(drawn, { type: 'wildernessChoice', payer: hero, key: 'scout-test' })
    expect(hired.wildernessScoutUntil).toBe(1440)
    expect(hired.journal.at(-1)).toMatchObject({ actor: hero, effectKey: 'scout-test' })
    const travelCheck = { from: hired.current!, pace: 'normal' as const }
    const crossingMidnight = { ...hired, minute: 1440, travelCheck }
    expect(play(crossingMidnight, ...check([1, 2])).eventDue).toBe(false)
    expect(play(crossingMidnight, ...check([1, 5])).travelCheck?.code).toBe(15)
    expect(play({ ...crossingMidnight, minute: 1800 }, ...check([1, 2])).travelCheck?.code).toBe(12)
  })
})

describe('Icemark T2 at night', () => {
  const nightStart: Command = { type: 'begin', id: 'event', target: 'night', companySize: 1, geographicRetreat: true, guided: true }
  const d10 = (face: number): Command => ({ type: 'roll', face })
  const draw = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const nightJourney = () => {
    const [start, link, ...journey] = throughTerrain('hill')
    const rest: Command[] = [{ type: 'begin', id: 'rest' }, { type: 'confirm' }]
    return [start!, link!, ...rest, ...rest, ...rest, ...journey]
  }

  it('uses the quarter of departure and selects every published Night row', () => {
    const arrival = replay(nightJourney())
    expect(arrival.minute).toBe(1800)
    expect(nightTravelEncounter(arrival)).toBe(true)
    expect(nightTravelEncounter({ ...arrival, minute: 1440 })).toBe(false)
    expect(nightTravelEncounter({ ...arrival, current: origin })).toBe(false)
    expect(Array.from({ length: 10 }, (_, index) => nightKind(index + 1))).toEqual([
      'mosqkrins', 'wolves', 'nightleeches', 'nightleeches', 'undead', 'undead', 'undead', 'wolfshadows', 'wolfshadows', 'wolfshadows',
    ])
    expect(advance({ ...arrival, minute: 1440 }, nightStart)).toBeUndefined()
    const begun = play(arrival, nightStart)
    expect(procedureDieSides(begun, begun.pending!)).toBe(10)
    expect(advance(begun, d10(11))).toBeUndefined()
  })

  it('rolls N+2 Mosqkrins, locks the row, and restores the exact variants after export', () => {
    const commands = [...nightJourney(), nightStart, d10(1), draw([1, 8, 9, 10, 4])]
    const stored = JSON.parse(JSON.stringify(commands)) as unknown[]
    const decoded = stored.map(decodeCommand)
    expect(decoded.every(Boolean)).toBe(true)
    const active = replay(decoded.filter((command): command is Command => !!command))
    expect(prompt(active)?.encounter?.roster).toMatchObject([
      { profile: 'mosqkrin', count: 3 }, { profile: 'mosqkrin-venom', count: 2 },
    ])
    expect(advance(active, { type: 'cancel' })).toBeUndefined()
    expect(advance(active, d10(8))).toBeUndefined()
  })

  it('rolls only unfilled pack slots and persists a named Undead defeat', () => {
    const base = replay(nightJourney())
    const wolves = play(base, nightStart, d10(2), draw([9, 9, 10]))
    expect(procedureDice(wolves, wolves.pending!)).toBe(1)
    expect(prompt(play(wolves, d10(8)))?.encounter?.roster).toMatchObject([
      { profile: 'wolf-icemark-leader', count: 1 }, { profile: 'wolf-icemark', count: 1 }, { profile: 'wolf-icemark-dire', count: 1 },
    ])
    const drawName = play(base, nightStart, d10(7), draw([6, 9, 10]))
    expect(procedureDieSides(drawName, drawName.pending!)).toBe(6)
    const composed = play(drawName, d10(1))
    const roster = prompt(composed)!.encounter!.roster!
    const board = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } })
    const named = roster.find(group => group.namedId)!
    const fighting = play(composed, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(fighting, victory)).toBeUndefined()
    const fallen = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const finish = play(fighting, { type: 'tactical', board: fallen }, victory, { type: 'confirm' })
    expect(finish.namedWarbands?.[named.namedId!]?.defeatedAt).toBe(finish.minute)
    expect(finish.journal.at(-1)).toMatchObject({ face: 7, night: true, warband: { followers: [6, 9, 10], names: [1] } })
    expect(finish.travelCheck).toBeUndefined()
  })
})

describe('Icemark Mist', () => {
  const command: Command = { type: 'begin', id: 'event', guided: true, trackWeather: true, trackMist: true }
  const arrive = (terrain: HuntTerrain) => [...throughTerrain(terrain).slice(0, -3), ...check([1, 3])]
  const clear: Command = { type: 'confirm' }

  it('creates local Mist with automatic Cd6 → Cd4 expiration and preserves old obscurement', () => {
    const arrival = replay(arrive('plains'))
    const fog = play(arrival, command, clear)
    expect(fog.weather).toEqual([{ origin: arrival.current, affected: [arrival.current], code: 13,
      sides: 6, next: arrival.minute + 360, mist: true }])
    expect(mistHindersHero(fog, hero)).toBe(true)
    const enrolled = play(fog, { type: 'iceguardStatus', hero, iceguard: true })
    expect(mistHindersHero(enrolled, hero)).toBe(false)
    expect(advance(replay(arrive('forest')), command)).toBeUndefined()
    expect(icemarkMistAt({ ...fog, inside: true })).toBe(false)
    const weakened = play({ ...fog, minute: fog.minute + 360 }, { type: 'weatherRolls', faces: [1] })
    expect(weakened.weather[0]).toMatchObject({ sides: 4, mist: true })
    const dispersed = play({ ...weakened, minute: weakened.minute + 360 }, { type: 'weatherRolls', faces: [1] })
    expect(icemarkMistAt(dispersed)).toBe(false)
    const legacy = play(arrival, { type: 'begin', id: 'event', guided: true, trackWeather: true }, clear)
    expect(legacy.weather[0]?.mist).toBeUndefined()
    expect(icemarkMistAt(legacy)).toBe(false)
  })

  it('gives Mist priority over Night and generates N without an extra encounter roll', () => {
    const fog = play(replay(arrive('plains')), command, clear, { type: 'link', hero: 'lia' })
    const retained = play({ ...fog, minute: 1800 }, { type: 'weatherRolls', faces: [2, 2, 2] })
    const arrival = { ...retained, eventDue: true, travelCheck: { from: origin, pace: 'normal' as const, code: 11 } }
    expect(nightTravelEncounter(arrival)).toBe(false)
    expect(mistTravelEncounter(arrival)).toBe(true)
    const battle = play(arrival, { type: 'begin', id: 'event', target: 'mist', companySize: 2, geographicRetreat: true })
    expect(prompt(battle)?.encounter?.roster).toMatchObject([{ profile: 'mistblood', count: 2, undead: true }])
    expect(procedureDice(battle, battle.pending!)).toBe(0)
    expect(advance(battle, { type: 'roll', face: 3 })).toBeUndefined()
    expect(advance(battle, clear)).toBeUndefined()
  })

  it('uses N−1 for #46, including zero for a lone traveler, and restores a saved combat', () => {
    const base = replay(throughTerrain('plains'))
    const begins = (companySize: number): Command[] => [
      { type: 'begin', id: 'event', target: 'wilderness', guided: true, companySize, geographicRetreat: true },
      { type: 'rollPool', faces: [2, 6] },
    ]
    const solo = play(base, ...begins(1), { type: 'wildernessChoice' })
    expect(icemarkMistAt(solo)).toBe(true)
    expect(solo.journal.at(-1)?.wilderness?.number).toBe(46)
    const commands: Command[] = [{ type: 'link', hero: 'lia' }, ...throughTerrain('plains'), ...begins(2)]
    const drawn = replay(commands)
    expect(prompt(drawn)?.encounter?.roster).toMatchObject([{ profile: 'mistblood', count: 1 }])
    expect(mistHindersHero(drawn, hero)).toBe(true)
    expect(advance(drawn, { type: 'wildernessChoice', note: 'Ignored the encounter' })).toBeUndefined()
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } },
      'mistblood', 'Sangue da Névoa', 1, 0, { undead: true })
    const saved = decodeCommand(JSON.parse(JSON.stringify({ type: 'tactical', board })))!
    const resumed = replay([...commands, saved])
    expect(resumed.pending?.tactical?.enemies[0]).toMatchObject({ hp: 10, armor: 1 })
    const won = play(resumed, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } })
    expect(advance(won, clear)).toBeUndefined()
    const spoils = play(won, { type: 'mistSpoils', faces: [6] })
    expect(advance(spoils, { type: 'mistSpoils', faces: [2] })).toBeUndefined()
    expect(advance(spoils, { type: 'tactical', board })).toBeUndefined()
    const resolved = play(spoils, { type: 'mistLoot', hero }, clear)
    expect(resolved.journal.at(-1)).toMatchObject({ mistSpoils: [6], actor: hero })
    expect(resolved.journal.at(-1)?.detail?.[0]).toContain('1 × Fragmento de Névoa Viva')
    expect(resolved.weather[0]?.mist).toBe(true)
    expect(resolved.pending).toBeUndefined()
    const legacy = play(base, ...event([2, 6]), { type: 'wildernessChoice', note: 'Recorded at the table' })
    expect(legacy.weather).toEqual([])
  })
})
