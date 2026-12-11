import type { Text } from './catalog'

// Icemark T47, pp. 515–519. Resolve the specific choice with Vagabond's own tests and sheet resources.
const events: readonly Text[] = [
  ['Um cofre de metal resiste à força. Podem tentar Acuidade com gazua e Desvantagem pelo mecanismo difícil. Uma falha avança a Tensão. Em êxito, há um Brinco da Imortalidade com três usos. Quando o portador morrer, um uso pode mantê-lo vivo com 5 PV.',
    'A metal strongbox resists force. You can try Finesse with a lockpick and Hinder for the complex mechanism. Failure increases Tension. Success reveals an Earring of Immortality with three uses. When the wearer would die, one use can leave them alive with 5 HP.'],
  ['Um alquimista acuado ergue um frasco. Podem recuar, tentar Influência para tranquilizá-lo ou atacá-lo. Se o convencerem, ele entrega uma poção de uma dose que reanima um integrante fora de combate com 5 PV. Se o atacarem, o frasco causa d6 de dano a cada integrante.',
    'A cornered alchemist raises a flask. Withdraw, attempt Influence to reassure him, or attack. Convincing him earns a single-dose potion that revives one incapacitated company member with 5 HP. If attacked, his flask deals d6 damage to each member.'],
  ['Uma pessoa acorrentada pede socorro. Se a libertarem, role d6. Em 1–2, ganhem 1 Reputação e avancem a Tensão. Em 3–4, percam 1 Reputação. Em 5–6, a pessoa promete ajudar no próximo combate ao ar livre. Registrem a promessa no Diário.',
    'A prisoner calls for help. If freed, roll d6. On 1–2, gain 1 Reputation and increase Tension. On 3–4, lose 1 Reputation. On 5–6, the prisoner promises to help in the next outdoor fight. Record the promise in the Journal.'],
  ['Um monólito luminoso se ergue entre bancos de pedra. Cada anão que decidir tocá-lo recupera todos os PV.',
    'A luminous monolith stands between stone benches. Each dwarf who chooses to touch it recovers all HP.'],
  ['Uma criatura faminta investe de um covil coberto de ossos. Resolva o confronto pelo Bestiário de Vagabond. A criatura recupera metade do dano que causa. Se for derrotada, procure um Brinco de Regeneração Menor. Quem o usar recupera 1 PV ao causar dano em combate. Só um brinco desse tipo pode ser usado por vez.',
    'A starving creature charges from a den strewn with bones. Resolve the fight with the Vagabond Bestiary. The creature recovers half the damage it deals. If defeated, find an Earring of Minor Regeneration. Its wearer recovers 1 HP when dealing damage in combat. Only one such earring may be worn at a time.'],
  ['Um estudo desabado contém mapas. Escolham quem tem maior Intelecto para estudá-los e registrem a descoberta. Usem a informação como Vantagem em Sobrevivência quando a rota estiver coberta pelos mapas.',
    'A collapsed study contains maps. Have the member with the highest Intellect study them and record the discovery. Use the information as Favor on Survival when the route is covered by the maps.'],
  ['Uma pessoa dorme em um nicho. Podem sair em silêncio ou acordá-la. Se a acordarem, role d6. Em 1–2, ela foge gritando e a Tensão sobe um segmento. Em 3–6, ela dá um aviso e remove um segmento de Tensão, se houver.',
    'Someone sleeps in an alcove. Leave quietly or wake them. If woken, roll d6. On 1–2, they flee screaming and Tension rises one segment. On 3–6, they give a warning and remove one filled Tension segment, if any.'],
  ['Uma árvore cresce através do teto. Cada integrante feérico que decidir tocá-la recupera todos os PV.',
    'A tree grows through the ceiling. Each Fey member who chooses to touch it recovers all HP.'],
  ['Um clique denuncia uma armadilha. Escolham quem tenta desarmá-la com Acuidade. Em êxito, ela é desativada. Em falha, avancem a Tensão e rolem d10 na T48 para definir a armadilha.',
    'A click reveals a trap. Choose someone to disarm it with Finesse. On success, it is disabled. On failure, increase Tension and roll d10 on T48 to determine the trap.'],
  ['Uma fonte corre sob pinturas antigas. Quem beber recupera todos os PV e remove Enjoo causado por veneno, Sangramento e Fadiga.',
    'A spring flows beneath old paintings. Anyone who drinks recovers all HP and clears poison-induced Sickened, Bleeding, and Fatigue.'],
  ['Um santuário oculto convida alguém a rezar. Se aceitarem, escolham um integrante para testar Vontade. Em falha, ele sofre d3 de dano. Em êxito, registrem a experiência para a avaliação da sessão de Vagabond.',
    'A hidden shrine invites someone to pray. If accepted, choose one member to make a Will Save. On failure, they take d3 damage. On success, record the experience for the Vagabond session review.'],
  ['Espelhos rachados mostram futuros possíveis. Quem olhar testa Vontade. Cada integrante que passar escolhe uma perícia e recebe Vantagem nela pelo restante do dia.',
    'Cracked mirrors show possible futures. Anyone who looks makes a Will Save. Each member who passes chooses a Skill and gains Favor on it for the rest of the day.'],
  ['Uma poça imóvel reflete a sala circular. Quem se ajoelhar e observar o reflexo remove toda a Fadiga.',
    'A still pool reflects the round room. Anyone who kneels and studies the reflection clears all Fatigue.'],
  ['Um poço raso tem um balde preso à corda. Se a companhia beber, role d6. Em 1–5, a água recupera todos os PV e remove Fadiga e condições negativas de quem bebeu. Em 6, quem bebeu fica Enjoado pelo veneno.',
    'A shallow well has a bucket on a rope. If the company drinks, roll d6. On 1–5, the water restores all HP and clears Fatigue and harmful conditions for those who drank. On 6, the drinkers are Sickened by the poison.'],
  ['Um baú de ferro congelado pode ser aberto com Acuidade. Em êxito, role d10 e dobre o resultado em pratas. Em falha, o baú se destrói e quem fez o teste sofre d6 de dano.',
    'A frozen iron chest can be opened with Finesse. On success, roll d10 and double it in silver. On failure, the chest is destroyed and the tester takes d6 damage.'],
  ['Um nicho guarda Botas do Viajante. Quem as calçar recebe mais 2 m de Velocidade. Registrem o item e o portador.',
    'An alcove holds Journeyman Boots. Their wearer gains 5 ft of Speed. Record the item and wearer.'],
  ['Um túnel desabado pode ser desobstruído com Força. Em êxito antes da câmara final, surge uma escada para um nível de mortos-vivos com tamanho 2d6. Em falha, quem fez o teste sofre d6 de dano e a Tensão aumenta.',
    'A collapsed tunnel can be cleared with Might. Success before the final chamber reveals stairs to an undead level with Size 2d6. On failure, the tester takes d6 damage and Tension increases.'],
  ['Uma porta maciça sem fechadura pode ser forçada com Desvantagem. Uma falha avança a Tensão. Atrás dela há um Brinco de Vitalidade que aumenta os PV máximos do portador em 5. Só um brinco desse tipo pode ser usado por vez.',
    'A solid door with no lock can be forced with Hinder. Failure increases Tension. Behind it is an Earring of Vitality that raises the wearer’s maximum HP by 5. Only one such earring may be worn at a time.'],
  ['Um Dragão Negro dorme sobre um tesouro. A companhia pode recuar ou escolher alguém para até quatro Testes de Furtividade, com 10 pratas por êxito. O dragão desperta na segunda falha ou na quarta tentativa. Dois Dragões Vermelhos vêm em seu auxílio. Quem derrotar os três pode recolher mais 20 pratas.',
    'A Black Dragon sleeps on a hoard. Withdraw or choose someone to make up to four Sneak Checks, earning 10 silver per success. The dragon awakens after the second failure or fourth attempt. Two Red Dragons join it. Defeating all three yields another 20 silver.'],
]

export const secretEventNumber = (faces?: readonly number[]) => faces ? faces[0]! + faces[1]! : undefined

export function secretRoomEvent(faces: readonly number[]) {
  return events[secretEventNumber(faces)! - 2]!
}
