import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { initialDecisions } from '@vagabond/domain/choices'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'
import { gmCreatureActions, gmHeroActions, gmInGeometricRange } from '@vagabond/domain/gm-action-range'
import { gmEncounterCreatures } from '@vagabond/rulebook/gm-creatures'
import { gmIcemarkProfiles, gmReferenceProfiles } from '@vagabond/rulebook/gm-reference-profiles'
import { gmDeclareRush, gmLiveMovementLeg, gmMovementCells, gmMoveTrackedPawn, gmParticipantMovement, gmResetMovement, newGmMovement } from '@vagabond/domain/gm-movement'
import { gmCreatureSpeeds } from '@vagabond/domain/gm-speed'
import { gmComboParts, gmEnemyAdvice, gmEnemyZone, gmOppositionTargets } from '@vagabond/domain/gm-opposition'
import { gmActionConsequences, gmApplyResolution, gmMatchingRecipient, gmResistanceHints, gmResolutionPreview, gmResolutionRecipients, newGmResolution } from '@vagabond/domain/gm-resolution'
import { gmFinishEffect, gmMoraleStatus, gmRecordMorale, gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import { gmCreatureFootprint, gmFitFootprint, gmFlankers, gmPlaceSizedParticipant, gmSizeFootprint } from '@vagabond/domain/gm-size'
import { gmBackup, gmHeroAppearance, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { gmActionField } from '../apps/web/src/sheet/gm-map-geometry'
import { addProfileEnemies } from '../apps/web/src/sheet/GmEnemies'
import { advancedPlayClass } from './fixtures/class-play'

const enemy = (id: number, profileId: string): GmEnemy =>
  ({ id, profileId, name: profileId, hp: 8, maxHp: 8, armor: 0, morale: 8, conditions: [], attacks: '' })
const hero: GmHero = {
  id: 1, name: 'Iara', ancestry: '', heroClass: '', notes: '', archived: false, hp: 8, maxHp: 8,
  armor: 1, level: 2, speed: 6, saves: { fortitude: 12, reflex: 13, will: 15 }, conditions: [], ...gmHeroAppearance(),
  combat: { attacks: [], spells: [], luck: 3, perks: ['skirmisher', 'treads-lightly', 'cat-like-reflexes', 'climber'], fatigue: 3, modes: ['climb'], modifiers: [] },
}
const token = (id: number, x: number, y: number, kind: GmToken['kind'], link = {}): GmToken =>
  ({ id, x, y, kind, color: 'ink', symbol: 'initials', name: String(id), ...link })

function encounterFixture(profile = 'bat-giant') {
  const table = initialGmTable()
  const encounter = table.sessions[0].encounters[0]
  const actor = enemy(1, profile)
  table.heroes = [hero]
  encounter.heroIds = [hero.id]
  encounter.enemies = [actor]
  encounter.tokens = [token(1, 0, 0, 'enemy', { enemyId: 1 }), token(2, 1, 1, 'hero', { heroId: 1 })]
  return { table, encounter, actor }
}

describe('assistência tática Vagabond', () => {
  const ancestralCasting = [
    ['elf', 'aqua', 'elf'], ['harpy', 'charm'], ['fiend', 'gas', 'ancestry'], ['fiend', 'frostburn', 'ancestry'],
    ['fiend', 'burn', 'ancestry'], ['water-kindled', 'aqua'], ['flame-kindled', 'burn'], ['frost-kindled', 'freeze'],
    ['spark-kindled', 'zap'], ['acid-kindled', 'goop'], ['air-kindled', 'gust'],
  ] as const
  it.each(ancestralCasting.flatMap(([ancestry, spell, slot]) =>
    (['druid', 'barbarian'] as const).map((heroClass) => ({ ancestry, spell, slot, heroClass }))))(
    'mantém a perícia ancestral de $ancestry/$spell com $heroClass após exportar a mesa', ({ ancestry, spell, slot, heroClass }) => {
      const { table } = encounterFixture()
      const base = advancedPlayClass(heroClass, 1)
      const elven = ancestry === 'elf'
      const decisions = { ...base, ancestry,
        ...(elven && { ancestryTraining: 'finesse' as const, trainings: { 0: 'brawl' as const, 1: 'craft' as const } }),
        spells: { ...(slot && { [slot]: spell }), ...(heroClass === 'druid' && { 'class-1': 'babble' }) } }
      const defaults = deriveCharacter(decisions)
      expect(elven ? defaults.elfSkill : defaults.ancestryCastSkill).toBe(heroClass === 'druid' ? 'survival' : undefined)
      const sheet = deriveCharacter({ ...decisions, ...(elven ? { elfSkill: 'craft' } : { ancestryCastSkill: 'brawl' }) })
      table.heroes = [{ ...hero, combat: gmHeroCombat(sheet) }]
      const [copy] = readGmBackup(gmBackup(table))!.heroes
      const action = gmHeroActions(copy, 'touch').find(({ id }) => id === `spell-${spell}`)
      expect(action?.notes?.[0][0]).toContain(ancestry === 'elf' ? 'Conjurar: Ofício · 14' : 'Conjurar: Briga · 12')
      if (heroClass === 'druid') expect(copy.combat?.castCheck?.names[1]).toBe('Survival')
      if (ancestry === 'fiend' || ancestry.endsWith('-kindled')) {
        expect(action?.notes?.some(([pt]) => pt.includes('entrega: −1 Mana'))).toBe(true)
      }
    })

  it('leva o Voo de Harpia ativo para a Mesa quando as regras da ficha permitem', () => {
    const choices = { ...advancedPlayClass('barbarian', 1), ancestry: 'harpy', ancestryCastSkill: 'performance',
      resistance: '', perks: {}, purchases: [{ id: 'dagger', quantity: 5 }] } as const
    const base = { ...choices, purchases: [...choices.purchases] }
    const tracking = { ...base.tracking, concentration: ['ability-harpy-flight'] }
    const free = deriveCharacter(base)
    const handsOccupied = deriveCharacter({ ...base, weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] })
    expect(gmHeroCombat(free).modes).not.toContain('fly')
    expect(gmHeroCombat(free, tracking).modes).toContain('fly')
    expect(gmHeroCombat(handsOccupied, tracking).modes).not.toContain('fly')
    expect(gmParticipantMovement({ ...token(1, 0, 0, 'hero'), movementMode: 'fly' },
      { ...hero, combat: gmHeroCombat(free, tracking) }).chosen).toBe('fly')
  })

  it('mantém Conjuração de classe, magia temporária e cópias antigas sem inventar testes', () => {
    const sheet = deriveCharacter({ ...initialDecisions, ancestry: 'fiend', heroClass: 'wizard', spells: { ancestry: 'gas' },
      tracking: { temporarySpells: ['freeze'] } })
    const { table } = encounterFixture()
    const combat = gmHeroCombat(sheet)
    table.heroes = [{ ...hero, combat }, { ...hero, id: 2, combat: { ...combat, spellCasting: undefined } }]
    const [modern, legacy] = readGmBackup(gmBackup(table))!.heroes
    const actions = gmHeroActions(modern, 'touch')
    expect(actions.find(({ id }) => id === 'spell-gas')?.notes?.[0][1]).toContain('Cast: Arcana')
    expect(actions.find(({ id }) => id === 'spell-freeze')?.notes).toContainEqual(
      ['Feitiço temporário na ficha copiada.', 'Temporary spell on the copied sheet.'])
    expect(gmHeroActions(legacy, 'touch').find(({ id }) => id === 'spell-gas')?.notes).toHaveLength(1)
  })

  it('mantém duas opções de Conjuração no mesmo feitiço e o desconto de apenas uma delas', () => {
    const base = advancedPlayClass('druid', 1)
    const sheet = deriveCharacter({ ...base, ancestry: 'elf', elfSkill: 'craft',
      rulings: { 'spell-overlap': 'class-replacement' },
      spells: { ...base.spells, elf: 'polymorph', 'class-replacement': 'freeze' } })
    const action = gmHeroActions({ ...hero, combat: gmHeroCombat(sheet) }, 'touch').find(({ id }) => id === 'spell-polymorph')
    expect(action?.notes?.slice(0, 2).map(([, en]) => en)).toEqual([
      expect.stringMatching(/^Cast: Survival · \d+$/),
      expect.stringMatching(/^Cast: Craft · \d+ · −1 Mana$/),
    ])
  })

  it('leva regras situacionais da classe ao teste sem aplicar Vantagem automaticamente', () => {
    const { encounter, actor } = encounterFixture()
    const sheet = deriveCharacter(advancedPlayClass('revelator', 10))
    const combat = gmHeroCombat(sheet)
    const [target] = gmResolutionRecipients(encounter, [{ ...hero, combat }], actor.id)
    const action = gmCreatureActions(actor)[0]
    const result = gmResolutionPreview({ ...newGmResolution(action, 'bless'), roll: 12 }, action, actor, target)
    expect(combat.features?.some(({ names }) => names[1] === 'Holy Diver')).toBe(true)
    expect(result.hints.saveNotes.some(([, en]) => en.includes('Bless'))).toBe(true)
    expect(result).toMatchObject({ difficulty: 13, score: 12, outcome: 'fail' })
  })

  it('calcula o Ceifador e disponibiliza os catálogos sem converter habilidades em ataques', () => {
    const { encounter } = encounterFixture()
    expect(new Set(gmEncounterCreatures.map(({ id }) => id))).toEqual(new Set(
      [...gmReferenceProfiles, ...gmIcemarkProfiles].map(({ id }) => id)))
    expect(addProfileEnemies(encounter, 'grim-reaper', 'Ceifador', 1)).toBe(encounter)
    const added = addProfileEnemies(encounter, 'grim-reaper', 'Ceifador', 1, 0, { summonerHp: 15 })
    const reaper = added.enemies.at(-1)!
    expect(reaper).toMatchObject({ profileId: 'grim-reaper', hp: 7, maxHp: 7, armor: 8, morale: 12 })
    expect(gmCreatureActions(reaper)[0]).toMatchObject({ names: [expect.any(String), 'Scythe'], alwaysHits: true })
    for (const id of ['carbuncle', 'rot-grub', 'green-slime', 'vortex', 'yellow-mould']) {
      expect(gmCreatureActions(enemy(2, id)).map(({ id }) => id)).toEqual(['manual'])
    }
    const ice = addProfileEnemies(added, 'ice-maw-ancient', 'Ice Maw', 1).enemies.at(-1)!
    expect(ice).toMatchObject({ maxHp: 16, counters: [{ name: 'Fortificado', value: 2 }] })
    expect(gmCreatureActions(ice)[0].names[1]).toBe('Bite')
  })

  it('aplica imunidade e reduções ancestrais a todo dano do tipo correspondente', () => {
    const { table, encounter, actor } = encounterFixture()
    const action = gmCreatureActions(actor)[0]
    const draft = { ...newGmResolution(action, 'ancestry'), outcome: 'fail' as const, rawDamage: 7 }
    const target = (ancestry: string) => {
      const sheet = deriveCharacter({ ...initialDecisions, ancestry, resistance: ancestry === 'draken' ? 'fire' : undefined,
        spells: ancestry === 'fiend' ? { ancestry: 'burn' } : {},
        progress: { xp: 0, milestones: 0, advances: [{ method: 'manual', choices: {} }, { method: 'manual', choices: {} }] },
      })
      table.heroes = [{ ...hero, combat: gmHeroCombat(sheet) }]
      const restored = readGmBackup(gmBackup(table))!
      return gmResolutionRecipients(encounter, restored.heroes, actor.id)[0]
    }
    const golem = target('golem')
    expect(gmResolutionPreview({ ...draft, damageType: 'poison' }, action, actor, golem).damage).toBe(0)
    expect(gmResolutionPreview({ ...draft, damageType: 'acid' }, action, actor, golem).damage).toBe(6)
    const flame = target('flame-kindled')
    expect(gmResolutionPreview({ ...draft, damageType: 'fire' }, action, actor, flame)).toMatchObject({ damage: 4, ancestryReduction: 2 })
    expect(gmResolutionPreview({ ...draft, damageType: 'cold' }, action, actor, flame).damage).toBe(6)
    const fiend = target('fiend')
    expect(table.heroes[0].combat?.damageReduction).toEqual({ type: 'fire', amount: 2 })
    expect(gmResolutionPreview({ ...draft, damageType: 'fire' }, action, actor, fiend).damage).toBe(4)
    expect(gmResolutionPreview({ ...draft, damageType: 'fire', damageSpell: 'erupt' }, action, actor, fiend).damage).toBe(4)
    expect(gmResolutionPreview({ ...draft, damageType: 'cold' }, action, actor, fiend).damage).toBe(6)
    table.heroes[0].combat!.damageReduction = { spellId: 'burn', amount: 2 }
    const restored = readGmBackup(gmBackup(table))!
    const legacyFiend = gmResolutionRecipients(encounter, restored.heroes, actor.id)[0]
    expect(gmResolutionPreview({ ...draft, damageType: 'fire' }, action, actor, legacyFiend).damage).toBe(4)
    expect(gmResolutionPreview({ ...draft, damageType: 'fire', damageSpell: 'burn' }, action, actor, fiend).damage).toBe(4)
    const draken = target('draken')
    expect(gmResolutionPreview({ ...draft, rawDamage: 8, damageType: 'fire' }, action, actor, draken)).toMatchObject({ damage: 3, ancestryHalf: true })
    expect(gmResolutionPreview({ ...draft, rawDamage: 8, damageType: 'cold' }, action, actor, draken).damage).toBe(7)
  })

  it('une as áreas de cada célula ocupada e verifica se alguma célula do alvo está na área', () => {
    const caster = token(1, 5, 5, 'enemy', { width: 4, height: 2 })
    const target = token(2, 9, 3, 'hero', { height: 3 })
    const board = { columns: 20, rows: 20, tokens: [caster, target] }
    const aura = { area: 'aura', centered: 'actor', feet: 10, size: 10 } as const
    const combined = gmActionField(board, caster, aura)
    expect(combined.targets).toEqual([target])
    const expected = new Set<string>()
    for (let y = 5; y <= 6; y++) for (let x = 5; x <= 8; x++) {
      const { cells } = gmActionField(board, { ...caster, x, y, width: 1, height: 1 }, aura)
      for (const cell of cells) expected.add(`${cell.x},${cell.y}`)
    }
    expect(new Set(combined.cells.map(({ x, y }) => `${x},${y}`))).toEqual(expected)

    const ranged = { feet: 30 }
    expect(gmInGeometricRange(caster, token(3, 14, 6, 'hero'), ranged)).toBe(true)
    expect(gmInGeometricRange(caster, token(3, 14, 1, 'hero'), ranged)).toBe(false)
    expect(gmInGeometricRange(caster, token(3, 9, 7, 'hero'), { feet: 5 })).toBe(true)
    expect(gmInGeometricRange(caster, token(3, 10, 7, 'hero'), { feet: 5 })).toBe(false)
    const sphere = { area: 'sphere', centered: 'chosen', feet: 30, size: 5 } as const
    expect(gmActionField(board, caster, sphere, { x: 14, y: 6 }).aimOutOfRange).toBe(false)
    expect(gmActionField(board, caster, sphere, { x: 14, y: 1 }).aimOutOfRange).toBe(true)
  })

  it('lê velocidades diferentes, inclusive deslocamentos exclusivos e variantes', () => {
    expect(gmCreatureSpeeds("10' (Fly 60')")).toEqual({ walk: 10, fly: 60 })
    expect(gmCreatureSpeeds("0' (Swim 40')")).toEqual({ swim: 40 })
    expect(gmCreatureSpeeds("40' (70' with Glide)")).toEqual({ walk: 40, glide: 70 })
    expect(gmCreatureSpeeds("30'/40'", 1)).toEqual({ walk: 40 })
  })

  it('usa os talentos, tamanho, estados e o tipo de terreno registrado na visualização', () => {
    const { encounter } = encounterFixture()
    const mover = { ...encounter.tokens[1], x: 0, y: 1 }
    encounter.tokens = [mover, { ...token(3, 1, 0, 'object'), terrain: 'difficult', height: 4 }]
    const land = gmParticipantMovement(mover, hero)
    expect(land).toMatchObject({ effective: 15, rushBlocked: true, passBeings: true, standCost: 5 })
    const reachable = () => gmMovementCells(encounter, mover, land, [hero])
    expect(reachable()).toContainEqual({ x: 3, y: 1, cost: 15 })
    encounter.tokens[1].terrain = 'magical'
    expect(reachable().some(({ x, y }) => x === 3 && y === 1)).toBe(false)
    encounter.tokens[1].terrain = 'climb'
    expect(gmMovementCells(encounter, mover, gmParticipantMovement({ ...mover, movementMode: 'climb' }, hero))).toContainEqual({ x: 3, y: 1, cost: 15 })
    expect(gmParticipantMovement(mover, { ...hero, conditions: ['prone', 'restrained'] })).toMatchObject({ prone: true, effective: 0 })
  })

  it('prioriza combo disponível e muda um inimigo intermediário ao atingir metade dos PV', () => {
    const { table, encounter, actor } = encounterFixture('bear')
    const actions = gmCreatureActions(actor)
    const parts = gmComboParts(actions[0], actions)
    expect(parts[0].map(({ count, action }) => [count, action?.names[1]])).toEqual([[2, 'Claws'], [1, 'Bite']])
    const targets = gmOppositionTargets(encounter, table.heroes)
    expect(gmEnemyAdvice(encounter, actor, targets)?.action.kind).toBe('combo')
    expect(gmEnemyAdvice(encounter, { ...actor, recharges: [{ action: 'creature-1', die: 4 }] }, targets)?.action.names[1]).toBe('Bite')
    expect(gmEnemyZone(actor).effective).toBe('Frontline')
    expect(gmEnemyZone({ ...actor, profileId: 'bat-giant', hp: 4 }).effective).toBe('Backline')
    expect(gmEnemyZone({ ...actor, profileId: 'archer' }).effective).toBe('Backline')
    expect(gmEnemyAdvice(encounter, { ...actor, conditions: ['unconscious'] }, targets)).toBeUndefined()
  })

  it('restaura uma resolução pendente e aplica dano e duração do estado uma vez', () => {
    const { table, encounter, actor } = encounterFixture()
    const bite = gmCreatureActions(actor)[0]
    const target = gmResolutionRecipients(encounter, table.heroes, actor.id)[0]
    expect(gmActionConsequences(bite)).toMatchObject({ secondary: 'fortitude', condition: 'sickened', duration: 6, timing: 'day' })
    actor.pendingResolution = { ...newGmResolution(bite, 'bite-1'), target: { type: 'hero', id: target.id, name: target.name },
      outcome: 'fail', secondary: 'fail', rawDamage: 4, usedLuck: true }
    const restored = readGmBackup(gmBackup(table))!
    const draft = restored.sessions[0].encounters[0].enemies[0].pendingResolution!
    const committed = gmApplyResolution(restored, 1, 1, 1, draft, bite)
    const changed = committed.heroes[0]
    expect(changed).toMatchObject({ hp: 5, conditions: ['sickened'], combat: { luck: 3 },
      effects: [{ condition: 'sickened', die: 6, timing: 'day' }] })
    expect(committed.sessions[0].encounters[0]).toMatchObject({ time: { round: 0 }, tokens: encounter.tokens,
      enemies: [{ lastResolution: { confirmedDamage: 3, usedLuck: true } }] })
    expect(gmApplyResolution(committed, 1, 1, 1, draft, bite)).toBe(committed)
    const first = gmFinishEffect(changed, changed.effects![0], 1)
    expect(first.effects?.[0].die).toBe(4)
    expect(gmFinishEffect(first, first.effects![0], 1)).toMatchObject({ conditions: [], effects: [] })
  })

  it('reconhece incapacidade, imunidade, críticos da ficha e dano reduzido por Amedrontado', () => {
    const { table, encounter, actor } = encounterFixture()
    const bite = gmCreatureActions(actor)[0]
    table.heroes[0] = { ...hero, conditions: ['prone', 'confused'],
      combat: { ...hero.combat!, immunities: ['sickened'], ignoresReflexHinder: true, reflexCrit: 18 } }
    const target = gmMatchingRecipient(gmResolutionRecipients(encounter, table.heroes, 1), { type: 'hero', id: 1, name: 'Iara' })!
    const draft = newGmResolution(bite, 'bite-2')
    expect(gmResistanceHints(actor, target, bite)).toMatchObject({ exposed: true, ward: true, ignoresReflexHinder: true, criticalAt: 18 })
    expect(gmResolutionPreview({ ...draft, roll: 18 }, bite, actor, target)).toMatchObject({ outcome: 'critical', damage: 0 })
    const result = gmResolutionPreview({ ...draft, outcome: 'fail', rawDamage: 4, secondary: 'fail' },
      bite, { ...actor, conditions: ['frightened'] }, target)
    expect(result).toMatchObject({ damage: 1, immunity: true, condition: undefined })
    const paralyzed = { ...target, participant: { ...table.heroes[0], conditions: ['paralyzed' as const] } }
    expect(gmResistanceHints(actor, paralyzed, bite, 'fortitude')).toMatchObject({ exposed: true, unable: false })
    expect(gmResistanceHints(actor, paralyzed, bite, 'reflex')).toMatchObject({ exposed: true, unable: true })
  })

  it('Ira do Bárbaro ignora o bloqueio de Correr por Fadiga, mas não por carga ou imobilidade', () => {
    const combat = { ...hero.combat!, classId: 'barbarian', fatigue: 3 }
    expect(gmParticipantMovement(undefined, { ...hero, combat }).rushBlocked).toBe(false)
    expect(gmParticipantMovement(undefined, { ...hero, combat: { ...combat, rushBlockedByLoad: true } }).rushBlocked).toBe(true)
    expect(gmParticipantMovement(undefined, { ...hero, combat, conditions: ['prone'] }).rushBlocked).toBe(true)
  })

  it('cobra o terreno publicado por modalidade e pegada em um trecho da Mesa ao Vivo', () => {
    const mover = { ...token(1, 0, 0, 'hero'), width: 2 }
    const difficult: GmToken = { ...token(2, 3, 0, 'object'), terrain: 'difficult' }
    const wall: GmToken = { ...token(3, 5, 0, 'object'), terrain: 'wall' }
    const landing = { x: 3, y: 0 }
    const walking = { movementMode: 'walk' as const, remaining: 30 }
    expect(gmLiveMovementLeg(mover, landing, walking, [difficult])).toMatchObject({ distance: 15, cost: expect.closeTo(25), remaining: expect.closeTo(5), allowed: true })
    expect(gmLiveMovementLeg(mover, landing, { ...walking, prone: true }, [difficult])).toMatchObject({ cost: expect.closeTo(50), allowed: false })
    expect(gmLiveMovementLeg(mover, landing, { ...walking, treadsLightly: true }, [difficult]).cost).toBe(15)
    expect(gmLiveMovementLeg(mover, landing, { ...walking, movementMode: 'glide' }, [difficult]).cost).toBe(15)
    expect(gmLiveMovementLeg(mover, landing, { ...walking, movementMode: 'swim' }, [{ ...difficult, terrain: 'water' }]).cost).toBe(15)
    expect(gmLiveMovementLeg(mover, { x: 4, y: 0 }, walking, [wall]).blocked).toBe(true)
    expect(gmLiveMovementLeg(mover, { x: 4, y: 0 }, { movementMode: 'phase', remaining: 35 }, [wall]).blocked).toBe(true)
    expect(gmLiveMovementLeg(mover, { x: 6, y: 0 }, { movementMode: 'phase', remaining: 35 }, [wall])).toMatchObject({ allowed: true, cost: 30 })
    expect(gmLiveMovementLeg(mover, { x: 4, y: 0 }, {}, [wall]).allowed).toBe(true)
  })

  it('preserva o gasto e a velocidade declarada ao alternar entre modalidades e movimento livre', () => {
    const { encounter, actor } = encounterFixture('bat-giant')
    const pawn = { ...encounter.tokens[1], x: 1, y: 1, speeds: { walk: 40, fly: 30 } }
    const runner = { ...hero, conditions: [], combat: { ...hero.combat!, fatigue: 3, perks: ['endless-stamina', 'beat-rush'] } }
    const rules = (marker: GmToken) => gmParticipantMovement(marker, runner)
    const tracked = { ...pawn, movement: newGmMovement(pawn) }
    const partial = gmMoveTrackedPawn(tracked, { x: 5, y: 1 }, rules(tracked))!
    const declared = { ...partial, movement: gmDeclareRush(partial, rules(partial))! }
    expect(declared.movement).toMatchObject({ rush: 40, spent: 20, extra: 0 })
    expect(rules(declared)).toMatchObject({ allowance: 80, remaining: 60 })
    expect(gmDeclareRush(declared, rules(declared))).toBeUndefined()
    const free = { ...declared, movementMode: 'fly' as const, movement: { ...declared.movement, enabled: false } }
    const movedFree = gmMoveTrackedPawn(free, { x: 6, y: 1 }, rules(free))!
    const resumed = { ...movedFree, movement: { ...movedFree.movement!, enabled: true } }
    expect(rules(resumed)).toMatchObject({ effective: 30, allowance: 70, remaining: 50, rushDeclared: 40 })
    expect(rules({ ...resumed, movement: gmResetMovement(resumed) })).toMatchObject({ allowance: 30, remaining: 30, rush: 30 })
    expect(gmParticipantMovement(tracked, { ...runner, conditions: ['dazed'] }).rush).toBeUndefined()
    expect(gmParticipantMovement(tracked, { ...runner, combat: { ...runner.combat, perks: [] } }).rush).toBeUndefined()
    expect(gmParticipantMovement(tracked, undefined, actor).rush).toBeUndefined()
    expect(gmParticipantMovement({ ...tracked, creatureRush: true, speeds: undefined, movementMode: 'fly' }, undefined,
      { ...actor, conditions: [] }).rush).toBe(60)
    const form = { heroId: runner.id, profileId: 'lizard-giant-draco', variant: 0 }
    expect(gmParticipantMovement({ ...tracked, movementMode: 'glide' }, runner, undefined, form).rush).toBe(70)
  })

  it('calcula o ataque inevitável do Ceifador sem uma Resistência', () => {
    const { table, encounter, actor } = encounterFixture('grim-reaper')
    const scythe = gmCreatureActions(actor)[0]
    const target = gmResolutionRecipients(encounter, table.heroes, actor.id).find(({ type }) => type === 'hero')!
    expect(scythe).toMatchObject({ kind: 'melee', range: { feet: 5 }, alwaysHits: true })
    expect(scythe.save).toBeUndefined()
    const draft = { ...newGmResolution(scythe, 'inevitable'), rawDamage: 9 }
    expect(gmResolutionPreview(draft, scythe, actor, target)).toMatchObject({ outcome: 'fail' })
  })

  it('detecta Moral por grupo e só altera contadores e Moral mediante confirmação', () => {
    const { encounter, actor } = encounterFixture()
    encounter.enemies = [{ ...actor, hp: 4, group: 'A' }, { ...enemy(2, 'archer'), group: 'A', morale: 9 },
      { ...enemy(3, 'bear'), group: 'B', hp: 0, morale: 12 }]
    const group = encounter.enemies[0]
    expect(gmMoraleStatus(encounter, group, false).triggers).toEqual([])
    group.hp = 3
    expect(gmMoraleStatus(encounter, group, false)).toMatchObject({ target: 9, triggers: [{ reason: 'half-hp' }] })
    expect(gmMoraleStatus(encounter, group, true).triggers.map(({ reason }) => reason)).toEqual(['half-hp', 'damage-free'])
    expect(encounter.moraleRecords).toBeUndefined()
    const confirmed = gmRecordMorale(encounter, group, false, 8)
    expect(confirmed.moraleRecords?.[0]).toMatchObject({ passes: 1, last: { passed: true, roll: 8 } })
    expect(gmRecordMorale(confirmed, group, false, 8)).toBe(confirmed)
    expect(gmStepCountdown(8, 1)).toBe(6)
    expect(gmStepCountdown(4, 3)).toBe(4)
    expect(gmStepCountdown(4, 1)).toBeUndefined()
  })

  it('infere ocupação por tamanho dentro dos limites da grade e conserva a posição no arquivo', () => {
    const { table, encounter, actor } = encounterFixture('alligator-crocodile-giant')
    encounter.tokens = encounter.tokens.filter(({ enemyId }) => enemyId !== actor.id)
    expect(gmCreatureFootprint(actor)).toMatchObject({ width: 4, height: 2, footprint: { count: 8, archetype: 'elongated' } })
    const placed = gmPlaceSizedParticipant(encounter, { type: 'creature', id: actor.id }, { x: 11, y: 8 })
    const crocodile = placed.tokens.find(({ enemyId }) => enemyId === actor.id)
    expect(crocodile).toMatchObject({ x: 8, y: 7, width: 4, height: 2, footprint: { count: 8 } })
    expect(encounter.tokens).toHaveLength(1)
    table.sessions[0].encounters[0] = placed
    expect(readGmBackup(gmBackup(table))?.sessions[0].encounters[0].tokens.at(-1)).toEqual(crocodile)
    expect(gmFitFootprint({ columns: 4, rows: 5 }, { x: 3, y: 4 }, gmSizeFootprint('colossal'))).toBeUndefined()
    expect(['small', 'medium', 'large', 'huge', 'giant', 'colossal'].map((size) => {
      const { width, height } = gmSizeFootprint(size as Parameters<typeof gmSizeFootprint>[0])
      return width * height
    })).toEqual([1, 1, 4, 9, 16, 25])
  })

  it('só estima a passagem por inimigos pequenos, permissivos ou dois tamanhos menores, ou com talento', () => {
    const { encounter } = encounterFixture()
    encounter.columns = 4
    encounter.rows = 4
    const mover = { ...token(2, 0, 1, 'hero'), size: 'medium' as const }
    const opponent = { ...token(1, 1, 1, 'enemy'), size: 'medium' as const }
    const walls: GmToken[] = [{ ...token(3, 1, 0, 'object'), terrain: 'wall' }, { ...token(4, 1, 2, 'object'), terrain: 'wall', height: 2 }]
    const untrained = { ...hero, combat: { ...hero.combat!, perks: [] } }
    const through = (target: GmToken, traveling = mover as GmToken, sheet = untrained) => {
      encounter.tokens = [traveling, target, ...walls]
      return gmMovementCells(encounter, traveling, gmParticipantMovement(traveling, sheet)).some(({ x, y }) => x === 2 && y === 1)
    }
    expect(through(opponent)).toBe(false)
    expect(through({ ...opponent, size: 'small' })).toBe(true)
    expect(through({ ...opponent, allowPassage: true })).toBe(true)
    expect(through(opponent, { ...mover, size: 'large' })).toBe(false)
    expect(through(opponent, { ...mover, size: 'huge' })).toBe(true)
    expect(through(opponent, mover, { ...hero, combat: hero.combat! })).toBe(true)
  })

  it('considera todo o corpo de um alvo ao verificar dois aliados ao alcance Imediato', () => {
    const { encounter } = encounterFixture()
    const target = { ...token(1, 3, 3, 'enemy'), width: 2, height: 2, size: 'large' as const }
    const ally = { ...token(3, 5, 4, 'npc'), side: 'party' as const }
    encounter.tokens = [target, token(2, 2, 2, 'hero'), ally]
    expect(gmFlankers(encounter, target, []).map(({ id }) => id)).toEqual([2, 3])
    expect(gmFlankers(encounter, { ...target, size: 'huge' }, [])).toEqual([])
    encounter.tokens[2] = { ...ally, side: 'neutral' }
    expect(gmFlankers(encounter, target, [])).toEqual([])
  })
})
