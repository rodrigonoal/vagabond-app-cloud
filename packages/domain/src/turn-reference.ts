import type { GmHeroCombat } from './gm-hero-combat'
import type { GmCondition } from './gm-table'
import { perkById } from './abilities'
import { formatDistance } from './distance'
import { fatiguePreventsRush } from './sheet-tracking'

export type TurnFacts = {
  combat?: GmHeroCombat
  conditions: GmCondition[]
  level: number | null
  speed?: number
  spent?: number
  form?: string
}
type Option = { id: string; name: string; value?: string }

// Original titles are stable across languages and include the Jester's borrowed features.
const either = new Set([
  'Celestial Illuminator',
  'Resourceful',
  'Virtuoso',
  'Lay on Hands',
  'Doppelgang',
  'Conjurer',
  'Animal Companion',
  'Familiar',
  'Innervate',
  'Provoker',
  'Esoteric Recall',
  'Inspiring Presence',
  'Sage',
  'Second Wind',
  'Strategist',
  'Telepath',
  'Vicious Mockery',
  'Witchsight',
])
const actionOnly = new Set([
  'Corpse Exploder',
  'Catalyze',
  'Mix',
  'Gold Sink',
  'Diamond Hands',
  'Harpy Flight',
  'Medic',
  'Rally',
  'Ritualist',
])
const moveOnly = new Set([
  'Mockery',
  'Hunter’s Mark',
  'Enspell',
  'Quickening',
  'Deft Hands',
  'Peerless Athlete',
  'Sharpshooter',
])
const focusRequired = new Set(['Harpy Flight', 'Witchsight', 'Telepath', 'Sharpshooter', 'Doppelgang'])

export function turnReference({ combat, conditions, speed, level, spent, form }: TurnFacts, english: boolean) {
  const t = (pt: string, en: string) => (english ? en : pt)
  const dist = (feet?: number) => (feet == null ? undefined : formatDistance(feet, english, true))
  const move: Option[] = []
  const action: Option[] = []
  const has = (id: GmCondition) => conditions.includes(id)
  if (has('incapacitated') || has('unconscious') || has('paralyzed') || (combat?.fatigue ?? 0) >= 5)
    return { move, action }

  const prone = has('prone')
  const canMove = !has('restrained') && speed !== 0
  const canSkip = canMove && !spent
  const perks = new Set(combat?.perks)
  const rules = [...(combat?.features ?? []), ...(combat?.traits ?? [])].map((rule) => rule.names)
  const hasFeature = (title: string) => rules.some((names) => names[1] === title)
  const both = (option: Option) => {
    action.push(option)
    if (canSkip) move.push(option)
  }

  action.push({ id: 'attack', name: t('Atacar', 'Attack') })
  if (combat?.spells.length && !has('berserk')) action.push({ id: 'cast', name: t('Conjurar', 'Cast') })
  if (canMove) {
    move.push(
      prone
        ? { id: 'crawl', name: t('Rastejar', 'Crawl'), value: dist(speed == null ? undefined : speed / 2) }
        : { id: 'move', name: t('Mover', 'Move'), value: dist(speed) },
    )
    if (
      !prone &&
      !combat?.rushBlockedByLoad &&
      !fatiguePreventsRush(combat?.fatigue, combat?.classId === 'barbarian' || perks.has('endless-stamina'))
    )
      action.push({ id: 'rush', name: t('Correr', 'Rush'), value: dist(form ? speed : combat?.baseSpeed ?? speed) })
    action.push({
      id: 'jump',
      name: t('Saltar', 'Jump'),
      value: dist(speed == null ? undefined : speed / 2 + (hasFeature('Jumper') ? 5 : 0)),
    })
    if (prone)
      move.push({ id: 'stand', name: t('Levantar', 'Stand'), value: dist(perks.has('cat-like-reflexes') ? 5 : 10) })
    else move.push({ id: 'drop', name: t('Deitar', 'Drop prone'), value: dist(10) })
  }
  if (has('berserk')) return { move, action }

  action.push({ id: 'use', name: t('Usar objeto', 'Use object') })
  if (form) action.push({ id: 'form', name: form })
  if (combat?.attacks.some((attack) => attack.grapple)) action.push({ id: 'grapple', name: t('Agarrar', 'Grapple') })
  if (has('restrained')) action.push({ id: 'escape', name: t('Escapar', 'Escape') })
  if (has('dazed') && canMove) action.push({ id: 'move', name: t('Mover', 'Move') })
  if (combat && (combat.attacks.some((attack) => attack.cone) || combat.sprite?.ancestry === 'draken' || combat.breathPrepared)) {
    if (combat.breathPrepared) both({ id: 'breath', name: t('Disparar sopro', 'Fire breath') })
    else action.push({ id: 'prepare', name: t('Preparar sopro', 'Prepare breath') })
  }
  both({ id: 'swap', name: t('Trocar armas', 'Swap weapons') })
  both({ id: 'mount', name: t('Montar ou embarcar', 'Mount or board') })
  action.push({ id: 'hold', name: t('Preparar ação', 'Hold Action') })
  if (canSkip) move.push({ id: 'hold-move', name: t('Preparar movimento', 'Hold Move') })
  if (canSkip) action.push({ id: 'retreat', name: t('Recuar em grupo', 'Group retreat') })
  if (canSkip && (combat?.spells.includes('blink') || hasFeature('Esoteric Flow')))
    move.push({ id: 'blink', name: t('Piscar', 'Blink') })

  for (const id of perks) {
    const entry = perkById.get(id)
    if (entry) rules.push([entry.name, entry.original])
  }
  const tier = Math.max(0, Math.floor(((level ?? 1) - 2) / 4))
  const values: Record<string, string | undefined> = {
    'Lay on Hands': '1 Mana · d' + (4 + 2 * tier) + ' + ' + level,
    Quickening: t('Limite ', 'Cast Max ') + tier,
    'Second Wind': 'd6 + ' + (combat?.might ?? t('FOR', 'MIT')),
  }
  for (const [pt, key] of rules) {
    if (has('dazed') && focusRequired.has(key)) continue
    if (key === 'Sharpshooter' && !combat?.attacks.some((attack) => attack.ranged)) continue
    if (key === 'Esoteric Recall' && !combat?.spells.length) continue
    const option = { id: key, name: t(pt, key), value: values[key] }
    if (either.has(key)) both(option)
    else if (actionOnly.has(key)) action.push(option)
    else if (canSkip && moveOnly.has(key)) move.push(option)
  }
  return { move, action }
}
