import { ancestries } from '@vagabond/rulebook/people'
import type { HuntTerrain } from './hunting'
import { wildernessHazardEvents, wildernessSupplyEvents } from './icemark-wilderness-supplies'
import { wildernessConflicts } from './icemark-wilderness-conflicts'

export const scoutPrice = 5
export const isFeyAncestry = (id?: string) => ancestries.some(ancestry => ancestry.id === id && ancestry.type === 'Feérico')

export const wildernessGatheringEvents = {
  88: { action: 'woodcut', title: ['Floresta rica em madeira', 'Timber-Rich Forest'],
    hint: ['Corte madeira aqui na próxima Jornada para colher o dobro em caso de êxito.',
      'Cut wood here during the next Shift to collect twice as much on success.'] },
  92: { action: 'hunt', title: ['Caça abundante', 'Abundant Game'],
    hint: ['Cace aqui na próxima Jornada para colher o dobro de carne ou rações depois de abater a presa.',
      'Hunt here during the next Shift to harvest twice the meat or rations after bringing down the game.'] },
  97: { action: 'forage', title: ['Terreno rico em ervas', 'Herb-Rich Grounds'],
    hint: ['Use uma foice de coleta aqui na próxima Jornada para colher o dobro de ervas em caso de êxito.',
      'Use a sickle here during the next Shift to gather twice as many herbs on success.'] },
  126: { action: 'mine', title: ['Veios ricos em minério', 'Rich Veins of Ore'],
    hint: ['Minere com picaretas aqui na próxima Jornada para extrair o dobro de metal em caso de êxito.',
      'Mine with pickaxes here during the next Shift to extract twice as much metal on success.'] },
} as const
export type GatheringEvent = keyof typeof wildernessGatheringEvents
export const isGatheringEvent = (number: number): number is GatheringEvent => Object.hasOwn(wildernessGatheringEvents, number)

// Icemark v1.4, T16, pp. 456–457. Columns follow the source order.
// Rows advance from 11 through 66, with the first die as the tens digit.
const table = [
  [1, 5, 6, 4], [2, 11, 8, 9], [3, 73, 13, 10], [7, 18, 15, 19], [14, 22, 17, 20], [16, 23, 26, 21],
  [27, 24, 30, 28], [121, 25, 31, 33], [34, 29, 36, 37], [35, 122, 42, 39], [38, 45, 43, 44], [46, 48, 49, 53],
  [47, 50, 123, 55], [49, 54, 56, 56], [51, 56, 58, 64], [56, 59, 60, 65], [57, 62, 61, 70], [68, 63, 66, 81],
  [69, 124, 71, 56], [12, 72, 74, 82], [75, 56, 77, 88], [79, 80, 78, 86], [92, 83, 97, 89], [91, 125, 56, 87],
  [93, 84, 95, 90], [94, 126, 96, 100], [56, 35, 98, 103], [99, 105, 106, 101], [101, 108, 56, 105], [104, 56, 41, 56],
  [105, 110, 111, 107], [109, 101, 35, 102], [56, 111, 105, 117], [118, 113, 129, 119], [127, 112, 101, 120], [128, 114, 116, 35],
] as const
const column: Record<HuntTerrain, number> = { plains: 0, mountain: 1, hill: 2, forest: 3 }

