import type { Text } from './catalog'
import type { WarbandFamily } from './icemark-warband'
import { rollPercentile } from './icemark-missions'
import type { MerchantLot } from './icemark-commerce'

type NpcKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L' | 'M' | 'N' | 'O' | 'P'
type Row = [name: Text, key?: NpcKey, family?: WarbandFamily]

// Icemark v1.4, T4 pp. 429–432. Each row covers two consecutive percentile results.
const rows: Row[] = [
  [['Jovens viajantes caçando', 'Young travelers hunting'], 'A'],
  [['Mercadores com trenós', 'Merchants with sleds'], 'B'],
  [['Peregrinos de capuz preto', 'Black-hooded pilgrims'], 'C'],
  [['Anões discutindo negócios', 'Dwarves arguing over trade'], 'D', 'dwarf'],
  [['Mercenários bárbaros ao redor do fogo', 'Barbarian mercenaries at a fire'], 'E', 'barbarian'],
  [['Aldeões recolhendo materiais', 'Villagers gathering supplies'], 'F'],
  [['Figuras encapuzadas entoando cânticos', 'Chanting cloaked figures'], 'I'],
  [['Estranhos silenciosos de capuz', 'Silent hooded strangers'], 'B'],
  [['Desertores da Guarda do Gelo', 'Iceguard deserters'], 'H', 'iceguard'],
  [['Profetas de Shareth', 'Prophets of Shareth'], 'H'],
  [['Pedintes em busca de comida ou moedas', 'Beggars asking for food or coin'], 'I'],
  [['Artesãos carregando ferramentas', 'Crafters carrying tools'], 'O'],
  [['Artistas itinerantes em busca de abrigo', 'Itinerant performers seeking shelter'], 'J'],
  [['Pastores conduzindo animais castigados pelo frio', 'Herders driving frostbitten animals'], 'J'],
  [['Criminosos fugitivos exigindo pedágio', 'Fugitive criminals demanding a toll'], 'P'],
  [['Homens-rato exigindo pedágio', 'Ratmen demanding a toll'], 'P'],
  [['Viajante barbado cercado de lobos treinados', 'Bearded traveler with trained wolves'], 'P'],
  [['Caçadores trazendo carne fresca', 'Hunters returning with fresh game'], 'A'],
  [['Mensageiros com pergaminhos lacrados', 'Messengers with sealed scrolls'], 'N'],
  [['Batedores mapeando rotas seguras', 'Scouts mapping safe routes'], 'N'],
  [['Camponeses fugindo de casa', 'Peasants fleeing their homes'], 'J'],
  [['Soldados marchando em silêncio', 'Soldiers marching in silence'], 'H'],
  [['Velhos conhecidos da companhia', 'Old acquaintances of the company'], 'K'],
  [['Caçadores de dragões contando vantagens', 'Boastful dragon hunters'], 'H'],
  [['Bêbados cantando canções de guerra', 'Drunks singing war songs'], 'K'],
  [['Negociantes de peles raras', 'Traders in rare hides'], 'M'],
  [['Curandeiros recolhendo ervas', 'Healers gathering herbs'], 'L'],
  [['Guardiões de sepulturas congeladas', 'Keepers of frozen burial grounds'], 'K'],
  [['Sacerdotes viajantes', 'Traveling priests'], 'L'],
  [['Figura misteriosa e seus acompanhantes', 'Mysterious figure and companions'], 'G'],
  [['Skulkrins cobrando passagem', 'Skulkrins demanding payment'], 'P'],
  [['Contrabandistas do mercado clandestino', 'Black-market smugglers'], 'B'],
  [['Bandidos disfarçados e armados', 'Armed brigands in grotesque disguises']],
  [['Nômades exigindo comida e moedas', 'Nomads demanding food and coin'], 'P'],
  [['Cortejo de capuzes roxos carregando um corpo', 'Purple-hooded procession carrying a body']],
  [['Jovens caçadores procurando briga', 'Young hunters picking a fight']],
  [['Estudiosos armados em busca de ruínas', 'Armed scholars looking for ruins'], 'J'],
  [['Sobreviventes ao redor de uma fogueira fraca', 'Survivors around a dwindling fire'], 'J'],
  [['Cavaleiros silenciosos de armadura negra', 'Silent knights in black armor'], 'G'],
  [['Mercadores rivais disputando território', 'Rival merchants disputing territory'], 'B'],
  [['Caçadores defendendo uma grande carcaça', 'Hunters defending a large carcass']],
  [['Prisioneiros com as correntes rompidas', 'Prisoners with broken chains']],
  [['Refugiados exaustos com crianças', 'Exhausted refugees with children'], 'J'],
  [['Guerreiros mascarados bloqueando a passagem', 'Masked warriors blocking the road']],
  [['Caçadores de recompensa atrás de um fugitivo', 'Bounty hunters tracking a fugitive']],
  [['Mineiros vendendo uma pista', 'Miners selling a lead'], 'O'],
  [['Guerreiros bárbaros impedindo a passagem', 'Barbarian warriors barring the way'], undefined, 'barbarian'],
  [['Caçadores de recompensa escoltando um prisioneiro', 'Bounty hunters escorting a prisoner']],
  [['Caçadores discutindo a partilha de uma carcaça', 'Hunters arguing over a carcass'], 'D'],
  [['Mercadores acampados com guardas', 'Merchants camped with their guards'], 'D'],
]

