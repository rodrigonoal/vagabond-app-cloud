import { glossary } from './glossary'

export type CharacterGender = 'masculine' | 'feminine'

export const stats = glossary.stats

export type Stat = keyof typeof stats
export const statIds = Object.keys(stats) as Stat[]

export const skills = {
  melee: { name: glossary.skills.melee, stat: 'might', text: 'Atacar com armas brancas.' },
  brawl: { name: 'Briga', stat: 'might', text: 'Atacar com armas de briga, agarrar ou empurrar. Você pode tentar empurrar um alvo até uma categoria de tamanho maior que você. Se passar, empurre-o 5 pés ou derrube-o.' },
  finesse: { name: glossary.skills.finesse, stat: 'dexterity', text: 'Atacar com armas de Acuidade, furtar itens de até 1 espaço e abrir fechaduras.' },
  sneak: { name: 'Furtividade', stat: 'dexterity', text: 'Aproxime-se sem ser percebido por um ser que você detectou. Estar iluminado impõe Desvantagem contra inimigos que enxergam.' },
  detect: { name: 'Detecção', stat: 'awareness', text: 'Perceber perigos e evitar ser surpreendido.' },
  mysticism: { name: 'Misticismo', stat: 'awareness', text: `Compreender o sobrenatural. Perícia de conjuração do ${glossary.people.luminary} e da Bruxa.` },
  survival: { name: 'Sobrevivência', stat: 'awareness', text: 'Rastrear e reconhecer animais, plantas e outros aspectos da natureza. Perícia de conjuração do Druida.' },
  ranged: { name: glossary.skills.ranged, stat: 'awareness', text: 'Atacar com armas à distância. Testes de Pontaria contra alvos em alcance Imediato sofrem Desvantagem.' },
  arcana: { name: 'Arcanismo', stat: 'reason', text: `Conhecer e aplicar magia. Perícia de conjuração do ${glossary.people.magus} e do Mago.` },
  craft: { name: 'Ofício', stat: 'reason', text: 'Avaliar e fabricar itens, e atacar com itens que não são armas convencionais. Sua dificuldade determina o valor que pode fabricar por Jornada.' },
  medicine: { name: 'Medicina', stat: 'reason', text: 'Conhecer e aplicar métodos de cura sem magia.' },
  influence: { name: 'Influência', stat: 'presence', text: 'Coagir, enganar, negociar ou convencer um inimigo a encerrar hostilidades. Perícia de conjuração do Feiticeiro.' },
  leadership: { name: 'Liderança', stat: 'presence', text: `Motivar, exercer diplomacia e comandar quem o segue voluntariamente. Perícia de conjuração do ${glossary.people.revelator}.` },
  performance: { name: 'Atuação', stat: 'presence', text: 'Demonstrar talento artístico e inspirar admiração.' },
} satisfies Record<string, { name: string; stat: Stat; text: string }>

export type Skill = keyof typeof skills
export const skillIds = Object.keys(skills) as Skill[]
export const arrays = [
  [5, 5, 5, 5, 3, 3], [6, 5, 5, 4, 3, 3], [6, 6, 4, 4, 3, 3], [6, 6, 5, 3, 3, 2],
  [7, 5, 4, 4, 3, 3], [7, 5, 5, 3, 3, 2], [7, 6, 4, 3, 3, 2], [7, 7, 3, 3, 2, 2],
] as const

export const elements = { acid: 'Ácido', cold: 'Frio', fire: 'Fogo', shock: 'Choque' } as const
