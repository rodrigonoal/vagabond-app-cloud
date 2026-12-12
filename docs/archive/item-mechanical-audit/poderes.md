# Poderes, encantamentos e maldições de Relíquia

[Índice](README.md) · [Cobertura mestra](coverage.md)

Os efeitos de referência, reconhecimento no inventário, Vínculo e execução de um poder são camadas distintas. Bônus e Graus já passaram pela implementação aprovada de Midas. A auditoria trata as partes que ainda faltam e preserva exceções externas. [Referência](../../../apps/web/src/sheet/GmMagicItemLibrary.tsx) · [Inventário e Vínculo](../../../packages/domain/src/sheet-inventory.ts) · [Efeitos derivados](../../../packages/domain/src/gear.ts) · [Midas](../play-mechanical-audit/implementation.md)

<a id="poderes-ace-cleave"></a>

## Maestria · Golpe Amplo · Ace · Cleave

**Fonte.** Alpha 5, pp. 100 · valores em ouro 2000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Ao usar Golpe Amplo, o dado de dano é uma categoria maior.

**Regra EN.** The damage die is one size larger when using Cleave.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** O aumento só ocorre ao usar Golpe Amplo; basta ajustar o dado nesse ataque conforme alvos e reduções definidos na mesa.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-ace-defense"></a>

## Maestria · Defesa · Ace · Defense

**Fonte.** Alpha 5, pp. 100 · valores em ouro 2000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Ao usar Defesa, o dado é um tamanho maior.

**Regra EN.** The damage die is one size larger when using Defense.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A categoria extra é exclusiva de Defesa e deve usar o mesmo perfil que Mestre do Escudo, sem aumentar o dano do ataque.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Maestria · Defesa. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-ace-grapple"></a>

## Maestria · Agarrar · Ace · Grapple

**Fonte.** Alpha 5, pp. 100 · valores em ouro 2000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Você conta como um tamanho maior para Agarrar.

**Regra EN.** You count as one size larger for Grappling.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Tamanho efetivo só na tentativa de agarrar; a dimensão real na ficha deve permanecer.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-ace-keen"></a>

## Maestria · Afiada · Ace · Keen

**Fonte.** Alpha 5, pp. 100 · valores em ouro 2000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Reduz a margem de crítico em 2 no lugar de 1 pelo efeito de Afiada.

**Regra EN.** Keen lowers the Crit threshold by 2 instead of 1.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A redução de Afiada passa de 1 para 2. Combinar com limiares existentes sem somar 2 por cima do mesmo 1.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Maestria · Afiada. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-ace-thrown"></a>

## Maestria · Arremessável · Ace · Thrown

**Fonte.** Alpha 5, pp. 100 · valores em ouro 2000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Ataques arremessados ganham um dado de dano extra.

**Regra EN.** Thrown attacks gain an extra damage die.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Dado extra apenas no perfil de Arremesso explicitamente escolhido.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Maestria · Arremessável. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-ace-vicious"></a>

## Maestria · Brutal · Ace · Vicious

**Fonte.** Alpha 5, pp. 100 · valores em ouro 2000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Some mais um dado de dano quando Brutal se aplicar.

**Regra EN.** Add one extra damage die when Vicious applies.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Somar um dado extra além de Brutal somente na rolagem de crítico confirmada.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Maestria · Brutal. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-bane"></a>

## Flagelo · Bane

**Fonte.** Alpha 5, pp. 100 · valores em ouro 500, 2000, 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Some um dado de dano contra uma espécie estreita, um subtipo ou um tipo de ser inteiro, conforme o grau.

**Regra EN.** Add one damage die against a narrow group, a subtype or a whole Being type, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** O grau mapeia largura do grupo de Seres. Sem taxonomia do alvo confirmada, o extra fica manual.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-armor-bonus"></a>

## Bônus à Armadura · Armor Bonus

**Fonte.** Alpha 5, pp. 100 · valores em ouro 100, 5000, 50000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede +1, +2 ou +3 à Armadura, respectivamente.

**Regra EN.** Grants +1, +2 or +3 Armor, respectively.

**Hoje · Implementado no escopo tipado.** Referência bilíngue indexada por nome, texto e origem. Há suporte específico em Jogar, com efeito derivado ou regra de Vínculo.

**Avaliação.** A estrutura aprovada já deriva Armadura do item equipado e mostra base e efetivo.

**Manter.** Preservar o comportamento aprovado e a distinção de valor base e efetivo. Precedente em Relíquias tipadas e derivação existente. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-protection-bonus"></a>

## Bônus às Resistências · Protection Bonus

**Fonte.** Alpha 5, pp. 100 · valores em ouro 10000, 100000, 1000000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede +1, +2 ou +3 às Resistências, respectivamente.

**Regra EN.** Grants +1, +2 or +3 to Saves, respectively.

**Hoje · Implementado no escopo tipado.** Referência bilíngue indexada por nome, texto e origem. Há suporte específico em Jogar, com efeito derivado ou regra de Vínculo.

**Avaliação.** A estrutura aprovada já deriva o ajuste à dificuldade das Resistências do item equipado.

**Manter.** Preservar o comportamento aprovado e a distinção de valor base e efetivo. Precedente em Relíquias tipadas e derivação existente. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-trinket-bonus"></a>

## Bônus ao Foco · Trinket Bonus

**Fonte.** Alpha 5, pp. 100 · valores em ouro 200, 2500, 10000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede +1, +2 ou +3 ao dano dos feitiços, respectivamente.

**Regra EN.** Grants +1, +2 or +3 Spell damage, respectively.