// Published event index, pp. 272–317.
const index = [
  [272, 'The Bandit’s Tax'],
  [272, 'The Frozen Mire'],
  [273, 'The Crimson Feast'],
  [273, 'The Ensnaring Woods'],
  [273, 'Avalanche!'],
  [273, 'Spoiled Food'],
  [274, 'Ice-Bound Caravan'],
  [274, 'The Lone Rider'],
  [274, 'The Hollow Tree'],
  [275, 'The Silent Clearing'],
  [275, 'The Collapsing Ledge'],
  [275, 'The Abandoned Cart'],
  [275, 'The Wind-Scoured Cairn'],
  [276, 'The Stray Mount'],
  [276, 'Battlefield Remnants'],
  [276, 'Travelling Minstrels'],
  [277, 'The Broken Cart'],
  [277, 'The Massacre'],
  [278, 'A Desperate Struggle'],
  [278, 'The Vanished Camp'],
  [278, 'Forest Feast'],
  [279, 'The Dangerous Bridge'],
  [279, 'A Hidden Cave'],
  [279, 'Thin Air'],
  [279, 'Eyes Upon the Ridge'],
  [280, 'The Hidden Threat'],
  [280, 'Useful herbs'],
  [280, 'Lost equipment from backpack'],
  [280, 'Extremely cold wind'],
  [281, 'A note'],
  [281, 'Sudden mist'],
  [282, 'Empty Shelter'],
  [282, 'Lost in the Thicket'],
  [282, 'Errant market caravan'],
  [282, 'You find Wild Horses'],
  [283, 'Ancient battlefield area'],
  [283, 'The Forest’s Embrace'],
  [284, 'Hunger crows'],
  [284, 'The Silent Pool'],
  [284, 'Skulkrin Ambush'],
  [285, 'The Abandoned Ruins'],
  [285, 'The Beating of the Skulkrin'],
  [286, 'The Abandoned Camp'],
  [286, 'The Wolf Trap'],
  [286, 'The Skulkrin Ambush'],
  [287, 'Mistbloods!'],
  [287, 'The Whispering Stones'],
  [287, 'The Broken Tower'],
  [288, 'The Wandering Skald'],
  [288, 'The Bridge Toll'],
  [288, 'The Lost Child'],
  [289, 'The Hidden Cache'],
  [289, 'The Spider’s Gift'],
  [289, 'The Mad Bandit’s Challenge'],
  [290, 'The Treant’s Request'],
  [291, 'The Dwarven Merchants'],
  [291, 'The Wandering Pilgrims'],
  [292, 'The Blood in the Snow'],
  [292, 'The Ice-Worn Bridge'],
  [293, 'The Abandoned Camp'],
  [293, 'The Broken Banner'],
  [293, 'The Merchant’s Folly'],
  [294, 'The Glacial Cavern'],
  [294, 'The Echoing Howl'],
  [294, 'The Silvered Lake'],
  [295, 'The Snowbound Hermit'],
  [295, 'The Trapped Door'],
  [295, 'The Starved Hound'],
  [296, 'The Horn'],
  [296, 'The Hungry Mire'],
  [297, 'Trail of Blood'],
  [297, 'The Wrong Place'],
  [297, 'Rockfall Refuge'],
  [298, 'Slave Traders'],
  [298, 'The Desperate Merchants'],
  [299, 'The Hermit'],
  [299, 'The Clumsy One Falls Again'],
  [299, 'Territory of the Ice Trolls'],
  [299, 'Patrol on the Road'],
  [300, 'The Cave Ahead'],
  [300, 'A Grim Reminder'],
  [300, 'The Fey Bard'],
  [301, 'The Earth Trembles'],
  [301, 'The Thin Air'],
  [301, 'Signs of the Hunt'],
  [301, 'Frozen Footprints'],
  [302, 'Fire in the Snow'],
  [302, 'Timber-Rich Forest'],
  [302, 'Practice Grounds'],
  [302, 'The Dead Scout'],
  [303, 'The Snow Hermit'],
  [303, 'Abundant Game'],
  [304, 'The Fallen Fey'],
  [304, 'The Dust Dealers'],
  [304, 'The Wanderer’s Warning'],
  [305, 'The Lone Corpse'],
  [305, 'Herb-Rich Grounds'],
  [305, 'The Abandoned Forge'],
  [305, 'Frozen Supplies'],
  [306, 'Skulkrin Ambush'],
  [306, 'Dragon Hunters'],
  [306, 'The Treant’s Hand'],
  [307, 'The Hollow Tree'],
  [307, 'The Beggars’ Circle'],
  [308, 'The Vengeful'],
  [308, 'Shackled Strength'],
  [309, 'The Hanging Cages'],
  [310, 'The Worst Ambush Ever'],
  [310, 'The Wolf-Menace'],
  [310, 'A peaceful place'],
  [311, 'Ulrok Territory'],
  [311, 'The Blood Totems'],
  [311, 'The Howling Pass'],
  [312, 'Trial of Strength'],
  [312, 'The Treant’s Hand'],
  [313, 'The Stragglers'],
  [313, 'Web-Choked Passage'],
  [314, 'Stampede'],
  [314, 'Treacherous Slopes'],
  [314, 'The Silent Hut'],
  [315, 'Howling Gale'],
  [315, 'Storm Over the Peaks'],
  [315, 'The Caravan of Bones'],
  [316, 'The Drums of the Skulkrin'],
  [316, 'The Scout'],
  [316, 'Rich Veins of Ore'],
  [317, 'Riders on the Horizon'],
  [317, 'The Gnashing Laughter'],
  [317, 'The Ancient Monolith'],
] as const satisfies readonly (readonly [number, string])[]

const nativeNames: Partial<Record<number, string>> = {
  44: 'A armadilha do lobo', 56: 'Mercadores anões', 62: 'A insensatez do mercador', 68: 'O cão faminto', 70: 'O Lamaçal Faminto', 71: 'Rastro de sangue', 93: 'A pessoa feérica ferida', 94: 'Os vendedores de pó', 95: 'O aviso do andarilho', 101: 'Caçadores de dragões', 103: 'A árvore oca', 104: 'O círculo de mendigos', 106: 'Força acorrentada', 107: 'As gaiolas suspensas',
  28: 'Equipamento perdido na mata', 4: 'A mata traiçoeira', 5: 'Avalanche', 30: 'O último recado do soldado', 34: 'Caravana mercante itinerante', 51: 'A criança perdida', 55: 'O pedido do Treant', 41: 'As ruínas abandonadas', 46: 'Sangues da Névoa!', 120: 'A cabana silenciosa', 125: 'O guia encapuzado',
}

export const silentHutEvents = [32, 40, 52, 67, 76, 85] as const

export function icemarkWildernessEvent(terrain: HuntTerrain, faces?: readonly number[]) {
  if (faces?.length !== 2 || faces.some(face => !Number.isInteger(face) || face < 1 || face > 6)) return
  return icemarkWildernessByNumber(table[(faces[0]! - 1) * 6 + faces[1]! - 1]![column[terrain]]!)
}

export function icemarkWildernessByNumber(number: number) {
  const [page, name] = index[number - 1]!
  const title = isGatheringEvent(number) ? wildernessGatheringEvents[number].title
    : wildernessHazardEvents[number]?.title ?? wildernessSupplyEvents[number]?.title ?? wildernessConflicts[number]?.title ?? [nativeNames[number] ?? name, name] as const
  return { number, page, title }
}
