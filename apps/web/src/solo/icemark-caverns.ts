import type { Text } from './catalog'
import type { Passage } from './icemark-dungeons'
import type { EnemyGroup } from './icemark-missions'

type CavernOverview = {
  title: Text
  entrance: Text
  size: 4 | 5 | 6
  danger: 1 | 2 | 3
  inhabitants: Omit<EnemyGroup, 'count'>
}

// Icemark T31, pp. 478–479. The environment and inhabitant identity are
// retained. Each group uses a Vagabond profile for combat.
const overviews: CavernOverview[] = [
  { title: ['Gruta subterrânea', 'Underground cave'], entrance: ['A entrada fica atrás de uma cascata gelada.', 'The entrance lies behind an icy waterfall.'],
    size: 4, danger: 1, inhabitants: { name: ["Skraeth’khar", "Skraeth’khar"], profile: 'brigand' } },
  { title: ['Caverna na encosta', 'Mountainside cave'], entrance: ['Uma abertura pequena se esconde entre pedras caídas e gelo.', 'A small opening hides among fallen rocks and ice.'],
    size: 4, danger: 1, inhabitants: { name: ['Bandido', 'Bandit'], profile: 'bandit' } },
  { title: ['Gruta escavada', 'Carved cave'], entrance: ['Degraus grosseiros descem a um túnel de pedra.', 'Rough steps descend into a stone tunnel.'],
    size: 4, danger: 1, inhabitants: { name: ['Sanguessuga noturna', 'Nightleech'], profile: 'leech-giant' } },
  { title: ['Mina abandonada', 'Abandoned mine'], entrance: ['Um rio congelado sai da escuridão junto à entrada.', 'A frozen river emerges from the darkness beside the entrance.'],
    size: 4, danger: 1, inhabitants: { name: ['Aranha de Icemark', 'Icemark spider'], profile: 'spider-giant' } },
  { title: ['Gruta natural congelada', 'Frozen natural cave'], entrance: ['Uma abertura estreita corta o fundo de uma grande cavidade de gelo.', 'A narrow opening pierces the back of a large hollow in the ice.'],
    size: 5, danger: 1, inhabitants: { name: ['Lobo de Icemark', 'Icemark wolf'], profile: 'wolf' } },
  { title: ['Caverna de cristal', 'Crystal cavern'], entrance: ['Os sons percorrem o túnel estreito por uma distância incomum.', 'Sounds carry unusually far through the narrow tunnel.'],
    size: 5, danger: 1, inhabitants: { name: ['Skulkrin', 'Skulkrin'], profile: 'goblin' } },
  { title: ['Túnel soterrado', 'Buried tunnel'], entrance: ['Uma fenda larga com bordas cobertas de geada desce para a escuridão.', 'A wide fissure rimed with frost drops into darkness.'],
    size: 5, danger: 1, inhabitants: { name: ['Sanguessuga noturna', 'Nightleech'], profile: 'leech-giant' } },
  { title: ['Abismo congelado', 'Frozen abyss'], entrance: ['Cristais de gelo denunciam a entrada sob um monte de neve.', 'Ice crystals mark the entrance beneath a drift.'],
    size: 5, danger: 2, inhabitants: { name: ['Rato da geada', 'Frost rat'], profile: 'rat-giant' } },
  { title: ['Túmulo antigo', 'Ancient burial mound'], entrance: ['Neve e pedra escondem parte de uma entrada desabada.', 'Snow and stone partly conceal a collapsed entrance.'],
    size: 6, danger: 2, inhabitants: { name: ['Skulkrin', 'Skulkrin'], profile: 'goblin' } },
  { title: ['Caverna de lava congelada', 'Magma-frozen cavern'], entrance: ['Uma passagem baixa desce sob uma colina nevada.', 'A low passage descends beneath a snow-covered hill.'],
    size: 6, danger: 3, inhabitants: { name: ['Troll do gelo', 'Ice troll'], profile: 'troll' } },
]

type CavernRoom = { title: Text; description: Text; passages: readonly Passage[] }
const room = (title: Text, description: Text, ...passages: Passage[]): CavernRoom => ({ title, description, passages })

// Icemark T36, pp. 483–485, with a single roll for the entire row.
const rooms = [
  room(['Câmara estreita', 'Narrow chamber'], ['A rocha úmida é recortada pela água. As estalactites gotejam sobre um beco sem saída.', 'Water has cut through the damp rock. Stalactites drip into a dead end.']),
  room(['Câmara de estalactites', 'Stalactite chamber'], ['Pingentes minerais cercam a câmara circular. Algo farfalha na escuridão.', 'Mineral formations surround the circular chamber. Something scuttles in the dark.'], 'open'),
  room(['Salão de pedras soltas', 'Loose-stone hall'], ['Fungos crescem ao redor do piso irregular. Escombros vedam a saída.', 'Fungi surround the uneven floor. Debris blocks the exit.'], 'blocked'),
  room(['Câmara dos ecos', 'Echo chamber'], ['Um rumor distante atravessa esta câmara comprida. A água tem cheiro metálico.', 'A distant rumble reaches this long chamber. The water smells of metal.'], 'open', 'open'),
  room(['Gruta de cristais', 'Crystal grotto'], ['Cristais refletem uma luz fraca. Ouve-se água além da passagem obstruída.', 'Crystals reflect faint light. Water splashes beyond the obstructed passage.'], 'stuck'),
  room(['Salão do abismo', 'Sinkhole chamber'], ['Uma ponte de corda parcialmente caída cruza a fenda. Pedrinhas cedem sob os pés.', 'A partly collapsed rope bridge spans the chasm. Loose stones shift underfoot.'], 'unstable'),
  room(['Cavidade de escombros', 'Rubble cavern'], ['O vento percorre fendas no entulho. Marcas de ferramentas cercam as duas saídas.', 'Wind threads through the rubble. Tool marks surround both exits.'], 'open', 'locked'),
  room(['Lago subterrâneo', 'Underground lake'], ['O lago escuro não se move. Três túneis são largos e uma fenda exige passar de lado.', 'The black lake lies still. Three tunnels are open and a fourth is narrow enough to cross sideways.'], 'open', 'open', 'open', 'harsh'),
  room(['Cúpula congelada', 'Frozen dome'], ['Geada cobre a cúpula circular. Um cheiro forte de guano vem das sombras.', 'Frost coats the round dome. A strong scent of guano rises from the shadows.'], 'open', 'open', 'locked'),
  room(['Câmara de cristal raro', 'Rare crystal chamber'], ['A câmara hexagonal tem um brilho incomum. Rochas caem ocasionalmente do teto.', 'The hexagonal chamber has an unusual glow. Stones occasionally fall from the ceiling.'], 'blocked'),
] as const

export const cavernOverview = (face: number) => overviews[face - 1]!
export const cavernRoom = (face: number) => rooms[face - 1]!

export const dungeonDangerNames: Record<1 | 2 | 3, Text> = {
  1: ['Perigo baixo', 'Low danger'],
  2: ['Perigo médio', 'Medium danger'],
  3: ['Perigo alto', 'High danger'],
}
