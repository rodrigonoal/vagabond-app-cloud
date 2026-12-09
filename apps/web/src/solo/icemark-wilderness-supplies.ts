import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { brokenBannerAxe } from '@vagabond/rulebook/gear'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'
import { checkPassed } from './checks'
import type { CheckRoll } from './checks'
import { applySettlementEffect } from './icemark-settlement-events'
import { hazardFailures } from './hazards'
import type { Hazard } from './hazards'
import { addBandages } from './icemark-urban'
import { addForagedHerb, herbAtRoll } from './foraging'
import { rollPercentile } from './icemark-missions'
import { addIcemarkRune, runeAt } from './icemark-runes'
import { applyMerchantPayment } from './icemark-commerce'
import type { MerchantLot } from './icemark-commerce'
import { t4StockLot } from './icemark-npc-encounters'

export type HazardSpec = { title: Text; description: Text; avalanche?: true; leastAgile?: true; directHit?: true; exposesSearchParty?: true; fatigue?: 'majority' | 'perFailure' }

export const wildernessHazardEvents: Partial<Record<number, HazardSpec>> = {
  5: { title: ['Avalanche', 'Avalanche'], description: ['Uma avalanche cobre a trilha da montanha.', 'An avalanche crashes over the mountain trail.'], avalanche: true },
  11: { title: ['A saliência desmorona', 'The Collapsing Ledge'], description: ['A saliência cede sob os pés da companhia. Se mais da metade falhar, todos os envolvidos ganham 5 Fadiga.',
    'The ledge crumbles. If more than half fail, everyone involved gains 5 Fatigue.'], fatigue: 'majority' },
  15: { title: ['O último golpe', 'The Last Blow'], description: ['Um dos caídos ainda está vivo. Ele saca uma faca antes de morrer.',
    'One of the fallen is still alive. They draw a knife before dying.'], directHit: true },
  22: { title: ['A ponte perigosa', 'The Dangerous Bridge'], description: ['O gelo torna a travessia da ponte arriscada. Quem escorregar consegue voltar para a passagem.',
    'Ice makes the bridge crossing precarious. Anyone who slips can climb back onto the bridge.'] },
  48: { title: ['Desabamento da torre', 'Tower collapse'], description: ['A busca abalou as ruínas. A alvenaria desaba sobre a companhia.',
    'The search disturbed the ruins. Masonry comes down on the company.'], exposesSearchParty: true },
  59: { title: ['A ponte gasta pelo gelo', 'The Ice-Worn Bridge'], description: ['A ponte de corda oscila sobre o desfiladeiro. A cada integrante resgatado, todos os envolvidos ganham 2 Fadiga.',
    'The rope bridge sways above the gorge. For each rescued member, everyone involved gains 2 Fatigue.'], fatigue: 'perFailure' },
  67: { title: ['A porta armadilhada', 'The Trapped Door'], description: ['O assoalho cede quando a companhia entra. Todos precisam escapar da armadilha.',
    'The floor gives way when the company enters. Everyone must get clear of the trap.'] },
  77: { title: ['O menos ágil cai de novo', 'The Clumsy One Falls Again'], description: ['Quem tem mais dificuldade em Reflexos testa sozinho para evitar uma queda nas pedras soltas.',
    'The member with the highest Reflex difficulty checks alone to avoid a fall on loose stones.'], leastAgile: true },
  118: { title: ['Debandada', 'Stampede'], description: ['Cervos de Icemark em pânico avançam contra a companhia. É preciso saltar para fora do caminho.',
    'Panicked Icemark deer stampede toward the company. Everyone must get out of the way.'] },
}

export function wildernessHazardFatigue(spec: HazardSpec | undefined, hazard: Hazard) {
  const failures = hazardFailures(hazard).length
  if (spec?.fatigue === 'majority') return failures * 2 > hazard.actors.length ? 5 : 0
  return spec?.fatigue === 'perFailure' ? Math.min(5, 2 * failures) : 0
}

type Attribute = 'will' | 'survival' | 'detect' | 'mightTest' | 'influence'
type Roll = { kind: 'berries' | 'water' | 'spoil' | 'rations' | 'bandages' | 'torches' | 'silver' | 'iron' | 'healing' | 'sharedHeal' | 'relieve' | 'herbCount' | 'herbType' | 'equipment' | 'rune' | 'search'; sides: 6 | 10 }
  | { kind: 'stoneHealing' | 'stoneLoss'; sides: 3 | 10; actor: string }
