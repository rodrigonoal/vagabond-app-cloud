import type { GmSurface, GmToken } from './gm-table'

type Category = 'winter' | 'coast' | 'wilderness' | 'ruins' | 'interior' | 'camp'
type Pair = readonly [number, number]

export type SceneryDetails = {
  terrain?: 'difficult'
  layer?: 'floor' | 'span' | 'face'
  tags?: string
  season?: string
  bed?: GmSurface
  connects?: string
  direction?: string
}

// Width and contact are in grid units. The anchor is normalized in the
// native illustration. Only footprint is used to initialize token geometry.
function prop(source: string, category: Category, name: [string, string], native: Pair,
  width: number, contact: number, footprint: Pair = [1, 1], anchor: Pair = [.5, 1], details: SceneryDetails = {}) {
  const height = width * native[1] / native[0]
  return {
    ...details, source, category, name, native, width, height, contact, footprint, anchor,
    orientations: ['original', 'mirror'] as const,
    overflow: {
      left: Math.max(0, width * anchor[0] - footprint[0] / 2),
      right: Math.max(0, width * (1 - anchor[0]) - footprint[0] / 2),
      top: Math.max(0, height * anchor[1] + .1 - footprint[1]),
      bottom: Math.max(0, height * (1 - anchor[1]) - .1),
    },
  }
}

const glacier = (name: [string,string], native: Pair, width: number, footprint: Pair, tags: string, extra?: SceneryDetails) =>
  prop('glacier','winter',name,native,width,width*.92,footprint,[.5,1],{tags:'cave ice '+tags,season:'winter',...extra})
const outcrop = {bed:'stone',connects:'north south west east'} as const
const ship = (name: [string,string], native: Pair, width: number, footprint: Pair, tags: string, extra?: SceneryDetails) =>
  prop('clipper','coast',name,native,width,Math.min(width*.92,footprint[0]),footprint,[.5,1],{tags:'ship '+tags,...extra})
const harbor = (name: [string,string], native: Pair, width: number, footprint: Pair, tags: string, extra?: SceneryDetails) =>
  prop('harbour','coast',name,native,width,width*.92,footprint,[.5,1],{tags,...extra})
const winter = (name: [string,string], native: Pair, width: number, footprint: Pair, tags: string, extra?: SceneryDetails) =>
  prop('frostfair','winter',name,native,width,width*.92,footprint,[.5,1],{tags,season:'winter',...extra})
const facade = { connects:'west east' }
const keepsake = (category: Category, name: [string,string], native: Pair, width: number, cells: number, tags: string) =>
  prop('keepsakes',category,name,native,width,width*.92,[cells,1],[.5,1],{tags})
const quarters = (category: Category, name: [string,string], native: Pair, width: number, cells: number, tags: string, extra?: SceneryDetails) =>
  prop('quarters',category,name,native,width,width*.9,[cells,1],[.5,1],{tags,...extra})
