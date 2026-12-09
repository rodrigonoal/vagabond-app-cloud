import { spellTitles } from '@vagabond/rulebook/editorial-names'
import type { Character } from './character'

const effects: Record<string, readonly [string, string]> = {
  virtuoso: ['Quando Resolução está ativa, o grupo tem Vantagem nos testes de resistência.', 'While Resolve is active, the party has Favor on Saves.'],
  survivalist: ['Vantagem contra temperaturas extremas.', 'Favor on Saves against extreme temperatures.'],
  infiltrator: ['Vantagem contra armadilhas das quais você tem conhecimento.', 'Favor on Saves against traps you know about.'],
  'bard-enjoy-the-silence': ['Vantagem contra Em Fúria, Enfeitiçado, Confuso e Amedrontado.', 'Favor on Saves against Berserk, Charmed, Confused and Frightened.'],
  'dancer-don-t-stop-me-now': ['Vantagem contra ficar Paralisado ou Contido, ser agarrado ou movido.', 'Favor on Saves against becoming Paralyzed or Restrained, being Grabbed or being moved.'],
  'pugilist-moxie': ['Vantagem contra ficar Atordoado ou Amedrontado, ser agarrado ou ficar Contido.', 'Favor on Saves against becoming Dazed or Frightened, being Grabbed or being Restrained.'],
  'gunslinger-grit': ['Vantagem contra Cego, Confuso, Atordoado e Amedrontado.', 'Favor on Saves against Blinded, Confused, Dazed, and Frightened.'],
  archaeologist: ['Vantagem contra armadilhas. Se for afetado por uma Relíquia Amaldiçoada, pode testar Vontade para quebrar o controle da maldição.', 'Favor on Saves against traps. If affected by a Cursed Relic, you may make a Will Save to break the curse’s hold.'],
  'fallaway-reverse': ['Em um crítico na resistência contra um ataque de Armas Brancas, o atacante fica Caído.', 'When you Crit on a Save against a Melee attack, the attacker falls Prone.'],
  'perfect-parry': ['Em um crítico na resistência contra um ataque de Armas Brancas, você pode desviá-lo e rolar o dano novamente.', 'When you Crit on a Save against a Melee attack, you can redirect it and reroll the damage.'],
  'master-breaker': ['Vantagem contra armadilhas acionadas por uma falha em Acuidade ao abrir uma fechadura.', 'Favor on Saves against traps triggered by a failed Finesse Check to pick a lock.'],
  mithridatism: ['Vantagem contra ficar Enjoado e −2 no dano de veneno recebido por dado.', 'Favor on Saves against becoming Sickened and 2 less poison damage per die.'],
  panache: ['Ao acertar um ataque contra um inimigo ao seu alcance, ganhe Vantagem no próximo teste de resistência contra um ataque antes do seu próximo turno.', 'After hitting an Enemy in reach with an Attack, gain Favor on your next Save against an attack before your next Turn.'],
  provoker: ['Após provocar com sucesso, aliados têm Vantagem nas resistências contra os ataques do alvo até o início do próximo turno do grupo.', 'After successfully taunting, allies have Favor on Saves against the target’s attacks until the start of the party’s next Turn.'],
  'sixth-sense': ['Ignore Cego nas resistências que dependem da visão.', 'Ignore Blinded on Saves that rely on sight.'],
  'unfailing-guidance': [`Aliados ignoram Desvantagem nas resistências provocadas pelo alvo de ${spellTitles.guide}.`, 'Allies ignore Hinder on Saves forced by the target of your Guide Spell.'],
  'wander-the-wooded': ['Vantagem contra perigos naturais, como avalanches e calor extremo.', 'Favor on Saves against natural hazards such as avalanches and extreme heat.'],
}

export function situationalSaveReminders(sheet: Character) {
  const reminders = new Map<string, { entry: Character['features'][number] | Character['perks'][number]['entry']; text: readonly [string, string] }>()
  for (const entry of [...sheet.features, ...sheet.perks.map(({ entry }) => entry)]) {
    const text = effects[entry.id]
    if (text) reminders.set(entry.id, { entry, text })
  }
  for (const entry of sheet.features) {
    if (entry.id !== 'fighter-valor' && entry.id !== 'sorcerer-spell-slinger') continue
    const againstSpells = entry.id === 'sorcerer-spell-slinger'
    const amount = Math.floor((sheet.level + (againstSpells ? 0 : 2)) / 4)
    reminders.set(entry.id, { entry, text: [
      `Reduza em ${amount} o limiar de crítico nas resistências contra ${againstSpells ? 'conjurações' : 'ataques'}.`,
      `Reduce the critical threshold by ${amount} on Saves against ${againstSpells ? 'Casts' : 'attacks'}.`,
    ] })
  }
  return [...reminders.values()]
}
