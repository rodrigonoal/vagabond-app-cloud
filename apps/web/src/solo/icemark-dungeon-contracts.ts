import type { Text } from './catalog'
import { nearestMappedCity, nearestMappedSite } from './icemark-missions'
import { icemarkCaverns, icemarkPalaces, icemarkPlace, icemarkRuins, icemarkTemples } from './icemark-world'
import { frostRatPelt, frostRatTail } from './icemark-hunts'
import { wolfFang, wolfSpoils } from './icemark-wolves'

// Dungeon contracts issued by the guardhouse (Icemark pp. 229, 235–248).
const contracts = {
  banditStronghold: {
    title: ['Derrotar o chefe bandido', 'Defeat the Bandit Chief'],
    sites: icemarkRuins,
    family: 'bandit',
  },
  prisonerRescue: {
    title: ['Resgatar os prisioneiros', 'Rescue the prisoners'],
    sites: icemarkCaverns,
    family: 'skulkrin',
  },
  iceWidow: {
    title: ['Enfrentar a Rainha Viúva do Gelo', 'Face the Ice Widow Queen'],
    sites: icemarkCaverns,
    family: 'spider',
  },
  ruinRelic: {
    title: ['Recuperar a relíquia nas ruínas', 'Recover the relic in the ruins'],
    sites: icemarkRuins,
  },
  wantedBandit: {
    title: ['Capturar o bandido procurado', 'Capture the wanted bandit'],
    sites: icemarkRuins,
    family: 'bandit',
  },
  palacePurge: {
    title: ['Limpar o palácio infestado', 'Clear the occupied palace'],
    sites: icemarkPalaces,
  },
  cavernPurge: {
    title: ['Limpar a caverna infestada', 'Clear the occupied cavern'],
    sites: icemarkCaverns,
  },
  templePurge: {
    title: ['Limpar o templo ocupado', 'Clear the occupied temple'],
    sites: icemarkTemples,
    family: 'spider',
  },
  frostRatPurge: {
    title: ['Conter a praga de Ratos da Geada', 'Stop the Frost Rat plague'],
    sites: [],
    family: 'frostRat',
  },
  palacePlunder: {
    title: ['Recuperar o saque do palácio', 'Recover the palace plunder'],
    sites: icemarkPalaces,
  },
  priestRescue: {
    title: ['Resgatar o sacerdote', 'Rescue the priest'],
    sites: icemarkTemples,
  },
  nightleechPurge: {
    title: ['Conter a praga de sanguessugas', 'Stop the plague of killer leeches'],
    sites: icemarkRuins,
    family: 'nightleech',
  },
} as const satisfies Record<string, { title: Text; sites: readonly string[]; family?: string }>

export type DungeonContractKind = keyof typeof contracts
export type RelicFamily = 'bandit' | 'skulkrin' | 'skraeth'
export type PalaceFamily = RelicFamily | 'troll'
export type CavernFamily = PalaceFamily | 'spider' | 'wolf'
export type DungeonFamily = CavernFamily | 'nightleech' | 'frostRat'
const cavernFamilies: readonly CavernFamily[] = ['bandit', 'spider', 'skulkrin', 'troll', 'skraeth', 'wolf']
export const cavernFamilyOn = (face?: number) => face === undefined ? undefined : cavernFamilies[face - 1]
const palaceFamilies: readonly PalaceFamily[] = ['skraeth', 'bandit', 'bandit', 'skulkrin', 'skulkrin', 'troll']
export const palaceFamilyOn = (face?: number) => face === undefined ? undefined : palaceFamilies[face - 1]
export const dungeonContract = <Kind extends DungeonContractKind>(kind: Kind) => contracts[kind]
export const isDungeonContract = (kind?: string): kind is DungeonContractKind =>
  kind !== undefined && Object.hasOwn(contracts, kind)

