import { merchantRaidName } from './icemark-merchant-raid'
import { bloodTotemName, ulrokTrialName } from './icemark-ulrok-trial'
import { wolfMenaceBattle, wolfMenaceName } from './icemark-wolf-menace'
import { vengefulName } from './icemark-vengeful'
import type { GuardReturn } from './icemark-vengeful'
import { treantHandTitle } from './icemark-treant-hand'
import { carriesFeyCharm } from './icemark-blood-trails'
import { itemById } from '@vagabond/domain/gear'
import type { Character } from '@vagabond/domain/character'
import { skraethPoisonDagger, skulkrinTotem, vengefulHelmet } from '@vagabond/rulebook/gear'
import type { Text } from './catalog'
import type { CheckRoll } from './checks'
import type { WarbandFamily } from './icemark-warband'

export const conflictApproaches = ['continue', 'intervene', 'ignore', 'hide', 'run', 'pay', 'refuse', 'negotiate', 'enter', 'wait', 'dig', 'turnBack', 'duel', 'desecrate'] as const
export type ConflictApproach = (typeof conflictApproaches)[number]
export type ConflictAttribute = 'sneak' | 'survival' | 'reflex' | 'influence' | 'detect'
export type ConflictCheck = { attribute: ConflictAttribute; everyone?: true; assistance?: true; difficultyIncrease?: number }
export type ConflictReward = { kind: 'silver' | 'rations' | 'fowl'; amount: number }
  | { kind: 'silver' | 'fowl' | 'rations'; count: number; sides: 6 | 10 }
  | { kind: 'equipment'; item: string; amount: number }
export type ConflictActors = { id: string; difficulty: number }[]
export type WildernessConflict = { approach: ConflictApproach; actors: ConflictActors; assistants: string[]; checks: CheckRoll[]; risk?: number; search?: number; rewards?: number[]; reinforcements?: number; guardReturns?: GuardReturn[]; settled?: { hero?: string } }
export const isConflictApproach = (value: unknown): value is ConflictApproach => conflictApproaches.some(approach => approach === value)
export const conflictActorDifficulty = (hero: { detect?: number | null; sneak?: number | null; survival?: number | null; influence?: number | null; saves?: { reflex: number | null } }, attribute: ConflictAttribute) =>
  attribute === 'reflex' ? hero.saves?.reflex : hero[attribute]
type Conflict = {
  title: Text
  description: Text
  family: WarbandFamily | 'wolves' | 'direWolves' | 'nightleeches' | 'rimehorns' | 'gnashers' | 'frostRats' | 'skulkrinHunters' | 'redDragons' | 'hungerCrows' | 'treants' | 'vengeful' | 'skeletonWarriors'
  choices?: readonly ConflictApproach[]
  check?: ConflictCheck
  toll?: 'crossroads' | 'rider' | 'bridge'
  chief?: true
  extraFoes?: number
  risk?: readonly number[]
  successReward?: ConflictReward
  victoryReward?: ConflictReward
  victorySearch?: 'battlefield' | 'skulkrin'
  forcedRole?: number
  nightfall?: true
  surprise?: true
}

const sneak = { attribute: 'sneak' } as const
const assistedSneak = { ...sneak, assistance: true } as const

export const caveResidentFamily = (face: number): WarbandFamily => face <= 2 ? 'bandit' : face <= 4 ? 'skraeth' : 'skulkrin'

