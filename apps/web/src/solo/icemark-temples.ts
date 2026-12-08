import type { Text } from './catalog'
import type { Passage } from './icemark-dungeons'
import type { EnemyGroup } from './icemark-missions'

const spiders = { name: ['Aranha de Icemark', 'Icemark spider'], profile: 'spider-giant' } as const
const skraeth = { name: ['Skraeth’khar', 'Skraeth’khar'], profile: 'brigand' } as const
const skulkrins = { name: ['Skulkrin', 'Skulkrin'], profile: 'goblin' } as const
const nightleeches = { name: ['Sanguessuga noturna', 'Nightleech'], profile: 'leech-giant' } as const
const bandits = { name: ['Bandido', 'Bandit'], profile: 'bandit' } as const
const undead = { name: ['Morto-vivo', 'Undead'], profile: 'skeleton' } as const
const title: Text = ['Templo antigo', 'Ancient temple']

const overview = (entrance: Text, size: 4 | 5 | 6, danger: 1 | 2 | 3, inhabitants: Omit<EnemyGroup, 'count'>) =>
  ({ title, entrance, size, danger, inhabitants })

// Icemark T34, pp. 481–482.
const overviews = [
  overview(['Degraus de mármore meio soterrados levam a um arco rachado com símbolos lunares.', 'Half-buried marble stairs lead to a cracked arch bearing lunar symbols.'], 4, 1, spiders),
  overview(['Uma escadaria talhada no gelo desce a portas de pedra congeladas entreabertas.', 'An ice-carved staircase descends to heavy stone doors frozen half open.'], 4, 1, spiders),
  overview(['Mosaicos dourados e pilares caídos cercam a abertura de uma cúpula estilhaçada.', 'Golden mosaics and fallen pillars surround an opening in a shattered dome.'], 4, 1, skraeth),
  overview(['Água pinga do teto de uma passagem de entrada inundada.', 'Water drips from the ceiling of a flooded entrance passage.'], 4, 1, skulkrins),
  overview(['A entrada foi esculpida como a boca de uma serpente. As presas formam o portal.', 'The entrance is carved as a serpent’s mouth, with fangs forming the gate.'], 4, 1, nightleeches),
  overview(['Degraus estreitos descem em espiral pela pedra negra chamuscada.', 'Narrow stairs spiral down through scorched black stone.'], 4, 1, bandits),
  overview(['Raízes e trepadeiras fecham uma entrada lateral escondida na floresta.', 'Roots and vines block a hidden side entrance in the forest.'], 5, 1, undead),
  overview(['Uma abertura na parede leva a um interior onde a luz não chega.', 'An opening in the wall leads where light does not reach.'], 5, 2, undead),
  overview(['Portas enormes de gelo, rachadas pelo tempo, abrem para corredores congelados.', 'Huge frozen doors cracked by time open onto icy corridors.'], 5, 2, undead),
  overview(['Duas estátuas colossais guardam um portal esculpido com rostos que parecem gritar.', 'Two colossal statues guard a doorway carved with faces caught in a scream.'], 6, 3, undead),
]

const room = (title: Text, description: Text, ...passages: Passage[]) => ({ title, description, passages })
// Icemark T40, pp. 491–494.
const rooms = [
  room(['Antecâmara das cinzas', 'Ash-covered antechapel'], ['Cinzas frias e incenso queimado cobrem a antecâmara. As gotas ecoam sob preces e votos gravados na pedra.', 'Cold ash and burnt incense fill the antechapel. Drips echo beneath prayers and vows carved into stone.']),
  room(['Câmara de meditação', 'Meditation chamber'], ['Mosaicos celestes rachados cobrem a sala circular. Um canto distante atravessa o arco coberto de panos de oração.', 'Cracked celestial mosaics cover the round chamber. Distant chanting drifts through the arch draped with prayer cloths.'], 'open'),
  room(['Nave dos pilares rúnicos', 'Nave of rune-carved pillars'], ['Pilares altos ladeiam a nave perfumada de incenso. Uma porta de pedra com símbolos sagrados emperrou.', 'High pillars flank the incense-scented nave. A stone door marked with sacred symbols has jammed.'], 'stuck'),
  room(['Cripta dos nichos', 'Crypt of burial niches'], ['Velas apagadas e nichos funerários cercam o arco bloqueado por uma estátua caída.', 'Extinguished candles and burial niches surround the arch blocked by a fallen statue.'], 'blocked'),
  { ...room(['Santuário do altar', 'Altar sanctum'], ['Água parada cobre o piso circular. No centro, um altar de pedra se ergue entre duas portas ritualísticas.', 'Stagnant water covers the circular floor. A stone altar rises between two carved ritual doors.'], 'open', 'locked'), altar: true as const },
  room(['Salão dos afrescos celestes', 'Hall of celestial frescoes'], ['Pergaminhos de oração ladeiam a passagem estreita. Fumaça sagrada se mistura ao ar gelado.', 'Prayer scrolls line the narrow passage, where sacred smoke mixes with freezing air.'], 'harsh'),
  { ...room(['Santuário dos santos esquecidos', 'Shrine of forgotten saints'], ['Estátuas quebradas cercam um altar. Um cântico atravessa o arco livre. Pedras entulham a outra passagem.', 'Broken statues surround an altar. Chanting carries through the open arch. Stones choke the other passage.'], 'open', 'stuck'), altar: true as const },
  room(['Câmara das divindades', 'Chamber of strange deities'], ['O cheiro de óleos e ervas secas se mistura a um tilintar distante entre as estátuas. Um selo de cera cobre uma porta. O outro corredor está inundado.', 'Oil and dried herbs scent the air amid faint tinkling between the statues. Wax seals one door. The other corridor is flooded.'], 'open', 'stuck', 'harsh'),
  room(['Câmara batismal', 'Baptismal chamber'], ['Bacias de pedra guardam água gelada. Ao redor, há dois corredores abertos, uma porta com runas de aviso e uma passagem elevada.', 'Stone basins hold icy water. Two corridors, a warning-marked locked door, and an elevated passage branch off.'], 'open', 'open', 'locked', 'unstable'),
  room(['Santuário das runas luminosas', 'Sanctum of glowing runes'], ['As runas iluminam o santuário octogonal. Uma porta arrombada é a única saída.', 'Runes light the octagonal sanctum. A smashed sacred door is the only exit.'], 'open'),
]

export const templeOverview = (face: number) => overviews[face - 1]!
export const templeRoom = (face: number) => rooms[face - 1]!

// SM19 specifies a Red Dragon. Use Vagabond's hatchling tier for the common Icemark dragon.
export const templeDragon: EnemyGroup = { profile: 'dragon-hatchling', name: ['Dragão vermelho', 'Red Dragon'], count: 1 }