export type NpcDraw = { faces: number[]; detail?: number; decision?: 'pay' | 'fight' | 'leave' | 'gift' | 'heal'; trades?: string[];
  stock?: number; stockMiss?: number }
export const t4Source = 'Icemark v1.4 · pp. 428–434 (T4)'

export function t4Npc(draw: NpcDraw, companySize: number) {
  const [size, tens, units, reaction] = draw.faces
  const result = rollPercentile([tens!, units!])
  const [title, key, family = 'bandit'] = rows[Math.ceil(result / 2) - 1]!
  const disposition: keyof typeof t4Disposition = reaction! <= 2 ? 'hostile' : reaction! <= 5 ? 'unfriendly' : reaction! <= 8 ? 'indifferent' : 'friendly'
  return { title, result, key, family, disposition, count: Math.max(3, companySize) + (size! <= 4 ? -1 : size! <= 8 ? 0 : 1) }
}

export const t4Disposition = {
  hostile: ['Hostil', 'Hostile'], unfriendly: ['Antipático', 'Unfriendly'], indifferent: ['Indiferente', 'Indifferent'], friendly: ['Amistoso', 'Friendly'],
} satisfies Record<string, Text>

export function t4Consequence(npc: ReturnType<typeof t4Npc>, passed: boolean, detail?: number) {
  if (passed) {
    if (npc.disposition !== 'friendly') return 'leave'
    if (npc.key === 'J' || npc.key === 'N') return 'gift'
    if (npc.key === 'L') return 'heal'
    if (npc.key === 'K') return 'invite'
    return npc.key && npc.key !== 'P' ? 'offer' : 'leave'
  }
  if (npc.disposition === 'hostile') return npc.key === 'P' ? 'toll' : 'fight'
  if (detail === undefined) return 'reaction'
  const threshold = npc.disposition === 'unfriendly' ? 3 : npc.disposition === 'indifferent' ? 2 : 1
  return detail <= threshold ? 'fight' : 'leave'
}

export const t4Offers: Partial<Record<NpcKey, Text>> = {
  A: ['Oferecem um corte de carne de caça por 1 prata.', 'They offer a cut of game meat for 1 silver.'],
  B: ['Os contrabandistas oferecem mercadorias da T19.', 'The smugglers offer goods from T19.'],
  C: ['Oferecem o Amuleto da Mente Clara por 10 pratas.', 'They offer the Clear Mind Amulet for 10 silver.'],
  D: ['Oferecem 5 rações por 4 pratas ou 5 bandagens por 4 pratas.', 'They offer 5 rations for 4 silver or 5 bandages for 4 silver.'],
  E: ['Oferecem machado de mão e espada curta por 12 pratas cada, adaga por 9 e arco curto por 14.',
    'They offer a hand axe and shortsword for 12 silver each, a dagger for 9, and a shortbow for 14.'],
  F: ['Oferecem Folhas de Chama Doce e Folhas de Espinho Venenoso por 2 pratas cada. Raízes da Geada custam 2 pratas cada.',
    'They offer Sweetflame Leaves and Venomthorn Leaves for 2 silver each. Frostbite Roots cost 2 silver each.'],
  G: ['Oferecem uma Adaga do Silêncio por 10 pratas.', 'They offer a Dagger of Silence for 10 silver.'],
  H: ['Oferecem escamas de dragão por 30 pratas cada.', 'They offer dragon scales for 30 silver each.'],
  I: ['Compram rações da companhia por 2 pratas cada.', 'They buy the company’s rations for 2 silver each.'],
  M: ['Oferecem peles de lobo por 7 pratas, de Roedor de Ossos por 6, de Frosthide por 10 e de Cão da Geada por 5. Compram essas peles pela metade do preço.',
    'They offer wolf, Bone Gnasher, Frosthide, and Frost Hound hides for 7, 6, 10, and 5 silver. They buy those hides for half price.'],
  O: ['Oferecem ferramentas e utensílios da T11.', 'They offer tools and sundries from T11.'],
}