// Icemark v1.4, T16 pp. 456–457 and the corresponding event descriptions.
export const wildernessConflicts: Partial<Record<number, Conflict>> = {
  1: { title: ['O pedágio dos bandidos', 'The Bandit’s Tax'], family: 'bandit', toll: 'crossroads', chief: true,
    choices: ['pay', 'negotiate', 'refuse'], check: { attribute: 'influence', difficultyIncrease: 3 },
    description: ['Bandidos bloquearam a passagem com troncos. O chefe exige 2 pratas por integrante para liberar a estrada.',
      'Bandits barricaded the way with logs. Their chief demands 2 silver per company member to clear the road.'] },
  3: { title: ['O banquete carmesim', 'The Crimson Feast'], family: 'redDragons', choices: ['intervene', 'wait'],
    description: ['Dragões vermelhos disputam a carcaça de um Rimehorn. A companhia pode atacá-los ou ficar imóvel no esconderijo até o amanhecer.',
      'Red Dragons are fighting over a Rinehorn carcass. The company can attack or stay still in hiding until dawn.'] },
  8: { title: ['O cavaleiro solitário', 'The Lone Rider'], family: 'bandit', toll: 'rider', choices: ['pay', 'refuse'], surprise: true, risk: [1, 2],
    description: ['Um cavaleiro oferece um atalho por 5 pratas. Quando fala dos perigos da estrada, ele evita olhar nos seus olhos.',
      'A lone rider offers a shortcut for 5 silver. He avoids your eyes when he describes the dangers on the road.'] },
  9: { title: ['A árvore oca', 'The Hollow Tree'], family: 'skulkrinHunters',
    description: ['Os caçadores Skulkrin saem dos esconderijos quando a companhia vasculha o tronco.',
      'Skulkrin hunters emerge from their hiding places when the company searches the trunk.'] },
  10: { title: ['A clareira silenciosa', 'The Silent Clearing'], family: 'wolves', risk: [1],
    description: ['O sangue atrai predadores. A companhia ouve algo se mover entre as árvores.',
      'The scent of blood attracts predators. The company hears movement among the trees.'] },
  18: { title: ['O massacre', 'The Massacre'], family: 'direWolves', choices: ['intervene', 'ignore'],
    description: ['Quatro viajantes jazem na trilha. Baraldak, o único sobrevivente, empunha um martelo de guerra, cercado por lobos atrozes.',
      'Four travelers lie dead on the trail. Baraldak, the sole survivor, wields a warhammer as dire wolves close in.'] },
  19: { title: ['Uma luta desesperada', 'A Desperate Struggle'], family: 'nightleeches', choices: ['intervene', 'ignore'], nightfall: true,
    victoryReward: { kind: 'equipment', item: skraethPoisonDagger.id, amount: 1 },
    description: ['Sanguessugas noturnas atacam dois Skraeth’khar. Eles mal conseguem se defender.',
      'Nightleeches are attacking two Skraeth’khar. They can barely defend themselves.'] },
  25: { title: ['Olhos na crista', 'Eyes Upon the Ridge'], family: 'troll', check: assistedSneak,
    description: ['Trolls do Gelo viram movimento na crista. Alguém pode guiar a companhia para fora da vista.',
      'Ice Trolls saw movement along the ridge. One member can guide the company out of sight.'] },
  26: { title: ['A ameaça oculta', 'The Hidden Threat'], family: 'bandit', check: assistedSneak, surprise: true,
    description: ['Os rastros na neve são recentes. Passe com cuidado antes que quem os deixou perceba a companhia.',
      'The tracks in the snow are fresh. Slip past before whoever left them notices the company.'] },
  36: { title: ['Campo de batalha antigo', 'Ancient Battlefield'], family: 'frostRats', extraFoes: 1, victorySearch: 'battlefield',
    description: ['Armaduras enferrujadas e estandartes rasgados afloram do solo congelado. Quando a companhia se aproxima, ratos da geada saltam debaixo dos destroços.',
      'Rusted armor and torn banners jut out of the frozen ground. Frost rats leap from under the wreckage as the company approaches.'] },
  40: { title: ['Skulkrins no abrigo', 'Skulkrin Ambush'], family: 'skulkrin',
    description: ['Skulkrins estavam escondidos na cabana. Ao ver a companhia entrar, levantam-se e atacam.',
      'Skulkrins were hiding in the hut. When the company enters, they leap up and attack.'] },
  60: { title: ['O acampamento coberto de gelo', 'The Abandoned Camp'], family: 'skulkrin',
    description: ['Os Skulkrins voltam ao acampamento e encontram a companhia vasculhando seus pertences. Eles investem.',
      'The Skulkrins return to camp and find the company searching their belongings. They charge.'] },
  38: { title: ['Corvos Famintos', 'Hunger Crows'], family: 'hungerCrows', extraFoes: 3,
    description: ['Um bando de corvos escuros descreve círculos sobre a planície. As aves viram juntas e mergulham na direção da companhia.',
      'Dark crows circle above the plain. They turn together and dive toward the company.'] },
  57: { title: ['Peregrinos Errantes', 'The Wandering Pilgrims'], family: 'bandit',
    choices: ['negotiate', 'ignore', 'refuse'], check: { attribute: 'influence' },
    description: ['Peregrinos armados param a certa distância e perguntam quem vem pela estrada.',
      'Armed pilgrims stop at a distance and ask who is approaching on the road.'] },
  58: { title: ['Sangue na neve', 'The Blood in the Snow'], family: 'hungerCrows',
    description: ['Corvos Famintos mergulham na direção do viajante caído e da companhia.',
      'Hunger Crows dive toward the fallen traveler and the company.'] },
  45: { title: ['A emboscada Skulkrin', 'The Skulkrin Ambush'], family: 'skulkrin', victorySearch: 'skulkrin',
    description: ['A neve se agita e os Skulkrin saltam de seus esconderijos, gritando enquanto cercam a companhia.',
      'The snow shifts, and the Skulkrin leap from hiding, shrieking as they surround the company.'] },
  50: { title: ['O pedágio da ponte', 'The Bridge Toll'], family: 'skulkrin', toll: 'bridge',
    choices: ['pay', 'negotiate', 'refuse', 'turnBack'], check: { attribute: 'influence' },
    description: ['Skulkrins guardam uma ponte estreita de madeira sobre uma ravina. Exigem 10 pratas para deixar a companhia passar.',
      'Skulkrin guard a narrow wooden bridge over a ravine. They demand 10 silver to let the company cross.'] },
  54: { title: ['O desafio do bandido louco', 'The Mad Bandit’s Challenge'], family: 'bandit',
    choices: ['duel', 'refuse'],
    description: ['Um chefe bandido surge entre as rochas com seu bando. Ele desafia a liderança da companhia para um duelo. Se a companhia recusar, o bando inteiro ataca.',
      'A bandit chief steps from the rocks with his gang. He challenges the company’s captain to single combat. If the company refuses, the whole gang attacks.'] },
  63: { title: ['A caverna glacial', 'The Glacial Cavern'], family: 'frostRats', choices: ['enter', 'ignore'], check: assistedSneak,
    successReward: { kind: 'silver', count: 1, sides: 6 },
    description: ['Uma corrente de ar gelado sai de uma caverna. Há espaço para entrar em silêncio antes que algo perceba.',
      'An icy draft leaks from a cave. There is room to slip in quietly before anything notices.'] },
  64: { title: ['O uivo que ecoa', 'The Echoing Howl'], family: 'wolves', nightfall: true,
    description: ['Os lobos se aproximam ao anoitecer. Durante o dia, ainda há tempo para deixar o local.',
      'Wolves close in at nightfall. In daylight the company still has time to leave.'] },
  72: { title: ['Lugar errado', 'The Wrong Place'], family: 'rimehorns',
    description: ['Três viajantes fogem pelo caminho. Uma manada de Rimehorns surge atrás deles e investe.',
      'Three travelers run past. A herd of Rimehorns appears behind them and charges.'] },
  74: { title: ['Traficantes de escravos', 'Slave Traders'], family: 'bandit', choices: ['intervene', 'ignore'],
    description: ['Homens armados conduzem duas pessoas acorrentadas. A companhia pode intervir para libertá-las ou seguir viagem.',
      'Armed traders are dragging two people in chains. The company can intervene to free them or continue traveling.'] },
  75: { title: merchantRaidName, family: 'bandit', victoryReward: { kind: 'silver', count: 2, sides: 6 },
    description: ['Os bandidos guardam os bens roubados da família no acampamento.',
      'The bandits are guarding the family’s stolen goods in camp.'] },
  78: { title: ['Território dos Trolls do Gelo', 'Territory of the Ice Trolls'], family: 'troll', check: sneak,
    description: ['Este trecho tem sinais de Trolls do Gelo. Um integrante pode conduzir a companhia sem chamar atenção.',
      'This stretch shows signs of Ice Trolls. One member can lead the company through without drawing attention.'] },
  80: { title: ['A caverna adiante', 'The Cave Ahead'], family: 'bandit', risk: [1, 2, 3, 4, 5, 6],
    description: ['Quando a companhia se prepara para acampar, os moradores saem da caverna para roubar as provisões.',
      'As the company prepares to camp, the residents emerge from the cave to steal the provisions.'] },
  85: { title: ['Sinais da caçada', 'Signs of the Hunt'], family: 'bandit', risk: [4, 5, 6],
    successReward: { kind: 'silver', count: 1, sides: 6 },
    description: ['Troféus de osso e símbolos cobrem as paredes. A cabana está vazia, e seus ocupantes podem voltar a qualquer momento.',
      'Bone trophies and symbols cover the walls. The hut stands empty, and its occupants could return at any moment.'] },
  87: { title: ['Fogo na neve', 'Fire in the Snow'], family: 'bandit', choices: ['wait', 'ignore'], check: { attribute: 'influence' },
    successReward: { kind: 'rations', amount: 3 }, victoryReward: { kind: 'fowl', count: 1, sides: 6 },
    description: ['Uma fogueira ainda arde na neve. Se a companhia esperar, poderá conversar com quem a acendeu.',
      'A campfire is still burning in the snow. The company can wait to talk to whoever lit it.'] },
  90: { title: ['O batedor morto', 'The Dead Scout'], family: 'wolves', choices: ['dig', 'ignore'], extraFoes: 1,
    victoryReward: { kind: 'silver', count: 2, sides: 10 },
    description: ['Um batedor morreu junto a uma árvore. Seu mapa aponta para a escavação que deixou pela metade.',
      'A scout died beside a tree. The map in his hand points to the hole he left half-dug.'] },
  100: { title: ['Emboscada Skulkrin', 'Skulkrin Ambush'], family: 'skulkrin', forcedRole: 6, surprise: true,
    description: ['Uma flecha passa rente à cabeça. Skulkrins saem dos esconderijos, entre eles o caçador que disparou.',
      'An arrow barely misses. Skulkrins burst from hiding, including the hunter who fired it.'] },
  102: { title: treantHandTitle, family: 'treants', check: { attribute: 'influence' },
    description: ['O Ente de Fangrim quer saber se a companhia veio derrubar as árvores.', 'The Fangrim Treant asks whether the company came to cut down the trees.'] },
  105: { title: vengefulName, family: 'vengeful',
    victoryReward: { kind: 'equipment', item: vengefulHelmet.id, amount: 1 },
    description: ['Uma gargalhada ecoa na neve. O Vingativo, antigo senhor de Icemark, avança com sua guarda de mortos-vivos.',
      'Laughter echoes over the snow. The Vengeful, an ancient lord of the Icemark, advances with his undead guard.'] },
  115: { title: treantHandTitle, family: 'treants', check: { attribute: 'influence' },
    description: ['O Ente de Farorn acusa a companhia de invadir a floresta e ameaçar os Guardas do Gelo.',
      'The Farorn Treant accuses the company of invading the woods and threatening the Iceguards.'] },
  108: { title: ['A pior emboscada de todas', 'The Worst Ambush Ever'], family: 'skraeth',
    description: ['Barulho e cheiro denunciam os Skraeth’khar. A companhia tem tempo de se preparar antes de eles atacarem.',
      'Noise and smell give away the Skraeth’khar. The company has time to ready itself before they attack.'] },
  109: { title: wolfMenaceName, family: 'wolves', description: wolfMenaceBattle },
  111: { title: ['Território Ulrok', 'Ulrok Territory'], family: 'ulrok', check: sneak,
    description: ['Totens marcam o território Ulrok. Passe em silêncio antes que os guardas venham fechar a trilha.',
      'Totems mark Ulrok territory. Slip through before the guards block the trail.'] },
  112: { title: bloodTotemName, family: 'ulrok', choices: ['ignore', 'desecrate'],
    description: ['Totens de pedra marcados com sangue cercam um local sagrado dos Ulroks. Você pode recuar com cautela ou derrubá-los.',
      'Bloodstained stone totems surround a sacred Ulrok site. You can quietly withdraw or tear them down.'] },
  113: { title: ['O passo dos uivos', 'The Howling Pass'], family: 'ulrok', forcedRole: 6, check: { attribute: 'survival' },
    description: ['Ulroks seguem a companhia pelas cristas. Leia o terreno para escapar antes que o caminho se estreite.',
      'Ulroks follow the company along the ridges. Read the terrain to escape before the path narrows.'] },
  114: { title: ulrokTrialName, family: 'ulrok', choices: ['duel'],
    description: ['Mais de cinquenta Ulroks cercam a companhia. Um jovem ergue a arma para um rito de passagem em combate individual.',
      'More than fifty Ulroks surround the company. A youth raises his weapon for a rite of passage in single combat.'] },
  116: { title: ['Os retardatários', 'The Stragglers'], family: 'ulrok', check: sneak,
    description: ['O grupo de guerra já passou. Alguns Ulroks ficaram para trás e ainda examinam os esconderijos.',
      'The war party has passed. A few Ulroks lagged behind and are still checking hiding places.'] },
  117: { title: ['Passagem coberta de teias', 'Web-Choked Passage'], family: 'spider', check: { attribute: 'reflex', everyone: true },
    description: ['As teias vibram ao menor toque. Cada integrante deve atravessá-las sem alertar as aranhas.',
      'The webs vibrate at the slightest touch. Every member must cross without alerting the spiders.'] },
  123: { title: ['Caravana de Ossos', 'Caravan of Bones'], family: 'skeletonWarriors', choices: ['enter', 'ignore'],
    check: { attribute: 'detect' }, successReward: { kind: 'rations', count: 1, sides: 10 },
    description: ['Uma fila de carroças em ruínas corta a paisagem. Os bois congelados ainda estão atrelados, crivados de flechas.',
      'A line of ruined wagons cuts across the landscape. The frozen oxen are still harnessed, riddled with arrows.'] },
  124: { title: ['Os tambores Skulkrin', 'The Drums of the Skulkrin'], family: 'skulkrin', choices: ['hide', 'run'],
    description: ['Os tambores se aproximam. Se correrem, todos precisam escapar. Se se esconderem, um integrante guia o grupo.',
      'The drums are closing in. If the company runs, everyone must get away. If it hides, one member guides the group.'] },
  128: { title: ['A risada dos Rói-Ossos', 'The Gnashing Laughter'], family: 'gnashers',
    description: ['Rói-Ossos se espalham pela neve e cercam a companhia.',
      'Bone Gnashers fan out across the snow and surround the company.'] },
}

