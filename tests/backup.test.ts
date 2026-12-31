import { describe, expect, it } from 'vitest'
import sampleV1 from './fixtures/example-hazel.json'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { maxBackupBytes, readCharacterBackup } from '@vagabond/domain/backup'
import { druidFormsAt, polymorphFormsAt } from '@vagabond/domain/player-creatures'
import { serializeSheet } from '../apps/web/src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

const wizard: Decisions = {
  ...advancedPlayClass('wizard', 10), name: 'Érica', gender: 'feminine',
  purchases: [{ id: 'dagger', quantity: 1 }],
  weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
  tracking: {
    hp: 4, hpMaxOffset: -1, mana: 3, luck: 8, fatigue: 2, currency: 8_100,
    conditions: [{ id: 'prone', note: 'Escadaria' }],
    modifiers: [{ kind: 'speed', amount: -5, note: 'Piso liso' }],
    temporarySpells: ['freeze', 'burn'], concentration: ['freeze', 'burn'],
    preparations: [{ delivery: 'glyph', spell: 'freeze', note: 'Porta' }],
    counters: { study: 2 }, gearNotes: { dagger: 'Emprestada' },
    customInventory: [{ id: 8, name: 'Brasão', quantity: 1, carried: 1, slots: 1, note: 'Família' }],
    nextCustomItemId: 12, inventory: [{ id: 'rations', quantity: 2 }],
  },
}

function serializedLegacy(state: Decisions, english: boolean) {
  const { estado: _state, ...report } = JSON.parse(serializeSheet(state, english))
  return JSON.stringify({ ...report, schemaVersion: 1 })
}

