import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { leagueEnemyActions } from './enemy-procedures'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { gmLimits, linkedToken, nextGmId, type GmEnemy } from '@vagabond/domain/gm-table'
import { leagueEnemyInAntimagic } from './enemy-antimagic'
import type { LeagueBattle } from './combat-round'

export const soundSpell = (spell: unknown): spell is 'babble' | 'amplify' | 'mute' =>
  spell === 'babble' || spell === 'amplify' || spell === 'mute'
export type VoiceSpell = 'speak' | 'truth' | 'babble' | 'amplify' | 'mute'
export const voiceSpell = (spell: unknown): spell is VoiceSpell =>
  spell === 'speak' || spell === 'truth' || soundSpell(spell)

export const nativeSpeaker = (enemy: GmEnemy) =>
  ['goblin', 'bugbear', 'ogre', 'archer'].includes(enemy.profileId ?? '')

export function grantSpeech(enemy: GmEnemy, caster: number, focus: boolean, spell: VoiceSpell, continual = false): GmEnemy {
  const effects = enemy.effects ?? []
  const name = (continual ? 'continual:' : '') + spell + ':' + caster
  return { ...enemy, ...(spell === 'speak' && !nativeSpeaker(enemy) && { grantedSpeech: true as const }),
    ...(!focus && effects.length < gmLimits.counters && !effects.some(e => e.name === name)
      && { effects: [...effects, { id: nextGmId(effects), name, ...(continual ? { timing: 'manual' as const } : { timing: 'round' as const, remaining: 1 }) }] }) }
}

function activeVoice(state: LeagueBattle, enemy: GmEnemy, id: number, spell: VoiceSpell) {
  return !leagueEnemyInAntimagic(state.encounter, enemy.id) &&
    (enemy.effects?.some(e => e.name === spell + ':' + id || e.name === 'continual:' + spell + ':' + id) ||
      state.focus?.[id]?.some(f => f.spell === spell && f.enemies.includes(enemy.id) && f.paidThrough === state.encounter.time.round))
}

// A peaceful passage settles the whole encounter. A single creature
// cannot answer for unrelated enemies or the Dungeonheart.
export function understandsOpposition(state: LeagueBattle, hero: number) {
  const foes = state.encounter.enemies.filter(e => {
    const marker = linkedToken(state.encounter, { type: 'creature', id: e.id })
    return e.hp && marker && gmTokenSide(marker) === 'opposition'
  })
  return foes.length > 0 && foes.every(e => e.profileId !== 'dungeonheart' && !e.conditions.includes('unconscious')
    && !e.conditions.includes('berserk') && canAnswer(state, e, hero))
}

export function muted(state: LeagueBattle, enemy: GmEnemy) {
  return !!enemy.effects?.some(e => e.name === 'thunderstone') || state.heroes.some(hero => activeVoice(state, enemy, hero.id, 'mute'))
}

export function amplified(state: LeagueBattle, enemy: GmEnemy) {
  return !muted(state, enemy) && state.heroes.some(hero => activeVoice(state, enemy, hero.id, 'amplify'))
}

export function relayVoices(state: LeagueBattle, hero: number) {
  return state.encounter.enemies.filter(e => {
    if (!e.hp || e.conditions.includes('unconscious') || muted(state, e) || !activeVoice(state, e, hero, 'babble')) return false
    const token = linkedToken(state.encounter, { type: 'creature', id: e.id })
    return token && token.publication?.visible !== false && gmTokenSide(token) === 'opposition'
  })
}

function canAnswer(state: LeagueBattle, e: GmEnemy, hero: number) {
  return !state.effects[hero]?.some(effect => effect.name === 'thunderstone') && !muted(state, e) && (nativeSpeaker(e) || activeVoice(state, e, hero, 'speak'))
}

export type Inquiry = { kind: 'ask'; hero: number; enemy: number; topic: 'defense' | 'attacks' }
export type Answer = { enemy: number; defense?: { hp: number; armor: number | null; morale: number | null }; attacks?: [string, string][] }

// Keep the answers as heard. No hidden targets, predictive action selection or dice.
export function truthOptions(state: LeagueBattle) {
  if (state.phase !== 'heroes' || state.pending) return []
  return state.encounter.enemies.flatMap(enemy => {
    const target = linkedToken(state.encounter, { type: 'creature', id: enemy.id })
    if (!enemy.hp || !target || target.publication?.visible === false || gmTokenSide(target) !== 'opposition') return []
    return state.heroes.flatMap(hero => {
      if (hero.fallen || !activeVoice(state, enemy, hero.id, 'truth')) return []
      const sheet = deriveCharacter(hero.choices)
      const { active } = sheetConditionEffects(sheet, hero.choices.tracking)
      const { hp, mana } = currentResources(sheet, hero.choices.tracking)
      if (!hp || active.has('incapacitated') || active.has('unconscious')) return []
      const answers = state.answers?.find(a => a.enemy === enemy.id)
      const speaks = canAnswer(state, enemy, hero.id) && !enemy.conditions.includes('unconscious') &&
        !enemy.conditions.includes('incapacitated')
      const attacks = leagueEnemyActions(enemy).filter(a => a.id !== 'manual').map(a => a.names)
      return [{ hero, enemy, speaks, mana: mana ?? 0, answers, attacks }]
    })
  })
}

export function compelAnswer(state: LeagueBattle, request: Inquiry): LeagueBattle | undefined {
  const option = truthOptions(state).find(o => o.hero.id === request.hero && o.enemy.id === request.enemy)
  if (!option?.speaks || option.mana < 1 || option.answers?.[request.topic]) return
  const { enemy, attacks } = option
  if (request.topic === 'attacks' && !attacks.length) return
  const entry: Answer = { ...option.answers, enemy: enemy.id, ...(request.topic === 'defense'
    ? { defense: { hp: enemy.hp, armor: enemy.armor, morale: enemy.morale } } : { attacks }) }
  return { ...state, answers: [...(state.answers ?? []).filter(a => a.enemy !== enemy.id), entry],
    heroes: state.heroes.map(h => h.id !== request.hero ? h : { ...h,
      choices: { ...h.choices, tracking: { ...h.choices.tracking, mana: option.mana - 1 } } }) }
}