type SupplyEffect = { fatigue?: number | 'all'; hp: number; sickened?: true; stoneSleep?: true }
type EventSpec = {
  title: Text
  description: Text
  choice?: Text
  check?: { attribute: Attribute; everyone?: true }
  search?: { finds: readonly number[]; disturbance?: readonly number[]; enemiesOnly?: true; hazardOn?: number; reward?: MerchantLot; emptyFatigue?: number }
  onFailure?: 't2' | 'fight' | 'hazard'
  afterCollection?: true
  caravan?: true
  taste?: 'berries' | 'water'
  stoneTouch?: true
  persuasionAmulet?: true
  rolls?: readonly Roll[]
  fatigue?: number | 'all'
  failureFatigue?: number
  declineFatigue?: number
  price?: number
  shelter?: true
  singleWound?: true
  winterClothes?: true
  feyForest?: 'thicket' | 'embrace'
  successRations?: number
}

export type SupplyReview = { key: string; hero?: string; leaveLoot?: true; losses?: { hero: string; amount: number }[] }
export type SupplyDraw = { members: string[]; actors: { id: string; difficulty: number }[]; checks: CheckRoll[]; assistants?: string[]; feyGuides?: string[]; berries?: number; water?: number; searchRoll?: number; faces?: number[]; equipmentMisses?: number; previousHerbRolls?: number[][]; declined?: true; review?: SupplyReview; stoneRecovery?: true }

export const canHelpFrozenCaravan = (hero: { mightTest?: number | null }) => hero.mightTest != null && hero.mightTest <= 15

export const tastedSupplyFace = (spec: EventSpec, draw?: SupplyDraw) => spec.taste ? draw?.[spec.taste] : undefined

export const woodenPersuasionAmulet: Text = ['Amuleto de Madeira da Persuasão', 'Wooden Amulet of Persuasion']
const amuletTag = 'Icemark T16 · #9 · '
export const carriesPersuasionAmulet = (sheet: ReturnType<typeof deriveCharacter>) =>
  sheet.gear.customItems.some(item => item.carried > 0 && item.note.startsWith(amuletTag))

const thinAir = {
  title: ['Ar rarefeito', 'Thin Air'], description: ['A subida tira o fôlego. Cada integrante testa Vontade. Cada falha causa 1 Fadiga à companhia.',
    'The climb makes it hard to breathe. Each member makes a Will Save. Each failure gives the company 1 Fatigue.'],
  check: { attribute: 'will', everyone: true }, failureFatigue: 1,
} satisfies EventSpec

const bannerAxe: MerchantLot = {
  key: 'T16-61-axe', name: [brokenBannerAxe.name, brokenBannerAxe.original],
  description: ['Uma mão · d8 + 2 · Defesa', 'One hand · d8 + 2 · Defense'],
  silver: 0, items: [{ id: brokenBannerAxe.id, quantity: 1 }],
}