describe('cópias JSON de personagens', () => {
  it('imports Alpha 5 sheets and reopens only retired perk choices', () => {
    const prior = JSON.parse(serializeSheet(wizard, false))
    prior.rulesetVersion = 'Vagabond Core Rulebook v3 Alpha 5'
    expect(readCharacterBackup(JSON.stringify(prior))).toMatchObject({ backup: { state: prior.estado } })
    prior.estado.perks.initial = { id: 'patience' }
    const result = readCharacterBackup(JSON.stringify(prior))
    expect(result).toMatchObject({ backup: { state: { tracking: prior.estado.tracking, name: wizard.name } } })
    if ('backup' in result) expect(result.backup.state.perks.initial).toBeUndefined()
  })

  it('identifies retired choices by source without converting temporary effects into permanent picks', () => {
    const prior = JSON.parse(serializeSheet(wizard, false))
    prior.estado.perks.initial = { id: 'magical-secret', variant: 'exalt' }
    prior.estado.spells['class-2'] = 'control'
    prior.estado.progress.advances[1].choices.perk = { id: 'patience' }
    prior.estado.tracking.temporarySpells.push('exalt')
    const result = readCharacterBackup(JSON.stringify(prior))
    if ('error' in result) throw new Error(result.error)
    expect(result.backup.retiredChoices).toEqual([
      { level: 1, slot: 'class-2', kind: 'spell', id: 'control' },
      { level: 1, slot: 'initial', kind: 'variant', id: 'exalt' },
      { level: 3, slot: 'perk', kind: 'perk', id: 'patience' },
    ])
    expect(result.backup.state.perks.initial).toEqual({ id: 'magical-secret' })
    expect(result.backup.state.tracking?.temporarySpells).toEqual(wizard.tracking?.temporarySpells)
  })

  it.each([false, true])('restaura as escolhas, a progressão e o estado de jogo sem perda (EN=%s)', (english) => {
    const raw = serializeSheet(wizard, english)
    const result = readCharacterBackup(raw)
    expect(result).toMatchObject({ backup: { legacy: false, state: JSON.parse(raw).estado, character: { level: 10 } } })
    if ('backup' in result) expect(JSON.parse(serializeSheet(result.backup.state, english))).toEqual(JSON.parse(raw))
  })

  it('exporta e restaura a concentração em habilidade sem tratá-la como feitiço', () => {
    const raw = serializeSheet({ ...wizard, tracking: { ...wizard.tracking, concentration: ['ability-telepath'] } })
    expect(JSON.parse(raw).recursos).toMatchObject({
      habilidadesEmConcentracao: [{ id: 'ability-telepath', nome: 'Telepata' }],
    })

    expect(JSON.parse(raw).recursos.feiticosEmConcentracao).toBeUndefined()
    expect(readCharacterBackup(raw)).toMatchObject({ backup: { state: { tracking: { concentration: ['ability-telepath'] } } } })
  })

  it('limita Metamorfose sobre si ao nível fora da Forma Selvagem', () => {
    const forms = polymorphFormsAt(4, false)
    expect(forms.length).toBeGreaterThan(0)
    expect(forms.every(({ hd }) => hd <= 4)).toBe(true)
    expect(polymorphFormsAt(4, false).map(({ id }) => id)).not.toContain('bear')
    expect(polymorphFormsAt(4, true).map(({ id }) => id)).toContain('bear')
  })

  it('inclui Selvageria no limite de DV e restaura Forma Selvagem ligada a Metamorfose', () => {
    expect(druidFormsAt(4).map(({ id }) => id)).toContain('bear')
    expect(druidFormsAt(3).map(({ id }) => id)).not.toContain('bear')
    const druid = advancedPlayClass('druid', 4)
    const raw = JSON.parse(serializeSheet({ ...druid, tracking: {
      ...druid.tracking, concentration: ['polymorph'], wildShape: 'bear',
    } }))
    expect(readCharacterBackup(JSON.stringify(raw))).toMatchObject({
      backup: { state: { tracking: { concentration: ['polymorph'], wildShape: 'bear' } } },
    })
    raw.estado.tracking.concentration = []
    expect(readCharacterBackup(JSON.stringify(raw))).toEqual({ error: 'data' })
  })

  it('restaura a entrega de feitiços ativos e rejeita metadados inválidos', () => {
    const raw = JSON.parse(serializeSheet({ ...wizard, tracking: { ...wizard.tracking,
      concentrationDeliveries: { freeze: 'cone', burn: 'touch' },
    } }))
    const restored = readCharacterBackup(JSON.stringify(raw))
    expect(restored).toMatchObject({ backup: { state: { tracking: {
      concentration: ['freeze', 'burn'], concentrationDeliveries: { freeze: 'cone', burn: 'touch' },
    } } } })
    expect(readCharacterBackup(JSON.stringify({ ...raw, estado: { ...raw.estado, tracking: {
      ...raw.estado.tracking, concentrationDeliveries: { freeze: 'unknown' },
    } } }))).toEqual({ error: 'data' })
    raw.estado.tracking.concentrationDeliveries.blink = 'line'
    expect(readCharacterBackup(JSON.stringify(raw))).toEqual({ error: 'data' })
  })

  it('abre fichas com homebrew retirado para revisão e preserva as escolhas permitidas', () => {
    const original = JSON.parse(serializeSheet(wizard))
    const { spells, perks, tracking } = original.estado
    const slot = Object.keys(spells)[0]
    original.estado = { ...original.estado, spells: { ...spells, [slot]: 'control' },
      perks: { ...perks, removed: { id: 'check-hook' }, allowed: { id: 'natural-instinct' } },
      tracking: { ...tracking, temporarySpells: ['exalt', 'freeze'], concentration: ['control'],
        preparations: [{ spell: 'control', delivery: 'glyph', note: '' }] } }
    const result = readCharacterBackup(JSON.stringify(original))
    expect(result).toMatchObject({ backup: { retiredHomebrew: true, character: { ready: false }, state: {
      perks: { allowed: { id: 'natural-instinct' } }, tracking: { hp: 4, temporarySpells: ['freeze'] },
    } } })
    if (!('backup' in result)) return
    expect(result.backup.state.perks.removed).toBeUndefined()
    expect(result.backup.state.spells[slot]).toBeUndefined()
    expect(result.backup.state.tracking?.concentration).toEqual([])
    expect(result.backup.state.tracking?.preparations).toEqual([])
  })

  it('restaura o alvo e a entrega da Maldição sem misturá-la à concentração', () => {
    const witch: Decisions = {
      ...advancedPlayClass('wizard', 1), heroClass: 'witch',
      perks: { ...buyer.perks, 'class-witch': { id: 'familiar' } },
      tracking: { concentration: ['ward'], hex: { target: 'Sentinela', effects: [{ spellId: 'sleep', delivery: 'remote' }] } },
    }
    expect(readCharacterBackup(serializeSheet(witch))).toMatchObject({ backup: { state: { tracking: witch.tracking } } })
  })

  it('migra a ficha Hazel publicada no formato 1', () => {
    expect(readCharacterBackup(JSON.stringify(sampleV1))).toMatchObject({ backup: {
      legacy: true, state: { name: 'Hazel', heroClass: 'rogue', ancestry: 'dwarf', armor: 'light-armor', tracking: { hp: 5 } },
      character: { level: 1, gear: { armorRating: 1 } },
    } })
  })

  it.each([false, true])('migra registros exportados de jogo e fórmulas de avanço (EN=%s)', (english) => {
    const caster = readCharacterBackup(serializedLegacy(wizard, english))
    expect(caster).toMatchObject({ backup: { legacy: true, state: { tracking: {
      temporarySpells: ['freeze'], concentration: ['freeze', 'burn'],
      preparations: [{ delivery: 'glyph', spell: 'freeze', note: 'Porta' }],
      hp: 4, mana: 3, luck: 8, currency: 8_100, gearNotes: { dagger: 'Emprestada' },
      inventory: [{ id: 'rations', quantity: 2 }],
    } } } })
    const alchemist = advancedPlayClass('alchemist', 10)
    const restored = readCharacterBackup(serializedLegacy(alchemist, english))
    expect(restored).toMatchObject({ backup: { state: { formulas: alchemist.formulas },
      character: { level: 10, formulas: [{ id: 'acid-basic' }, { id: 'acid-oxidizing' }, { id: 'oil-basic' },
        { id: 'oil-anointing' }, { id: 'alchemists-fire' }, { id: 'antitoxin' }, { id: 'acid-defoliator' }] } } })
  })

  it('preserva uma sobrecarga causada por Fadiga em uma ficha válida', () => {
    const state: Decisions = { ...buyer, tracking: { fatigue: 1, customInventory: [
      { id: 1, name: 'Bagagem', quantity: 1, carried: 1, slots: 13, note: '' },
    ] } }
    expect(deriveCharacter(state)).toMatchObject({ ready: false, issues: [{ field: 'capacity' }] })
    expect(readCharacterBackup(serializeSheet(state))).toMatchObject({ backup: {
      state: { tracking: state.tracking }, character: { gear: { occupied: 15, capacity: 14 } },
    } })
  })

  it('rejeita formatos incompatíveis, dados malformados e escolhas mecânicas inválidas', () => {
    const valid = JSON.parse(serializeSheet(wizard))
    expect(readCharacterBackup('{')).toEqual({ error: 'json' })
    expect(readCharacterBackup('[]')).toEqual({ error: 'format' })
    expect(readCharacterBackup('x'.repeat(maxBackupBytes + 1))).toEqual({ error: 'size' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, schemaVersion: 999 }))).toEqual({ error: 'version' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, rulesetVersion: 'A different game' }))).toEqual({ error: 'version' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado, name: 7 } }))).toEqual({ error: 'data' })
    const badTracking = { ...valid.estado.tracking, conditions: [{ id: 'made-up', note: 'x' }] }
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado, tracking: badTracking } }))).toEqual({ error: 'data' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado, heroClass: 'made-up' } }))).toEqual({ error: 'choices' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado,
      weapons: [{ item: 'dagger', copy: 2, grip: '1h', hand: 'left' }] } }))).toEqual({ error: 'choices' })
    expect(readCharacterBackup(JSON.stringify({ ...valid, estado: { ...valid.estado, tracking: {
      ...valid.estado.tracking, inventory: [{ id: 'rations', quantity: -9999 }],
    } } }))).toEqual({ error: 'choices' })
    expect(readCharacterBackup(JSON.stringify({ ...sampleV1, inventario: { ...sampleV1.inventario, itens: [] } })))
      .toEqual({ error: 'choices' })
    expect(readCharacterBackup(serializeSheet(wizard).replace('"estado": {', '"estado": {"__proto__":{},'))).toEqual({ error: 'data' })
  })
})
