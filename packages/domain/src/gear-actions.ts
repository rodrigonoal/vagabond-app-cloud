import { inventoryRules } from '@vagabond/rulebook/gear'
import type { Decisions, Grip, Hand } from './choices'
import { isMusicalInstrument, weaponGrips } from './gear'
import type { deriveGear } from './gear'
import { relicBondLimit } from './sheet-tracking'

type Gear = ReturnType<typeof deriveGear>
type Line = Gear['lines'][number]
type WeaponChoice = { kind: 'weapon'; line: Line; copy: number; grip: Grip; hands: number; id: string }
type HeldItemChoice = { kind: 'focus' | 'instrument' | 'light'; line: Line; hands: number; id: string }
type HandChoice = WeaponChoice | HeldItemChoice
type HandAssignments = Pick<Decisions, 'weapons' | 'heldFocus' | 'focusHand' | 'heldInstrument' | 'instrumentHand' | 'heldLights'>
type Loadout = Record<Hand, HandChoice | undefined>

export const handIds = ['left', 'right'] as const
export const emptyHands: Loadout = { left: undefined, right: undefined }
const otherHand = (hand: Hand): Hand => hand === 'left' ? 'right' : 'left'

function weaponChoice(line: Line, copy: number, grip: Grip): WeaponChoice {
  return { kind: 'weapon', line, copy, grip, hands: grip === '2h' ? 2 : 1, id: `weapon:${line.key}|${copy}|${grip}` }
}

function heldItemChoice(kind: HeldItemChoice['kind'], { line, hands }: NonNullable<Gear['heldFocus']>): HeldItemChoice {
  return { kind, line, hands, id: `${kind}:${line.key}` }
}

export function handLoadout(state: Decisions, gear: Gear): Loadout {
  const held: { choice: HandChoice; hand?: Hand }[] = gear.equipped.map(({ line, copy, grip }) => ({
    choice: weaponChoice(line, copy, grip),
    hand: state.weapons.find(({ item, copy: heldCopy }) => item === line.key && heldCopy === copy)?.hand,
  }))
  for(const {hand,line} of gear.heldLights)held.push({hand,choice:{kind:'light',line,hands:1,id:'light:'+line.key}})
  if (gear.heldFocus) held.push({ choice: heldItemChoice('focus', gear.heldFocus), hand: state.focusHand })
  if (gear.heldInstrument) held.push({ choice: heldItemChoice('instrument', gear.heldInstrument),
    hand: state.heldInstrument ? state.instrumentHand : state.focusHand })
  const twoHanded = held.find(({ choice }) => choice.hands === 2)?.choice
  const loadout: Loadout = { left: twoHanded, right: twoHanded }
  if (twoHanded) return loadout

  // Place explicit assignments first, then fill the open hands for older records.
  const placed = new Set<HandChoice>()
  for (const { choice, hand } of held) {
    if (!hand || loadout[hand]) continue
    loadout[hand] = choice
    placed.add(choice)
  }
  for (const { choice } of held) {
    const empty = handIds.find((hand) => !loadout[hand])
    if (!empty) break
    if (!placed.has(choice)) loadout[empty] = choice
  }
  return loadout
}

function independentItem(loadout: Loadout, hand: Hand) {
  const item = loadout[otherHand(hand)]
  return item?.hands === 1 ? item : undefined
}

export function handItemMatches(gear: Gear, choice: HandChoice | undefined, key: string) {
  if (!choice) return false
  const ritual = gear.ritualDagger
  if (choice.kind === 'weapon' && ritual?.line.key === choice.line.key && ritual.copy === choice.copy) return ritual.key === key
  return choice.line.key === key
}

