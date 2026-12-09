import type { CharacterGender } from './character-rules'
import { characterName } from './character-names'
import type { Ancestry, HeroClass } from './people'

type Description = { pt: string; en: string; page: number }
type ClassHelp = Description & { complexity: 1 | 2 | 3 | 4 | 5 }

// Short descriptions for character creation. Full ancestry descriptions are kept in the catalog.
export const ancestryHelp: Record<string, Description> = {
  human: { page: 23, pt: 'O humano é versátil e pode escolher um talento, um treinamento e um atributo para aumentar.', en: 'An adaptable human can choose a perk, a skill training, and a stat to increase.' },
  dwarf: { page: 24, pt: 'O anão é robusto, enxerga no escuro e lida melhor com medo, enjoo e empurrões.', en: 'The sturdy dwarf sees in darkness and is better at resisting fear, sickness, and shoves.' },
  elf: { page: 24, pt: 'O elfo é um feérico observador com visão aguçada e afinidade natural com a magia.', en: 'The observant elf is a fae with keen eyesight and a natural affinity for magic.' },
  halfling: { page: 25, pt: 'Originário das colinas, o hobbit é destemido, reage com agilidade e recupera um ponto extra de Sorte ao descansar.', en: 'A fearless folk of the hills, halflings react nimbly and regain an extra point of Luck when they rest.' },
  draken: { page: 25, pt: 'Parente dos dragões, o draconato tem escamas protetoras e resiste ao mesmo elemento que exala com o Sopro.', en: 'Kin to dragons, the draken has protective scales and resists the same element as its breath attack.' },
  goblin: { page: 26, pt: 'Engenhoso e afeito ao caos, o goblin enxerga no escuro, esquiva-se com agilidade e resiste melhor ao enjoo.', en: 'Inventive and fond of chaos, the goblin sees in darkness, dodges nimbly, and better resists sickness.' },
  orc: { page: 26, pt: 'Criptídeo noturno de aparência variada, o orc enxerga no escuro e conta como maior ao agarrar ou empurrar.', en: 'A night-dwelling cryptid of varied appearance, the orc sees in darkness and counts as larger when grappling or shoving.' },
  'water-kindled': { page: 0, pt: 'O primordial da água nada, respira tanto no ar como na água e gasta menos Mana para conjurar Hidrocinese.', en: 'Water Kindled swim, breathe in air and underwater, and use less Mana to cast Aqua.' },
  'flame-kindled': { page: 0, pt: 'O primordial do fogo resiste cada vez melhor às chamas e gasta menos Mana para conjurar Combustão.', en: 'Flame Kindled grow more resistant to fire as they level up and use less Mana to cast Burn.' },
  'frost-kindled': { page: 0, pt: 'O primordial do gelo resiste melhor ao frio a cada avanço de nível e gasta menos Mana para conjurar Congelar.', en: 'Frost Kindled grow more resistant to cold as they level up and use less Mana to cast Freeze.' },
  'spark-kindled': { page: 0, pt: 'O primordial do relâmpago resiste a choques cada vez mais intensos e gasta menos Mana para conjurar Relâmpago.', en: 'Spark Kindled withstand stronger shocks as they gain levels and use less Mana to cast Zap.' },
  'acid-kindled': { page: 0, pt: 'O primordial do ácido passa por espaços apertados ou ocupados por outros seres e reduz o dano de ácido que sofre.', en: 'Acid Kindled slip through tight or occupied spaces and take less damage from acid.' },
  'air-kindled': { page: 0, pt: 'O primordial do ar levita enquanto não estiver Incapacitado e conjura Brisa com desconto no custo de Mana.', en: 'Air Kindled remain under Levitate unless Incapacitated and use less Mana to cast Gust.' },
  lepus: { page: 0, pt: 'Povo-coelho de saltos longos e movimentos rápidos, o lepus corre ainda mais depressa no começo do combate.', en: 'Swift rabbitfolk with long leaps, Lepus move even faster in the opening round of combat.' },
  kobold: { page: 0, pt: 'O kobold enxerga no escuro, fabrica armadilhas com poucos materiais e se vale dos aliados próximos aos alvos.', en: 'Kobolds see in the dark, make traps from little material, and strike at enemies near their allies.' },
  harpy: { page: 0, pt: 'A harpia pode alçar voo com os braços livres e pouca carga, e usa a própria voz como foco para conjurar.', en: 'Harpies can take flight with free arms and a light load, and use their voice as a casting Trinket.' },
  grimalkin: { page: 0, pt: 'De traços felinos e ligações com o povo feérico, o grimalkin escala com as garras e enxerga no escuro.', en: 'Catlike folk with ties to the fae, Grimalkin climb with their claws and see in the dark.' },
  golem: { page: 0, pt: 'Feito de madeira, metal ou pedra, o golem tem um corpo resistente que dispensa ar e é imune a veneno.', en: 'Made of wood, metal, or stone, golems have sturdy bodies that need no air and are immune to poison.' },
  fiend: { page: 0, pt: 'O descendente infernal enxerga no escuro, escolhe um feitiço de sua linhagem e resiste ao dano que ele causa.', en: 'Fiends see in the dark, choose a spell from their infernal lineage, and resist the damage it deals.' },
  changeling: { page: 0, pt: 'O dúplice é um feérico versado em Influência que assume a aparência de outro humanoide enquanto se concentra.', en: 'Changelings are fae trained in Influence and can take on a humanlike appearance while Focusing.' },
  centaur: { page: 0, pt: 'O centauro é veloz, leva mais equipamento e pode carregar no dorso seres do seu tamanho ou menores.', en: 'Swift centaurs carry extra gear and can serve as mounts for beings their size or smaller.' },
}