// Icemark v1.4, events pp. 272–317. Warband Fatigue applies to each active sheet in Vagabond.
export const wildernessSupplyEvents: Partial<Record<number, EventSpec>> = {
  2: { title: ['O lamaçal gelado', 'The Frozen Mire'], description: ['A travessia pela lama gelada causa 2 Fadiga. No 1 do d6, até três rações são perdidas.',
    'Wading through the icy mire gives 2 Fatigue. On a 1 on d6, up to three rations are ruined.'],
    fatigue: 2, rolls: [{ kind: 'spoil', sides: 6 }] },
  6: { title: ['Comida estragada', 'Spoiled Food'], description: ['A comida fez mal. A companhia ganha 4 Fadiga.',
    'Spoiled food has made the company ill, causing 4 Fatigue.'], fatigue: 4 },
  7: { title: ['A caravana presa no gelo', 'Ice-Bound Caravan'], description: ['As rodas congelaram no chão. Cada tentativa leva uma Jornada. Os mercadores oferecem d10 pratas e d6 rações se a companhia libertar as carroças. Um fracasso causa 3 Fadiga à companhia.',
    'The wheels have frozen to the ground. Each attempt takes one Shift. The merchants offer d10 silver and d6 rations if the company frees the carts. Failure gives the company 3 Fatigue.'],
    choice: ['Ajudar a caravana', 'Help the caravan'], caravan: true, check: { attribute: 'mightTest' },
    failureFatigue: 3, rolls: [{ kind: 'silver', sides: 10 }, { kind: 'rations', sides: 6 }] },
  9: { title: ['A árvore oca', 'The Hollow Tree'], description: ['Algo brilha dentro de um tronco antigo. Um êxito em Detecção permite apanhar o amuleto.',
    'Something glints inside an old trunk. A successful Detect Check lets the company retrieve the amulet.'],
    choice: ['Vasculhar o tronco', 'Search the trunk'], check: { attribute: 'detect' }, onFailure: 'fight', persuasionAmulet: true },
  10: { title: ['A clareira silenciosa', 'The Silent Clearing'], description: ['Um cheiro de sangue paira sobre a clareira. Se a companhia vasculhar as folhas, encontra d6 rações.',
    'The scent of blood hangs over the clearing. Searching beneath the leaves reveals d6 rations.'],
    choice: ['Investigar a clareira', 'Search the clearing'], rolls: [{ kind: 'rations', sides: 6 }], afterCollection: true },
  12: { title: ['A carroça abandonada', 'The Abandoned Cart'], description: ['Há d6 rações na carroça. Pegadas recentes sugerem que alguém pode voltar.',
    'The cart contains d6 rations. Fresh tracks suggest someone may return.'], rolls: [{ kind: 'rations', sides: 6 }] },
  15: { title: ['Vestígios da batalha', 'Battlefield Remnants'], description: ['Corpos espalhados pela trilha marcam o local de uma luta recente. A companhia pode vasculhar o campo ou seguir viagem.',
    'Bodies scattered along the trail mark a recent skirmish. The company can search the battlefield or continue traveling.'],
    choice: ['Vasculhar o campo de batalha', 'Search the battlefield'], search: { finds: [1, 2, 3, 4, 5], hazardOn: 6 },
    rolls: [{ kind: 'silver', sides: 6 }, { kind: 'rations', sides: 6 }] },
  16: { title: ['Menestréis viajantes', 'Travelling Minstrels'], description: ['Os menestréis pedem 5 pratas para acompanhar a companhia até o fim do dia. Suas canções removem d10 Fadiga. Eles ficam fora dos confrontos.',
    'The minstrels ask for 5 silver to accompany the company until the end of the day. Their music removes d10 Fatigue. They stay out of combat.'],
    choice: ['Aceitar os menestréis', 'Welcome the minstrels'], price: 5, rolls: [{ kind: 'relieve', sides: 10 }] },
  17: { title: ['A carroça quebrada', 'The Broken Cart'], description: ['Um agricultor pede ajuda para tirar a carroça da lama. Em êxito com Força, ele oferece d6 rações. Em fracasso, o esforço deixa a companhia com 2 Fadiga.',
    'A farmer asks for help getting a cart out of the mud. On a successful Might Check he offers d6 rations. On failure, the effort gives the company 2 Fatigue.'],
    choice: ['Ajudar com a carroça', 'Help with the cart'], check: { attribute: 'mightTest' }, failureFatigue: 2,
    rolls: [{ kind: 'rations', sides: 6 }] },
  13: { title: ['O marco de pedras varrido pelo vento', 'The Wind-Scoured Cairn'],
    description: ['A neve cobre um marco no alto da encosta. Mover as pedras exige um teste de Força. Em caso de fracasso, a companhia ganha 2 Fadiga.',
      'Snow covers a cairn on the slope. Shifting the stones requires a Might Check. On failure, the company gains 2 Fatigue.'],
    choice: ['Mover as pedras', 'Shift the stones'], check: { attribute: 'mightTest' }, failureFatigue: 2,
    rolls: [{ kind: 'equipment', sides: 10 }, { kind: 'equipment', sides: 10 }] },
  20: { title: ['O acampamento deserto', 'The Vanished Camp'], description: ['O fogo ainda está morno. A companhia encontra d6 rações no acampamento.',
    'The fire is still warm. The company finds d6 rations at the deserted camp.'], rolls: [{ kind: 'rations', sides: 6 }] },
  21: { title: ['Banquete na floresta', 'Forest Feast'], description: ['Bagas brilhantes crescem junto à trilha. A companhia pode comê-las ou seguir viagem.',
    'Glistening berries grow by the trail. The company can eat them or continue traveling.'],
    choice: ['Comer as bagas', 'Eat the berries'], taste: 'berries', check: { attribute: 'will', everyone: true },
    rolls: [{ kind: 'rations', sides: 6 }] },
  24: thinAir,
  27: { title: ['Ervas úteis', 'Useful herbs'], description: ['À beira do caminho crescem d6 ervas. A tabela T17 determina qual planta a companhia encontrou.',
    'There are d6 herbs growing by the road. T17 determines which plant the company found.'],
    rolls: [{ kind: 'herbCount', sides: 6 }, { kind: 'herbType', sides: 10 }, { kind: 'herbType', sides: 10 }] },
  29: { title: ['Vento cortante', 'Extremely Cold Wind'], description: ['Uma rajada gelada desce das montanhas. Quem está sem roupas de inverno faz um teste de Vontade. Cada falha causa 1 Fadiga à companhia.',
    'A freezing gust sweeps down from the mountains. Anyone without winter clothes makes a Will Save. Each failure gives the company 1 Fatigue.'],
    check: { attribute: 'will', everyone: true }, winterClothes: true, failureFatigue: 1 },
  31: { title: ['Névoa repentina', 'Sudden Mist'], description: ['A névoa desorienta a companhia até o fim desta Jornada e causa 4 Fadiga.',
    'Mist disorients the company for the remainder of this Shift and gives 4 Fatigue.'], fatigue: 4 },
  32: { title: ['Abrigo vazio', 'Empty Shelter'], description: ['Animais selvagens parecem usar esta cabana para dormir. A companhia pode seguir viagem.',
    'Wild animals seem to sleep in this hut. The company can move on.'] },
  33: { title: ['Perdidos na mata fechada', 'Lost in the Thicket'], description: ['A vegetação fecha o caminho e a companhia precisa abrir passagem. A travessia causa 4 Fadiga a cada integrante se ninguém na companhia for feérico.',
    'Thick undergrowth blocks the path. Cutting through gives each member 4 Fatigue unless a Fey is in the company.'],
    feyForest: 'thicket', fatigue: 4 },
  37: { title: ['O abraço da floresta', 'The Forest’s Embrace'], description: ['O vento sussurra entre as árvores. A floresta reconhece quem é feérico e guia seus passos.',
    'The wind whispers through the trees. The forest recognizes Fey travelers and guides their steps.'],
    feyForest: 'embrace' },
  39: { title: ['O Lago Silencioso', 'The Silent Pool'],
    description: ['Uma poça de água imóvel reflete as copas das árvores. A água parece pura.',
      'A still pool reflects the trees overhead. The water looks pure.'],
    choice: ['Beber da água', 'Drink the water'], taste: 'water', check: { attribute: 'will', everyone: true },
    rolls: [{ kind: 'healing', sides: 6 }] },
  43: { title: ['O acampamento abandonado', 'The Abandoned Camp'], description: ['Marcas de garras cercam o acampamento. Em êxito com Detecção, a busca rende d6 rações e d6 pratas.',
    'Claw marks surround a deserted camp. A successful Detect Check uncovers d6 rations and d6 silver.'],
    choice: ['Vasculhar o acampamento', 'Search the camp'], check: { attribute: 'detect' }, onFailure: 't2',
    rolls: [{ kind: 'rations', sides: 6 }, { kind: 'silver', sides: 6 }] },
  47: { title: ['As Pedras Sussurrantes', 'The Whispering Stones'],
    description: ['Runas azuis brilham nas pedras e parecem sussurrar. Quem quiser tocá-las testa Vontade. Em êxito, recupera d10 PV e fica inconsciente por um instante. Em fracasso, perde d3 PV.',
      'Blue runes glow on the stones and seem to whisper. Anyone touching them makes a Will Save. On success, they recover d10 HP and briefly fall unconscious. On failure, they lose d3 HP.'],
    choice: ['Tocar as pedras', 'Touch the stones'], stoneTouch: true, check: { attribute: 'will', everyone: true } },
  48: { title: ['A Torre Arruinada', 'The Broken Tower'],
    description: ['Uma torre quebrada desponta da neve. Um integrante pode procurar entre as pedras rúnicas com Detecção. Em êxito, encontra uma runa. Em fracasso, as ruínas desabam e todos na companhia testam Reflexos.',
      'A broken tower rises from the snow. One member can search the runic stonework with Detect. On success, they find a rune. On failure, the ruins collapse and everyone in the company makes a Reflex Save.'],
    choice: ['Explorar a torre', 'Explore the tower'], check: { attribute: 'detect' }, onFailure: 'hazard',
    rolls: [{ kind: 'rune', sides: 10 }, { kind: 'rune', sides: 10 }] },
  49: { title: ['O Escaldo Errante', 'The Wandering Skald'],
    description: ['Um escaldo oferece uma canção de cura por 5 pratas. Se a companhia recusar, ele a amaldiçoa e cada integrante ganha 5 Fadiga.',
      'A skald offers a healing song for 5 silver. If the company declines, he curses them and each member gains 5 Fatigue.'],
    choice: ['Aceitar a canção', 'Accept the song'], price: 5, declineFatigue: 5, rolls: [{ kind: 'sharedHeal', sides: 10 }] },
  52: { title: ['O esconderijo secreto', 'The Hidden Cache'], description: ['Uma tábua solta chama a atenção. Com êxito em Detecção, a companhia encontra d6 pratas e d6 rações.',
    'A loose floorboard catches your eye. A successful Detect Check uncovers d6 silver and d6 rations.'],
    check: { attribute: 'detect' }, rolls: [{ kind: 'silver', sides: 6 }, { kind: 'rations', sides: 6 }] },
  60: { title: ['O acampamento coberto de gelo', 'The Abandoned Camp'], description: ['A fogueira ainda fumega. Em êxito com Detecção, a companhia encontra d6 rações, d6 bandagens e d6 tochas.',
    'The fire is still smoldering. A successful Detect Check uncovers d6 rations, d6 bandages, and d6 torches.'],
    choice: ['Investigar o acampamento', 'Investigate the camp'], check: { attribute: 'detect' }, onFailure: 'fight',
    rolls: [{ kind: 'rations', sides: 6 }, { kind: 'bandages', sides: 6 }, { kind: 'torches', sides: 6 }] },
  61: { title: ['O Estandarte Partido', 'The Broken Banner'],
    description: ['Um estandarte rasgado traz o brasão do seu povo. A neve encobre o que há sob ele.',
      'A torn banner bears the sigil of your people. Snow covers what lies beneath it.'],
    choice: ['Escavar sob o estandarte', 'Dig beneath the banner'],
    search: { finds: [1, 2], reward: bannerAxe, emptyFatigue: 2 } },
  65: { title: ['O lago prateado', 'The Silvered Lake'], description: ['A água pura recupera d10 PV de cada integrante em condições de beber.',
    'The clear water restores d10 HP to each member able to drink.'], rolls: [{ kind: 'healing', sides: 10 }] },
  66: { title: ['O eremita entre a neve', 'The Snowbound Hermit'], description: ['Uma Jornada à fogueira do eremita remove até 5 Fadiga da companhia.',
    'A Shift by the hermit’s fire removes up to 5 Fatigue from the company.'],
    choice: ['Parar junto à fogueira', 'Stop by the fire'], fatigue: -5, shelter: true },
  67: { title: ['A porta armadilhada', 'The Trapped Door'], description: ['Depois da armadilha, a companhia encontra bandagens num gancho na parede.',
    'After the trap, the company finds bandages hanging from a hook on the wall.'], choice: ['Recolher as bandagens', 'Collect the bandages'],
    rolls: [{ kind: 'bandages', sides: 6 }] },
  69: { title: ['O chamado da trompa', 'The Horn'], description: ['Uma patrulha do seu próprio povo oferece d6 rações antes de seguir caminho.',
    'A patrol of your own people offers d6 rations before moving on.'], rolls: [{ kind: 'rations', sides: 6 }] },
  73: { title: ['Abrigo do deslizamento', 'Rockfall Refuge'], description: ['Pedras soltas forçam a companhia a se abrigar numa gruta. Você pode examinar o chão enquanto espera a queda de pedras cessar.',
    'Falling rocks force the company to shelter in a grotto. You can search the floor while waiting for the rockfall to stop.'],
    choice: ['Procurar na gruta', 'Search the grotto'], check: { attribute: 'detect' } },
  76: { title: ['O eremita', 'The Hermit'], description: ['O eremita oferece ervas que recuperam d6 PV de um integrante ferido.',
    'The hermit offers herbs that restore d6 HP to one wounded company member.'], singleWound: true,
    choice: ['Aceitar o tratamento', 'Accept treatment'], rolls: [{ kind: 'healing', sides: 6 }] },
  79: { title: ['Patrulha na estrada', 'Patrol on the Road'], description: ['Soldados montados seguem atrás de ladrões. Se a companhia fizer um bom pedido com Influência, a patrulha cede 5 rações.',
    'Mounted soldiers are tracking thieves. A successful Influence Check persuades the patrol to give the company 5 rations.'],
    check: { attribute: 'influence' }, successRations: 5 },
  81: { title: ['Uma lembrança sombria', 'A Grim Reminder'], description: ['Um esqueleto pende de uma árvore à beira do caminho. A companhia segue viagem.',
    'A skeleton hangs from a tree beside the path. The company moves on.'] },
  82: { title: ['O bardo feérico', 'The Fey Bard'], description: ['A companhia ouve o bardo pelo resto desta Jornada. Cada integrante recupera d6 PV e a companhia remove d6 Fadiga.',
    'The company listens to the bard for the rest of the Shift. Each member recovers d6 HP and the company removes d6 Fatigue.'],
    rolls: [{ kind: 'healing', sides: 6 }, { kind: 'relieve', sides: 6 }] },
  84: thinAir,
  86: { title: ['Pegadas congeladas', 'Frozen Footprints'], description: ['As pegadas acabam de repente. Um teste de Detecção bem-sucedido encontra d6 pratas sob a neve.',
    'The footprints end abruptly. A successful Detect Check finds d6 silver beneath the snow.'],
    check: { attribute: 'detect' }, rolls: [{ kind: 'silver', sides: 6 }] },
  96: { title: ['O cadáver solitário', 'The Lone Corpse'], description: ['Um cadáver está congelado de pé. A companhia pode revistar os bolsos ou deixar o corpo como está.',
    'A corpse has frozen upright. The company can search its pockets or leave it alone.'],
    choice: ['Revistar o corpo', 'Search the body'], search: { finds: [3, 4], disturbance: [5, 6], enemiesOnly: true },
    rolls: [{ kind: 'silver', sides: 6 }] },
  98: { title: ['A forja abandonada', 'The Abandoned Forge'], description: ['Entre os escombros da forja, um teste de Detecção bem-sucedido encontra d6 unidades de ferro.',
    'A successful Detect Check finds d6 units of iron among the ruins of the forge.'],
    check: { attribute: 'detect' }, rolls: [{ kind: 'iron', sides: 6 }] },
  99: { title: ['Suprimentos congelados', 'Frozen Supplies'], description: ['Forçar a caixa custa 4 Fadiga à companhia. Com um êxito em Força, ela rende d6 rações.',
    'Prying the crate open gives the company 4 Fatigue. A successful Might Check yields d6 rations.'],
    choice: ['Forçar a caixa', 'Pry open the crate'], check: { attribute: 'mightTest' }, fatigue: 4,
    rolls: [{ kind: 'rations', sides: 6 }] },
  110: { title: ['Um lugar tranquilo', 'A Peaceful Place'], description: ['Do alto, a companhia contempla montanhas, florestas e rios congelados antes de retomar a viagem.',
    'From the heights the company takes in mountains, forests, and frozen rivers before traveling on.'] },
  119: { title: ['Encostas traiçoeiras', 'Treacherous Slopes'], description: ['As pedras soltas acabam com o movimento desta Jornada e causam 2 Fadiga.',
    'Loose stones end movement for the Shift and give the company 2 Fatigue.'], fatigue: 2 },
  121: { title: ['Ventania uivante', 'Howling Gale'], description: ['A ventania acaba com o movimento desta Jornada e causa 4 Fadiga.',
    'The gale ends movement for the Shift and gives the company 4 Fatigue.'], fatigue: 4 },
  122: { title: ['Nevasca sobre os picos', 'Storm Over the Peaks'], description: ['Escolha quem procura abrigo com Sobrevivência. Se falhar, a companhia ganha 4 Fadiga.',
    'Choose who makes a Survival Check to find shelter. A failure gives the company 4 Fatigue.'],
    check: { attribute: 'survival' }, failureFatigue: 4 },
  129: { title: ['O monólito antigo', 'The Ancient Monolith'], description: ['O monólito cintila ao toque e dissipa toda a Fadiga da companhia.',
    'The monolith glows at a touch and clears all the company’s Fatigue.'], fatigue: 'all' },
}

