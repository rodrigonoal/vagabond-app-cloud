import type { Text } from './catalog'
import type { EnemyGroup } from './icemark-missions'
import { iceguardOn } from './icemark-people'

export const iceTrollTitle: Text = ['Enfrentar trolls do gelo nas montanhas', 'Face Ice Trolls in the mountains']
export const infestationTitle: Text = ['Libertar a região ocupada', 'Clear the occupied region']

type Follower = readonly [last: number, profile: string, name: Text, options?: { wolf?: true; unique?: true; weapon?: string }]
type NamedEntry = readonly [name: string, profile: string, page: number, sharedId?: string]
type Warband = { name: Text; leader: Omit<EnemyGroup, 'count'>; followers: readonly Follower[]; named: readonly NamedEntry[]; leaderFace?: 10; noUniqueLeader?: true }

// Icemark pp. 324–327, 374–376, 392–395, 396–399, 416–418. Combat stats come from Vagabond.
const warbands = {
  frostRat: {
    name: ['Ratos da Geada', 'Frost Rats'],
    leader: { profile: 'rat-giant', name: ['Matriarca dos Ratos da Geada', 'Frost Rat Matron'] },
    leaderFace: 10,
    followers: [[9, 'rat-giant', ['Rato da Geada', 'Frost Rat']]],
    named: [],
  },
  dwarf: {
    name: ['Anões', 'Dwarves'],
    leader: { profile: 'commander', name: ['Chefe Anão', 'Dwarf Chieftain'], morale: null },
    followers: [
      [4, 'guard', ['Guerreiro Anão', 'Dwarf Warrior']], [6, 'archer', ['Besteiro Anão', 'Dwarf Crossbowman'], { weapon: 'crossbow' }],
      [8, 'acolyte', ['Guardião da Vida Anão', 'Dwarf Lifekeeper']],
    ],
    named: [
      ['Rundrak of Zarormand', 'commander', 343], ['Hadrik One-Ear', 'knight', 343], ['Vargrom the Miner', 'guard', 343],
      ['Eldrak the Silent Forge', 'acolyte', 344], ['Varenarg Deepbrand', 'berserker', 344], ['Gorvak of the Black Anvil', 'knight', 344],
    ],
  },
  fey: {
    name: ['Fey', 'Fey'],
    leader: { profile: 'commander', name: ['Capitão Fey', 'Fey Captain'] },
    followers: [
      [3, 'guard', ['Guerreiro Fey', 'Fey Warrior']], [6, 'archer', ['Arqueiro Fey', 'Fey Archer']],
      [8, 'acolyte', ['Guardião da Vida Fey', 'Fey Lifekeeper']],
    ],
    named: [
      ['Arandriel the Moonbound', 'knight', 349], ['Loramir of the Deep Green', 'archer', 349], ['Velathen Nightthorn', 'assassin', 349],
      ['Arveline Brightbrook', 'acolyte', 350], ['Thoralith Emberfall', 'mage-fire', 350], ['Imrathane the Heartwood Seer', 'mage-frost', 350],
    ],
  },
  iceguard: {
    name: ['Guardas do Gelo', 'Iceguards'],
    leader: { profile: 'knight', name: ['Cavaleiro da Guarda do Gelo', 'Iceguard Rider'] },
    noUniqueLeader: true,
    followers: [
      [3, 'hobgoblin', ['Guerreiro da Guarda do Gelo', 'Iceguard Warrior']], [5, 'archer', ['Arqueiro da Guarda do Gelo', 'Iceguard Archer']],
      [6, 'acolyte', ['Curandeiro da Guarda do Gelo', 'Iceguard Healer']], [7, 'archer', ['Domador de Corvos Famintos', 'Hunger Crow Tamer']],
      [8, 'assassin', ['Assassino da Guarda do Gelo', 'Iceguard Assassin']], [9, 'knight', ['Cavaleiro da Guarda do Gelo', 'Iceguard Rider']],
    ],
    named: [1, 2, 3, 4, 5, 6].map((face): NamedEntry => {
      const person = iceguardOn(face)!
      return [person.name, person.profile, person.page, person.id]
    }),
  },
  barbarian: {
    name: ['Bárbaros', 'Barbarians'],
    leader: { profile: 'commander', name: ['Chefe Bárbaro', 'Barbarian Chieftain'] },
    followers: [
      [3, 'berserker', ['Guerreiro Bárbaro', 'Barbarian Warrior']], [6, 'archer', ['Arqueiro Bárbaro', 'Barbarian Archer']],
      [8, 'acolyte', ['Xamã Bárbaro', 'Barbarian Shaman']],
    ],
    named: [
      ['Margron Bloodtusk', 'berserker', 331], ['Draneth Ironthorn', 'commander', 331], ['Ragorn Stormhide', 'knight', 331],
      ['Falgrun Skymandir', 'berserker', 332], ['Vornak Thundrak', 'commander', 332], ['Varkad Doomrorn', 'knight', 332],
    ],
  },
  giant: {
    name: ['Gigantes', 'Giants'],
    leader: { profile: 'giant', name: ['Chefe Gigante', 'Giant Chieftain'] },
    followers: [
      [3, 'giant', ['Guerreiro Gigante', 'Giant Warrior']], [6, 'giant', ['Arqueiro Gigante', 'Giant Archer'], { weapon: 'longbow' }],
      [8, 'acolyte', ['Guardião da Vida Gigante', 'Giant Lifekeeper']],
    ],
    named: [
      ['Grondar Stonefist', 'giant', 359], ['Hagudruk the Tower', 'giant', 359], ['Ulgar Thunderstep', 'giant', 359],
      ['Vaelkrin the Boulderlord', 'giant', 359], ['Grumthar Stonejaw', 'giant', 360], ['Thorgar, Son of the First Mountain', 'giant', 360],
    ],
  },
  skulkrin: {
    name: ['Skulkrins', 'Skulkrins'],
    leader: { profile: 'commander', name: ['Patriarca Skulkrin', 'Skulkrin Patriarch'] },
    followers: [
      [5, 'goblin', ['Guerreiro Skulkrin', 'Skulkrin Warrior']],
      [7, 'archer', ['Caçador Skulkrin', 'Skulkrin Hunter']],
      [8, 'acolyte', ['Herbalista Skulkrin', 'Skulkrin Herbmaster']],
    ],
    named: [
      ['Zharakrin the Filthy', 'orc', 398], ['Fawkrin the Stinker', 'archer', 398],
      ['Druvkrin the Bonestepper', 'brigand', 399], ['Morgkrin the Cruel', 'commander', 399],
      ['Korgkrin the Unbound', 'acolyte', 399], ['Brekkrin the Big-Nose', 'archer', 399],
    ],
  },
  skraeth: {
    name: ['Skraeth’khar', 'Skraeth’khar'],
    leader: { profile: 'commander', name: ['Chefe Skraeth’khar', 'Skraeth’khar Chief'] },
    followers: [
      [3, 'brigand', ['Guerreiro Skraeth’khar', 'Skraeth’khar Fighter']],
      [6, 'acolyte', ['Envenenador Skraeth’khar', 'Skraeth’khar Poisoner']],
      [8, 'mage-frost', ['Invocador Skraeth’khar', 'Skraeth’khar Summoner']],
    ],
    named: [
      ['Skarr the Clawbreaker', 'berserker', 394], ['Myrleek the Plague-Binder', 'acolyte', 394],
      ['Skrith the Cold-Caller', 'mage-frost', 394], ['Varkh One-Tooth', 'brigand', 394],
      ['Bashkrin Bonemunch', 'thug', 394], ['Chilltail the Pest Whisperer', 'mage-frost', 395],
    ],
  },
  bandit: {
    name: ['Bandidos', 'Bandits'],
    leader: { profile: 'commander', name: ['Chefe Bandido', 'Bandit Chief'] },
    followers: [
      [2, 'bandit', ['Capanga Bandido', 'Bandit Thug']],
      [3, 'archer', ['Caçador Bandido', 'Bandit Hunter']],
      [4, 'brigand', ['Saqueador de Estrada', 'Road Reaver']],
      [5, 'troll', ['Troll do Gelo Mercenário', 'Hired Ice Troll']],
      [6, 'thug', ['Lutador de Arena', 'Pit Bruiser']],
      [7, 'acolyte', ['Curandeiro Bandido', 'Bandit Healer']],
      [8, 'berserker', ['Brutamontes Bandido', 'Bandit Brute']],
    ],
    named: [
      ['Rask the Butcher', 'berserker', 326], ['Darn Fellscar', 'guard', 326],
      ['Hedra the Whisper', 'thug', 326], ['Velna Black-Eye', 'thug', 326],
      ['Torn Gallow', 'brigand', 326], ['Rilla the Poison-Tongue', 'assassin', 327],
    ],
  },
  ulrok: {
    name: ['Ulroks', 'Ulroks'],
    leader: { profile: 'commander', name: ['Chefe Ulrok', 'Ulrok Chieftain'] },
    followers: [
      [3, 'orc', ['Guerreiro Ulrok', 'Ulrok Warrior']],
      [5, 'hobgoblin', ['Lanceiro Ulrok', 'Ulrok Lancer']],
      [6, 'bandit', ['Mestre de Feras Ulrok', 'Ulrok Beastmaster'], { wolf: true }],
      [8, 'acolyte', ['Xamã Ulrok', 'Ulrok Shaman']],
    ],
    named: [
      ['Krag Bloodtusk', 'berserker', 418], ['Thruk Bonecaller', 'acolyte', 418],
      ['Gornak the Chainbreaker', 'orc', 418], ['Mokh the Hill-Stalker', 'assassin', 418],
      ['Drakka Earthshaker', 'commander', 418], ['The Mountain King', 'giant', 418],
    ],
  },
  troll: {
    name: ['Trolls do Gelo', 'Ice Trolls'],
    leader: { profile: 'troll', name: ['Chefe dos Trolls do Gelo', 'Ice Troll Chieftain'] },
    followers: [
      [6, 'troll', ['Guerreiro Troll do Gelo', 'Ice Troll Warrior']],
      [7, 'ogre', ['Mestre de Feras Troll do Gelo', 'Ice Troll Beastmaster']],
      [8, 'troll', ['Devastador Troll do Gelo', 'Ice Troll Ravager']],
    ],
    named: [
      ['Grulk, the Ice-Gnawer', 'troll', 375], ['Brakkul, the Bone-Grinder', 'troll', 375],
      ['Kroldrak Spinehowl', 'troll', 375], ['Vragmur, the Skull-Sunderer', 'troll', 376],
      ['Ghravokk, the Spine-Taker', 'troll', 376], ['Krundar Hammermaw', 'troll', 376],
      ['Grumhar Shieldbreaker', 'troll', 376], ['Brogath Stone-Hurler', 'giant', 376],
      ['Kraavik Frost-Mutterer', 'mage-frost', 377], ['Drorgh Bonecrusher', 'troll', 377],
    ],
  },
  spider: {
    name: ['Aranhas de Icemark', 'Spiders of Icemark'],
    leader: { profile: 'spider-giant-black-widow', name: ['Rainha Viúva do Gelo', 'Ice Widow Queen'] },
    leaderFace: 10,
    followers: [
      [7, 'spider-giant', ['Aranha Presa-Gélida', 'Frostfang Spider']],
      [9, 'spider-giant-crab', ['Viúva Cuspidora de Ácido', 'Acidspit Widow']],
    ],
    named: [],
  },
  undead: {
    name: ['Mortos-vivos', 'Undead'],
    leader: { profile: 'wight', name: ['Lorde Espectral', 'Spectre Lord'] },
    followers: [
      [2, 'wight', ['Guerreiro Espectral', 'Spectre Warrior']],
      [4, 'wight', ['Arqueiro Espectral', 'Spectre Archer'], { weapon: 'shortbow' }],
      [5, 'wraith', ['Feiticeiro Espectral', 'Spectre Sorcerer']],
      [6, 'skeleton', ['Servo Esqueleto', 'Skeleton Servant']],
      [7, 'skeleton', ['Guerreiro Esqueleto', 'Skeleton Warrior'], { weapon: 'longsword' }],
      [8, 'necromancer', ['Necromante', 'Necromancer'], { unique: true }],
    ],
    named: [
      ['Sister Malvein, Grave Healer', 'wraith', 408],
      ['Othric the Bone Knight', 'skeleton', 408],
      ['Keldran the Crypt Warden', 'wight', 408],
      ['Sereth of the Open Grave', 'skeleton', 408],
      ['Morlain the Bone Shepherd', 'necromancer', 408],
      ['Valgorr, King of the Fallen', 'wight', 408],
    ],
  },
} satisfies Record<string, Warband>