**Hoje · Implementado no escopo tipado.** Referência bilíngue indexada por nome, texto e origem. Há suporte específico em Jogar, com efeito derivado ou regra de Vínculo.

**Avaliação.** A estrutura aprovada já encaminha o bônus de dano total para o Foco que equipa a Conjuração.

**Manter.** Preservar o comportamento aprovado e a distinção de valor base e efetivo. Precedente em Relíquias tipadas e derivação existente. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-weapon-bonus"></a>

## Bônus de arma · Weapon Bonus

**Fonte.** Alpha 5, pp. 100 · valores em ouro 100, 1250, 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede +1, +2 ou +3 ao dano de ataque, respectivamente.

**Regra EN.** Grants +1, +2 or +3 attack damage, respectively.

**Hoje · Implementado no escopo tipado.** Referência bilíngue indexada por nome, texto e origem. Há suporte específico em Jogar, com efeito derivado ou regra de Vínculo.

**Avaliação.** A estrutura aprovada aplica bônus fixo, preservando a categoria de dado e o valor base.

**Manter.** Preservar o comportamento aprovado e a distinção de valor base e efetivo. Precedente em Relíquias tipadas e derivação existente. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-anger-curse"></a>

## Maldição · Ira · Cursed · Anger

**Fonte.** Alpha 5, pp. 100. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Falha sempre nas Resistências contra Em Fúria.

**Regra EN.** Always fails Saves against Berserk.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A consequência automática de falhar no teste depende da origem Em Fúria declarada na mesa.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-cowardice-curse"></a>

## Maldição · Covardia · Cursed · Cowardice

**Fonte.** Alpha 5, pp. 100. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Falha sempre nas Resistências contra Amedrontado.

**Regra EN.** Always fails Saves against Frightened.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A decisão é sobre teste contra Amedrontado, não sobre todo teste.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-doom-curse"></a>

## Maldição · Sorte funesta · Cursed · Doom

**Fonte.** Alpha 5, pp. 100. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Recupera somente 1 PV por dado de cura em que seja alvo.

**Regra EN.** Regains just 1 HP per healing die targeting the wearer.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Cada dado cura apenas 1 PV para quem sofre a maldição. O efeito da fonte é selecionado na aplicação local.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-gullibility-curse"></a>

## Maldição · Credulidade · Cursed · Gullibility

**Fonte.** Alpha 5, pp. 100. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Falha sempre nas Resistências contra Enfeitiçado.

**Regra EN.** Always fails Saves against Charmed.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Falha só quando o teste é contra Enfeitiçado.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-vulnerability-curse"></a>

## Maldição · Vulnerabilidade · Cursed · Vulnerability

**Fonte.** Alpha 5, pp. 100. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Substitui a Armadura por −1, −2 ou −3.

**Regra EN.** Replaces Armor with −1, −2 or −3.

**Hoje · Parcial no modelo atual.** Referência bilíngue indexada por nome, texto e origem. A validação aceita valores existentes no perfil personalizado persistido. O catálogo de criação por preços múltiplos não oferece esses dois poderes.

**Avaliação.** O valor negativo substitui Armadura. Um modificador aditivo normal e a saturação em zero representam o efeito errado.

