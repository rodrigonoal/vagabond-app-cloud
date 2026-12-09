import { describe, expect, it } from 'vitest'
import { linkedToken, moveGmToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { initialProgress, resizeCreationProgress } from '@vagabond/domain/progress'
import { spells } from '@vagabond/rulebook/magic'
import { endedGlyphFocus, glyphActive, glyphSiteAllowed, payGlyph, prepareGlyph, releaseGlyph } from '../apps/web/src/solo/combat-glyph'
import { advance, initialState } from '../apps/web/src/solo/engine'
import { decodeCommand } from '../apps/web/src/solo/library'
import { applyCastToSheet, newCastDraft, prepareCast } from '../apps/web/src/solo/spell-cast'
import { buyer } from './fixtures/purchases'

const wizard = { ...buyer, heroClass: 'wizard', name: 'Iria', trainings: { 0: 'brawl', 1: 'detect' },
  spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'cure', 'class-4': 'sprout' }, tracking: { hp: 4, mana: 4, luck: 4 } }
const initial: GmEncounter = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 },
  enemies: [1, 2].map(id => ({ id, name: 'Alvo ' + id, hp: 12, maxHp: 12, armor: 1, morale: 6, attacks: '', conditions: [] })) }
const board = placeParticipant(placeParticipant(placeParticipant(initial, { id: 1, type: 'hero' }, 1, 1), { id: 1, type: 'creature' }, 4, 1), { id: 2, type: 'creature' }, 5, 1)
const base = { ...initialState(), party: ['iria'], pending: { id: 'event' as const, face: 1, target: 'encounter', tactical: board } }
const draft = { ...newCastDraft(1, 'burn'), delivery: 'glyph' as const, mode: 'effect' as const, point: { x: 4, y: 1 } }