export type WarbandFamily = keyof typeof warbands
const families: readonly WarbandFamily[] = ['skulkrin', 'skulkrin', 'skraeth', 'bandit', 'ulrok', 'troll']
export const infestationFamily = (face?: number) => face === undefined ? undefined : families[face - 1]
export const warbandName = (family: WarbandFamily) => warbands[family].name
export const warbandLeaderName = (family: WarbandFamily) => warbands[family].leader.name
export const warbandLeaderFace = (family: WarbandFamily) => (warbands[family] as Warband).leaderFace ?? 9

export type WarbandDraw = { followers: number[]; names?: number[]; namedId?: string; nameSides?: 10 }
type WarbandSighting = { at: number; site: string; sightings: number; defeatedAt?: number; captured?: true }
export type WarbandSightings = Record<string, WarbandSighting>

function namedEntry(family: WarbandFamily, row: NamedEntry, index: number) {
  const [name, profile, page, sharedId] = row
  return { id: sharedId ?? family + '-' + (index + 1), name, profile, page, role: warbandName(family) }
}

export function namedWarbandEnemy(family: WarbandFamily, face: number) {
  const row: NamedEntry | undefined = warbands[family].named[face - 1]
  return row && namedEntry(family, row, face - 1)
}

export function availableWarbandName(family: WarbandFamily, sightings?: WarbandSightings, unseen = false) {
  return warbands[family].named.some((row, index) => {
    const prior = sightings?.[namedEntry(family, row, index).id]
    return unseen ? !prior : prior?.defeatedAt === undefined
  })
}

