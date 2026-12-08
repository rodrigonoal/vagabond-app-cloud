import type { Text } from './catalog'
import type { Passage } from './icemark-dungeons'
import type { WarbandFamily } from './icemark-warband'

export const lostPetTitle: Text = ['Resgatar o animal nos esgotos', 'Rescue the pet from the sewers']
const pets: Text[] = [
  ['Cão', 'Dog'], ['Gato', 'Cat'], ['Leitão', 'Piglet'], ['Cabra', 'Goat'],
  ['Lobo pequeno treinado', 'Small trained wolf'], ['Asno', 'Donkey'],
]
export const sewerPet = (face?: number) => face === undefined ? undefined : pets[face - 1]

// Icemark T35, pp. 482–483. Sewer inhabitants are rolled for each encounter.
const overview = (title: Text, entrance: Text, size: 4 | 5 | 6, danger: 1 | 2 | 3) =>
  ({ title, entrance, size, danger, inhabitants: undefined })

const overviews = [
  overview(['Galerias de pedra lavrada', 'Carved stonework'], ['A entrada secreta fica na taverna.', 'A secret entrance opens from the tavern.'], 4, 1),
  overview(['Túneis estreitos e alagados', 'Narrow flooded tunnels'], ['Desça pelo poço da praça central.', 'Descend through the well in the central square.'], 4, 1),
  overview(['Túneis reforçados com ferro', 'Iron-braced tunnels'], ['Uma escada desce da muralha.', 'A staircase leads down from the city wall.'], 4, 1),
  overview(['Passagens tortuosas', 'Crooked passages'], ['Uma escada de mão desce de uma abertura no bairro mais pobre.', 'A vertical ladder descends from an opening in the poorest district.'], 5, 1),
  overview(['Corredores abobadados', 'Vaulted corridors'], ['A passagem fica no porão de um armazém desabado.', 'The entrance is through the cellar of a collapsed warehouse.'], 5, 1),
  overview(['Canais pluviais antigos', 'Ancient storm drains'], ['A entrada fica sob a ponte velha junto ao rio congelado.', 'The entrance lies beneath the old bridge by the frozen river.'], 5, 1),
  overview(['Labirinto sob a cidade', 'Labyrinth beneath the city'], ['Uma pedra solta nas fundações externas oculta a entrada.', 'Loose masonry in the outer foundations hides the entrance.'], 6, 1),
  overview(['Rede de canais fétidos', 'Fetid canal network'], ['Uma grade de ferro num beco foi aberta à força há muito tempo.', 'An iron grate in a back alley was forced open long ago.'], 6, 2),
  overview(['Subcidade abandonada', 'Abandoned undercity'], ['Um alçapão fica numa antiga casa da guarda.', 'A trapdoor lies inside a derelict guardhouse.'], 6, 2),
  overview(['Bairro subterrâneo esquecido', 'Forgotten underground district'], ['Um arco selado fica atrás da cripta do templo.', 'A sealed archway lies behind the temple crypt.'], 6, 3),
]
export const sewerOverview = (face: number) => overviews[face - 1]!

const room = (title: Text, description: Text, ...passages: Passage[]) => ({ title, description, passages })
// Icemark T39, pp. 489–491. The way back is a separate link.
const rooms = [
  room(['Confluência dos canos', 'Pipe convergence'], ['O gotejar ecoa no túnel, onde pedras e lama bloqueiam as demais saídas.', 'Dripping echoes through the tunnel, where stone and mud block the other exits.']),
  room(['Plataforma de manutenção', 'Maintenance platform'], ['O guincho de ratos vem de um túnel baixo por onde passa água escura.', 'Rats squeak from a low tunnel carrying dark water.'], 'open'),
  room(['Câmara circular', 'Circular chamber'], ['A água estagnada cobre os escombros. Uma grade enferrujada emperrou com ossos e sujeira.', 'Stagnant water covers the rubble. Bones and filth jam a rusted grate.'], 'stuck'),
  room(['Bacia alagada', 'Flooded basin'], ['Os canos gemem sob pressão diante de uma comporta trancada.', 'The pipes groan under pressure in front of a locked sluice.'], 'locked'),
  room(['Abóbada oval', 'Oval vault'], ['Passarelas estreitas cruzam a água negra. Há dois túneis abertos.', 'Narrow walkways cross the black water. Both tunnels are open.'], 'open', 'open'),
  room(['Câmara de pressão', 'Pressure chamber'], ['As paredes estão abauladas. Um túnel está aberto e o outro soterrado.', 'The walls bulge. One tunnel is open and the other buried.'], 'open', 'blocked'),
  room(['Patamar sobre a água', 'Landing above the water'], ['Degraus sobem acima da água. O piso da única passagem desabou.', 'Steps climb above the water. The floor of the only passage has collapsed.'], 'unstable'),
  room(['Túnel baixo', 'Low crawlway'], ['Há um túnel aberto, uma grade emperrada e uma passagem de água congelante.', 'There is an open tunnel, a jammed grate, and a passage filled with freezing water.'], 'open', 'stuck', 'harsh'),
  room(['Junção em estrela', 'Star-shaped junction'], ['Quatro ramais atravessam o lodo. Dois estão abertos, um está trancado e outro soterrado.', 'Four branches cross the sludge. Two are open, one is locked, and one is buried.'], 'open', 'open', 'locked', 'blocked'),
  room(['Estrutura anterior aos esgotos', 'Structure older than the sewers'], ['Um cheiro metálico paira no silêncio. A porta da saída foi arrombada há muito tempo.', 'A metallic tang lingers in the silence. The exit door was forced open long ago.'], 'open'),
]
export const sewerRoom = (face: number) => rooms[face - 1]!