export const classHelp: Record<string, ClassHelp> = {
  alchemist: { page: 29, complexity: 4, pt: 'O alquimista atua à distância, fabricando e usando preparados para causar dano ou resolver problemas.', en: 'The alchemist works from range, crafting and using mixtures to deal damage and solve problems.' },
  barbarian: { page: 31, complexity: 2, pt: 'O bárbaro luta na linha de frente e entra em Fúria para bater mais forte e resistir melhor com pouca ou nenhuma armadura.', en: 'The barbarian fights on the front line, raging to hit harder and take less damage in light armor or no armor.' },
  bard: { page: 33, complexity: 2, pt: 'O bardo apoia o grupo com sua atuação, melhorando a cura ou dando Vantagem em ataques, conjurações e testes de resistência.', en: 'The bard supports the group through performance, improving healing or granting Favor on attacks, casts, and saves.' },
  jester: { page: 0, complexity: 3, pt: 'O arlequim usa a zombaria e a trapaça para provocar inimigos e apoiar o grupo com lâmina, música e astúcia.', en: 'The jester uses mockery and deceit to taunt enemies and support the group from the midline with blade, song, and wit.' },
  dancer: { page: 35, complexity: 2, pt: 'O dançarino apoia o grupo em movimento, abrindo espaço para ações extras e se destacando nos testes de resistência de Reflexos.', en: 'The dancer supports the group on the move, granting extra actions and excelling at Reflex saves.' },
  druid: { page: 37, complexity: 3, pt: 'O druida combina feitiços de apoio e controle com a capacidade de assumir formas de feras.', en: 'The druid casts for support and control and can take on powerful beast forms.' },
  fighter: { page: 39, complexity: 1, pt: 'O guerreiro se especializa em um estilo de combate e usa sua defesa para preparar ataques mais precisos.', en: 'The fighter specializes in a fighting style and uses a strong defense to set up more accurate attacks.' },
  gunslinger: { page: 41, complexity: 3, pt: 'O pistoleiro mantém distância e aumenta a chance de crítico pressionando o inimigo com ataques à distância consecutivos.', en: 'The gunslinger keeps their distance and builds their critical chance through successive ranged attacks.' },
  hunter: { page: 43, complexity: 2, pt: 'O caçador marca sua presa para rastreá-la melhor e aumentar a chance de acertos críticos de perto ou de longe.', en: 'The hunter marks prey to track it more reliably and improve the chance of a critical hit from melee or range.' },
  luminary: { page: 45, complexity: 3, pt: 'O clérigo apoia o grupo longe da linha de frente com feitiços de cura cujos dados podem explodir.', en: 'The luminary supports the group away from the front line with healing spells whose dice can explode.' },
  magus: { page: 47, complexity: 4, pt: 'O cavaleiro arcano combina feitiços com ataques de arma e pode adaptar sua posição no combate à própria especialidade.', en: 'The magus combines weapon attacks with spells and can specialize in different combat positions.' },
  merchant: { page: 49, complexity: 3, pt: 'O mercador apoia o grupo com um inventário maior e transforma itens para obter o que a situação pede.', en: 'The merchant supports the group with a larger inventory and transforms items to fit the situation.' },
  pugilist: { page: 51, complexity: 2, pt: 'O pugilista briga na linha de frente para aumentar o dano dos golpes, agarrar ou empurrar inimigos.', en: 'The pugilist brawls on the front line to build damage, grapple, or shove foes.' },
  revelator: { page: 53, complexity: 3, pt: 'O paladino resiste na linha de frente e combina ataques corpo a corpo com magia na arma e conjurações em Aura.', en: 'The revelator holds the front line, combining melee attacks with an imbued weapon and Aura casting.' },
  rogue: { page: 55, complexity: 2, pt: 'O ladino se infiltra, prepara emboscadas e busca Vantagem para desferir ataques furtivos.', en: 'The rogue infiltrates, sets ambushes, and seeks Favor to land sneak attacks.' },
  sorcerer: { page: 57, complexity: 3, pt: 'O feiticeiro lança feitiços de alto dano de uma posição segura e pode gastar seus próprios PV como Mana.', en: 'The sorcerer unleashes bursts of spell damage from safety and can spend their own HP as Mana.' },
  vanguard: { page: 59, complexity: 3, pt: 'A vanguarda segura a linha de frente, protegendo o grupo e controlando o espaço ao empurrar adversários.', en: 'The vanguard holds the front line, protecting the group and controlling space by shoving foes.' },
  witch: { page: 61, complexity: 3, pt: 'A bruxa conjura de longe e usa maldições para manter efeitos prejudiciais nos inimigos.', en: 'The witch casts from the back line and uses a hex to keep harmful effects on enemies.' },
  wizard: { page: 63, complexity: 3, pt: 'O mago conjura de uma posição segura, explora fraquezas inimigas e pode aprender um feitiço temporário ao estudar.', en: 'The wizard casts from safety, exploits enemy weaknesses, and can study to learn a temporary spell.' },
}

