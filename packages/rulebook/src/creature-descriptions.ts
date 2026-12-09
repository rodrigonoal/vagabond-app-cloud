import { beastDescriptions } from './creature-descriptions-beasts'
import { cryptidDescriptions } from './creature-descriptions-cryptids'
import { faeOuterDescriptions } from './creature-descriptions-fae-outer'
import { humanoidConstructDescriptions } from './creature-descriptions-humanoids-constructs'
import { primordialUndeadDescriptions } from './creature-descriptions-primordial-undead'

export type CreatureDescription = { pt: string; en: string; appearanceSource?: string }

export const creatureDescriptions: Partial<Record<string, CreatureDescription>> = {
  ...beastDescriptions,
  ...cryptidDescriptions,
  ...faeOuterDescriptions,
  ...humanoidConstructDescriptions,
  ...primordialUndeadDescriptions,
  achaierai: {
    pt: 'Parece uma ave enorme que corre sobre quatro pernas, com um bico curvo e garras fortes. Quando foge, deixa uma nuvem de fumaça negra no caminho.',
    en: 'This towering, birdlike creature runs on four legs and has a hooked beak and strong talons. When it flees, it leaves a cloud of black smoke in its wake.',
    appearanceSource: 'https://aonprd.com/MonsterDisplay.aspx?ItemName=Achaierai',
  },
  almiraj: {
    pt: 'À primeira vista, parece um coelho grande. Um único chifre cresce no meio da testa; ele se esquiva com agilidade e pode baixar a cabeça para atacar com o chifre.',
    en: 'At first glance it resembles a large rabbit. A single horn grows from its forehead; it dodges nimbly and can lower its head to strike with the horn.',
    appearanceSource: 'https://aonprd.com/MonsterDisplay.aspx?ItemName=Almiraj',
  },
  ankheg: {
    pt: 'É um inseto do tamanho de uma montaria, com seis patas, carapaça grossa e mandíbulas grandes. Escava túneis e pode atingir quem se aproxima com um jato de ácido.',
    en: 'A steed-sized insect with six legs, a thick shell, and oversized mandibles. It digs tunnels and can spray acid at anyone who comes near.',
    appearanceSource: 'https://aonprd.com/MonsterDisplay.aspx?ItemName=Ankheg',
  },
  froghemoth: {
    pt: 'Imagine um sapo enorme com quatro tentáculos no lugar das patas dianteiras. Na água, alcança presas com os tentáculos ou puxa uma delas para perto com a língua.',
    en: 'Picture a huge frog with four tentacles in place of its forelegs. In the water, it reaches for prey with its tentacles or pulls one close with its tongue.',
  },
  'ice-maw': {
    pt: 'Um dragão de mandíbulas fortes que mergulha para mudar de posição. Ao emergir, pode derrubar quem estiver próximo.',
    en: 'A wyrm with powerful jaws that dives out of sight and can knock down anyone nearby when it surfaces.',
  },
  'frost-rat': {
    pt: 'Um rato pequeno de dentes penetrantes. Sua mordida pode deixar a vítima enjoada.',
    en: 'A small rat with piercing teeth whose bite can leave its victim sick.',
  },
  'frost-rat-matron': {
    pt: 'Uma rata da geada maior que as demais. Sua mordida gelada penetra fundo e pode adoecer a vítima.',
    en: 'A larger frost rat whose freezing bite cuts deep and can sicken its victim.',
  },
  'bone-gnasher': {
    pt: 'Uma fera de porte médio que ataca com mordidas frenéticas, deixando feridas que podem continuar sangrando.',
    en: 'A midsized beast that bites in a frenzy, leaving wounds that can keep bleeding.',
  },
  'bone-gnasher-leader': {
    pt: 'O Rói-Ossos que lidera o grupo é mais resistente que os demais e luta com o mesmo tipo de mordida frenética.',
    en: 'The tougher leader of the bone gnashers fights with the same frenzied bite as the others.',
  },
  'frost-hound': {
    pt: 'Um cão que investe contra as pernas e pode deixar feridas sangrando com a mordida.',
    en: 'A hound that goes for the legs, opening wounds that can keep bleeding after a bite.',
  },
  'frost-hound-leader': {
    pt: 'O líder da matilha coordena o ataque: quando encontra uma abertura, outro cão próximo pode aproveitá-la para morder.',
    en: 'The pack leader coordinates attacks: when it finds an opening, a nearby hound can follow up with a bite.',
  },
  rimehorn: {
    pt: 'Uma fera grande de chifres. Se tem espaço para ganhar impulso, chega ao alvo com uma chifrada mais forte.',
    en: 'A large horned beast that builds momentum before goring its target, striking harder when it has room to charge.',
  },
  'ice-maw-ancient': {
    pt: 'Uma Fauce de Gelo antiga e robusta. Desaparece sob a superfície, reaparece com força para derrubar quem estiver ao redor e morde de perto.',
    en: 'An old, heavily protected ice maw. It vanishes below the surface, then erupts with enough force to topple those around it and bites at close range.',
  },
}
