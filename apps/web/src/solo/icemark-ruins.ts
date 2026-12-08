import type { Text } from './catalog'
import type { Passage } from './icemark-dungeons'
import type { EnemyGroup } from './icemark-missions'

const bandits = { name: ['Bandido', 'Bandit'], profile: 'bandit' } as const
const skulkrins = { name: ['Skulkrin', 'Skulkrin'], profile: 'goblin' } as const
const spiders = { name: ['Aranha de Icemark', 'Icemark spider'], profile: 'spider-giant' } as const
const nightleeches = { name: ['Sanguessuga noturna', 'Nightleech'], profile: 'leech-giant' } as const
const skraeth = { name: ['Skraeth’khar', 'Skraeth’khar'], profile: 'brigand' } as const
const iceTrolls = { name: ['Troll do gelo', 'Ice troll'], profile: 'troll' } as const
const undead = { name: ['Morto-vivo', 'Undead'], profile: 'skeleton' } as const

const overview = (title: Text, entrance: Text, size: 4 | 5 | 6, danger: 1 | 2 | 3, inhabitants: Omit<EnemyGroup, 'count'>) =>
  ({ title, entrance, size, danger, inhabitants })

// Icemark T33, pp. 480–481.
const overviews = [
  overview(['Fortaleza antiga', 'Ancient fortress'], ['Uma rampa estreita desce até a entrada.', 'A narrow ramp descends to the entrance.'], 4, 1, bandits),
  overview(['Templo esquecido', 'Forgotten temple'], ['Um portão enorme e partido dá acesso ao interior.', 'A massive broken gate leads inside.'], 4, 1, skulkrins),
  overview(['Torre desabada', 'Collapsed tower'], ['É preciso saltar por uma abertura para chegar ao piso inferior.', 'Reach the lower level by jumping through a gap.'], 4, 1, skulkrins),
  overview(['Fortim afundado', 'Sunken keep'], ['Uma escada carcomida desce por um poço profundo.', 'A decaying ladder descends a deep shaft.'], 4, 1, spiders),
  overview(['Cidadela em ruínas', 'Ruined citadel'], ['Janelas grandes e estilhaçadas dão acesso ao interior.', 'Large shattered windows lead inside.'], 5, 1, nightleeches),
  overview(['Posto avançado antigo', 'Old outpost'], ['Um portão intacto, aberto de par em par, dá para a escuridão.', 'An intact gate stands wide open to the dark.'], 5, 1, skraeth),
  overview(['Mosteiro assolado', 'Blighted monastery'], ['A entrada aberta fica um andar acima e exige uma subida.', 'The open entrance is a floor up and requires a climb.'], 5, 1, skraeth),
  overview(['Solar antigo', 'Old manor'], ['Degraus estreitos descem em espiral para o escuro.', 'Narrow stairs spiral down into darkness.'], 6, 2, iceTrolls),
  overview(['Aldeia abandonada', 'Abandoned village'], ['Uma escada sinuosa desce sob a terra congelada.', 'A winding staircase descends beneath the frozen earth.'], 6, 2, undead),
  overview(['Cemitério antigo', 'Ancient graveyard'], ['Uma porta dupla de pedra está aberta, com uma folha pendurada nas dobradiças.', 'A double stone door stands open with one leaf hanging from its hinges.'], 6, 3, undead),
]

const room = (title: Text, description: Text, ...passages: Passage[]) => ({ title, description, passages })
// Icemark T38, pp. 487–488. The passage back is recorded by the explored link.
const rooms = [
  room(['Salão dos pilares partidos', 'Hall of shattered pillars'], ['Raízes pálidas cobrem os pilares deste salão quadrado. Há poeira seca, um raspar distante e escombros até onde se vê.', 'Pale roots cover the pillars of this square hall. Dry dust hangs over rubble while distant scratching carries through.']),
  room(['Corredor das estátuas quebradas', 'Corridor of broken statues'], ['Estátuas quebradas jazem soterradas pelo pó. O corredor retangular cheira a terra úmida e as pedras cedem sob os pés.', 'Broken statues lie half buried in dust. The rectangular corridor smells of damp earth, and stones shift underfoot.'], 'blocked'),
  room(['Câmara dos arcos caídos', 'Chamber of fallen arches'], ['O vento assovia entre os arcos da sala retangular. Madeira apodrecida e mofo cercam um portão enferrujado.', 'Wind whispers through the arches of the rectangular room. Rotten wood and mould surround a rusted gate.'], 'locked'),
  room(['Câmara dos murais desbotados', 'Chamber of faded murals'], ['Fragmentos de pintura cobrem as paredes curvas. O cheiro de água parada enche a sala enquanto gotas caem no piso inundado.', 'Fragments of murals cover the curved walls. The smell of stagnant water fills the room as drops fall into the flooded depths.'], 'blocked'),
  room(['Salão do teto desabado', 'Hall of the collapsed roof'], ['Luz fria entra pelo teto deste salão circular. Cada passo ecoa no ar com cheiro de incenso antigo.', 'Cold light enters through the roof of the circular hall. Footsteps echo in air scented with old incense.'], 'open', 'open', 'stuck'),
  room(['Câmara dos símbolos', 'Chamber of strange symbols'], ['Fungos crescem ao redor dos ladrilhos rachados da câmara hexagonal. Um som de choro parece vir do corredor inundado.', 'Fungi surround the cracked tiles of the hexagonal chamber. A sound like weeping seems to come from the flooded corridor.'], 'harsh'),
  room(['Biblioteca petrificada', 'Petrified library'], ['Os livros se fundiram à pedra nesta sala retangular desabada. O cheiro de ferrugem acompanha os ecos dos corredores.', 'Books have fused into stone in this collapsed rectangular room. The smell of rust accompanies echoes from the corridors.'], 'open', 'stuck'),
  room(['Câmara das tapeçarias rasgadas', 'Chamber of torn tapestries'], ['Um cheiro de decomposição sobe entre as tapeçarias na sala circular. Um grito distante atravessa as passagens.', 'A scent of decay rises among the tapestries in the round room. A distant scream carries through the passages.'], 'open', 'open', 'open', 'unstable'),
  room(['Corredor inundado', 'Flooded corridor'], ['Restos de esqueletos flutuam na água parada. O ar mineral das fundações enche o corredor retangular, entre sussurros quase inaudíveis.', 'Skeletal remains float in stagnant water. Mineral air fills the rectangular corridor, with whispers so faint they nearly go unheard.'], 'open', 'locked'),
  room(['Cripta das runas', 'Crypt of glowing runes'], ['Runas brilham fracamente na cripta hexagonal. O ar parece ter se movido há pouco, mas o silêncio é absoluto.', 'Runes glow faintly in the hexagonal crypt. The air seems recently disturbed, yet the room is utterly silent.'], 'open'),
]

export const ruinOverview = (face: number) => overviews[face - 1]!
export const ruinRoom = (face: number) => rooms[face - 1]!
