import type { CharacterGender } from './character-rules'
import { characterName } from './character-names'
import type { Ancestry, HeroClass } from './people'

type Description = { pt: string; en: string; page: number }
type ClassHelp = Description & { complexity: 1 | 2 | 3 | 4 | 5 }

export const classHelp: Record<string, ClassHelp> = {
  alchemist: { page: 29, complexity: 4, pt: 'O alquimista atua à distância, fabricando e usando preparados para causar dano ou resolver problemas.', en: 'The alchemist works from range, crafting and using mixtures to deal damage and solve problems.' },
  barbarian: { page: 31, complexity: 2, pt: 'O bárbaro luta na linha de frente e entra em Fúria para bater mais forte e resistir melhor com pouca ou nenhuma armadura.', en: 'The barbarian fights on the front line, raging to hit harder and take less damage in light armor or no armor.' },
  bard: { page: 33, complexity: 2, pt: 'O bardo apoia o grupo com sua atuação, melhorando a cura ou dando Vantagem em ataques, Conjurações e Testes de Resistência.', en: 'The bard supports the group through performance, improving healing or granting Favor on attacks, Casts, and Saves.' },
  jester: { page: 0, complexity: 3, pt: 'O arlequim usa a zombaria e a trapaça para provocar inimigos e apoiar o grupo com lâmina, música e astúcia.', en: 'The jester uses mockery and deceit to taunt enemies and support the group from the midline with blade, song, and wit.' },
  dancer: { page: 35, complexity: 2, pt: 'O dançarino apoia o grupo em movimento, abrindo espaço para Ações extras e se destacando nos Testes de Resistência de Reflexo.', en: 'The dancer supports the group on the move, granting extra Actions and excelling at Reflex Saves.' },
  druid: { page: 37, complexity: 3, pt: 'O druida combina feitiços de apoio e controle com a capacidade de assumir formas de feras.', en: 'The druid Casts for support and control and can take on powerful beast forms.' },
  fighter: { page: 39, complexity: 1, pt: 'O guerreiro se especializa em um estilo de combate e usa sua defesa para preparar ataques mais precisos.', en: 'The fighter specializes in a fighting style and uses a strong defense to set up more accurate attacks.' },
  gunslinger: { page: 41, complexity: 3, pt: 'O pistoleiro mantém distância e aumenta a chance de crítico pressionando o inimigo com ataques à distância consecutivos.', en: 'The gunslinger keeps their distance and builds their critical chance through successive ranged attacks.' },
  hunter: { page: 43, complexity: 2, pt: 'O caçador marca sua presa para rastreá-la melhor e aumentar a chance de acertos críticos de perto ou de longe.', en: 'The hunter marks prey to track it more reliably and improve the chance of a critical hit from melee or range.' },
  luminary: { page: 45, complexity: 3, pt: 'O clérigo apoia o grupo longe da linha de frente com feitiços de cura cujos dados podem explodir.', en: 'The luminary supports the group away from the front line with healing spells whose dice can explode.' },
  magus: { page: 47, complexity: 4, pt: 'O cavaleiro arcano combina feitiços com ataques de arma e pode adaptar sua posição no combate à própria especialidade.', en: 'The magus combines weapon attacks with spells and can specialize in different combat positions.' },
  merchant: { page: 49, complexity: 3, pt: 'O mercador apoia o grupo com um inventário maior e transforma itens para obter o que a situação pede.', en: 'The merchant supports the group with a larger inventory and transforms items to fit the situation.' },
  pugilist: { page: 51, complexity: 2, pt: 'O pugilista briga na linha de frente para aumentar o dano dos golpes, agarrar ou empurrar inimigos.', en: 'The pugilist brawls on the front line to build damage, grapple, or shove foes.' },
  revelator: { page: 53, complexity: 3, pt: 'O paladino resiste na linha de frente e combina ataques corpo a corpo com magia na arma e Conjurações em Aura.', en: 'The revelator holds the front line, combining melee attacks with an imbued weapon and Aura Casting.' },
  rogue: { page: 55, complexity: 2, pt: 'O ladino se infiltra, prepara emboscadas e busca Vantagem para desferir ataques furtivos.', en: 'The rogue infiltrates, sets ambushes, and seeks Favor to land sneak attacks.' },
  sorcerer: { page: 57, complexity: 3, pt: 'O feiticeiro lança feitiços de alto dano de uma posição segura e pode gastar seus próprios PV como Mana.', en: 'The sorcerer unleashes bursts of spell damage from safety and can spend their own HP as Mana.' },
  vanguard: { page: 59, complexity: 3, pt: 'A vanguarda segura a linha de frente, protegendo o grupo e controlando o espaço ao empurrar adversários.', en: 'The vanguard holds the front line, protecting the group and controlling space by shoving foes.' },
  witch: { page: 61, complexity: 3, pt: 'A bruxa Conjura de longe e usa maldições para manter efeitos prejudiciais nos inimigos.', en: 'The witch Casts from the back line and uses a hex to keep harmful effects on enemies.' },
  wizard: { page: 63, complexity: 3, pt: 'O mago Conjura de uma posição segura, explora fraquezas inimigas e pode aprender um feitiço temporário ao estudar.', en: 'The wizard Casts from safety, exploits enemy weaknesses, and can study to learn a temporary spell.' },
}

export function describeAncestry(entry: Ancestry, english: boolean) {
  return entry.description[english ? 'en' : 'pt']
}

export function describeClass(entry: HeroClass, gender: CharacterGender | undefined, english: boolean) {
  const help = classHelp[entry.id]
  if (english) return help.en
  const article = gender === 'feminine' || entry.id === 'vanguard' ? 'A' : 'O'
  const title = characterName(entry, gender).toLocaleLowerCase('pt-BR')
  // The catalog descriptions open with the article and the canonical class name.
  return `${article} ${title}${help.pt.slice(entry.name.length + 2)}`
}