export type NpcLot = MerchantLot & { sell?: 'rations' | 'hide'; guided?: true }

const gearLot = (id: string, name: Text, silver: number, quantity = 1): NpcLot =>
  ({ key: id, name, description: name, silver, items: [{ id, quantity }] })
const customLot = (id: string, name: Text, silver: number, quantity = 1): NpcLot => ({
  key: id, name, silver, description: name, quantity,
})
const hides: readonly NpcLot[] = [
  customLot('wolf-hide-t4', ['Pele de Lobo', 'Wolf Hide'], 7),
  customLot('bone-gnasher-hide-t4', ['Pele de Roedor de Ossos', 'Bone Gnasher Hide'], 6),
  customLot('frosthide-t4', ['Pele de Frosthide', 'Frosthide Hide'], 10),
  customLot('frost-hound-hide-t4', ['Pele de Cão da Geada', 'Frost Hound Hide'], 5),
]

const directOffers: Partial<Record<NpcKey, NpcLot[]>> = {
  A: [customLot('hare-meat-t4', ['Carne de lebre', 'Hare meat'], 1), customLot('rabbit-meat-t4', ['Carne de coelho', 'Rabbit meat'], 1),
    customLot('boar-meat-t4', ['Carne de javali', 'Boar meat'], 1), customLot('venison-t4', ['Carne de cervo', 'Venison'], 1)],
  C: [{ ...customLot('clear-mind-t4', ['Amuleto da Mente Clara', 'Clear Mind Amulet'], 10),
    description: ['Icemark p. 433. +10 em Determinação pelas regras de Icemark.', 'Icemark p. 433. +10 Resolve under Icemark rules.'] }],
  D: [gearLot('rations', ['5 rações', '5 rations'], 4, 5), customLot('bandages-t4', ['Bandagem', 'Bandage'], 4, 5)],
  E: [gearLot('handaxe', ['Machado de mão', 'Hand Axe'], 12), gearLot('shortsword', ['Espada curta', 'Shortsword'], 12),
    gearLot('dagger', ['Adaga', 'Dagger'], 9), gearLot('shortbow', ['Arco curto', 'Shortbow'], 14)],
  F: [customLot('sweetflame-t4', ['Folha de Chama Doce', 'Sweetflame Leaf'], 2),
    customLot('venomthorn-t4', ['Folha de Espinho Venenoso', 'Venomthorn Leaf'], 2),
    customLot('frostbite-t4', ['Raiz da Geada', 'Frostbite Root'], 2)],
  G: [{ ...customLot('dagger-of-silence-t4', ['Adaga do Silêncio', 'Dagger of Silence'], 10),
    description: ['Icemark p. 433. +1 dano, Aparar 3, Durabilidade 4 e +5 em Subterfúgio pelas regras de Icemark.',
      'Icemark p. 433. +1 damage, Parry 3, Durability 4, and +5 Subterfuge under Icemark rules.'] }],
  H: [customLot('dragon-scale-t4', ['Escama de Dragão', 'Dragon Scale'], 30)],
  I: [{ ...gearLot('rations', ['Ração extra', 'Spare ration'], 2), sell: 'rations' }],
  M: [...hides, ...hides.map(lot => ({ ...lot, key: 'sell-' + lot.key, silver: lot.silver / 2, sell: 'hide' as const }))],
}

const supplies = {
  bandages: customLot('bandages', ['Bandagem', 'Bandage'], 3, 5),
  camping: customLot('camping-kit', ['Kit de acampamento', 'Camping kit'], 20),
  compass: customLot('compass', ['Bússola', 'Compass'], 18),
  flask: customLot('empty-flask', ['Frasco vazio', 'Empty flask'], 1),
  trap: customLot('hunters-trap', ['Armadilha de caça', 'Hunter’s trap'], 3),
  rope: customLot('rope-hook', ['Corda com gancho', 'Rope with hook'], 4),
  torches: gearLot('torch-basic', ['5 tochas', '5 torches'], 2, 5),
}