export function handChoices(gear: Gear, loadout: Loadout, hand: Hand, itemKey?: string) {
  const other = independentItem(loadout, hand)
  const allowedHands = other ? 1 : 2
  const otherSlots = other?.kind === 'weapon' ? other.line.equippedSlots ?? 0 : 0
  const weapons = gear.lines.flatMap((line) => {
    const ritual = gear.ritualDagger?.line === line ? gear.ritualDagger : undefined
    if (itemKey !== undefined && line.key !== itemKey && ritual?.key !== itemKey) return []
    if (other && other.kind !== 'weapon' && other.line === line) return []
    const grips = weaponGrips(line.item)
    if (!grips.length || (line.equippedSlots ?? 0) + otherSlots > inventoryRules.equippedWeaponSlots) return []
    const copies = new Set([
      ...Array.from({ length: Math.min(line.carried, ritual && itemKey === line.key ? 3 : 2) }, (_, index) => index + 1),
      ...(ritual && ritual.copy <= line.carried ? [ritual.copy] : []),
      ...gear.equipped.filter((weapon) => weapon.line === line).map(({ copy }) => copy),
    ])
    return [...copies]
      .filter((copy) => other?.kind !== 'weapon' || other.line.key !== line.key || copy !== other.copy)
      .flatMap((copy) => grips.map((choice) => weaponChoice(line, copy, choice))
        .filter((choice) => choice.hands <= allowedHands && (itemKey === undefined || handItemMatches(gear, choice, itemKey))))
  })
  const foci = other?.kind === 'focus' ? [] : (gear.castingEquipment?.focusOptions ?? [])
    .filter(({ line, hands }) => !isMusicalInstrument(line.item) && hands <= allowedHands && (itemKey === undefined || line.key === itemKey)
      && (other?.kind !== 'weapon' || other.line !== line))
    .map((item) => heldItemChoice('focus', item))
  const instruments = other?.kind === 'instrument' ? [] : gear.instrumentOptions
    .filter(({ line, hands }) => hands <= allowedHands && (itemKey === undefined || line.key === itemKey))
    .map((item) => heldItemChoice('instrument', item))
  const lights=gear.lightOptions.filter(line=>(itemKey===undefined||line.key===itemKey)&&(line!==other?.line||line.carried>1))
    .map((line):HeldItemChoice=>({kind:'light',line,hands:1,id:'light:'+line.key}))
  return [...weapons, ...foci, ...instruments,...lights]
}

export function equipInHand(loadout: Loadout, hand: Hand, choice?: HandChoice): HandAssignments {
  const remaining = independentItem(loadout, hand)
  const assignments = handIds.map((id) => ({ hand: id, choice: id === hand ? choice : remaining }))
  const focus = assignments.find(({ choice }) => choice?.kind === 'focus')
  const instrument = assignments.find(({ choice }) => choice?.kind === 'instrument')
  return {
    weapons: assignments.flatMap(({ hand, choice }) => choice?.kind === 'weapon'
      ? [{ item: choice.line.key, copy: choice.copy, grip: choice.grip, hand }] : []),
    heldFocus: focus?.choice?.line.key,
    focusHand: focus?.hand,
    heldLights:assignments.some(a=>a.choice?.kind==='light')?Object.fromEntries(assignments.flatMap(({hand,choice})=>choice?.kind==='light'?[[hand,choice.line.key]]:[])):undefined,
    heldInstrument: instrument?.choice?.line.key,
    instrumentHand: instrument?.hand,
  }
}

const isShield = ({ line }: WeaponChoice) => ['shield', 'greatshield', 'spiked-shield'].includes(line.item.id)
const isRanged = ({ line }: WeaponChoice) => line.item.weapon?.skills.includes('ranged') ?? false
const isVersatile = ({ line }: WeaponChoice) => line.item.weapon?.grip === 'versatile'
const byWeaponSize = (a: WeaponChoice, b: WeaponChoice) => (a.line.item.slots ?? 0) - (b.line.item.slots ?? 0)
  || (a.line.item.weapon?.damage ?? 0) - (b.line.item.weapon?.damage ?? 0)
  || Number(b.line.item.id === 'dagger') - Number(a.line.item.id === 'dagger')