export function knownWarbandEnemies(sightings?: WarbandSightings) {
  return (Object.keys(warbands) as WarbandFamily[]).flatMap(family => warbands[family].named.flatMap((row, index) => {
    const person = namedEntry(family, row, index)
    const sighting = sightings?.[person.id]
    return sighting ? [{ ...person, ...sighting }] : []
  }))
}

export function infestationRoster(family: WarbandFamily, count: number, draw: WarbandDraw, sightings?: WarbandSightings,
  reserve: 'leader' | 'named' | 'none' | 'leaderOnly' = 'leader') {
  const table: Warband = warbands[family]
  const leaderFace = table.noUniqueLeader ? undefined : warbandLeaderFace(family)
  const named = table.named.slice(0, draw.nameSides ?? 6).map((row, index) => namedEntry(family, row, index))
  const availableName = reserve !== 'leaderOnly' && (!!draw.namedId || named.some(person => sightings?.[person.id]?.defeatedAt === undefined))
  let leader = reserve === 'leader' || reserve === 'leaderOnly'
  let namedSlot = reserve === 'named'
  let remaining = count - Number(leader || namedSlot)
  const roles = new Map<Follower, number>()
  for (const face of draw.followers) {
    if (!remaining) break
    if (face === leaderFace ? leader : face === 10 && (namedSlot || !availableName)) continue
    if (face === leaderFace) leader = true
    else if (face === 10) namedSlot = true
    else {
      const role = table.followers.find(([last]) => face <= last)!
      if (role[3]?.unique && roles.has(role)) continue
      roles.set(role, (roles.get(role) ?? 0) + 1)
    }
    remaining--
  }
  const roster: EnemyGroup[] = leader ? [{ ...table.leader, count: 1 }] : []
  const person = named.find(entry => entry.id === draw.namedId)
  const namedGroup: EnemyGroup | undefined = namedSlot && person
    ? { profile: person.profile, name: [person.name, person.name], count: 1, namedId: person.id } : undefined
  if (reserve === 'named' && namedGroup) roster.unshift(namedGroup)
  for (const [[, profile, name, options], count] of roles) {
    roster.push({ profile, name, count, ...(options?.weapon && { weapon: options.weapon }) })
    if (options?.wolf) roster.push({ profile: 'wolf', name: ['Lobo do Mestre de Feras', 'Beastmaster’s Wolf'], count })
  }
  if (reserve !== 'named' && namedGroup) roster.push(namedGroup)
  return { roster: family === 'undead' ? roster.map(group => ({ ...group, undead: true as const })) : roster,
    remaining, needsName: namedSlot && !person, leader, namedSlot }
}