describe('Glifo na Mesa Solo', () => {
  const archwizard = { ...wizard, progress: resizeCreationProgress(initialProgress, 10), tracking: { hp: 4, luck: 4 } }
  it.each(spells.map(({ id }) => id))('prepara e dispara %s com a cobrança de entrega no preparo', spellId => {
    const morph = spellId === 'polymorph'
    const caster = linkedToken(board, { id: 1, type: 'hero' })!
    const placement = { ...draft, spellId, ...(spellId === 'fear' && { fearSource: caster.id }),
      ...(morph && { form: { profileId: 'wolf', variant: 0 }, point: { x: caster.x, y: caster.y } }) }
    const glyph = prepareGlyph(board, archwizard, placement, 'cast-glyph', [])!
    const paid = payGlyph(archwizard, glyph)!
    expect(glyph).toMatchObject({ cost: 2, hpCost: 0 })
    expect(prepareGlyph(board, archwizard, { ...placement, point: morph ? { x: 2, y: 1 } : { x: 3, y: 2 } }, 'cast-blocked', [glyph])).toBeUndefined()
    const cast = prepareCast(board, { ...placement, glyph: glyph.key, skill: 'arcana' }, paid)!
    expect(cast.price).toBe(0)
    expect(cast.targets.map(target => target.token)).toEqual([morph ? caster.id : linkedToken(board, { id: 1, type: 'creature' })!.id])
  })

  it('escolhe a fonte de Medo ao disparar o Glifo e preserva o crítico na rodada seguinte', () => {
    const placement = { ...draft, spellId: 'fear' }
    const glyph = prepareGlyph(board, archwizard, placement, 'cast-fear-glyph', [])!
    const preparing = advance(base, { type: 'glyphPrepare', glyph })!
    const armed = advance(preparing, { type: 'glyphApply', key: glyph.key })!
    const tactical = armed.pending!.tactical!
    const source = linkedToken(tactical, { id: 1, type: 'hero' })!.id
    const cast = { ...placement, glyph: glyph.key, skill: 'arcana' as const }
    const paid = payGlyph(archwizard, glyph)!
    expect(prepareCast(tactical, cast, paid)).toBeUndefined()
    const plan = prepareCast(tactical, { ...cast, fearSource: source }, paid)!
    const key = 'cast-fear-trigger'
    const ready = advance(armed, { type: 'spellCheck', cast: { key, plan, d20: [20] } })!
    const critical = advance(ready, { type: 'spellDamage', key, damage: { dice: [], benefit: 'spell' } })!
    const applied = advance(critical, { type: 'spellApply', key })!
    const next = advance(applied, { type: 'tactical', board: { ...applied.pending!.tactical!, acted: undefined, time: { ...board.time, round: 2 } } })!
    expect(next.pending?.tactical?.enemies[0]).toMatchObject({ conditions: ['frightened'], effects: [
      { spell: { continual: true, fear: { caster: 1, source } } },
    ] })
  })

  it('paga uma Ação no preparo e refaz os alvos do cubo na hora de disparar', () => {
    const glyph = prepareGlyph(board, wizard, draft, 'cast-mark', [])!
    const before = advance(base, decodeCommand({ type: 'glyphPrepare', glyph })!)!
    const armed = advance(before, { type: 'glyphApply', key: glyph.key })!
    expect(armed.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(advance(armed, { type: 'glyphApply', key: glyph.key })).toBeUndefined()
    const previous = armed.pending!.tactical!
    const from = linkedToken(previous, { id: 1, type: 'creature' })!
    const into = linkedToken(previous, { id: 2, type: 'creature' })!
    const tactical = moveGmToken(moveGmToken(previous, from.id, 4, 3), into.id, 4, 1)
    const state = { ...armed, pending: { ...armed.pending!, tactical } }
    const plan = prepareCast(tactical, { ...draft, glyph: glyph.key, mode: 'both', skill: 'arcana' }, payGlyph(wizard, glyph)!)!
    expect(plan).toMatchObject({ price: 1, targets: [{ token: into.id, relation: 'ordinary' }] })
    const rolled = { key: 'cast-trigger', plan, d20: [19] }
    expect(advance(state, { type: 'spellCheck', cast: { ...rolled, plan: { ...plan, glyph: 'cast-invented' } } })).toBeUndefined()
    const ready = advance(state, decodeCommand({ type: 'spellCheck', cast: rolled })!)!
    const damage = advance(ready, { type: 'spellDamage', key: rolled.key, damage: { dice: [[4]] } })!
    const done = advance(damage, { type: 'spellApply', key: rolled.key })!
    expect(done.pending?.glyphs).toEqual([])
    expect(done.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(done.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual([12, 9])
    expect(advance(done, { type: 'spellCheck', cast: rolled })).toBeUndefined()
  })

  it('mantém o Glifo por Concentração e libera a ficha no disparo, mesmo se o teste falhar', () => {
    const glyph = prepareGlyph(board, wizard, { ...draft, focus: true }, 'cast-focus-glyph', [])!
    const paid = payGlyph(wizard, glyph)!
    expect(paid.tracking).toMatchObject({ mana: 2, concentration: ['burn'], soloFocusKey: glyph.key })
    expect(glyphActive(glyph, 2, 4, glyph.key)).toBe(true)
    expect(glyphActive(glyph, 2, 4, undefined)).toBe(false)
    expect(glyphActive({ ...glyph, focus: false }, 2, 4)).toBe(false)
    expect(releaseGlyph(paid, glyph).tracking?.concentration).toEqual([])
    const plan = prepareCast(board, { ...draft, glyph: glyph.key, skill: 'arcana' }, paid)!
    const failed = { key: 'cast-missed-glyph', plan, d20: [1] }
    expect(applyCastToSheet(paid, failed, true, 0)?.tracking).toMatchObject({ mana: 2, concentration: [], soloFocusKey: undefined })
  })

  it('usa Armadilheiro de raízes só em Brotar e só para um Glifo independente', () => {
    const trapper = { ...wizard, perks: { initial: { id: 'snareroot-trapper' } } }
    const sprout = { ...draft, spellId: 'sprout', snareroot: true as const }
    const glyph = prepareGlyph(board, trapper, sprout, 'cast-snareroot', [])!
    expect(glyph).toMatchObject({ cost: 0, focus: false })
    expect(glyphActive(glyph, 5, 4)).toBe(true)
    expect(prepareGlyph(board, trapper, { ...sprout, point: { x: 9, y: 1 } }, 'cast-duplicate', [glyph])).toBeUndefined()
    expect(prepareGlyph(board, trapper, { ...draft, snareroot: true }, 'cast-invalid', [])).toBeUndefined()
    expect(glyphSiteAllowed(board, { x: -1, y: 0 }, [])).toBe(false)
  })

  it('só libera a Concentração da ficha se o Glifo foi pago e já saiu do tabuleiro', () => {
    const glyph = prepareGlyph(board, wizard, { ...draft, focus: true }, 'cast-glyph-cleanup', [])!
    const preparing = { type: 'glyphPrepare' as const, glyph }
    const applied = { type: 'glyphApply' as const, key: glyph.key }
    expect(endedGlyphFocus([preparing], []).size).toBe(0)
    expect(endedGlyphFocus([preparing, applied], [glyph]).size).toBe(0)
    const expired = endedGlyphFocus([preparing, applied], []).get(glyph.key)!
    expect(expired).toEqual(glyph)
    const anotherFocus = { ...wizard, tracking: { ...wizard.tracking, concentration: ['ward'], soloFocusKey: 'cast-other-focus' } }
    expect(releaseGlyph(anotherFocus, expired)).toBe(anotherFocus)
  })
})
