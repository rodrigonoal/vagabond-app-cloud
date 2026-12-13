import type { Character } from '@vagabond/domain/character'
import type { Skill } from '@vagabond/domain/choices'
import { displayName, useLanguage, useT } from './language'

type Surface = Skill | 'movement' | 'recovery'
type Reminder = readonly [id: string, pt: string, en: string]

// Short triggers for selected capabilities. Perks remains the location for their full text.
const reminders: Partial<Record<Surface, readonly Reminder[]>> = {
  detect: [
    ['natural-instinct', 'Para interpretar sinais físicos, considere gastar Sorte e usar Sobrevivência.', 'When interpreting physical signs, consider spending Luck to use Survival.'],
    ['heightened-cognition', 'Confira seu Dado de Estudo se falhar neste Teste.', 'Check your Studied Dice if you fail this Check.'],
  ],
  survival: [
    ['survivalist', 'Ao rastrear ou navegar, confira a Vantagem concedida pelo Caçador.', 'When tracking or navigating, consider the Hunter’s Favor.'],
    ['scout', 'Ao viajar, confira as opções de coletar ou caçar e ganhar um Dado de Estudo.', 'When traveling, check your option to forage or hunt and gain a Studied Die.'],
    ['heightened-cognition', 'Confira seu Dado de Estudo se falhar neste Teste.', 'Check your Studied Dice if you fail this Check.'],
  ],
  finesse: [
    ['master-breaker', 'Se falhar ao abrir uma fechadura, confira a proteção da gazua e o Teste contra armadilhas.', 'If you fail to open a lock, check your lockpick and trap Save benefits.'],
    ['step-up', 'Após mover, pode testar Acuidade para beneficiar outro ser que o veja.', 'After moving, you can make a Finesse Check to help a Being that can see you.'],
  ],
  leadership: [
    ['diplomat', 'Ao negociar ou encerrar combate, confira a concessão de Dado de Estudo.', 'When negotiating or ending combat, check the Studied Die benefit.'],
    ['heightened-magnetism', 'Se falhar, considere gastar Sorte conforme esta habilidade.', 'If you fail, consider spending Luck under this perk.'],
  ],
  influence: [
    ['silver-tongued', 'Em um Teste social que falhou, confira se pode repetir o Teste.', 'After a failed social Check, consider the conditional reroll.'],
    ['extrovert', 'Conhecer alguém amistoso ou obter uma margem alta pode conceder um Dado de Estudo.', 'An introduction to a friendly person or a high margin can grant a Studied Die.'],
    ['heightened-magnetism', 'Se falhar, considere gastar Sorte conforme esta habilidade.', 'If you fail, consider spending Luck under this perk.'],
  ],
  craft: [
    ['trap-craft', 'Confira sua opção de fabricar armadilhas.', 'Check the option to craft traps.'],
    ['catalyze', 'Confira quando pode fabricar um item alquímico com a Ação Usar.', 'Check when you can craft an alchemical item with the Use Action.'],
    ['alchemist-eureka', 'Uma margem alta pode conceder um Dado de Estudo.', 'A high margin can grant a Studied Die.'],
    ['merchant-line-goes-up', 'Fabricar durante uma Jornada pode conceder Sorte.', 'Spending a Shift crafting can grant Luck.'],
    ['arcane-artisan', 'Confira a troca de materiais por Mana no diálogo de fabricação.', 'Check the option to replace materials with Mana in the crafting dialog.'],
  ],
  medicine: [
    ['medic', 'Confira os dados, o alvo e as condições que pode tratar.', 'Check the dice, target and conditions you can treat.'],
    ['heightened-intellect', 'Confira seu Dado de Estudo se falhar neste Teste.', 'Check your Studied Dice if you fail this Check.'],
  ],
  performance: [
    ['virtuoso', 'Escolha o benefício em Virtuoso e use sua dificuldade de Atuação.', 'Choose the benefit in Virtuoso and use your Performance difficulty.'],
    ['heightened-magnetism', 'Se falhar, considere gastar Sorte conforme esta habilidade.', 'If you fail, consider spending Luck under this perk.'],
  ],
  movement: [
    ['harpy-flight', 'Confira mãos livres e limite de carga antes de iniciar o voo.', 'Check free hands and the load limit before starting flight.'],
    ['step-up', 'Confira a opção de Acuidade ao mover-se.', 'Consider the Finesse option when moving.'],
    ['hunter-rover', 'Confira seus modos de viagem e exceções de terreno.', 'Check your movement modes and terrain exceptions.'],
    ['barbarian-aggressor', 'Na primeira rodada, confira o bônus condicional de Velocidade.', 'In the first Round, check the conditional Speed bonus.'],
    ['skirmisher', 'Confira a passagem por espaços ocupados por outros seres.', 'Check the option to cross spaces occupied by another Being.'],
    ['wander-the-wooded', 'Confira as exceções para terreno e perigos naturais.', 'Check the exceptions for natural terrain and hazards.'],
    ['cat-like-reflexes', 'Confira o custo menor para se levantar e a redução de dano de queda.', 'Check the reduced cost to stand and reduced falling damage.'],
  ],
  recovery: [
    ['vigilance', 'Confira a exceção para Descansar sem dormir e a regra separada para remover Fadiga.', 'Check the exception for Rest without sleep and the separate Fatigue rule.'],
    ['endless-stamina', 'Uma vez por dia, confira a opção de remover Fadiga durante uma Pausa.', 'Once per Day, check the option to remove Fatigue during a Breather.'],
    ['master-chef', 'Durante uma Pausa, confira os efeitos de uma ração preparada.', 'During a Breather, check the effects of a prepared ration.'],
  ],
}

export function PlayCapabilityNotes({ sheet, surface }: { sheet: Character; surface: Surface }) {
  const language = useLanguage()
  const t = useT()
  const matches = reminders[surface]?.flatMap(([id, pt, en]) => {
    const entry = sheet.features.find((feature) => feature.id === id)
      ?? sheet.traits.find((trait) => trait.id === id)
      ?? sheet.perks.find(({ entry: perk }) => perk.id === id)?.entry
    return entry ? [{ id, name: displayName(language, entry), help: t(pt, en) }] : []
  })
  return matches?.length ? <ul className="play-context-notes">{matches.map(({ id, name, help }) =>
    <li key={id}><strong>{name}</strong> · {help}</li>)}</ul> : null
}
