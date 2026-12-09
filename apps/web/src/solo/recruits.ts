import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import { arrays, coin, initialDecisions } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { assignClassAttributes, attributePriorities, suggestTrainings } from '@vagabond/domain/creation-suggestions'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { ancestries, classes, perks } from '@vagabond/rulebook/people'
import type { Text } from './catalog'
import { rollPercentile } from './icemark-missions'

export type RecruitDraw = {
  id: string; ancestry: string; names: [number, number, number]; profile: number; quirk: number
}
export const baraldakId = 'icemark-baraldak'
type BaraldakOffer = { kind: 'baraldak'; id: typeof baraldakId; ancestry: 'dwarf'; hp: number; silver: 0 }
export type RecruitOffer = (RecruitDraw & { silver: number }) | BaraldakOffer
export const recruitFee = (reputation: number) => reputation <= 20 ? 15 : reputation <= 40 ? 13 : reputation <= 60 ? 12 : 10
export const hireReceipt = (id: string) => 'hire:' + id

// Icemark T21 (p. 462) supplies the three name tables. The short T23 descriptions
// retain the published percentile bands; T22's d10 keeps its equipment allocation.
const nameGroups = [
  ['Img', 'As', 'Mal', 'Ash', 'Dol', 'Tor', 'Im', 'Lor', 'Ob', 'Var', 'Ush', 'F', 'Hag', 'Mor', 'Gl', 'Zar', 'Tal', 'S', 'Anv', 'Car', 'Th', 'Ber', 'Ulf', 'Gan', 'Kah'],
  ['ar', 'el', 'or', 'in', 'ir', 'ul', 'en', 'atr', 'orth', 'orm', 'angr', 'udr', 'igr', 'is', 'ash', 'ildr', 'ar', 'el', 'or', 'in', 'ir', 'ul', 'en', 'atr', 'orth'],
  ['orn', 'ay', 'il', 'ak', 'iel', 'arg', 'im', 'and', 'uk', 'ane', 'ium', 'esh', 'ia', 'ad', 'eon', 'un', 'orn', 'ay', 'il', 'ak', 'iel', 'arg', 'im', 'and', 'uk'],
] as const
const quirks: readonly (readonly [number, ...Text])[] = [
  [4, 'Cantarola o tempo todo.', 'Often hums or sings.'],
  [8, 'Tem o rosto marcado por cicatrizes.', 'Has a scarred face.'],
  [12, 'Tem tatuagens no couro cabeludo.', 'Has a tattooed scalp.'],
  [16, 'Usa a barba e a cabeleira trançadas.', 'Braids their hair and beard.'],
  [20, 'Fala com muitos palavrões.', 'Swears often.'],
  [24, 'Prefere se comunicar por gestos.', 'Communicates through gestures.'],
  [28, 'Está sempre fazendo piadas.', 'Jokes constantly.'],
  [32, 'Está sempre olhando por cima do ombro.', 'Frequently looks over their shoulder.'],
  [36, 'Carrega troféus de batalhas.', 'Carries battle trophies.'],
  [40, 'Ri nos momentos de tensão.', 'Laughs when tense.'],
  [44, 'Perdeu um dedo.', 'Is missing a finger.'],
  [48, 'Pede conselhos à própria arma.', 'Asks their weapon for advice.'],
  [52, 'Carrega uma velha caneca da sorte.', 'Carries a battered lucky mug.'],
  [56, 'Quer saber os segredos dos outros.', 'Collects other people’s secrets.'],
  [60, 'Tem o nariz torto de antigas brigas.', 'Has a crooked nose from old fights.'],
  [64, 'Fala quase sussurrando.', 'Speaks almost in a whisper.'],
  [68, 'Perdeu um olho em batalha.', 'Lost an eye in battle.'],
  [72, 'Lisonjeia quem lidera a companhia.', 'Flatters the party leader.'],
  [75, 'Tem um bigode com pontas viradas para cima.', 'Sports an upturned moustache.'],
  [79, 'Costuma andar enquanto dorme.', 'Sometimes sleepwalks.'],
  [83, 'Cambaleia mesmo em chão firme.', 'Often stumbles on level ground.'],
  [87, 'Ri quando começa a luta.', 'Laughs when a fight starts.'],
  [91, 'Está sempre polindo o equipamento.', 'Constantly polishes their equipment.'],
  [95, 'Diz que perdeu uma orelha numa briga.', 'Claims to have lost an ear in a fight.'],
  [100, 'Procura presságios no voo dos pássaros.', 'Looks for omens in birds’ flight.'],
]

const profiles = [
  ['fighter', 'handaxe', 2], ['rogue', 'shortbow', 3], ['hunter', 'shortbow', 0], ['fighter', 'shortsword', 1],
  ['rogue', 'shortbow', 1], ['fighter', 'shortsword', 4], ['hunter', 'shortbow', 2], ['rogue', 'dagger', 0],
  ['barbarian', 'club', 2], ['hunter', 'shortbow', 3],
] as const

const percentileIndex = (result: number) => Math.floor((result - 1) / 4)
export const recruitName = (draw: RecruitDraw | BaraldakOffer) => 'kind' in draw ? 'Baraldak'
  : draw.names.map((face, index) => nameGroups[index]![percentileIndex(face)]).join('')

const baraldakWeapon = 'warhammer'
const baraldakQuirk: Text = ['Baraldak agradece o resgate e se oferece para viajar com a companhia.',
  'Baraldak thanks you for rescuing him and offers to travel with the company.']

