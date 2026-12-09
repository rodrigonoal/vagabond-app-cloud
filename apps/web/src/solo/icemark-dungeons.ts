import type { Text } from './catalog'
import type { CheckRoll } from './checks'
import { cavernOverview, cavernRoom } from './icemark-caverns'
import { ruinOverview, ruinRoom } from './icemark-ruins'
import { palaceOverview, palaceRoom } from './icemark-palaces'
import { templeOverview, templeRoom } from './icemark-temples'
import { sewerOverview, sewerRoom } from './icemark-sewers'
import type { SewerKin } from './icemark-sewers'
import type { WarbandFamily } from './icemark-warband'
import { ordinaryDungeonType } from './icemark-world'
import type { DungeonDiscovery } from './icemark-world'
import type { WarbandDraw } from './icemark-warband'
import type { DungeonFamily } from './icemark-dungeon-contracts'

export type Passage = 'open' | 'stuck' | 'locked' | 'blocked' | 'unstable' | 'harsh'
type RoomDescription = { title: Text; description?: Text; passages: readonly Passage[]; altar?: true }
const room = (pt: string, en: string, ...passages: Passage[]): RoomDescription => ({ title: [pt, en], passages })

// Each line describes the new connections. The traversed link is kept separately.
const halls: Record<string, { source: string; rooms: readonly RoomDescription[] }> = {
  'hex-31-11': { source: 'T41 · pp. 494–496', rooms: [
    room('Arquivo de ossos', 'Bone archive', 'open'),
    room('Sala das correntes', 'Hall of chains', 'stuck'),
    room('Salão dos prisioneiros', 'Prisoners’ hall', 'open', 'locked'),
    room('Cela alagada', 'Flooded cell', 'open', 'blocked'),
    room('Câmara dos ganchos', 'Chamber of hooks', 'open', 'open'),
    room('Bloco de celas em ruínas', 'Ruined cell block', 'unstable'),
    room('Sala das contagens', 'Tally room', 'open', 'stuck', 'harsh'),
    room('Arena de ossos', 'Bone arena', 'open', 'open', 'locked', 'blocked'),
    room('Alojamento queimado', 'Burnt barracks', 'open'),
    room('Salão das jaulas', 'Hall of cages', 'open', 'open'),
  ] },
  'hex-11-22': { source: 'T42 · pp. 496–498', rooms: [
    room('Colunas rúnicas', 'Runic columns', 'open'),
    room('Posto de vigia dos gigantes', 'Giants’ watch post', 'stuck'),
    room('Alojamento dos gigantes', 'Giants’ quarters', 'open', 'locked'),
    room('Arsenal dos gigantes', 'Giants’ armoury', 'open', 'blocked'),
    room('Santuário ancestral', 'Ancestral shrine', 'open', 'open'),
    room('Galeria do poço', 'Chamber by the shaft', 'unstable'),
    room('Altar do culto', 'Cult altar', 'open', 'stuck', 'harsh'),
    room('Depósito dos gigantes', 'Giants’ storehouse', 'open', 'open', 'locked', 'blocked'),
    room('Recinto proibido', 'Forbidden chamber', 'open'),
    room('Corredor dos gigantes', 'Giants’ corridor', 'open', 'locked'),
  ] },
  'hex-36-30': { source: 'T43 · pp. 499–500', rooms: [
    room('Galeria de mineração', 'Mining gallery', 'open'),
    room('Depósito de ferramentas', 'Tool store', 'stuck'),
    room('Fundição abandonada', 'Abandoned smelter', 'open', 'blocked'),
    room('Barricada Ulrok', 'Ulrok barricade', 'open', 'locked'),
    room('Santuário da forja', 'Forge shrine', 'open', 'open'),
    room('Junção das galerias', 'Mine junction', 'open', 'stuck', 'harsh'),
    room('Alojamento Ulrok', 'Ulrok quarters', 'open', 'open', 'locked', 'blocked'),
    room('Depósito sobre o poço', 'Ore store by the shaft', 'unstable'),
    room('Salão de guerra Ulrok', 'Ulrok war hall', 'open', 'locked'),
    room('Veio esgotado', 'Exhausted vein', 'open'),
  ] },
  'hex-59-58': { source: 'T44 · pp. 501–503', rooms: [
    room('Avenida dos arcos', 'Avenue of arches', 'open'),
    room('Salão dos murais', 'Mural hall', 'stuck'),
    room('Moradia soterrada', 'Collapsed dwelling', 'open', 'locked'),
    room('Salão dos sigilos', 'Hall of sigils', 'open', 'locked'),
    room('Santuário lunar', 'Moon shrine', 'open', 'open'),
    room('Galeria sinuosa', 'Winding gallery', 'open', 'stuck', 'harsh'),
    room('Sala das lanternas', 'Lantern chamber', 'open', 'open', 'locked', 'blocked'),
    room('Praça de cristal', 'Crystal plaza', 'unstable'),
    room('Santuário abobadado', 'Domed sanctuary', 'open', 'locked'),
    room('Recinto das oferendas', 'Offering chamber', 'open'),
  ] },
  'hex-01-63': { source: 'T45 · pp. 503–505', rooms: [
    room('Avenida funerária', 'Funerary avenue', 'open'),
    room('Salão dos estandartes', 'Banner hall', 'stuck'),
    room('Cripta desabada', 'Collapsed crypt', 'open', 'blocked'),
    room('Pátio ritual', 'Ritual court', 'open', 'harsh'),
    room('Câmara dos heróis', 'Heroes’ chamber', 'open', 'open', 'blocked'),
    room('Galeria sepulcral', 'Burial gallery', 'unstable'),
    room('Salão dos pedestais', 'Hall of plinths', 'open', 'stuck', 'harsh'),
    room('Campo funerário', 'Burial ground', 'open', 'open', 'locked', 'blocked'),
    room('Túmulo do chefe', 'Warlord’s tomb', 'open'),
    room('Corredor dos crânios', 'Skull corridor', 'open', 'blocked'),
  ] },
}

