import { currentResources } from '@vagabond/domain/sheet-tracking'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import type { Text } from './catalog'

export function siteEvent(kind: 'stones' | 'fountain', face: number) {
  if (!Number.isInteger(face) || face < 1 || face > 6) return
  const result = kind === 'stones' ? face === 6 ? 'night' : 'morning' : face === 6 ? 'fatigue' : 'heal'
  return { result, ...siteOutcomes[result] }
}

const siteOutcomes: Record<'morning' | 'night' | 'heal' | 'fatigue', { title: Text; detail: Text }> = {
  morning: { title: ['Chamas da Alvorada', 'Flames of Dawn'], detail: ['A hora muda para o início da manhã deste dia.', 'The clock changes to the start of this day’s morning.'] },
  night: { title: ['Garras da Noite', 'Claws of Night'], detail: ['A hora muda para o início da noite deste dia.', 'The clock changes to the start of this day’s night.'] },
  heal: { title: ['Águas da Vida', 'Springs of Life'], detail: ['A companhia recupera todos os PV e se livra de todos os estados.', 'The company recovers all HP and clears every condition.'] },
  fatigue: { title: ['Langor dos Mortos', 'Languor of the Dead'], detail: ['A Fadiga da companhia sobe ao máximo de 5.', 'The company’s Fatigue rises to the maximum of 5.'] },
}

export function applyFountainEffect(choices: Decisions, result: 'heal' | 'fatigue', key: string): Decisions {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(key)) return choices
  const maxHp = currentResources(deriveCharacter(choices), tracking).maxHp
  return { ...choices, tracking: { ...tracking,
    ...(result === 'fatigue' ? { fatigue: 5, soloFatigue: true as const }
      : { ...(maxHp !== null && { hp: maxHp }), conditions: [] }),
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), key].slice(-4096),
  } }
}
