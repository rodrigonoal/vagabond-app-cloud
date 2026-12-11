import type { CharacterGender, Skill, Stat, elements } from '@vagabond/rulebook/character-rules'
export { arrays, elements, skillIds, skills, statIds, stats } from '@vagabond/rulebook/character-rules'
export type { CharacterGender, Skill, Stat } from '@vagabond/rulebook/character-rules'
import type { JesterPath, ProgressState } from './progress'
import type { SheetTracking } from './sheet-tracking'

export const damageKindNames = {
  other: ['Outro', 'Other'], acid: ['Ácido', 'Acid'], blunt: ['Contusão', 'Blunt'], cold: ['Frio', 'Cold'], fire: ['Fogo', 'Fire'],
  piercing: ['Perfuração', 'Piercing'], poison: ['Veneno', 'Poison'], shock: ['Choque', 'Shock'], slashing: ['Corte', 'Slashing'],
} as const
export type DamageKind = keyof typeof damageKindNames
export const damageKinds = Object.keys(damageKindNames) as DamageKind[]
export const isDamageKind = (value: unknown): value is DamageKind => typeof value === 'string' && Object.hasOwn(damageKindNames, value)
export const beingTypes = {
  artificial: 'Artificial', beast: 'Fera', cryptid: 'Criptídeo', fae: 'Feérico',
  humanlike: 'Humanoide', outer: 'Extraplanar', primordial: 'Primordial', undead: 'Morto-vivo',
  beyonder: 'Ser do Além', divine: 'Divino', djinn: 'Gênio', hellspawn: 'Infernal',
  plant: 'Planta', shapechanger: 'Metamorfo', slime: 'Limo', wyrm: 'Dragão',
} as const

export type PerkDecision = { id: string; variant?: string; skill?: Skill }
export type Purchase = { id: string; quantity: number; metal?: string; materialValue?: number }
export type Grip = '1h' | '2h'
export type Hand = 'left' | 'right'
export type EquippedWeapon = { item: string; copy: number; grip: Grip; hand?: Hand }

export type Decisions = {
  name: string
  gender?: CharacterGender
  notes: string
  ancestry: string
  heroClass: string
  array: number | null
  base: Partial<Record<Stat, number>>
  potential: Stat | ''
  resistance: keyof typeof elements | ''
  ancestryTraining: Skill | ''
  trainings: Partial<Record<number, Skill>>
  classTrainings?: Partial<Record<number, Skill>>
  jesterPath?: JesterPath
  perks: Record<string, PerkDecision>
  spells: Record<string, string>
  elfSkill: Skill | ''
  ancestryCastSkill?: Skill
  formulas: string[]
  pack: string
  purchases: Purchase[]
  stored: Record<string, number>
  armor: string
  clothing: string
  helmet?: string
  backpack: string
  weapons: EquippedWeapon[]
  heldFocus?: string
  focusHand?: Hand
  heldInstrument?: string
  instrumentHand?: Hand
  ritualDagger?: Pick<EquippedWeapon, 'item' | 'copy'> & { bound?: true }
  rulings: Record<string, string>
  tracking?: SheetTracking
  progress?: ProgressState
}

export const initialDecisions: Decisions = {
  name: '', gender: 'masculine', notes: '', ancestry: '', heroClass: '', array: null, base: {}, potential: '', resistance: '',
  ancestryTraining: '', trainings: {}, perks: {}, spells: {}, elfSkill: '', formulas: [], pack: '',
  purchases: [], stored: {}, armor: '', clothing: '', backpack: '', weapons: [], rulings: {},
}

export type Area = 'identidade' | 'atributos' | 'treinos' | 'habilidades' | 'magia' | 'alquimia' | 'equipamento' | 'progressao'
export type Issue = { area: Area; field: string; text: string; severity: 'pending' | 'error' }
export type IssueReporter = (area: Area, field: string, text: string, severity?: Issue['severity']) => void

export const coin = { silver: 100, gold: 10_000, wealth: 30_000 }

export function money(value: number, english = false) {
  const amount = Math.abs(value)
  const parts = [
    [Math.floor(amount / coin.gold), english ? 'g' : 'o'],
    [Math.floor(amount % coin.gold / coin.silver), english ? 's' : 'p'],
    [amount % coin.silver, 'c'],
  ] as const
  return `${value < 0 ? '−' : ''}${parts.filter(([n]) => n > 0).map(([n, unit]) => `${n} ${unit}`).join(' ') || '0 c'}`
}

export function check(value: number | undefined, trained: boolean) {
  return value === undefined ? null : 20 - value * (trained ? 2 : 1)
}