export function triggeredSearchHazard(number: number, draw?: SupplyDraw) {
  if (!draw) return false
  const spec = wildernessSupplyEvents[number]
  if (spec?.onFailure === 'hazard') return draw.checks.some(roll => !checkPassed(roll))
  const trigger = spec?.search?.hazardOn
  return trigger !== undefined && draw.searchRoll === trigger
}

export function supplyDice(spec: EventSpec, draw: SupplyDraw, partySize: number) {
  if (draw.declined) return []
  const taste = tastedSupplyFace(spec, draw)
  if (spec.taste && taste === undefined) return [{ kind: spec.taste, sides: 6 }] satisfies Roll[]
  if (taste === 6) return []
  if (draw.checks.length !== draw.actors.length) return []
  if (spec.stoneTouch) return draw.checks.map((roll): Roll => checkPassed(roll)
    ? { kind: 'stoneHealing', sides: 10, actor: roll.actor! }
    : { kind: 'stoneLoss', sides: 3, actor: roll.actor! })
  if (draw.checks.some(roll => !checkPassed(roll))) return []
  if (spec.search) {
    if (draw.searchRoll === undefined) return [{ kind: 'search', sides: 6 }] satisfies Roll[]
    if (!spec.search.finds.includes(draw.searchRoll)) return []
  }
  return spec.rolls?.flatMap(roll => roll.kind === 'healing' ? Array.from({ length: partySize }, () => roll) : [roll]) ?? []
}

