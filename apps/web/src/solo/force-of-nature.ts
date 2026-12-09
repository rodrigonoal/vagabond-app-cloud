import { gmDruidProfile } from '@vagabond/domain/gm-druid'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import type { SoloState } from './engine'
import { currentShift } from './journey'
import { polymorphBoard, polymorphLimit } from './polymorph'
import type { CombatForm } from './polymorph'
import type { CombatMovement } from './combat-movement'

export type ForceOfNatureCommand =
  | { type: 'offerForceOfNature'; heroes: string[] }
  | { type: 'forceOfNature'; hero: string; choice?: { form: CombatForm; hp: number } }

export type ForceOfNatureRecord = { shift: number; offered?: true }

export function forceOfNatureAvailable(state: SoloState, hero: string) {
  return state.party.includes(hero) && state.forceOfNature?.[hero]?.shift !== currentShift(state)
}

export function forceOfNatureOffers(state: SoloState) {
  return state.party.filter(hero => {
    const record = state.forceOfNature?.[hero]
    return record?.offered && record.shift === currentShift(state)
  })
}

export function forceOfNatureShape(form: CombatForm) {
  const shape = gmDruidProfile(form)
  return shape && shape.profile.hd <= polymorphLimit(10, true) ? shape : undefined
}

export function forceOfNatureBoard(board: GmEncounter, actor: number, form: CombatForm, movement?: CombatMovement) {
  const marker = linkedToken(board, { id: actor, type: 'hero' })
  if (!marker) return board
  return polymorphBoard(board, { actor, form: { ...form, continual: true }, formLimit: polymorphLimit(10, true),
    targets: [{ token: marker.id, relation: 'ordinary' }], focus: false, shapechanger: true }, movement)
}

export function applyForceOfNatureCommand(state: SoloState, command: ForceOfNatureCommand): SoloState | undefined {
  const records = { ...state.forceOfNature }
  const shift = currentShift(state)
  if (command.type === 'offerForceOfNature') {
    if (!command.heroes.length || command.heroes.some(hero => !forceOfNatureAvailable(state, hero))) return
    for (const hero of command.heroes) records[hero] = { shift, offered: true }
    return { ...state, forceOfNature: records }
  }
  const { hero, choice } = command
  if (!forceOfNatureOffers(state).includes(hero)) return
  if (!choice) {
    delete records[hero]
    return { ...state, forceOfNature: records }
  }
  const shape = forceOfNatureShape(choice.form)
  if (!shape || !Number.isSafeInteger(choice.hp) || choice.hp <= 0 || choice.hp > shape.variant.hp) return
  const actor = state.party.indexOf(hero) + 1
  const pending = state.pending
  const board = pending?.tactical
  const form = { ...choice.form, continual: true as const }
  const tactical = board && forceOfNatureBoard(board, actor, form, pending.movement)
  if (board && !tactical) return
  records[hero] = { shift }
  return {
    ...state, forceOfNature: records,
    continualForms: [...state.continualForms?.filter(entry => entry.hero !== hero) ?? [], { hero, form, forceOfNature: true }],
    pending: pending && { ...pending, tactical, polymorph: pending.polymorph?.filter(entry => entry.actor !== actor),
      focusedSpells: pending.focusedSpells?.filter(spell => spell.plan.actor !== actor) },
    journal: [...state.journal, { at: state.minute, session: state.session, actor: hero, title: ['Força da natureza', 'Force of Nature'],
      detail: [shape.profile.name + ' · ' + choice.hp + ' PV recuperados', shape.profile.original + ' · ' + choice.hp + ' HP recovered'] }],
  }
}