export function relicFamilyOn(face?: number): RelicFamily | undefined {
  if (face !== undefined && face >= 1 && face <= 6) return face <= 2 ? 'bandit' : face <= 4 ? 'skulkrin' : 'skraeth'
}

const trophiesByFamily: Record<RelicFamily | 'troll', { name: Text; max: number }> = {
  bandit: { name: ['Faixa de bandido', 'Bandit Sash'], max: 4 },
  skulkrin: { name: ['Brinco de identificação skulkrin', 'Skulkrin Ear-Tag'], max: 3 },
  skraeth: { name: ['Presa Skraeth’khar', 'Skraeth’khar Fang'], max: 4 },
  troll: { name: ['Fragmento de presa de troll do gelo', 'Ice Troll Tusk Fragment'], max: 5 },
}

const nightleechFang: Text = ['Presa de sanguessuga noturna', 'Nightleech Fang']
const blackIchorSac: Text = ['Bolsa de icor negro', 'Black Ichor Sac']
export const dungeonContractTrophy = (family: DungeonFamily): Text | undefined =>
  family === 'spider' ? undefined : family === 'wolf' ? wolfFang : family === 'nightleech' ? nightleechFang : family === 'frostRat' ? frostRatTail : trophiesByFamily[family].name

// Icemark pp. 386–387. The variants use Vagabond's Giant Leech profile.
export function nightleechWarband(count: number, faces: readonly number[]) {
  const groups = [
    { name: ['Sanguessuga necrófaga', 'Carrion Nightleech'] as Text, profile: 'leech-giant', count: 0 },
    { name: ['Sanguessuga cuspideira', 'Nightleech Spitter'] as Text, profile: 'leech-giant', count: 0 },
    { name: ['Matriarca das sanguessugas', 'Nightleech Matron'] as Text, profile: 'leech-giant', count: 0 },
  ]
  let remaining = count
  for (const face of faces) {
    if (!remaining) break
    const group = groups[face <= 5 ? 0 : face <= 9 ? 1 : 2]!
    if (face === 10 && group.count) continue
    group.count++
    remaining--
  }
  return { roster: groups.filter(group => group.count), remaining }
}

const banditSpoils: readonly Text[] = [
  ['1d6 rações', '1d6 rations'],
  ['1d10 pratas', '1d10 silver'],
  ['1d6 folhas de chama-doce', '1d6 Sweetflame Leaves'],
  ['Duas poções na T26', 'Two potions on T26'],
  ['1d10 bandagens', '1d10 bandages'],
  ['Machado de batalha de duas mãos', 'Two-handed battle axe'],
]

const skulkrinSpoils: readonly Text[] = [
  ['1d3 pratas', '1d3 silver'],
  ['1d6 rações', '1d6 rations'],
  ['1d10 rações', '1d10 rations'],
  ['1d6 bandagens', '1d6 bandages'],
  ['Poção Água da Vida', 'Waters of Life Potion'],
  ['Poção Água da Vida', 'Waters of Life Potion'],
  ['Espada Curta Mordida da Geada', 'Frostbite Short Sword'],
]

const skraethSilver: Text = ['1d6 pratas', '1d6 silver']
const skraethSpoils: readonly Text[] = [
  skraethSilver, skraethSilver, skraethSilver,
  ['Muco seco', 'Dried Mucus'],
  ['Tendão preênsil', 'Grappling Tendon'],
  ['Adaga venenosa skraeth’khar', 'Skraeth’khar Poisonous Dagger'],
]

const iceCrystals: Text = ['1d6 cristais gélidos', '1d6 ice crystals']
const trollSpoils: readonly Text[] = [
  iceCrystals, iceCrystals, ['Maça gigante de troll do gelo', 'Ice Troll Giant Mace'], ['1d10 pratas', '1d10 silver'],
  ['Capa Protetora da Geada', 'Cape of the Frostward'],
]

const otherSpoils = { bandit: banditSpoils, skulkrin: skulkrinSpoils, skraeth: skraethSpoils, troll: trollSpoils }