export function supplyOutcome(spec: EventSpec, draw: SupplyDraw, minute: number) {
  const party = draw.members
  if (draw.checks.length !== draw.actors.length || spec.search && draw.searchRoll === undefined || spec.taste && tastedSupplyFace(spec, draw) === undefined) return
  const dice = supplyDice(spec, draw, party.length)
  const faces = draw.faces ?? []
  if (faces.length !== dice.length) return
  const search = spec.search
  const found = draw.searchRoll !== undefined && search?.finds.includes(draw.searchRoll)
  const emptyFatigue = search && draw.searchRoll !== undefined && !found ? search.emptyFatigue ?? 0 : 0
  const initialFatigue = draw.declined ? spec.declineFatigue ?? 0
    : spec.feyForest === 'thicket' && draw.feyGuides?.length ? 0 : spec.fatigue ?? 0
  const fatigue: number | 'all' = initialFatigue === 'all' ? 'all' : initialFatigue +
    emptyFatigue + draw.checks.filter(roll => !checkPassed(roll)).length * (spec.failureFatigue ?? 0) -
    faces.reduce((sum, face, index) => sum + (dice[index]?.kind === 'relieve' ? face : 0), 0)
  const healing = dice.flatMap((roll, index) => roll.kind === 'healing' ? [faces[index]!] : [])
  const sharedHealing = dice[0]?.kind === 'sharedHeal' ? faces[0] ?? 0 : 0
  const sickened = tastedSupplyFace(spec, draw) === 6 ? draw.checks.filter(roll => !checkPassed(roll)).map(roll => roll.actor) : []
  const effects = Object.fromEntries(party.map((id, i): [string, SupplyEffect] => [id, { fatigue, hp: healing[i] ?? sharedHealing,
    sickened: sickened.includes(id) ? true : undefined }]))
  dice.forEach((roll, i) => {
    if (roll.kind === 'stoneHealing') effects[roll.actor] = { hp: faces[i]!, stoneSleep: true }
    if (roll.kind === 'stoneLoss') effects[roll.actor] = { hp: -faces[i]! }
  })
  const loot = faces.reduce((result, face, index) => {
    const kind = dice[index]?.kind
    if (kind === 'rations' || kind === 'bandages' || kind === 'torches' || kind === 'silver' || kind === 'iron') result[kind] += face
    if (kind === 'spoil' && face === 1) result.spoiled = 3
    return result
  }, { rations: draw.checks.every(checkPassed) ? spec.successRations ?? 0 : 0, bandages: 0, torches: 0, silver: 0, iron: 0, spoiled: 0 })
  const herbFaces = faces.filter((_, index) => dice[index]?.kind === 'herbType')
  const herb = herbFaces.length === 2 ? herbAtRoll(rollPercentile(herbFaces), minute) : undefined
  const herbs = herb ? { herb, quantity: faces[dice.findIndex(roll => roll.kind === 'herbCount')]! } : undefined
  const persuasionAmulet = !!spec.persuasionAmulet && draw.checks.every(checkPassed)
  const equipment = dice[0]?.kind === 'equipment' ? t4StockLot('T11', rollPercentile(faces)) : found ? search?.reward : undefined
  const rune = dice[0]?.kind === 'rune' ? runeAt(rollPercentile(faces)) : undefined
  return { effects, loot: { ...loot, herbs, persuasionAmulet, equipment, rune }, missedHerbs: herbFaces.length === 2 && !herb, price: draw.declined ? 0 : spec.price ?? 0, shelter: !!spec.shelter }
}

