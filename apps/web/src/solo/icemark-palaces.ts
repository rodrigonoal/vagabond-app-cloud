import type { Text } from './catalog'
import type { Passage } from './icemark-dungeons'
import type { EnemyGroup } from './icemark-missions'

const spiders = { name: ['Aranha de Icemark', 'Icemark spider'], profile: 'spider-giant' } as const
const skraeth = { name: ['Skraeth’khar', 'Skraeth’khar'], profile: 'brigand' } as const
const skulkrins = { name: ['Skulkrin', 'Skulkrin'], profile: 'goblin' } as const
const bandits = { name: ['Bandido', 'Bandit'], profile: 'bandit' } as const
const nightleeches = { name: ['Sanguessuga noturna', 'Nightleech'], profile: 'leech-giant' } as const
const iceTrolls = { name: ['Troll do gelo', 'Ice troll'], profile: 'troll' } as const
const undead = { name: ['Morto-vivo', 'Undead'], profile: 'skeleton' } as const
const title: Text = ['Palácio antigo', 'Ancient palace']
const overview = (entrance: Text, size: 4 | 5 | 6, danger: 1 | 2 | 3, inhabitants: Omit<EnemyGroup, 'count'>) =>
  ({ title, entrance, size, danger, inhabitants })

// Icemark T32, pp. 479–480.
const overviews = [
  overview(['Uma esplanada de mármore rachado leva a portas de bronze com reis gravados.', 'A cracked marble promenade leads to bronze doors etched with kings.'], 4, 1, spiders),
  overview(['Uma varanda desabada forma uma rampa entre velhos estandartes reais.', 'A fallen balcony forms a ramp draped with old royal banners.'], 4, 1, spiders),
  overview(['Trepadeiras cobrem as colunas de um arco com relevos gastos.', 'Vines cover the columns of an archway with worn reliefs.'], 4, 1, skraeth),
  overview(['Um vitral estilhaçado dá acesso a um salão de banquetes em ruínas.', 'A broken stained-glass window leads into a ruined banquet hall.'], 4, 1, skulkrins),
  overview(['Um corredor de estátuas rachadas leva a um pórtico afundado.', 'A corridor of cracked statues leads to a sunken portico.'], 4, 1, skulkrins),
  overview(['O portão ornamentado do jardim está entreaberto entre sebes mortas e cobertas de geada.', 'The ornate garden gate stands ajar amid frost and dead hedges.'], 4, 1, bandits),
  overview(['Uma porta dourada, arrancada das dobradiças, revela uma sala do trono soterrada.', 'A gilded door torn off its hinges reveals a buried throne room.'], 5, 1, nightleeches),
  overview(['Uma passagem de serviço se esconde atrás de uma parede desabada.', 'A servants’ passage lies behind a collapsed wall.'], 5, 2, iceTrolls),
  overview(['Dois leões de pedra rachados guardam o vestíbulo, onde jazem lustres despedaçados.', 'Two cracked stone lions flank the entrance hall amid shattered chandeliers.'], 5, 2, iceTrolls),
  overview(['Uma escadaria monumental desce sob afrescos em ruínas de antigos soberanos.', 'A monumental stair descends beneath crumbling frescoes of ancient rulers.'], 6, 3, undead),
]

const room = (title: Text, description: Text, ...passages: Passage[]) => ({ title, description, passages })
// Icemark T37, pp. 485–486.
const rooms = [
  room(['Antecâmara da guarda', 'Guard antechamber'], ['A sala quadrada cheira a pedra úmida e bolor. Os passos ecoam pelos salões vazios.', 'The square chamber smells of damp stone and mildew. Footsteps echo through the empty halls.']),
  room(['Corredor de colunas rachadas', 'Corridor of cracked columns'], ['Correntes de ar frio passam pelas colunas. Uma porta de madeira inchou com a umidade.', 'Cold drafts pass between the columns. Damp has warped the wooden door.'], 'stuck'),
  room(['Salão cerimonial', 'Ceremonial hall'], ['O teto se perde na escuridão. O cheiro de pergaminho seco acompanha o gotejar junto à porta reforçada de bronze.', 'The ceiling disappears in darkness. Dry parchment and dripping water surround a reinforced bronze door.'], 'locked'),
  room(['Salão de banquetes', 'Banquet hall'], ['Há mesas viradas, bancos despedaçados e reboco caído. Água parada se acumula junto à porta dupla rachada.', 'Overturned tables, shattered benches and fallen plaster surround stagnant water by a cracked double door.'], 'stuck'),
  room(['Câmara de audiências', 'Audience chamber'], ['Um trono destruído ocupa o centro da câmara oval. Correntes de ar movem as tapeçarias rasgadas, ainda com cheiro de incenso.', 'A smashed throne sits in the oval chamber. Drafts stir torn tapestries still scented with incense.'], 'open', 'open', 'stuck'),
  room(['Galeria dos retratos', 'Portrait gallery'], ['Retratos e murais desbotados seguem até o trecho desabado. O ar cheira a metal oxidado.', 'Faded portraits and murals lead to a collapsed section. The air smells of oxidised metal.'], 'blocked'),
  room(['Biblioteca do palácio', 'Palace library'], ['Livros ressecados viram pó nas estantes. Um raspar baixo vem da parede entre duas portas douradas.', 'Dry books crumble on the shelves. Faint scratching comes from the wall between two gilded doors.'], 'open', 'locked'),
  room(['Câmara em estrela', 'Star-shaped chamber'], ['O teto desabou. Entre entulho e tapeçarias úmidas, duas portas pesadas ainda conservam seus reforços de ferro.', 'The ceiling has fallen. Among rubble and damp tapestries, two heavy doors retain their iron reinforcements.'], 'open', 'locked'),
  room(['Depósito alagado', 'Flooded storeroom'], ['Água gelada cobre parte do piso circular e chega a quatro corredores. Um deles atravessa escombros instáveis.', 'Icy water covers part of the circular floor and reaches four corridors. One crosses unstable rubble.'], 'open', 'open', 'open', 'unstable'),
  room(['Câmara dos mosaicos reais', 'Royal mosaic chamber'], ['Mosaicos de reis e rainhas cobrem a câmara hexagonal. No corredor, a água sobe quase até a altura da cabeça.', 'Mosaics of kings and queens cover the hexagonal chamber. The passage floods nearly to head height.'], 'harsh'),
]

export const palaceOverview = (face: number) => overviews[face - 1]!
export const palaceRoom = (face: number) => rooms[face - 1]!