export type SewerKin = 'dwarf' | 'fey' | 'iceguard' | 'brigand'
export const sewerKin = (ancestry?: string): SewerKin =>
  ancestry === 'dwarf' ? 'dwarf' : ancestry === 'elf' ? 'fey' : ancestry === 'human' ? 'iceguard' : 'brigand'
export const isSewerKin = (value: unknown): value is SewerKin =>
  value === 'dwarf' || value === 'fey' || value === 'iceguard' || value === 'brigand'

type SewerFamily = WarbandFamily | 'frostRat' | 'nightleech' | 'brigand'
type SewerEncounter = { family?: SewerFamily; decision?: 'influence' | 'toll'; detail: Text }
// Icemark T5, pp. 435–436.
const encounters: readonly SewerEncounter[] = [
  { family: 'bandit', decision: 'influence', detail: ['Os gritos de um desconhecido atraem pessoas armadas. Use Influência para mostrar que a companhia veio em paz.',
    'A stranger’s shouting draws armed people. Use Influence to show that the company comes in peace.'] },
  { family: 'frostRat', detail: ['Ratos da geada avançam de todos os lados.', 'Frost rats advance from every direction.'] },
  { family: 'nightleech', detail: ['Sanguessugas noturnas saem da água e atacam.', 'Nightleeches surge from the water and attack.'] },
  { family: 'skulkrin', detail: ['Skulkrins cercam a companhia entre risadas.', 'Laughing Skulkrins surround the company.'] },
  { family: 'skraeth', detail: ['Os Skraeth’khar defendem seu território nos túneis.', 'The Skraeth’khar defend their territory in the tunnels.'] },
  { family: 'spider', detail: ['A passagem dá num covil de aranhas.', 'The passage leads into a spider nest.'] },
  { family: 'bandit', decision: 'toll', detail: ['Os bandidos da ponte cobram 10 pratas. Pague, volte ou lute para passar.', 'Bandits on the bridge demand 10 silver. Pay, turn back, or fight to cross.'] },
  { family: 'undead', detail: ['Mortos-vivos surgem das paredes e avançam.', 'Undead emerge through the walls and advance.'] },
  { decision: 'influence', detail: ['Dissidentes da sua ancestralidade suspeitam que a companhia veio espioná-los. Use Influência para evitar o confronto.',
    'Dissidents of your ancestry suspect the company of spying. Use Influence to avoid a fight.'] },
  { detail: ['Um bando de espiões surpreende a companhia.', 'A band of spies surprises the company.'] },
]
export const sewerEncounter = (face?: number) => face === undefined ? undefined : encounters[face - 1]
export const sewerEnemy = (face?: number, kin?: SewerKin, iceguardCity = false): SewerFamily | undefined =>
  face === 9 ? kin : face === 10 ? iceguardCity ? 'dwarf' : 'iceguard' : sewerEncounter(face)?.family

export const sewerTollSilver = 10

export function sewerRoomEvent(percentile: number): Text | undefined {
  if (percentile <= 12) return ['Um mercador clandestino vende artigos da T20 e oferece empréstimos. Ele não compra itens.',
    'A black-market merchant sells goods from T20 and offers loans. They buy nothing.']
  if (percentile <= 14) return ['Um mendigo oferece ajuda se receber 5 pratas ou 2 rações. Ele revela que pode curar 1d10 PV de um integrante.',
    'A beggar offers help for 5 silver or 2 rations, then reveals they can restore 1d10 HP to one member.']
  if (percentile <= 16) return ['A ponte de madeira cede. Cada integrante testa Reflexos. Quem falhar sofre 1d6 de dano. Uma ou mais falhas avançam a Tensão uma vez.',
    'The wooden bridge gives way. Each member makes a Reflex Save. On a failure, take 1d6 damage. One or more failures advance Tension once.']
  if (percentile <= 18) return ['Um laboratório clandestino está vazio. Sorteie uma poção na T26.',
    'An illicit laboratory stands empty. Roll a potion on T26.']
}