function baraldakChoices(): Decisions {
  const choices: Decisions = {
    ...initialDecisions, name: 'Baraldak', gender: 'masculine', ancestry: 'dwarf', heroClass: 'fighter', array: 1,
    base: { might: 6, dexterity: 4, awareness: 5, reason: 5, presence: 3, luck: 3 },
    clothing: 'casual-clothes', purchases: [{ id: baraldakWeapon, quantity: 1 }],
    weapons: [{ item: baraldakWeapon, copy: 1, grip: '1h' }], tracking: { currency: 0 },
    perks: { initial: { id: 'pack-mule' }, 'class-fighter': { id: 'heavy-arms' } },
  }
  return { ...choices, ...suggestTrainings(choices, deriveCharacter(choices), () => 0) }
}

export function baraldakAlly() {
  const character = deriveCharacter(baraldakChoices())
  return { namedId: baraldakId, profileId: 'guard', name: ['Baraldak', 'Baraldak'] as Text,
    hp: character.hp, maxHp: character.hp, armor: character.gear.armorRating, weapon: baraldakWeapon }
}

export function rollRecruit(ancestry: string, id: string): RecruitDraw {
  const faces = rollQuickDice([{ sides: 10, count: 9 }]).groups[0]!.dice.map(chain => chain[0]!)
  return { id, ancestry, names: [rollPercentile(faces.slice(0, 2)), rollPercentile(faces.slice(2, 4)), rollPercentile(faces.slice(4, 6))],
    profile: faces[6]!, quirk: rollPercentile(faces.slice(7, 9)) }
}

export function createRecruit(draw: RecruitDraw | BaraldakOffer): { choices: Decisions; character: Character; quirk: Text } | undefined {
  if ('kind' in draw) {
    const choices = baraldakChoices()
    const maxHp = deriveCharacter(choices).hp
    if (maxHp === null) return
    choices.tracking = { ...choices.tracking, hp: Math.min(maxHp, draw.hp) }
    const character = deriveCharacter(choices)
    if (canBackUpCharacter(character, choices)) return { choices, character, quirk: baraldakQuirk }
    return
  }
  const profile = profiles[draw.profile - 1]
  if (!profile || !ancestries.some(entry => entry.id === draw.ancestry)) return
  const [heroClass, weapon, array] = profile
  const entry = classes.find(item => item.id === heroClass)!
  const ranged = weapon === 'shortbow'
  const elf = draw.ancestry === 'elf'
  const [, ...quirk] = quirks.find(entry => draw.quirk <= entry[0])!
  const name = recruitName(draw)
  let seed = draw.names[0] * 10000 + draw.names[1] * 100 + draw.names[2] + draw.quirk
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const potential = draw.ancestry === 'human' ? attributePriorities[heroClass]!.key[0]![0]! : ''
  const choices: Decisions = {
    ...initialDecisions, name, gender: draw.names[2] % 2 ? 'masculine' : 'feminine', notes: quirk[0],
    ancestry: draw.ancestry, heroClass, array, base: assignClassAttributes(arrays[array]!, entry, potential, random), potential,
    resistance: draw.ancestry === 'draken' ? 'cold' : '', elfSkill: elf ? 'mysticism' : '', spells: elf ? { elf: 'light' } : {},
    clothing: 'casual-clothes', purchases: [{ id: weapon, quantity: 1 }],
    weapons: [{ item: weapon, copy: 1, grip: ranged ? '2h' : '1h' }], tracking: { currency: 0 },
  }
  Object.assign(choices, suggestTrainings(choices, deriveCharacter(choices), random))
  const priority = ranged ? ['steady-aim', 'tough', 'skirmisher'] : ['tough', 'skirmisher', 'steady-aim']
  for (const slot of deriveCharacter(choices).perkSlots) {
    const sheet = deriveCharacter(choices)
    const options = perks.filter(perk => !perk.choice && !sheet.countPerk(perk.id) && !sheet.perkReasons(perk, slot).length)
    const preferred = priority.flatMap(id => options.filter(perk => perk.id === id))[0]
    const perk = preferred ?? options[Math.floor(random() * options.length)]
    if (!perk) return
    choices.perks = { ...choices.perks, [slot.id]: { id: perk.id } }
  }
  const character = deriveCharacter(choices)
  if (canBackUpCharacter(character, choices)) return { choices, character, quirk }
}

export function repairRecruitPerks(choices: Decisions) {
  const taken = new Set<string>()
  const duplicates = Object.entries(choices.perks).filter(([, perk]) => {
    if (taken.has(perk.id)) return true
    taken.add(perk.id)
    return false
  })
  if (!duplicates.length) return

  const repaired = { ...choices, perks: { ...choices.perks } }
  for (const [id] of duplicates) {
    delete repaired.perks[id]
    const sheet = deriveCharacter(repaired)
    const slot = sheet.perkSlots.find(slot => slot.id === id)
    if (!slot) return
    const legal = perks.filter(perk => !perk.choice && !taken.has(perk.id)
      && !sheet.countPerk(perk.id) && !sheet.perkReasons(perk, slot).length)
    const preference = ['tough', 'skirmisher', 'steady-aim']
    const replacement = preference.flatMap(id => legal.filter(perk => perk.id === id))[0] ?? legal[0]
    if (!replacement) return
    taken.add(replacement.id)
    repaired.perks[id] = { id: replacement.id }
  }
  if (canBackUpCharacter(deriveCharacter(repaired), repaired)) return repaired
}

export function payJoiningFee(choices: Decisions, balance: number, offer: RecruitOffer): Decisions | undefined {
  const key = hireReceipt(offer.id)
  const receipts = choices.tracking?.soloReceipts ?? []
  if (receipts.includes(key)) return choices
  const cost = offer.silver * coin.silver
  if (balance < cost || receipts.length >= 2048) return
  return { ...choices, tracking: { ...choices.tracking, currency: balance - cost, soloReceipts: [...receipts, key] } }
}