export const secretPassage = 4
const secretRoom = room('Sala secreta', 'Secret room')
const ordinaryTables = {
  cavern: { overview: cavernOverview, room: cavernRoom, source: 'T31 · pp. 478–479 / T36 · pp. 483–485' },
  palace: { overview: palaceOverview, room: palaceRoom, source: 'T32 · pp. 479–480 / T37 · pp. 485–486' },
  ruin: { overview: ruinOverview, room: ruinRoom, source: 'T33 · pp. 480–481 / T38 · pp. 487–488' },
  temple: { overview: templeOverview, room: templeRoom, source: 'T34 · pp. 481–482 / T40 · pp. 491–494' },
  sewer: { overview: sewerOverview, room: sewerRoom, source: 'T35 · pp. 482–483 / T39 · pp. 489–491' },
}
const tablesFor = (site: string, discovery?: DungeonDiscovery) => ordinaryTables[ordinaryDungeonType(site, discovery) ?? 'cavern']
export const specialRoom = (site: string, face: number, entryPassage?: number, discovery?: DungeonDiscovery): RoomDescription =>
  entryPassage === secretPassage ? secretRoom : halls[site]?.rooms[face - 1] ?? tablesFor(site, discovery).room(face)
export const specialRoomSource = (site: string, discovery?: DungeonDiscovery) => halls[site]?.source ?? tablesFor(site, discovery).source
export const ordinaryOverviewFor = (site: string, face: number, discovery?: DungeonDiscovery) => {
  const overview = tablesFor(site, discovery).overview(face)
  if (discovery !== true) return overview
  // Event #41 fixes the approach and inhabitants; the T33 roll still supplies size and danger.
  return { ...overview, title: ['Ruínas abandonadas', 'Abandoned ruins'] as Text,
    entrance: ['Um arco coberto de teias desce sob as estátuas.', 'A web-covered arch leads down beneath the statues.'] as Text,
    inhabitants: ruinOverview(4).inhabitants }
}

export const passageNames: Record<Passage, Text> = {
  open: ['Passagem livre', 'Open passage'], stuck: ['Porta emperrada', 'Stuck door'],
  locked: ['Porta trancada', 'Locked door'], blocked: ['Passagem bloqueada', 'Blocked passage'],
  unstable: ['Passagem instável', 'Unstable passage'], harsh: ['Passagem hostil', 'Harsh passage'],
}

export const obstacleHints: Partial<Record<Passage, Text>> = {
  stuck: ['Um integrante tenta forçar a porta. Identifique quem fará o teste e registre o resultado.',
    'One company member attempts to force the door. Identify who makes the check and record the result.'],
  blocked: ['Um integrante tenta desobstruir a passagem. Identifique quem fará o teste e registre o resultado.',
    'One company member attempts to clear the passage. Identify who makes the check and record the result.'],
  locked: ['Descreva como a companhia abriu a fechadura com outra ferramenta ou efeito disponível.',
    'Describe how the company opened the lock with another available tool or effect.'],
  unstable: ['Cada integrante testa Reflexos. Quem falhar sofre 1d3 de dano antes de atravessar.',
    'Every member makes a Reflex Save. On a failure, take 1d3 damage before crossing.'],
  harsh: ['Cada integrante testa Fortitude. Quem falhar sofre 1d3 de dano antes de atravessar.',
    'Every member makes an Endure Save. On a failure, take 1d3 damage before crossing.'],
}

export type SpecialRoomPath = { parent?: number; passage: number; opened?: number[] }
export type DoorAttempt = { roll: CheckRoll; failures: number }
type OrdinaryDungeon = { overview: number; inhabitants?: number }
export type SpecialDungeon = { entrance: number; entranceOpened?: number[]; dice: number; final?: number; attempts?: Record<string, DoorAttempt>; cavern?: OrdinaryDungeon; palace?: OrdinaryDungeon; ruin?: OrdinaryDungeon; temple?: OrdinaryDungeon; sewer?: OrdinaryDungeon; tension?: { danger: 1 | 2 | 3; filled: number; doubleNext?: true } }
export const doorId = (room: number | undefined, passage: number) => (room ?? 'entrance') + '-' + passage
export type SpecialSurvey = { plague?: string; cleanup?: string; tension?: true; entrance?: true; known?: number; members?: number; overview?: number; overviewTable?: 'T32' | 'T33' | 'T34' | 'T35'; inhabitants?: number; repopulate?: true; face?: number; size?: number[];
  danger?: number[]; count?: number; defenders?: number[]; warband?: WarbandDraw & { family: DungeonFamily | WarbandFamily | 'brigand' }; sewerEncounter?: number; sewerKin?: SewerKin; sewerChoice?: 'fight' | 'paid' | 'withdraw'; eventCheck?: number; event?: number[]; secretRoom?: true; secretEvent?: number[]; alarm?: true; trap?: number; sleeper?: { key: string; face?: number } }

export const tensionSegments = (danger: 1 | 2 | 3) => 10 - 2 * danger

export const sizeDiceLeft = (faces: readonly number[]) => faces.filter(face => face > 2).length
export const passageIndex = (id?: string) => id !== undefined && /^passage-[0-4]$/.test(id) ? Number(id.at(-1)) : undefined