**Implementar opcionalmente.** Estender o modelo por tipo de Poder e sua elegibilidade, consumindo os valores conhecidos no perfil adequado. Tratar os gatilhos ou efeitos fora da tabela como manuais. Precedente em Relíquias tipadas, Vínculo, Armadura e capacidade. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R4 a Maldição · Vulnerabilidade. Ver [decisão conjunta](owner-review.md#r4-malicoes).

<a id="poderes-weakness-curse"></a>

## Maldição · Fraqueza · Cursed · Weakness

**Fonte.** Alpha 5, pp. 100. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Penalidade de −1, −2 ou −3 ao dano dos ataques.

**Regra EN.** A −1, −2 or −3 attack damage penalty.

**Hoje · Parcial no modelo atual.** Referência bilíngue indexada por nome, texto e origem. A validação aceita valores existentes no perfil personalizado persistido. O catálogo de criação por preços múltiplos não oferece esses dois poderes.

**Avaliação.** Aplicar a penalidade fixa do item maldito ao dano do próprio ataque, condicional ao uso da arma.

**Implementar opcionalmente.** Estender o modelo por tipo de Poder e sua elegibilidade, consumindo os valores conhecidos no perfil adequado. Tratar os gatilhos ou efeitos fora da tabela como manuais. Precedente em Relíquias tipadas, Vínculo, Armadura e capacidade. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R4 a Maldição · Fraqueza. Ver [decisão conjunta](owner-review.md#r4-malicoes).

<a id="poderes-benediction"></a>

## Bênção lendária · Benediction

**Fonte.** Alpha 5, pp. 100 · valores em ouro 50000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Uma vez por semana, revive imediatamente quem morre ao chegar a 0 PV.

**Regra EN.** Once per week, immediately revives a wearer who dies at 0 HP.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** O retorno envolve morte e janela semanal. A ficha não decide a morte do personagem.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-blasting"></a>

## Disparo mágico · Blasting

**Fonte.** Alpha 5, pp. 100 · valores em ouro 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Pode disparar um feixe de energia mágica como ataque.

**Regra EN.** Can attack with a beam of magical energy.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** O texto não fornece um dado universal para o feixe. Um perfil customizado pode ser escolhido pela mesa.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-precision"></a>

## Precisão · Precision

**Fonte.** Alpha 5, pp. 100 · valores em ouro 10000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Uma vez por dia, concede Vantagem em ataques por um minuto ou até errar.

**Regra EN.** Once daily, gives Favor on attacks for one minute or until a miss.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Um minuto, erro de ataque e disponibilidade diária são informados pelo jogador. Vantagem já existe.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-smite"></a>

## Castigo Sagrado · Smite

**Fonte.** Alpha 5, pp. 100 · valores em ouro 25000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Seus ataques contam como Prateados e deixam o alvo Em Chamas (Cd4), ignorando Imunidade.

**Regra EN.** Its attacks count as Silvered and inflict Burning (Cd4), ignoring Immunity.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Derivar Prateada no perfil; deixar Em Chamas e imunidade do alvo para o ataque confirmado na mesa.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Castigo Sagrado. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-soul-eater"></a>

## Devorar almas · Soul Eater

**Fonte.** Alpha 5, pp. 100 · valores em ouro 50000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Quem morrer por este poder só pode ser ressuscitado por meio de um desejo.

**Regra EN.** Those it kills can be resurrected only with a wish.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Bloqueio de ressurreição depende de causa da morte e de desejo.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-visceral"></a>

## Visceral · Visceral

**Fonte.** Alpha 5, pp. 100 · valores em ouro 25000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Um crítico causa dano adicional igual ao dobro dos Dados de Vida do alvo.

**Regra EN.** On a Crit, add damage equal to twice the Target’s Hit Dice.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** O dobro dos DV do alvo depende de ficha externa e crítico declarado.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-vorpal"></a>

## Vorpal · Vorpal

**Fonte.** Alpha 5, pp. 100 · valores em ouro 50000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Um crítico que cause dano decapita o alvo.

**Regra EN.** A Crit beheads the Target if it takes the damage.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A decapitação depende do alvo sofrer dano no crítico e da decisão da mesa.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-wish-granting"></a>

## Conceder desejo · Wish-Granting

**Fonte.** Alpha 5, pp. 101 · valores em ouro 1000000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede um desejo. O valor informado é por desejo.

**Regra EN.** Grants a wish. The listed value is per wish.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Desejo e custo por carga são decisões da mesa.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-blinking"></a>

## Teletransporte · Blinking

**Fonte.** Alpha 5, pp. 101 · valores em ouro 2000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** O portador recebe o efeito de Teletransporte.

**Regra EN.** The wearer is under the effects of Blink.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** O feitiço Teletransporte traz requisitos sobre posição e movimento. Link para a regra basta.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-climbing"></a>

## Escalada · Climbing

**Fonte.** Alpha 5, pp. 101 · valores em ouro 500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede Escalada.

**Regra EN.** Grants Climb.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Adicionar o modo Escalada das Velocidades quando efeito da peça estiver ativo.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Escalada. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-clinging"></a>

## Aderência · Clinging

**Fonte.** Alpha 5, pp. 101 · valores em ouro 2500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede Aderência.

**Regra EN.** Grants Cling.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Adicionar o modo Aderência quando a peça estiver ativa.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Aderência. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-displacement"></a>

## Deslocamento · Displacement

**Fonte.** Alpha 5, pp. 101 · valores em ouro 1000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Ataques contra o portador que dependam de visão tratam o atacante como Vulnerável.

**Regra EN.** Sight-based attacks against the wearer treat the attacker as Vulnerable.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Vulnerável é do atacante que depende da visão, fora do portador.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-flying"></a>

## Voo · Flying

**Fonte.** Alpha 5, pp. 101 · valores em ouro 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede Voo.

**Regra EN.** Grants Fly.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Usar modo Voo derivado de equipamento com a Velocidade explicitada no perfil aplicável.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Voo. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-jumping"></a>

## Salto · Jumping

**Fonte.** Alpha 5, pp. 101 · valores em ouro 500, 2500, 12500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Multiplica a distância de salto horizontal por 2, 3 ou 4, conforme o grau.

**Regra EN.** Multiplies horizontal jump distance by 2, 3 or 4, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Os graus de 2/3/4 vezes são multiplicadores de salto horizontal situacional. Grau sem correspondência não deve inventar multiplicação.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-levitation"></a>

## Levitação · Levitation

**Fonte.** Alpha 5, pp. 101 · valores em ouro 500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** O portador recebe o efeito do feitiço Levitar.

**Regra EN.** The wearer is under the effects of Levitate.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A regra é a de Levitar. Permitir deslocamento vertical com as restrições de Levitar sem inferir Voo.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-swiftness"></a>

## Rapidez · Swiftness

**Fonte.** Alpha 5, pp. 101 · valores em ouro 250, 1000, 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Aumenta a Velocidade em 5, 10 ou 15 pés, conforme o grau.

**Regra EN.** Increases Speed by 5, 10 or 15 feet, depending on rank.

**Hoje · Implementado no escopo tipado.** Referência bilíngue indexada por nome, texto e origem. Há suporte específico em Jogar, com efeito derivado ou regra de Vínculo.

**Avaliação.** Grau conhecido já altera Velocidades por 5/10/15 pés. Grau além da tabela pede adjudicação.

**Manter.** Preservar o comportamento aprovado e a distinção de valor base e efetivo. Precedente em Relíquias tipadas e derivação existente. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-waterwalk"></a>

## Andar sobre água · Waterwalk

**Fonte.** Alpha 5, pp. 101 · valores em ouro 500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Permite caminhar sobre líquidos.

**Regra EN.** Allows walking on liquids.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Mover-se sobre líquido depende do cenário. A regra prescrita já é consultável.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-webwalk"></a>

## Andar em teias · Webwalk

**Fonte.** Alpha 5, pp. 101 · valores em ouro 500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Ignora o terreno difícil de teias e impede que elas deixem o portador Contido.

**Regra EN.** Ignores web difficult terrain and prevents webs from Restraining the wearer.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Ignorar a teia e impedir Contido de sua origem não equivale a imunidade geral a Contido.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-type-protection"></a>

## Proteção contra tipos de ser · Protection against beings

**Fonte.** Alpha 5, pp. 101 · valores em ouro 500, 2000, 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Evita Desvantagem nas Resistências contra espécie, subtipo ou tipo de ser, conforme o grau.

**Regra EN.** Prevents Hinder on Saves against a narrow group, subtype or whole Being type, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** A gradação muda o escopo do Ser que causa Desvantagem. O jogador já escolhe Vantagem/Desvantagem.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-bravery"></a>

## Bravura · Bravery

**Fonte.** Alpha 5, pp. 101 · valores em ouro 150. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Vantagem nas Resistências contra Amedrontado.

**Regra EN.** Favor on Saves against Frightened.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A vantagem específica contra Amedrontado usa o mesmo controle já existente de Resistência.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-clarity"></a>

## Clareza · Clarity

**Fonte.** Alpha 5, pp. 101 · valores em ouro 150. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Vantagem nas Resistências contra Confuso.

**Regra EN.** Favor on Saves against Confused.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A vantagem específica contra Confuso usa o mesmo controle já existente de Resistência.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-repulsing"></a>

## Repulsão · Repulsing

**Fonte.** Alpha 5, pp. 101 · valores em ouro 150. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Vantagem nas Resistências contra Enfeitiçado.

**Regra EN.** Favor on Saves against Charmed.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A vantagem específica contra Enfeitiçado usa o mesmo controle já existente de Resistência.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-damage-resistance"></a>

## Resistência a dano · Resistance

**Fonte.** Alpha 5, pp. 101 · valores em ouro 2500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede Vantagem em Resistências e redução de dano contra uma fonte especificada, como fogo.

**Regra EN.** Gives Favor on Saves and damage reduction against a specified source, such as fire.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A fonte especificada é requisito. Preservar a descrição até a mesa determinar sua aplicação.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-detection"></a>

## Detecção · Detection

**Fonte.** Alpha 5, pp. 101 · valores em ouro 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Exige Vínculo. Visão total para perceber um tipo específico de ser.

**Regra EN.** Requires Bonding. Grants Allsight for a specific Being type.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Visão total se limita ao tipo declarado e exige Vínculo. Detectar presença externa continua manual.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-nightvision"></a>

## Visão no escuro · Nightvision

**Fonte.** Alpha 5, pp. 101 · valores em ouro 100. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede Visão no escuro.

**Regra EN.** Grants Darksight.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A ficha já apresenta sentidos da ancestralidade. Acrescentar origem de equipamento enquanto elegível.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Visão no escuro. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-echolocation"></a>

## Ecolocalização · Echolocation

**Fonte.** Alpha 5, pp. 101 · valores em ouro 250. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede Ecolocalização.

**Regra EN.** Grants Echolocation.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Acrescentar a modalidade de sentido conhecida quando o item estiver equipado; avaliar alvos na mesa.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Ecolocalização. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-sense-life"></a>

## Sentir vida · Sense Life

**Fonte.** Alpha 5, pp. 101 · valores em ouro 10000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Percebe seres Pequenos ou maiores a alcance Distante, exceto Artificiais e Mortos-Vivos.

**Regra EN.** Senses Small or larger Beings out to Far, except Artificials and Undead.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Tamanho e tipo dos seres próximos são condições de identificação externa.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-sense-valuables"></a>

## Sentir tesouros · Sense Valuables

**Fonte.** Alpha 5, pp. 101 · valores em ouro 10000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Percebe ouro e gemas a alcance Próximo.

**Regra EN.** Senses gold and gems out to Near.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** A ficha não deve inferir a existência de valores na cena.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-tremors"></a>

## Tremores · Tremors

**Fonte.** Alpha 5, pp. 101 · valores em ouro 1000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Exige Vínculo e concede Sentido sísmico.

**Regra EN.** Requires Bonding and grants Seismicsense.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Indicar Sentido sísmico como sentido equipado e vinculado; sem revelar criaturas automaticamente.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Tremores. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-telepathy"></a>

## Telepatia · Telepathy

**Fonte.** Alpha 5, pp. 101 · valores em ouro 10000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Exige Vínculo e concede Telepatia.

**Regra EN.** Requires Bonding and grants Telepathy.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Telepatia e Vínculo são informações. Alvo, conversa e eventual Concentração continuam na mesa.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-true-seeing"></a>

## Visão verdadeira · True-Seeing

**Fonte.** Alpha 5, pp. 101 · valores em ouro 20000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Exige Vínculo e concede Visão total.

**Regra EN.** Requires Bonding and grants Allsight.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Indicar Visão total como origem de sentido equipada e vinculada, sem adjudicar ilusões automaticamente.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Visão verdadeira. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-after-image"></a>

## Imagem residual · After-Image

**Fonte.** Alpha 5, pp. 101 · valores em ouro 500, 2500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Exige Vínculo. Projeta um duplicado ilusório a alcance Próximo ou Distante, conforme o grau.

**Regra EN.** Requires Bonding. Projects an illusory duplicate out to Near or Far, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Distância por grau e colocação da ilusão são condições externas.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-ambassador"></a>

## Embaixador · Ambassador

**Fonte.** Alpha 5, pp. 101 · valores em ouro 1250. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Permite falar com certos seres com os quais normalmente não poderia conversar.

**Regra EN.** Lets the wielder speak with specific Beings it could not otherwise speak to.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** O escopo de Seres que pode conversar depende da descrição particular da peça.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-aqua-lung"></a>

## Pulmão aquático · Aqua Lung

**Fonte.** Alpha 5, pp. 101 · valores em ouro 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Permite respirar na água.

**Regra EN.** Allows breathing water.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Respiração sob água é indicada na regra. O Mestre decide se houve sufocamento e como termina.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-darkness"></a>

## Escuridão · Darkness

**Fonte.** Alpha 5, pp. 101 · valores em ouro 500, 1250, 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Escurece luz não mágica a alcance Imediato, Próximo ou Distante quando equipado, conforme o grau.

**Regra EN.** Dims nonmagical light out to Close, Near or Far while equipped, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Raio por grau afeta iluminação no mapa, sem alterar permanentemente a ficha.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-burning"></a>

## Incendiária · Burning

**Fonte.** Alpha 5, pp. 101 · valores em ouro 4000, 15000, 64000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Um acerto deixa Em Chamas (Cd4, Cd6 ou Cd8, conforme o grau).

**Regra EN.** A hit applies Burning (Cd4 on p. 101, Cd6 or Cd8 on p. 102, depending on rank).

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Cd4/Cd6/Cd8 são consequências de um acerto confirmado no alvo. Não trocar o dado de impacto.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-holding"></a>

## Capacidade · Holding

**Fonte.** Alpha 5, pp. 102 · valores em ouro 200. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Concede espaços extras para itens. O valor informado é por espaço.

**Regra EN.** Grants additional Item Slots. The listed value is per extra Slot.

**Hoje · Parcial no modelo atual.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** O grau é a quantidade de espaços comprada a 200 ouros por ponto. A estrutura atual confunde preço unitário com poder sem grau e não permite modelar o bônus.

**Corrigir.** Estender o modelo por tipo de Poder e sua elegibilidade, consumindo os valores conhecidos no perfil adequado. Tratar os gatilhos ou efeitos fora da tabela como manuais. Precedente em Relíquias tipadas, Vínculo, Armadura e capacidade. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R4 a Capacidade. Ver [decisão conjunta](owner-review.md#r4).

<a id="poderes-infinite"></a>

## Infinito · Infinite

**Fonte.** Alpha 5, pp. 102 · valores em ouro 1000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Fornece quantidades ilimitadas de um item especificado. Cada item desaparece após uma Rodada.

**Regra EN.** Provides an endless supply of a specified item. Each item disappears after one Round.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** O item especificado desaparece após uma Rodada. Evitar estoque infinito em Inventário.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-invisibility"></a>

## Invisibilidade · Invisibility

**Fonte.** Alpha 5, pp. 102 · valores em ouro 5000, 50000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** No primeiro grau, abra mão do Movimento para ficar Invisível até depois da próxima Ação. No segundo grau o portador fica Invisível.

**Regra EN.** At rank I, skip Move to become Invisible until after the next Action. At rank II, the wearer is Invisible.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Grau I é temporário ativado pelo jogador e grau II é passivo. Estados ou regra textual bastam enquanto a origem usa cláusulas distintas.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-lifesteal"></a>

## Roubo de vida · Lifesteal

**Fonte.** Alpha 5, pp. 102 · valores em ouro 1000, 12500, 50000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Abater um inimigo recupera d8, 2d8 ou 3d8 PV, conforme o grau.

**Regra EN.** Killing a foe restores d8, 2d8 or 3d8 HP, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** O jogador deve dizer que houve um abate; rolagem e ajuste de PV existentes bastam para uso eventual.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-loyalty"></a>

## Lealdade · Loyalty

**Fonte.** Alpha 5, pp. 102 · valores em ouro 1000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** A relíquia volta à mão do ser vinculado quando arremessada para atacar.

**Regra EN.** The relic returns to the Bound Being’s hand when thrown to attack.

**Hoje · Implementado no escopo tipado.** Referência bilíngue indexada por nome, texto e origem. Há suporte específico em Jogar, com efeito derivado ou regra de Vínculo.

**Avaliação.** A Adaga Ritual já prescreve o retorno quando Vinculada. Não retirar estoque automaticamente ao rolar.

**Manter.** Preservar o comportamento aprovado e a distinção de valor base e efetivo. Precedente em Relíquias tipadas e derivação existente. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-manasteal"></a>

## Roubo de Mana · Manasteal

**Fonte.** Alpha 5, pp. 102 · valores em ouro 5000, 20000, 50000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Abater um inimigo recupera d4, 2d4 ou 3d4 Mana do ser vinculado conforme o grau.

**Regra EN.** Killing a foe restores d4, 2d4 or 3d4 Mana to the Bound wielder, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Abater inimigo exige confirmação humana antes do dado e ajuste de Mana genéricos.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-moonlit"></a>

## Luar · Moonlit

**Fonte.** Alpha 5, pp. 102 · valores em ouro 500, 1250, 5000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Emite luar a alcance Imediato, Próximo ou Distante quando equipado, conforme o grau.

**Regra EN.** Sheds Moonlight out to Close, Near or Far while equipped, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Raio de luar não é condição global do personagem em combate.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-piercing"></a>

## Penetração · Piercing

**Fonte.** Alpha 5, pp. 102 · valores em ouro 150, 1875, 7500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Ataques ignoram 1, 2 ou 3 de Armadura, conforme o grau.

**Regra EN.** Attacks ignore 1, 2 or 3 Armor, depending on rank.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Ao consultar um ataque, mostrar Armadura ignorada por grau no perfil. A redução efetiva depende da Armadura externa.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Penetração. Ver [decisão conjunta](owner-review.md#r1).

<a id="poderes-store-spell"></a>

## Armazenar feitiço · Store Spell

**Fonte.** Alpha 5, pp. 102. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Reduz a Mana máxima de quem Conjura para armazenar uma Conjuração. A tabela registra valor especial.

**Regra EN.** Reduces the caster’s Max Mana to store a Casting. The table lists special pricing.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Conservar Conjuração, perícia e Mana máxima comprometida enquanto o poder dos termos da peça estiver em vigor.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Armazenar feitiço. Ver [decisão conjunta](owner-review.md#r3).

<a id="poderes-radiant"></a>

## Radiante · Radiant

**Fonte.** Alpha 5, pp. 102 · valores em ouro 2000, 5000, 20000. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Emite luz solar a alcance Imediato, Próximo ou Distante quando equipado, conforme o grau.

**Regra EN.** Sheds Sunlight out to Close, Near or Far while equipped, depending on rank.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O Grau pode ser anotado no item personalizado. Exibir base e Grau efetivo não executa o efeito próprio.

**Avaliação.** Raio de luz solar é condição ambiental de cena.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-unique"></a>

## Poder único · Unique

**Fonte.** Alpha 5, pp. 102. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** Poder com interação especial e sem preço geral na tabela.

**Regra EN.** A power with a special interaction and no general table price.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Preserva a cláusula específica da peça e seu texto, sem impor esquema universal.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="poderes-warning"></a>

## Alerta · Warning

**Fonte.** Alpha 5, pp. 102 · valores em ouro 7500. [Catálogo da aplicação](../../../packages/rulebook/src/relic-powers.ts)

**Regra PT.** O ser vinculado não pode ser surpreendido e acorda se houver inimigos Próximos.

**Regra EN.** The Bound Being cannot be surprised and wakes if foes are Near.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. As demais opções de Inventário são anotação ou poderes tipados compatíveis.

**Avaliação.** Surpresa, presença próxima e despertar são circunstâncias da cena.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.


## Mapa das 101 linhas de Alpha 5

Cada linha impressa com valor definido, especial ou em branco foi conciliada com um poder. As famílias Ace, Bane, Bonus, Cursed, Movement, Protection e as demais rubricas da tabela agrupam regras. Os valores do catálogo, em ouro, coincidem com os impressos. O problema de Capacidade é a interpretação do campo unitário como número de Graus disponíveis. [Correção proposta](owner-review.md#r4)

| Origem | Nome impresso EN | Poder no catálogo PT · EN | Valor impresso | Valor no catálogo |
|---|---|---|---|---|
| p. 100 | Cleave | [Maestria · Golpe Amplo · Ace · Cleave](poderes.md#poderes-ace-cleave) | 2000g | 2000 |
| p. 100 | Defense | [Maestria · Defesa · Ace · Defense](poderes.md#poderes-ace-defense) | 2000g | 2000 |
| p. 100 | Grapple | [Maestria · Agarrar · Ace · Grapple](poderes.md#poderes-ace-grapple) | 2000g | 2000 |
| p. 100 | Keen | [Maestria · Afiada · Ace · Keen](poderes.md#poderes-ace-keen) | 2000g | 2000 |
| p. 100 | Thrown | [Maestria · Arremessável · Ace · Thrown](poderes.md#poderes-ace-thrown) | 2000g | 2000 |
| p. 100 | Vicious | [Maestria · Brutal · Ace · Vicious](poderes.md#poderes-ace-vicious) | 2000g | 2000 |
| p. 100 | Niche | [Flagelo · Bane](poderes.md#poderes-bane) | 500g | 500 |
| p. 100 | Specific | [Flagelo · Bane](poderes.md#poderes-bane) | 2000g | 2000 |
| p. 100 | General | [Flagelo · Bane](poderes.md#poderes-bane) | 5000g | 5000 |
| p. 100 | Armor +1 | [Bônus à Armadura · Armor Bonus](poderes.md#poderes-armor-bonus) | 100g | 100 |
| p. 100 | Armor +2 | [Bônus à Armadura · Armor Bonus](poderes.md#poderes-armor-bonus) | 5000g | 5000 |
| p. 100 | Armor +3 | [Bônus à Armadura · Armor Bonus](poderes.md#poderes-armor-bonus) | 50000g | 50000 |
| p. 100 | Protection +1 | [Bônus às Resistências · Protection Bonus](poderes.md#poderes-protection-bonus) | 10000g | 10000 |
| p. 100 | Protection +2 | [Bônus às Resistências · Protection Bonus](poderes.md#poderes-protection-bonus) | 100000g | 100000 |
| p. 100 | Protection +3 | [Bônus às Resistências · Protection Bonus](poderes.md#poderes-protection-bonus) | 1000000g | 1000000 |
| p. 100 | Trinket +1 | [Bônus ao Foco · Trinket Bonus](poderes.md#poderes-trinket-bonus) | 200g | 200 |
| p. 100 | Trinket +2 | [Bônus ao Foco · Trinket Bonus](poderes.md#poderes-trinket-bonus) | 2500g | 2500 |
| p. 100 | Trinket +3 | [Bônus ao Foco · Trinket Bonus](poderes.md#poderes-trinket-bonus) | 10000g | 10000 |
| p. 100 | Weapon +1 | [Bônus de arma · Weapon Bonus](poderes.md#poderes-weapon-bonus) | 100g | 100 |
| p. 100 | Weapon +2 | [Bônus de arma · Weapon Bonus](poderes.md#poderes-weapon-bonus) | 1250g | 1250 |
| p. 100 | Weapon +3 | [Bônus de arma · Weapon Bonus](poderes.md#poderes-weapon-bonus) | 5000g | 5000 |
| p. 100 | Anger | [Maldição · Ira · Cursed · Anger](poderes.md#poderes-anger-curse) | — | — |
| p. 100 | Cowardice | [Maldição · Covardia · Cursed · Cowardice](poderes.md#poderes-cowardice-curse) | — | — |
| p. 100 | Doom | [Maldição · Sorte funesta · Cursed · Doom](poderes.md#poderes-doom-curse) | — | — |
| p. 100 | Gullibility | [Maldição · Credulidade · Cursed · Gullibility](poderes.md#poderes-gullibility-curse) | — | — |
| p. 100 | Vulnerability -1 | [Maldição · Vulnerabilidade · Cursed · Vulnerability](poderes.md#poderes-vulnerability-curse) | — | — |
| p. 100 | Vulnerability -2 | [Maldição · Vulnerabilidade · Cursed · Vulnerability](poderes.md#poderes-vulnerability-curse) | — | — |
| p. 100 | Vulnerability -3 | [Maldição · Vulnerabilidade · Cursed · Vulnerability](poderes.md#poderes-vulnerability-curse) | — | — |
| p. 100 | Weakness -1 | [Maldição · Fraqueza · Cursed · Weakness](poderes.md#poderes-weakness-curse) | — | — |
| p. 100 | Weakness -2 | [Maldição · Fraqueza · Cursed · Weakness](poderes.md#poderes-weakness-curse) | — | — |
| p. 100 | Weakness -3 | [Maldição · Fraqueza · Cursed · Weakness](poderes.md#poderes-weakness-curse) | — | — |
| p. 100 | Benediction | [Bênção lendária · Benediction](poderes.md#poderes-benediction) | 50000g | 50000 |
| p. 100 | Blasting | [Disparo mágico · Blasting](poderes.md#poderes-blasting) | 5000g | 5000 |
| p. 100 | Precision | [Precisão · Precision](poderes.md#poderes-precision) | 10000g | 10000 |
| p. 100 | Smite | [Castigo Sagrado · Smite](poderes.md#poderes-smite) | 25000g | 25000 |
| p. 100 | Soul Eater | [Devorar almas · Soul Eater](poderes.md#poderes-soul-eater) | 50000g | 50000 |
| p. 100 | Visceral | [Visceral · Visceral](poderes.md#poderes-visceral) | 25000g | 25000 |
| p. 100 | Vorpal | [Vorpal · Vorpal](poderes.md#poderes-vorpal) | 50000g | 50000 |
| p. 101 | Wish-Granting | [Conceder desejo · Wish-Granting](poderes.md#poderes-wish-granting) | 1000000g | 1000000 |
| p. 101 | Blinking | [Teletransporte · Blinking](poderes.md#poderes-blinking) | 2000g | 2000 |
| p. 101 | Climbing | [Escalada · Climbing](poderes.md#poderes-climbing) | 500g | 500 |
| p. 101 | Clinging | [Aderência · Clinging](poderes.md#poderes-clinging) | 2500g | 2500 |
| p. 101 | Displacement | [Deslocamento · Displacement](poderes.md#poderes-displacement) | 1000g | 1000 |
| p. 101 | Flying | [Voo · Flying](poderes.md#poderes-flying) | 5000g | 5000 |
| p. 101 | Jumping I | [Salto · Jumping](poderes.md#poderes-jumping) | 500g | 500 |
| p. 101 | Jumping II | [Salto · Jumping](poderes.md#poderes-jumping) | 2500g | 2500 |
| p. 101 | Jumping III | [Salto · Jumping](poderes.md#poderes-jumping) | 12500g | 12500 |
| p. 101 | Levitation | [Levitação · Levitation](poderes.md#poderes-levitation) | 500g | 500 |
| p. 101 | Swiftness I | [Rapidez · Swiftness](poderes.md#poderes-swiftness) | 250g | 250 |
| p. 101 | Swiftness II | [Rapidez · Swiftness](poderes.md#poderes-swiftness) | 1000g | 1000 |
| p. 101 | Swiftness III | [Rapidez · Swiftness](poderes.md#poderes-swiftness) | 5000g | 5000 |
| p. 101 | Waterwalk | [Andar sobre água · Waterwalk](poderes.md#poderes-waterwalk) | 500g | 500 |
| p. 101 | Webwalk | [Andar em teias · Webwalk](poderes.md#poderes-webwalk) | 500g | 500 |
| p. 101 | Niche | [Proteção contra tipos de ser · Protection against beings](poderes.md#poderes-type-protection) | 500g | 500 |
| p. 101 | Specific | [Proteção contra tipos de ser · Protection against beings](poderes.md#poderes-type-protection) | 2000g | 2000 |
| p. 101 | General | [Proteção contra tipos de ser · Protection against beings](poderes.md#poderes-type-protection) | 5000g | 5000 |
| p. 101 | Bravery | [Bravura · Bravery](poderes.md#poderes-bravery) | 150g | 150 |
| p. 101 | Clarity | [Clareza · Clarity](poderes.md#poderes-clarity) | 150g | 150 |
| p. 101 | Repulsing | [Repulsão · Repulsing](poderes.md#poderes-repulsing) | 150g | 150 |
| p. 101 | Resistance | [Resistência a dano · Resistance](poderes.md#poderes-damage-resistance) | 2500g | 2500 |
| p. 101 | Detection | [Detecção · Detection](poderes.md#poderes-detection) | 5000g | 5000 |
| p. 101 | Nightvision | [Visão no escuro · Nightvision](poderes.md#poderes-nightvision) | 100g | 100 |
| p. 101 | Echolocation | [Ecolocalização · Echolocation](poderes.md#poderes-echolocation) | 250g | 250 |
| p. 101 | Sense Life | [Sentir vida · Sense Life](poderes.md#poderes-sense-life) | 10000g | 10000 |
| p. 101 | Sense Valuables | [Sentir tesouros · Sense Valuables](poderes.md#poderes-sense-valuables) | 10000g | 10000 |
| p. 101 | Tremors | [Tremores · Tremors](poderes.md#poderes-tremors) | 1000g | 1000 |
| p. 101 | Telepathy | [Telepatia · Telepathy](poderes.md#poderes-telepathy) | 10000g | 10000 |
| p. 101 | True-Seeing | [Visão verdadeira · True-Seeing](poderes.md#poderes-true-seeing) | 20000g | 20000 |
| p. 101 | After-Image I | [Imagem residual · After-Image](poderes.md#poderes-after-image) | 500g | 500 |
| p. 101 | After-Image II | [Imagem residual · After-Image](poderes.md#poderes-after-image) | 2500g | 2500 |
| p. 101 | Ambassador | [Embaixador · Ambassador](poderes.md#poderes-ambassador) | 1250g | 1250 |
| p. 101 | Aqua Lung | [Pulmão aquático · Aqua Lung](poderes.md#poderes-aqua-lung) | 5000g | 5000 |
| p. 101 | Darkness I | [Escuridão · Darkness](poderes.md#poderes-darkness) | 500g | 500 |
| p. 101 | Darkness II | [Escuridão · Darkness](poderes.md#poderes-darkness) | 1250g | 1250 |
| p. 101 | Darkness III | [Escuridão · Darkness](poderes.md#poderes-darkness) | 5000g | 5000 |
| p. 101 | Burning I | [Incendiária · Burning](poderes.md#poderes-burning) | 4000g | 4000 |
| p. 102 | Burning II | [Incendiária · Burning](poderes.md#poderes-burning) | 15000g | 15000 |
| p. 102 | Burning III | [Incendiária · Burning](poderes.md#poderes-burning) | 64000g | 64000 |
| p. 102 | Holding (Rank) | [Capacidade · Holding](poderes.md#poderes-holding) | 200g | 200 |
| p. 102 | Infinite | [Infinito · Infinite](poderes.md#poderes-infinite) | 1000g | 1000 |
| p. 102 | Invisibility I | [Invisibilidade · Invisibility](poderes.md#poderes-invisibility) | 5000g | 5000 |
| p. 102 | Invisibility II | [Invisibilidade · Invisibility](poderes.md#poderes-invisibility) | 50000g | 50000 |
| p. 102 | Lifesteal I | [Roubo de vida · Lifesteal](poderes.md#poderes-lifesteal) | 1000g | 1000 |
| p. 102 | Lifesteal II | [Roubo de vida · Lifesteal](poderes.md#poderes-lifesteal) | 12500g | 12500 |
| p. 102 | Lifesteal III | [Roubo de vida · Lifesteal](poderes.md#poderes-lifesteal) | 50000g | 50000 |
| p. 102 | Loyalty | [Lealdade · Loyalty](poderes.md#poderes-loyalty) | 1000g | 1000 |
| p. 102 | Manasteal I | [Roubo de Mana · Manasteal](poderes.md#poderes-manasteal) | 5000g | 5000 |
| p. 102 | Manasteal II | [Roubo de Mana · Manasteal](poderes.md#poderes-manasteal) | 20000g | 20000 |
| p. 102 | Manasteal III | [Roubo de Mana · Manasteal](poderes.md#poderes-manasteal) | 50000g | 50000 |
| p. 102 | Moonlit I | [Luar · Moonlit](poderes.md#poderes-moonlit) | 500g | 500 |
| p. 102 | Moonlit II | [Luar · Moonlit](poderes.md#poderes-moonlit) | 1250g | 1250 |
| p. 102 | Moonlit III | [Luar · Moonlit](poderes.md#poderes-moonlit) | 5000g | 5000 |
| p. 102 | Piercing I | [Penetração · Piercing](poderes.md#poderes-piercing) | 150g | 150 |
| p. 102 | Piercing II | [Penetração · Piercing](poderes.md#poderes-piercing) | 1875g | 1875 |
| p. 102 | Piercing III | [Penetração · Piercing](poderes.md#poderes-piercing) | 7500g | 7500 |
| p. 102 | Store Spell | [Armazenar feitiço · Store Spell](poderes.md#poderes-store-spell) | Special | — |
| p. 102 | Radiant I | [Radiante · Radiant](poderes.md#poderes-radiant) | 2000g | 2000 |
| p. 102 | Radiant II | [Radiante · Radiant](poderes.md#poderes-radiant) | 5000g | 5000 |
| p. 102 | Radiant III | [Radiante · Radiant](poderes.md#poderes-radiant) | 20000g | 20000 |
| p. 102 | Unique | [Poder único · Unique](poderes.md#poderes-unique) | — | — |
| p. 102 | Warning | [Alerta · Warning](poderes.md#poderes-warning) | 7500g | 7500 |