const feminineAncestryHelp: Record<string, string> = {
  human: 'A humana é versátil e pode escolher um talento, um treinamento e um atributo para aumentar.',
  dwarf: 'A anã é robusta, enxerga no escuro e lida melhor com medo, enjoo e empurrões.',
  elf: 'A elfa é uma feérica observadora com visão aguçada e afinidade natural para a magia.',
  halfling: 'Originária das colinas, a hobbit é destemida, reage com agilidade e recupera um ponto extra de Sorte ao descansar.',
  draken: 'Parente dos dragões, a draconata tem escamas protetoras e resiste ao mesmo elemento que exala com o Sopro.',
  goblin: 'Engenhosa e afeita ao caos, a goblin enxerga no escuro, esquiva-se com agilidade e resiste melhor ao enjoo.',
  orc: 'Criptídea noturna de aparência variada, a orc enxerga no escuro e conta como maior ao agarrar ou empurrar.',
}

export function summarizeAncestry(id: string, gender: CharacterGender | undefined, english: boolean) {
  const help = ancestryHelp[id]
  if (!help) return ''
  return english ? help.en : gender === 'feminine' ? feminineAncestryHelp[id] ?? help.pt : help.pt
}

export function describeAncestry(entry: Ancestry, english: boolean) {
  return entry.description?.[english ? 'en' : 'pt'] ?? summarizeAncestry(entry.id, undefined, english)
}

export function describeClass(entry: HeroClass, gender: CharacterGender | undefined, english: boolean) {
  const help = classHelp[entry.id]
  if (english) return help.en
  const article = gender === 'feminine' || entry.id === 'vanguard' ? 'A' : 'O'
  const title = characterName(entry, gender).toLocaleLowerCase('pt-BR')
  // The catalog descriptions open with the article and the canonical class name.
  return `${article} ${title}${help.pt.slice(entry.name.length + 2)}`
}