export function hasWildernessLoot(loot: NonNullable<ReturnType<typeof supplyOutcome>>['loot']) {
  return Boolean(loot.silver || loot.rations || loot.bandages || loot.torches || loot.iron || loot.herbs || loot.persuasionAmulet || loot.equipment || loot.rune)
}

const stoneSleepNote = (key: string) => 'Pedras Sussurrantes / Whispering Stones · ' + key

export function endStoneSleep(choices: Decisions, key: string): Decisions {
  const tracking = choices.tracking
  const conditions = tracking?.conditions?.filter(condition => condition.id !== 'unconscious' || condition.note !== stoneSleepNote(key))
  return conditions?.length !== tracking?.conditions?.length ? { ...choices, tracking: { ...tracking, conditions } } : choices
}

export function applyWildernessSupply(choices: Decisions, hero: string, outcome: NonNullable<ReturnType<typeof supplyOutcome>>, review: SupplyReview, english: boolean) {
  if (choices.tracking?.soloCombatReceipts?.includes(review.key)) return choices
  const receiver = review.hero === hero
  const silver = receiver ? (review.leaveLoot ? 0 : outcome.loot.silver) - outcome.price : 0
  const gained = receiver && !review.leaveLoot ? outcome.loot.rations : 0
  const lost = review.losses?.find(loss => loss.hero === hero)?.amount ?? 0
  const effect = outcome.effects[hero]
  let updated = applySettlementEffect(choices, { ...effect, ...(silver !== 0 && { silver }) }, review.key)
  if (!updated) return
  const tracking = updated.tracking
  const conditions = tracking?.conditions ?? []
  if (effect?.stoneSleep && tracking?.hp && !conditions.some(condition => condition.id === 'unconscious')) {
    updated = { ...updated, tracking: { ...tracking,
      conditions: [...conditions, { id: 'unconscious', note: stoneSleepNote(review.key) }], concentration: [], soloFocusKey: undefined } }
  } else if (effect && effect.hp < 0 && tracking?.hp === 0 && tracking.concentration?.length) {
    updated = { ...updated, tracking: { ...tracking, concentration: [], soloFocusKey: undefined } }
  }
  if (gained || lost) {
    const sheet = deriveCharacter(updated)
    const line = sheet.gear.lines.find(({ item }) => item.id === 'rations')
    const rations = planInventoryChange(updated, sheet, { id: 'rations',
      quantity: (line?.quantity ?? 0) + gained - lost, carried: (line?.carried ?? 0) + gained - lost })
    if (rations.error) return
    updated = { ...updated, ...rations.patch }
  }
  if (receiver && !review.leaveLoot && outcome.loot.bandages) {
    updated = addBandages(updated, outcome.loot.bandages, english)
    if (!updated) return
  }
  if (receiver && !review.leaveLoot && outcome.loot.torches) {
    const sheet = deriveCharacter(updated)
    const line = sheet.gear.lines.find(({ item }) => item.id === 'torch-basic')
    const torches = planInventoryChange(updated, sheet, { id: 'torch-basic',
      quantity: (line?.quantity ?? 0) + outcome.loot.torches, carried: (line?.carried ?? 0) + outcome.loot.torches })
    if (torches.error) return
    updated = { ...updated, ...torches.patch }
  }
  if (receiver && !review.leaveLoot && outcome.loot.herbs) {
    const { herb, quantity } = outcome.loot.herbs
    updated = addForagedHerb(updated, herb, quantity, english)
    if (!updated) return
  }
  if (receiver && !review.leaveLoot && outcome.loot.persuasionAmulet) {
    const sheet = deriveCharacter(updated)
    const stock = sheet.gear.customItems.find(item => item.note.startsWith(amuletTag))
    const amulet = planCustomInventoryChange(updated, sheet, { id: stock?.id, slots: 0,
      name: woodenPersuasionAmulet[english ? 1 : 0],
      note: amuletTag + (english ? 'While carried, social Influence difficulty decreases by 1. Value 10 silver.'
        : 'Na carga, reduz a dificuldade de Influência social em 1. Valor de 10 pratas.'),
      quantity: (stock?.quantity ?? 0) + 1, carried: (stock?.carried ?? 0) + 1 })
    if (amulet.error) return
    updated = { ...updated, ...amulet.patch }
  }
  if (receiver && !review.leaveLoot && outcome.loot.equipment) {
    updated = applyMerchantPayment(updated, { silver: 0, lot: outcome.loot.equipment }, english)
    if (!updated) return
  }
  if (receiver && !review.leaveLoot && outcome.loot.rune) {
    updated = addIcemarkRune(updated, outcome.loot.rune, english)
    if (!updated) return
  }
  if (receiver && !review.leaveLoot && outcome.loot.iron) {
    const sheet = deriveCharacter(updated)
    const note = 'Icemark T16 #98'
    const iron = sheet.gear.customItems.find(line => line.note === note)
    const plan = planCustomInventoryChange(updated, sheet, { id: iron?.id, name: english ? 'Iron' : 'Ferro', note, slots: 1,
      quantity: (iron?.quantity ?? 0) + outcome.loot.iron, carried: (iron?.carried ?? 0) + outcome.loot.iron })
    if (plan.error) return
    updated = { ...updated, ...plan.patch }
  }
  return updated
}