export const dungeonLootSides = (family?: DungeonFamily) => family === 'wolf' || family === 'frostRat' ? 6 : 10
const widowCarapace: Text = ['Carapaça da Rainha Aranha', 'Queen Spider Carapace']
const spiderLoot: readonly Text[] = [
  ['Olho de Aranha', 'Spider Eye'], ['Seda de Aranha', 'Spider Silk'], ['Bolsa de Veneno Gélido', 'Frost Venom Sac'],
]

export function dungeonContractLoot(family: DungeonFamily, faces: readonly number[], carapace?: true, collectSilk = false) {
  if (family === 'wolf') {
    const spoils = faces.map(wolfSpoils)
    return { trophies: spoils.filter(item => item === wolfFang).length,
      results: [spoils.map(([pt]) => pt).join(' · '), spoils.map(([, en]) => en).join(' · ')] as Text }
  }
  if (family === 'frostRat') {
    const spoils = faces.map(face => face <= 3 ? frostRatTail : frostRatPelt)
    return { trophies: spoils.filter(item => item === frostRatTail).length,
      results: [spoils.map(([pt]) => pt).join(' · '), spoils.map(([, en]) => en).join(' · ')] as Text }
  }
  if (family === 'nightleech') {
    const spoils = faces.map(face => face <= 7 ? nightleechFang : blackIchorSac)
    return { trophies: spoils.filter(item => item === nightleechFang).length,
      results: [spoils.map(([pt]) => pt).join(' · '), spoils.map(([, en]) => en).join(' · ')] as Text }
  }
  if (family === 'spider') {
    const spoils = faces.map(face => spiderLoot[face <= 3 ? 0 : face <= 5 ? 1 : 2]!)
    if (carapace) spoils.push(widowCarapace)
    const results: Text = [spoils.map(([pt]) => pt).join(' · '), spoils.map(([, en]) => en).join(' · ')]
    return { trophies: collectSilk ? faces.filter(face => face === 4 || face === 5).length : 0, results }
  }
  const { name, max } = trophiesByFamily[family]
  const trophies = faces.filter(face => face <= max).length
  const other = faces.filter(face => face > max).map(face => otherSpoils[family][face - max - 1]!)
  const results: Text = [[trophies + ' × ' + name[0], ...other.map(([pt]) => pt)].join(' · '),
    [trophies + ' × ' + name[1], ...other.map(([, en]) => en)].join(' · ')]
  return { trophies, results }
}

export const cavernPurgeTrophy = (family: DungeonFamily) => family === 'spider' ? spiderLoot[1]! : dungeonContractTrophy(family)!

export function dungeonContractOffer(number: number | undefined, issuer: string | undefined, version: number):
  { kind: DungeonContractKind; destination: string } | undefined {
  if (number === 43 && version >= 33) {
    const destination = icemarkPlace(issuer)?.settlementType === 'city' ? issuer : nearestMappedCity(issuer)
    return destination ? { kind: 'frostRatPurge', destination } : undefined
  }
  if (version < 6) return
  const kind = number === 7 ? 'banditStronghold' : number === 8 ? 'prisonerRescue'
    : number === 9 && version >= 7 ? 'iceWidow' : number === 10 && version >= 8 ? 'ruinRelic'
      : number === 12 && version >= 9 ? 'wantedBandit'
        : number === 16 && version >= 12 ? 'palacePurge'
          : number === 17 && version >= 13 ? 'cavernPurge'
            : number === 19 && version >= 15 ? 'templePurge'
              : number === 28 && version >= 24 ? 'nightleechPurge'
                : number === 46 && version >= 34 ? 'priestRescue'
                  : number === 47 && version >= 35 ? 'palacePlunder' : undefined
  if (!kind) return
  const destination = nearestMappedSite(contracts[kind].sites, issuer)
  if (destination) return { kind, destination }
}