export function conflictEquipmentName(id: string): Text {
  if (id === 'light-armor') return ['Armadura de couro · Armadura leve', 'Leather armor · Light armor']
  const item = itemById.get(id)
  return [item?.name ?? id, item?.original ?? id]
}

export function wildernessSearchReward(search: NonNullable<Conflict['victorySearch']>, face?: number): ConflictReward | undefined {
  if (face === undefined) return
  if (search === 'skulkrin') return face >= 5 ? { kind: 'equipment', item: skulkrinTotem.id, amount: 1 } : undefined
  if (face >= 3) return face <= 4 ? { kind: 'equipment', item: 'light-armor', amount: 1 } : { kind: 'silver', count: 1, sides: 10 }
}

export function covertSkillDifficulty(sheet: Character, id: 'sneak' | 'finesse') {
  const difficulty = sheet.skillList.find(skill => skill.id === id)?.difficulty ?? null
  const carriesTotem = sheet.gear.lines.some(line => line.item.id === skulkrinTotem.id && line.carried > 0)
  return difficulty === null ? null : difficulty - Number(carriesTotem) - Number(carriesFeyCharm(sheet))
}

export function availableConflictApproaches(spec: Conflict): readonly ConflictApproach[] {
  return spec.choices ?? ['continue']
}

export function conflictCheck(spec: Conflict, approach: ConflictApproach): ConflictCheck | undefined {
  if (approach === 'hide') return sneak
  if (approach === 'run') return { attribute: 'reflex', everyone: true }
  if (approach === 'continue' || approach === 'negotiate' || approach === 'enter' || approach === 'wait') return spec.check
}