export function startingPackLoadout(gear: Gear, hasAthame: boolean): HandAssignments & Pick<Decisions, 'ritualDagger'> {
  const pack = gear.pack
  const fromPack = ({ line }: HandChoice) => line.sources.find(({ name }) => name === pack?.name)?.quantity ?? 0
  const packWeapons = (choices: HandChoice[]) => choices.filter((choice): choice is WeaponChoice =>
    choice.kind === 'weapon' && choice.copy <= fromPack(choice))
  const choices = handChoices(gear, emptyHands, 'left')
  const rightOptions = (left: HandChoice) => left.hands === 2 ? [] : packWeapons(handChoices(gear, { ...emptyHands, left }, 'right'))
  const foci = choices.filter((choice): choice is HeldItemChoice => choice.kind === 'focus'
    || choice.kind === 'instrument' && !!gear.castingEquipment?.focusOptions.some(({ line }) => line === choice.line))
    .sort((a, b) => a.hands - b.hands || Number(Boolean(fromPack(b))) - Number(Boolean(fromPack(a))))
  const specialized = foci.find(({ line }) => !line.item.focus && line.item.id !== 'trinket')
  const ritual = gear.ritualDagger
  const dagger = hasAthame && gear.castingEquipment && (ritual || gear.relicBondCount < relicBondLimit) ? choices.find((choice): choice is WeaponChoice =>
    choice.kind === 'weapon' && choice.line.item.id === 'dagger' && choice.hands === 1
      && (!ritual || (choice.line === ritual.line && choice.copy === ritual.copy))) : undefined
  const focus = specialized ?? dagger ?? foci[0]
  if (focus) {
    const right = rightOptions(focus).sort((a, b) => Number(isVersatile(b)) - Number(isVersatile(a)) || byWeaponSize(b, a))[0]
    return {
      ...(right ? equipInHand({ ...emptyHands, left: focus }, 'right', right) : equipInHand(emptyHands, 'left', focus)),
      ...(focus.kind === 'weapon' && !ritual ? { ritualDagger: { item: focus.line.key, copy: focus.copy, bound: true as const } } : {}),
    }
  }

  const weapons = packWeapons(choices)
  const pairs = weapons.filter(({ hands }) => hands === 1)
    .flatMap((left) => rightOptions(left).map((right) => ({ left, right })))
  const mixedAtRange = ({ left, right }: typeof pairs[number]) => !isRanged(left) && isRanged(right)
  const pair = pairs.sort((a, b) => Number(isShield(b.left)) - Number(isShield(a.left))
    || Number(mixedAtRange(b)) - Number(mixedAtRange(a))
    || Number(isVersatile(b.right)) - Number(isVersatile(a.right))
    || Number(byWeaponSize(a.left, a.right) > 0) - Number(byWeaponSize(b.left, b.right) > 0)
    || byWeaponSize(b.right, a.right) || byWeaponSize(a.left, b.left))[0]
  if (pair) return equipInHand({ ...emptyHands, left: pair.left }, 'right', pair.right)

  const single = weapons.filter((choice) => !isShield(choice) || choice.hands === 1)
    .sort((a, b) => b.hands - a.hands || byWeaponSize(b, a))[0]
  return equipInHand(emptyHands, single && isShield(single) ? 'left' : 'right', single)
}

export function toggleHandItem(gear: Gear, loadout: Loadout, hand: Hand, key: string) {
  if (gear.flyingHarpy) return
  const other = otherHand(hand)
  const current = loadout[hand]
  const opposite = loadout[other]
  const choices = handChoices(gear, emptyHands, hand, key)
  const matchesCopy = (candidate: HandChoice, existing: HandChoice) => candidate.kind === existing.kind
    && (candidate.kind !== 'weapon' || existing.kind === 'weapon' && candidate.copy === existing.copy)
  const one = choices.find(({ hands }) => hands === 1)
  const two = choices.find(({ hands }) => hands === 2)
  if (current && handItemMatches(gear, current, key)) {
    const remaining = current.hands === 2 && choices.find((choice) => choice.hands === 1 && matchesCopy(choice, current))
    return remaining ? equipInHand(emptyHands, other, remaining) : equipInHand(loadout, hand)
  }
  if (opposite && handItemMatches(gear, opposite, key)) {
    const versatile = choices.find((choice) => choice.hands === 2 && matchesCopy(choice, opposite))
    if (versatile) return equipInHand(emptyHands, hand, versatile)
    if (one && (one.kind !== 'weapon' && one.kind!=='light' || gear.inventoryLines.find((line) => line.key === key)?.carried === 1)) return equipInHand(emptyHands, hand, one)
  }
  if (!one && two) return equipInHand(emptyHands, hand, two)
  const choice = handChoices(gear, loadout, hand, key).find(({ hands }) => hands === 1)
  return choice && equipInHand(loadout, hand, choice)
}