const wetPatch = {layer:'floor',terrain:'difficult'} as const
export const gmScenery = {
  pipes: keepsake('interior',['Tubos de cobre','Copper pipes'],[90,42],2.08,2,'caldeira cano boiler factory'),
  valve: keepsake('interior',['Válvula','Valve'],[35,72],.68,1,'registro cano boiler pipe factory'),
  gauge: keepsake('interior',['Manômetro','Pressure gauge'],[76,68],1.53,2,'caldeira cano boiler pipe factory'),
  letters: keepsake('interior',['Cartas de Natal','Christmas letters'],[42,52],.75,1,'correio carta mailbox mail'),
  cookies: keepsake('interior',['Leite e biscoitos','Milk and cookies'],[62,43],1.12,1,'bolacha mesa doce table treat'),
  toyHeap: keepsake('winter',['Brinquedos quebrados','Broken toys'],[80,46],1.64,2,'urso oficina entulho workshop clutter'),
  openTrunk: keepsake('interior',['Baú de roupas','Clothes trunk'],[56,56],.86,1,'roupa aberto dormitory luggage'),
  flotsam: keepsake('coast',['Destroços na neve','Snowy flotsam'],[80,63],1.54,2,'madeira naufrágio wreck timber'),
  pierLamp: keepsake('coast',['Lampião do cais','Pier lantern'],[39,65],.68,1,'porto luz dock light'),
  screen: quarters('interior',['Biombo','Folding screen'],[88,75],1.85,2,'divisória privacidade partition dormitory'),
  coatStand: quarters('interior',['Cabideiro','Coat stand'],[50,70],.86,1,'agasalho roupas cloak clothing'),
  washstand: quarters('interior',['Lavatório','Washstand'],[60,53],.96,1,'água bacia toalha basin towel'),
  firewood: quarters('camp',['Lenheiro','Firewood rack'],[64,45],1.25,2,'lenha madeira logs fireplace'),
  toyBench: quarters('interior',['Bancada de brinquedos','Toy workbench'],[90,82],1.55,2,'marcenaria oficina cavalo carpenter workshop'),
  reel: quarters('coast',['Carretel de cabo','Cable reel'],[60,48],1.02,1,'corda navio rope winch dock ship'),
  linen: quarters('interior',['Cesto de roupa','Linen basket'],[46,38],.72,1,'lavanderia mantas blankets laundry'),
  flour: quarters('interior',['Saco de farinha','Flour sack'],[42,44],.65,1,'despensa cozinha padaria kitchen bakery pantry'),
  cookpot: quarters('camp',['Panela no tripé','Cooking tripod'],[64,58],1.1,1,'fogueira acampamento food camp pot'),
  trolley: quarters('coast',['Carrinho de barris','Keg trolley'],[92,69],1.72,2,'carga armazém barril dock warehouse cargo'),
  fishTub: quarters('coast',['Tina de peixes','Fish tub'],[50,46],.82,1,'pesca banca porto catch fishing market'),
  ledger: quarters('interior',['Escrivaninha','Ledger desk'],[80,66],1.48,2,'livro registros escritório office book'),
  puddle: quarters('interior',['Poça de água','Puddle'],[96,59],1.95,2,'molhado difícil lama wet spill difficult',wetPatch),
  slush: quarters('winter',['Neve derretida','Slush'],[96,58],1.95,2,'gelo molhado poça difícil ice wet difficult',{...wetPatch,season:'winter'}),
  coil: quarters('coast',['Corda enrolada','Rope coil'],[50,34],.9,1,'cabo porto navio dock ship',{layer:'floor'}),
  bedroll: quarters('camp',['Saco de dormir','Bedroll'],[76,40],1.85,2,'manta cama tenda tent sleep',{layer:'floor'}),
  iceEdge: prop('returns','winter',['Parede de gelo lateral','Icy rock return'],[41,112],1.2,1,[1,3],[.5,1],
    {tags:'cave ice cliff edge',season:'winter',connects:'north south',layer:'floor'}),
  fallenSail: prop('returns','coast',['Vela rasgada','Torn sail'],[154,47],5.3,5,[5,1],[.5,1],
    {tags:'wreck ship broken mast sail'}),
  lighthouse: prop('lanternhouse','interior',['Farol afundado',"Sunken lighthouse"],[191,204],4.4,4,[4,2],[.5,1],
    {tags:'lighthouse snow beacon tower window lighthouse',season:'winter'}),
  beacon: prop('lanternhouse','interior',['Lente do farol',"Beacon lens"],[91,118],2.18,2,[2,1],[.5,1],
    {tags:'lighthouse brass machinery lighthouse'}),
  belfry: prop('lanternhouse','interior',['Sino de prata',"Silver bell"],[92,88],1.62,1.62,[2,1],[.5,1],
    {tags:'alarm church tower lighthouse'}),
  rampart: prop('lanternhouse','interior',['Muralha de pedra',"Stone rampart"],[118,77],2.08,2,[2,1],[.5,1],
    {tags:'tower castle wall lighthouse',...facade}),
  lancet: prop('lanternhouse','interior',['Janela ogival',"Lancet window"],[118,78],2.08,2,[2,1],[.5,1],
    {tags:'tower castle wall lighthouse',...facade}),
  portal: prop('lanternhouse','interior',['Porta da torre',"Tower door"],[118,78],2.08,2,[2,1],[.5,1],
    {tags:'tower castle wall lighthouse',...facade}),
  stoneSteps: prop('lanternhouse','interior',['Degraus nevados',"Snowy steps"],[92,75],2,2,[2,2],[.5,1],
    {tags:'stairs stone snow lighthouse',season:'winter',layer:'floor'}),
  winch: prop('lanternhouse','interior',['Manivela',"Crank gears"],[75,61],1.25,1,[1,1],[.5,1],
    {tags:'machine tower gear lighthouse'}),
  tether: prop('lanternhouse','interior',['Corrente ancorada',"Chain anchor"],[97,105],1.55,1.55,[2,1],[.5,1],
    {tags:'chain rock lighthouse'}),
  yule: prop('sugarworks','winter',['Árvore de Natal',"Christmas tree"],[111,124],1.95,1,[1,1],[.5,1],
    {tags:'fir pine winter christmas winter',season:'winter'}),
  firGifts: prop('sugarworks','winter',['Presentes',"Wrapped gifts"],[70,63],1.1,1,[1,1],[.5,1],
    {tags:'packages market christmas winter',season:'winter'}),
  candySack: prop('sugarworks','winter',['Saco de doces',"Candy sack"],[58,62],.86,0.86,[1,1],[.5,1],
    {tags:'sweets bag cane christmas winter',season:'winter'}),
  confection: prop('sugarworks','winter',['Bancada de doces',"Confectioner's bench"],[110,91],2.08,2,[2,1],[.5,1],
    {tags:'table sweets candy christmas winter'}),
  kettle: prop('sugarworks','winter',['Caldeirão de calda',"Syrup kettle"],[73,71],1.13,1,[1,1],[.5,1],
    {tags:'candy cauldron christmas winter'}),
  pantry: prop('sugarworks','winter',['Prateleira de doces',"Sweet cupboard"],[95,100],1.68,1.68,[2,1],[.5,1],
    {tags:'cookies jars christmas winter'}),
  garland: prop('sugarworks','winter',['Festão de Natal',"Garland"],[95,47],1.96,1.96,[2,1],[.5,1],
    {tags:'ribbons wreath christmas winter',season:'winter'}),
  fountain: prop('sugarworks','winter',['Fonte dos desejos',"Wishing fountain"],[89,107],1.8,1.8,[2,1],[.5,1],
    {tags:'statue fountain christmas winter'}),
  mantle: prop('sugarworks','winter',['Traje de Natal',"Holiday coat"],[62,85],.97,0.97,[1,1],[.5,1],
    {tags:'mannequin costume christmas winter',season:'winter'}),
  crag: prop('brineworks','coast',['Falésia nevada',"Snowy cliff"],[138,65],3.28,3,[3,1],[.5,1],
    {tags:'shore rock cliff',season:'winter',bed:'stone',...facade}),
  strand: prop('brineworks','coast',['Costa rochosa',"Rocky shore"],[112,50],2,2,[2,1],[.5,1],
    {tags:'surf shore water',season:'winter',layer:'face',bed:'sea',...facade}),
  snowRock: prop('brineworks','coast',['Rocha nevada',"Snowy rock"],[92,52],1.8,1.8,[2,1],[.5,1],
    {tags:'coast stone',season:'winter'}),
  creel: prop('brineworks','coast',['Covo de lagosta',"Lobster pot"],[66,50],.95,0.95,[1,1],[.5,1],
    {tags:'fishing net'}),
  grate: prop('brineworks','interior',['Grade de ferro',"Iron grate"],[97,100],2,2,[2,2],[.5,1],
    {tags:'drain floor',layer:'floor'}),
  boiler: prop('brineworks','interior',['Caldeira',"Boiler"],[98,99],1.71,1.71,[2,1],[.5,1],
    {tags:'pipe steam'}),
  eddy: prop('brineworks','coast',['Redemoinho',"Whirlpool"],[148,150],4,4,[4,4],[.5,1],
    {tags:'water sea',layer:'floor',bed:'sea'}),
  bunks: prop('brineworks','interior',['Beliche elevado',"Raised bunk"],[97,100],1.67,1.67,[2,1],[.5,1],
    {tags:'bed wood'}),
  yuleGoat: prop('brineworks','interior',['Bode de palha',"Straw goat"],[85,95],1.4,1.4,[2,1],[.5,1],
    {tags:'toy ribbon',season:'winter'}),
  glacier: glacier(['Geleira','Glacier'],[122,83],2.65,[2,2],'ridge',outcrop),
  grotto: glacier(['Gruta','Grotto'],[120,83],2.55,[2,2],'icicles rock',outcrop),
  serac: glacier(['Pináculo de gelo','Ice spire'],[118,99],2.64,[2,2],'ridge',outcrop),
  crystal: glacier(['Cristal','Crystal'],[76,78],1.46,[1,1],'teal'),
  stalagmite: glacier(['Estalagmite','Stalagmite'],[83,77],1.38,[1,1],'rock'),
  amethyst: glacier(['Ametista','Amethyst'],[70,62],1.22,[1,1],'gem'),
  ledge: glacier(['Saliente','Ledge'],[96,44],2.45,[2,1],'low rock',outcrop),
  scree: glacier(['Cascalho','Scree'],[86,60],1.98,[2,1],'stone',{layer:'floor'}),
  tarn: glacier(['Lago congelado','Frozen pool'],[148,97],3.98,[4,3],'pool',{layer:'floor'}),
  mainmast: ship(['Mastro principal','Mainmast'],[141,188],3.08,[1,1],'rigging furled sail'),
  foremast: ship(['Traquete','Foremast'],[97,156],2.20,[1,1],'rigging sail'),
  helm: ship(['Timão','Helm'],[53,70],1,[1,1],'wheel'),
  hatch: ship(['Escotilha','Hatch'],[72,52],1.7,[2,1],'grating',{layer:'floor'}),
  stairs: ship(['Escada','Stairs'],[68,74],1.35,[1,2],'steps',{layer:'floor',connects:'north south'}),
  gunwale: ship(['Amurada','Gunwale'],[90,43],2.08,[2,1],'rail',{layer:'span',connects:'west east'}),
  hull: ship(['Casco','Hull'],[96,51],2,[2,1],'plating',{layer:'face',bed:'sea',connects:'west east'}),
  prow: ship(['Proa','Prow'],[115,104],2.45,[2,1],'bow',{direction:'east west'}),
  stern: ship(['Cabine de popa','Stern cabin'],[124,128],2.95,[3,1],'cabin'),
  bollard: harbor(['Cabeço de amarração','Bollard'],[47,54],.86,[1,1],'dock rope snow'),
  catch: harbor(['Peixes e rede','Catch and net'],[68,56],1.09,[1,1],'dock fishing'),
  floes: harbor(['Gelo flutuante','Ice floes'],[96,71],1.85,[2,2],'dock ice water',{layer:'floor',bed:'sea',season:'winter'}),
  wharf: harbor(['Borda de cais','Wharf edge'],[108,50],2,[2,1],'dock pier',{layer:'face',bed:'sea',connects:'west east'}),
  ropeway: harbor(['Corda de cais','Dock rope'],[76,55],1.8,[2,1],'dock railing',{connects:'west east'}),
  gangway: harbor(['Passarela','Gangway'],[57,94],1,[1,2],'ship dock ramp',{layer:'floor',connects:'north south'}),
  'ice-shelf': harbor(['Gelo costeiro','Shore ice'],[110,35],2,[2,1],'dock shore cave',{layer:'face',bed:'sea',connects:'west east',season:'winter'}),
  cargo: harbor(['Carga amarrada','Lashed cargo'],[90,74],1.54,[2,1],'dock cargo ship'),
  skiff: harbor(['Bote','Rowboat'],[122,55],2.65,[3,2],'boat dock ship',{layer:'floor',bed:'sea'}),
  bakery: winter(['Padaria','Bakery'],[148,121],3.16,[3,2],'street market shop facade',facade),
  lodge: winter(['Chalé','Lodge'],[146,121],3.16,[3,2],'street cottage facade',facade),
  warehouse: winter(['Armazém','Warehouse'],[152,113],3.16,[3,2],'street dock cargo facade',facade),
  'snow-stall': winter(['Banca nevada','Snowy stall'],[92,90],1.74,[2,1],'market street stall'),
  streetlamp: winter(['Lampião de rua','Street lamp'],[51,86],.86,[1,1],'street dock lantern'),
  'snow-wall': winter(['Mureta nevada','Snowy wall'],[90,53],2.08,[2,1],'street masonry',facade),
  'snow-pine': winter(['Pinheiro nevado','Snowy pine'],[109,118],1.88,[1,1],'street tree pine'),
  drift: winter(['Monte de neve','Snowdrift'],[84,33],2.4,[2,1],'street dock cave snow',{layer:'floor'}),
  setts: winter(['Pedras na neve','Snowy setts'],[96,63],2.2,[2,1],'street exposed paving',{layer:'floor'}),
  palisade: prop('joinery', 'camp', ['Cerca vertical', 'Vertical fence'], [14, 52], .27, .32),
  footbridge: prop('joinery', 'camp', ['Ponte vertical', 'Vertical bridge'], [61, 88], 1.36, 1, [1, 2]),
  deck: prop('joinery', 'camp', ['Piso de ponte', 'Bridge deck'], [47, 48], 1, 1),
  tent: prop('crossroads', 'camp', ['Barraca', 'Tent'], [100, 92], 1.94, 1.82, [2, 1]),
  fire: prop('crossroads', 'camp', ['Fogueira', 'Campfire'], [62, 60], .86, .8),
  well: prop('crossroads', 'camp', ['Poço', 'Well'], [84, 94], 1.52, 1.43, [2, 1]),
  stall: prop('crossroads', 'camp', ['Banca de mercado', 'Market stall'], [104, 108], 1.78, 1.48, [2, 1]),
  fence: prop('crossroads', 'camp', ['Cerca', 'Fence'], [64, 54], 1, .9),
  cart: prop('crossroads', 'camp', ['Carroça', 'Cart'], [94, 81], 1.6, 1.35, [2, 1]),
  bridge: prop('crossroads', 'camp', ['Ponte', 'Bridge'], [108, 64], 2.15, 2, [2, 1]),
  sacks: prop('crossroads', 'camp', ['Sacos de grãos', 'Grain sacks'], [60, 50], .84, .8),
  reeds: prop('crossroads', 'wilderness', ['Juncos', 'Reeds'], [54, 46], .78, .68),
  table: prop('joinery', 'interior', ['Mesa', 'Table'], [60, 43], 1.23, 1.18, [2, 1]),
  chair: prop('joinery', 'interior', ['Cadeira', 'Chair'], [29, 38], .48, .43),
  bench: prop('threshold', 'interior', ['Banco', 'Bench'], [76, 27], 1.34, 1.28, [2, 1]),
  counter: prop('threshold', 'interior', ['Balcão', 'Bar counter'], [88, 48], 1.86, 1.76, [2, 1]),
  bed: prop('joinery', 'interior', ['Cama', 'Bed'], [68, 51], 1.44, 1.39, [2, 1]),
  bookshelf: prop('guildhall', 'interior', ['Estante', 'Bookshelf'], [73, 90], 1.36, 1.32, [2, 1]),
  cabinet: prop('guildhall', 'interior', ['Armário', 'Cabinet'], [73, 88], 1.02, .94),
  fireplace: prop('guildhall', 'interior', ['Lareira', 'Fireplace'], [88, 79], 1.67, 1.64, [2, 1]),
  sarcophagus: prop('guildhall', 'ruins', ['Sarcófago', 'Sarcophagus'], [96, 58], 1.85, 1.8, [2, 1]),
  statue: prop('guildhall', 'ruins', ['Estátua', 'Statue'], [63, 88], 1, .95),
  altar: prop('guildhall', 'ruins', ['Altar', 'Altar'], [90, 82], 1.51, 1.47, [2, 1]),
  rubble: prop('guildhall', 'ruins', ['Entulho', 'Rubble'], [62, 37], .94, .94),
  pillar: prop('vault', 'ruins', ['Pilar', 'Stone pillar'], [55, 86], .82, .78),
  barrel: prop('vault', 'ruins', ['Barril', 'Barrel'], [53, 58], .50, .46, [1,1], [.5,1], {tags:'tavern warehouse ship marketplace dock cargo storage'}),
  chest: prop('vault', 'ruins', ['Baú', 'Treasure chest'], [64, 52], .85, .8),
  crate: prop('vault', 'ruins', ['Caixote', 'Crate'], [64, 62], .82, .8),
  broken: prop('vault', 'ruins', ['Muro quebrado', 'Broken wall'], [64, 59], 1, 1),
  oak: prop('woodland', 'wilderness', ['Carvalho', 'Oak tree'], [129, 130], 2.26, 1.18),
  pine: prop('woodland', 'wilderness', ['Pinheiro', 'Pine tree'], [109, 128], 1.96, .72),
  bush: prop('woodland', 'wilderness', ['Arbusto', 'Berry bush'], [64, 50], .94, .8),
  boulder: prop('woodland', 'wilderness', ['Rocha', 'Mossy boulder'], [64, 46], 1.04, .98),
  log: prop('woodland', 'wilderness', ['Tronco caído', 'Fallen log'], [96, 59], 1.68, 1.53, [2, 1]),
  stump: prop('woodland', 'wilderness', ['Toco', 'Tree stump'], [54, 34], .86, .72),
}
export type GmSceneryId = keyof typeof gmScenery
export const isScenery = (id: unknown): id is GmSceneryId =>
  typeof id === 'string' && Object.hasOwn(gmScenery, id)

export function sceneryDraft(scenery: GmSceneryId) {
  const [width, height] = gmScenery[scenery].footprint
  const terrain = gmScenery[scenery].terrain
  return { scenery, name: '', kind: 'object', color: 'ink', symbol: 'box', width, height, ...(terrain && { terrain }) } satisfies Omit<GmToken, 'id' | 'x' | 'y'>
}