// Icemark v1.4, T19 pp. 459–460 and T11 pp. 443–444.
const marketGoods: readonly [last: number, lot: NpcLot][] = [
  [10, customLot('ale', ['Cerveja', 'Ale'], 2, 2)], [25, supplies.bandages], [26, supplies.camping], [27, supplies.compass],
  [34, { ...supplies.flask, quantity: 2 }], [35, customLot('fresh-fish', ['Peixe fresco', 'Fresh fish'], 2, 5)],
  [36, customLot('grain', ['Saco de grãos', 'Grain sack'], 2, 5)], [37, customLot('honey', ['Pote de mel', 'Honey jar'], 2, 5)],
  [38, supplies.trap], [39, { ...customLot('mule', ['Mula', 'Mule'], 40), guided: true,
    description: ['Transporta até dez itens adicionais. A companhia pode ter uma mula.', 'Carries up to ten additional items. The company can own one mule.'] }],
  [59, gearLot('rations', ['5 rações', '5 rations'], 4, 5)], [60, supplies.rope],
  [61, customLot('spices', ['Bolsa de especiarias', 'Spice pouch'], 2, 10)], [100, supplies.torches],
]

const variousGoods: readonly [last: number, lot: NpcLot][] = [
  [1, customLot('advanced-alchemy', ['Kit de alquimia avançado', 'Advanced alchemy kit'], 25)],
  [2, customLot('advanced-cooking', ['Utensílios de cozinha avançados', 'Advanced cooking set'], 25)],
  [21, supplies.bandages],
  [22, customLot('brewing-kit', ['Kit de fermentação', 'Brewing kit'], 15)],
  [23, customLot('cooking-set', ['Utensílios de cozinha', 'Cooking set'], 15)],
  [24, customLot('alchemy-kit', ['Kit de alquimia', 'Alchemy kit'], 15)],
  [25, supplies.camping], [26, supplies.compass], [27, customLot('crowbar', ['Pé de cabra', 'Crowbar'], 12)],
  [28, supplies.flask], [30, { ...supplies.trap, silver: 5 }],
  [42, customLot('lockpicks', ['Gazua', 'Lockpick'], 3, 5)], [43, customLot('lumber-axe', ['Machado de Lenhador', 'Lumber Axe'], 20)],
  [44, customLot('master-alchemy', ['Kit de alquimia de mestre', 'Master alchemy kit'], 35)],
  [45, customLot('master-brewing', ['Kit de fermentação de mestre', 'Master brewing kit'], 35)],
  [46, customLot('master-cooking', ['Utensílios de cozinha de mestre', 'Master cooking set'], 35)],
  [47, customLot('pickaxe', ['Picareta', 'Pickaxe'], 18)], [48, customLot('portable-anvil', ['Bigorna portátil', 'Portable anvil'], 40)],
  [49, customLot('runecarver', ['Kit de entalhe de runas', 'Runecarver’s kit'], 40)],
  [64, gearLot('rations', ['Ração', 'Ration'], 2)], [65, supplies.rope],
  [67, customLot('forage-sickle', ['Foice', 'Sickle'], 20)], [68, customLot('thieves-tools', ['Ferramentas de ladrão', 'Thieves’ tools'], 20)],
  [78, supplies.torches], [79, customLot('disarm-kit', ['Kit de desarme', 'Trap disarming kit'], 24)],
  [89, customLot('antidote', ['Frasco de antídoto', 'Vial of antidote'], 6)],
  [100, { ...customLot('waters-of-life', ['Poção de Águas da Vida', 'Waters of Life potion'], 10),
    description: ['Recupera d10 PV ao beber.', 'Restores d10 HP when consumed.'] }],
]

export const roadMarketLots = marketGoods.map(([, lot]) => ({ ...lot, key: 'T19-' + lot.key, guided: undefined,
  ...(lot.key === 'mule' && { items: [{ id: 'mule', quantity: 1 }],
    description: ['Uma mula tem 11 espaços de transporte em Vagabond. A companhia pode comprar uma mula.',
      'A mule has 11 transport Slots in Vagabond. The company can buy one mule.'] as Text }),
}))

export function t4StockTable(key?: NpcKey) {
  return key === 'B' ? 'T19' : key === 'O' ? 'T11' : undefined
}

export function t4StockLot(table: 'T19' | 'T11', result: number) {
  if (result < 1 || result > 100 || table === 'T11' && result === 29) return
  const lot = (table === 'T19' ? marketGoods : variousGoods).find(([last]) => result <= last)?.[1]
  return lot && { ...lot, key: table + '-' + lot.key }
}

export function t4MarketLots(key?: NpcKey, trades?: readonly string[], stock?: number) {
  if (!key || key === 'D' && trades?.length) return []
  const table = t4StockTable(key)
  const drawn = table && stock !== undefined ? t4StockLot(table, stock) : undefined
  return (drawn ? [drawn] : directOffers[key] ?? []).filter(lot => lot.sell || !trades?.includes(lot.key))
}
