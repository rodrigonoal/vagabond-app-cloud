# Itens alquímicos, consumíveis, óleos e explosivos

[Índice](README.md) · [Cobertura mestra](coverage.md)

O catálogo executável contém 86 entradas. O Alpha 5 define 1 Espaço e uso único como padrões na p. 83. Óleos também podem revestir munições, quadrados ou Seres, enquanto o fluxo atual em Jogar cobre a cópia de uma arma na carga. Venenos de arma têm um término diferente dos óleos. As descrições individuais abaixo conservam a redação atual da aplicação. Os casos externalizados não autorizam ações automáticas sobre outro personagem. [Regras de uso](../../../packages/rulebook/src/magic.ts#L906) · [Perfis de dano e cura](../../../packages/rulebook/src/alchemy-effects.ts) · [Inventário e aplicação](../../../apps/web/src/sheet/ManualInventory.tsx) · [Potência](../../../apps/web/src/sheet/FormulaText.tsx)

<a id="alquimia-acid-basic"></a>

## Ácido básico · Acid, Basic

**Fonte.** Alpha 5, p. 83 · 50 p · 1 espaço(s) · Ácido · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O Alvo atingido sofre d6 de dano e fica Em Chamas (Cd4).

**Regra EN.** Corrosive liquid that eats away at matter. A Target hit with it takes d6 damage and is Burning (Cd4).

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dado de impacto entra no perfil de Frasco de Vidro com o bônus de Potência quando elegível.

**Avaliação.** Manter d6 ácido e a Potência no perfil. O Cd4 de Em Chamas é dano de condição separado do impacto.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Ácido básico. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-acid-defoliator"></a>

## Ácido desfolhante · Acid, Defoliator

**Fonte.** Alpha 5, p. 83 · 50 p · 1 espaço(s) · Ácido · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O alvo sofre d6 de dano. Se for feito de madeira ou plantas, também fica Em Chamas (Cd4), ignorando Imunidade a Ácido. Plantas naturais a distância Imediata do alvo morrem. Em um objeto de madeira que não seja Relíquia, o ácido destrói um círculo de 1 pé de diâmetro e 1 polegada de profundidade. Se for armadura, reduza a Armadura em 1 até o reparo. A peça é destruída ao chegar a 0. Se for arma, reduza o dado de dano em um tamanho até o reparo. A arma é destruída se o dado já era d4.

**Regra EN.** The target takes d6 damage. A target made of wood or plants also becomes Burning (Cd4), ignoring Acid Immunity. All natural plants Close to the target die. On a non-Relic wooden object, the acid destroys a circle 1 foot across and 1 inch deep. If it is armor, reduce Armor by 1 until repaired, destroying it at 0. If it is a weapon, shrink its damage die one size until repaired, destroying it if the die was already a d4.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dado de impacto entra no perfil de Frasco de Vidro com o bônus de Potência quando elegível.

**Avaliação.** Manter o impacto de d6. Imunidade ignorada, madeira, plantas, perda de Armadura e quebra de equipamento são decisão sobre o alvo externo.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Ácido desfolhante. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-acid-green-slime"></a>

## Ácido de lodo verde · Acid, Green Slime

**Fonte.** Alpha 5, p. 83 · 5 o · 1 espaço(s) · Ácido · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Contém um lodo verde: Primordial (Lodo) Médio, 2 DV (9 PV), Velocidade 0 pés (Aderência), linha de frente, Moral 12, 1 encontrado, visão às cegas (enxerga mesmo sob a condição Cego), Armadura 0, Imune a ácido e veneno, Fraco a frio e fogo e imune a Cego, Fadiga, Caído e Enjoado. Amorfo: pode entrar em espaço ocupado de apenas 1 polegada sem se espremer. Consumir (Fortitude): Seres em seu espaço ficam Em Chamas (2d8). Se morrerem assim, dissolvem-se e viram outro lodo verde. Doença Viva: luz solar, efeitos que encerram Enjoado e efeitos que matam bactérias matam o lodo.

**Regra EN.** Contains a green slime: Medium Primordial (Slime), 2 HD (9 HP), Speed 0 feet (Cling), Frontline, Morale 12, 1 appearing, Blindsight, Armor 0, Immune to Acid and Poison, Weak to Cold and Fire, and immune to Blinded, Fatigue, Prone, and Sickened. Amorphous: can Move in occupied spaces as small as 1 inch without squeezing. Consume (Endure): Beings in its space are Burning (2d8). If they die this way, they dissolve and become green slimes. Living Sick: Sunlight and any effect that ends Sickened or kills bacteria kills the slime.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** O frasco contém o perfil de Lodo Verde. A descrição inclui seus 2 DV, 9 PV e Consumir. Abrir o frasco não concede controle sobre a criatura.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-acid-oxidizing"></a>

## Ácido oxidante · Acid, Oxidizing

**Fonte.** Alpha 5, p. 83 · 50 p · 1 espaço(s) · Ácido · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O alvo sofre d6 de dano. Se for de metal, também fica Em Chamas (Cd4), ignorando Imunidade a Ácido. Em um objeto de metal que não seja Relíquia, o ácido destrói um círculo de 1 pé de diâmetro e 1 polegada de profundidade. Se for armadura, reduza a Armadura em 1 até o reparo. A peça é destruída ao chegar a 0. Se for arma, reduza o dado de dano em um tamanho até o reparo. A arma é destruída se o dado já era d4.

**Regra EN.** The target takes d6 damage. A metal target also becomes Burning (Cd4), ignoring Acid Immunity. On a non-Relic metal object, the acid destroys a circle 1 foot across and 1 inch deep. If it is armor, reduce Armor by 1 until repaired, destroying it at 0. If it is a weapon, shrink its damage die one size until repaired, destroying it if the die was already a d4.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dado de impacto entra no perfil de Frasco de Vidro com o bônus de Potência quando elegível.

**Avaliação.** Manter o impacto de d6. Redução de Armadura ou dado da arma depende de objeto metálico, condição de Relíquia e reparo do alvo.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Ácido oxidante. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-adhesive"></a>

## Adesivo · Adhesive

**Fonte.** Alpha 5, p. 83 · 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Prende um objeto de até 1 espaço a outra coisa até o adesivo ser removido.

**Regra EN.** Fastens an object of 1 Slot or less to something else until the adhesive is removed.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A capacidade de 1 Espaço já está explícita. Aderência entre objetos depende da adjudicação da cena.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-alchemists-fire"></a>

## Fogo alquímico · Alchemist's fire

**Fonte.** Alpha 5, p. 83 · 50 p · 1 espaço(s) · Explosivo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O alvo sofre d6 de dano e fica Em Chamas (d6) até que alguém gaste uma Ação para apagar o fogo.

**Regra EN.** The target takes d6 damage and becomes Burning (d6) until someone uses an Action to put out the fire.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dado de impacto entra no perfil de Frasco de Vidro com o bônus de Potência quando elegível.

**Avaliação.** A ficha prepara d6 de impacto. O d6 de Em Chamas subsequente permanece separado e é encerrado por Ação.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Fogo alquímico. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-alkahest"></a>

## Alcaeste · Alkahest

**Fonte.** Alpha 5, p. 83 · 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Derrame sobre ou dentro de um Item alquímico. Em 1 minuto, ele volta a ser seus materiais brutos.

**Regra EN.** When poured on or within an Alchemical Item, the item is reduced back to its raw materials after 1 Minute.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A transação genérica permite retirar o preparado e registrar materiais. A regra não fixa um rendimento universal equivalente à desmontagem de Artífice Arcano.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-antitoxin"></a>

## Antitoxina · Antitoxin

**Fonte.** Alpha 5, p. 83 · 50 p · 1 espaço(s) · Consumível · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Beba para encerrar o estado Enjoado causado por veneno.

**Regra EN.** Drink it to end the Sickened status caused by poison.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** O botão de retirar e Estados já permitem concluir o efeito. A origem por veneno precisa ser decidida na mesa antes de retirar Enjoado.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-candle-basic"></a>

## Vela alquímica básica · Candle, Basic

**Fonte.** Alpha 5, p. 83 · 1 c · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Emite Luz a distância Imediata por 1 hora.

**Regra EN.** Casts light out to Close for 1 Hour.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A luz imediata não altera valores próprios de Jogar. A unidade pode ser retirada ao acender.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-candle-calming"></a>

## Vela calmante · Candle, Calming

**Fonte.** Alpha 5, p. 83 · 2 o 50 p · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Emite Luz a distância Imediata por 1 hora. Um aroma fresco preenche a área iluminada. Seres na Luz têm Vantagem em Testes de Resistência contra Em Fúria ou Amedrontado.

**Regra EN.** Casts light out to Close for 1 Hour. The air in the Light is filled with a fresh, crisp odor. Those in its Light gain Favor on Saves against Berserk or Frightened.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** O jogador já consegue marcar Vantagem quando o teste ocorre na luz e contra Em Fúria ou Amedrontado.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-candle-insectbane"></a>

## Vela repelente · Candle, Insectbane

**Fonte.** Alpha 5, p. 83 · 1 p · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Emite Luz a distância Imediata por 1 hora. Insetos agem como se estivessem Amedrontados enquanto estiverem na Luz.

**Regra EN.** Casts light out to Close for 1 Hour. Insects act as Frightened while within the light it sheds.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Amedrontado é aplicado a insetos presentes na iluminação, uma decisão de área e alvo externo.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-candle-restful"></a>

## Vela repousante · Candle, Restful

**Fonte.** Alpha 5, p. 84 · 2 o 50 p · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Emite luz a distância Imediata por 1 hora. Quem fizer uma Pausa sob essa luz tem Vantagem na próxima Resistência de Vontade da Jornada.

**Regra EN.** Sheds light out to Close for 1 Hour. A Being that takes a Breather in the light gains Favor on its next Will Save that Shift.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A Pausa e a próxima Resistência de Vontade são operações existentes; a posição sob a luz e o momento do próximo teste permanecem explícitos na mesa.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-clearbreath"></a>

## Respiração Limpa · Clearbreath

**Fonte.** Alpha 5, p. 84 · 50 p · 1 espaço(s) · Consumível · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Quem beber ganha Vantagem nas Resistências contra odores nocivos e gases por 1 hora.

**Regra EN.** The drinker has Favor on Saves against foul smells and gases for 1 Hour.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A Vantagem se limita a gases e odores nocivos. O rolador já recebe Vantagem por escolha.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-darksight-powder"></a>

## Pó da Visão no Escuro · Darksight Powder

**Fonte.** Alpha 5, p. 84 · 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Brilha para quem usa Visão no Escuro a distância Imediata. É invisível à visão normal e além dessa distância. Um frasco contém pó suficiente para escrever cerca de 10 palavras.

**Regra EN.** Can't be seen with normal vision or beyond Close. When viewed with Darksight, the powder glows. A vial contains enough powder to write roughly 10 words.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** O frasco cobre cerca de dez palavras. Visão no escuro, distância e inscrição são circunstâncias de mesa.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-dwarfblind-stone"></a>

## Pedra Ofuscante · Dwarfblind Stone

**Fonte.** Alpha 5, p. 84 · 2 o · 1 espaço(s) · Explosivo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Um Alvo atingido que tenha Visão no Escuro fica Cego (Cd6).

**Regra EN.** A hit Target with Darksight is Blinded (Cd6).

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** Tem gatilho de alvo atingido e Cd6 se o alvo tiver Visão no Escuro. Perfil de arremesso sem dano de impacto próprio, com condição externa manual.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Pedra Ofuscante. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-frigid-azote"></a>

## Azoto Frígido · Frigid Azote

**Fonte.** Alpha 5, p. 84 · 50 p · 1 espaço(s) · Explosivo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O alvo sofre d6 de dano e sua Velocidade cai à metade até o fim do próximo Turno dele.

**Regra EN.** The target takes d6 damage and its Speed is halved until the end of its next Turn.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dado de impacto entra no perfil de Frasco de Vidro com o bônus de Potência quando elegível.

**Avaliação.** A ficha prepara d6 de Frio. Reduzir pela metade a velocidade do alvo até o próximo turno dele fica na mesa.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Azoto Frígido. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-gravebane"></a>

## Fumaça Antimortos · Gravebane

**Fonte.** Alpha 5, p. 85 · 2 o · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** A fumaça obscurece a área a distância Próxima por 1 minuto ou até o vento dispersá-la. Mortos-Vivos na fumaça ficam Atordoados, ignorando Imunidade.

**Regra EN.** Smoke obscures the Near area for 1 Minute or until the wind disperses it. Undead in the smoke become Dazed, ignoring Immunity.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Nuvem, vento e Atordoado de Mortos-Vivos dentro dela não são efeitos no personagem que usa o item.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-holy-water"></a>

## Água benta · Holy Water

**Fonte.** Alpha 5, p. 85 · 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Mortos-Vivos e Seres Infernais atingidos sofrem d6 de dano e ficam Em Chamas (Cd4).

**Regra EN.** Undead and Hellspawn hit with it take d6 damage and are Burning (Cd4).

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dado de impacto entra no perfil de Frasco de Vidro com o bônus de Potência quando elegível.

**Avaliação.** A ficha prepara d6 e apresenta o texto, com dano restrito a Mortos-Vivos e Infernais. A confirmação não deve aplicar o dano a alvos inelegíveis.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Água benta. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-homunculus-soup"></a>

## Sopa de Homúnculo · Homunculus Soup

**Fonte.** Alpha 5, p. 85 · 7 o 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Cria um homúnculo (p. 120) sob controle de quem preparou a sopa. Ele usa a perícia Ofício da pessoa que o criou para os testes. Se o mesmo sangue for usado para criar outro homúnculo, o mais antigo morre.

**Regra EN.** Creates a homunculus (p. 120) under the maker’s control. It uses the maker’s Craft Skill for Checks. If another homunculus is made from the same maker’s blood, the oldest one dies.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** O beneficiário é quem preparou a sopa. Registrar voluntariamente um homúnculo próprio com Ofício; a condição do sangue precisa de confirmação externa.

**Implementar.** Após confirmação do uso próprio, usar os seletores de formas/criaturas existentes. Registrar a origem de item e deixar durações, troca e sangue sob decisão explícita. Precedente em Metamorfose, Invocar Animais e Inventário. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A5 a Sopa de Homúnculo. Ver [decisão conjunta](owner-review.md#a5).

<a id="alquimia-ice-skin"></a>

## Pele de Gelo · Ice Skin

**Fonte.** Alpha 5, p. 85 · 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Reveste um ser Médio ou menor e o protege do Frio Extremo por uma Jornada.

**Regra EN.** Coats a Medium or smaller Being and protects it from Bitter Cold for a Shift.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A proteção de Frio Extremo é ambiental. Não equivale a redução geral de dano de Frio.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-insect-repellent"></a>

## Repelente de insetos · Insect Repellent

**Fonte.** Alpha 5, p. 85 · 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Reveste um ser Médio ou menor por uma Jornada. Insetos a distância Próxima dele agem como se estivessem Amedrontados.

**Regra EN.** Coats a Medium or smaller Being for a Shift. Insects Near it act as Frightened.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** O revestimento de Ser por Jornada afeta insetos próximos. O seletor de revestimento de arma não representa esse caso.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-instant-rope"></a>

## Corda instantânea · Instant Rope

**Fonte.** Alpha 5, p. 85 · 2 o · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Ao derramar, o líquido do frasco vira uma corda de 50 pés por 1 minuto e depois se desfaz em pó.

**Regra EN.** When poured, the liquid in this flask instantly forms into a 50' rope for 1 Minute before crumbling to dust.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Corda temporária de 50 pés usada no cenário. O item não vira uma corda permanente no Inventário.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-instant-wall"></a>

## Parede instantânea · Instant Wall

**Fonte.** Alpha 5, p. 85 · 5 o · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Crie uma parede de 10 pés de comprimento e altura e 1 pé de espessura na orientação que escolher. Ela tem 20 PV e Armadura 2. Vira pó após 1 minuto ou ao ser destruída.

**Regra EN.** Creates a wall that is 10' in length and height, and 1' in width. The wall appears in the orientation of the user's choice. It has 20 HP and Armor: 2. The wall crumbles to dust after 1 Minute or if it is destroyed.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Dimensões, 20 PV e Armadura 2 descrevem o objeto externo. O jogador ou Mestre confirma posição, duração e destruição.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-levin-shell"></a>

## Cápsula elétrica · Levin Shell

**Fonte.** Alpha 5, p. 85 · 50 p · 1 espaço(s) · Explosivo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O alvo sofre d6 de dano e os demais seres a distância Imediata sofrem metade. Cada ser que sofrer esse dano fica Atordoado até o fim do próprio próximo Turno.

**Regra EN.** The target takes d6 damage and other Close Beings take half. Each Being that takes this damage is Dazed until the end of its next Turn.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dado de impacto entra no perfil de Frasco de Vidro com o bônus de Potência quando elegível.

**Avaliação.** A ficha prepara d6 de Choque para o alvo principal. Metade nos demais e Atordoado dependem da posição de cada alvo.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Cápsula elétrica. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-longbreath"></a>

## Fôlego Longo · Longbreath

**Fonte.** Alpha 5, p. 85 · 50 p · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora após inalar o conteúdo do frasco, o Ser pode prender a respiração indefinidamente enquanto não estiver Incapacitado.

**Regra EN.** For 1 Hour after inhaling the contents of the vial, the Being can hold its breath indefinitely while it's not Incapacitated.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Respiração enquanto capaz fica na mesa. O tempo e o gatilho de Incapacitado não precisam de botão próprio.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-oil-basic"></a>

## Óleo básico · Oil, Basic

**Fonte.** Alpha 5, p. 85 · 10 p · 1 espaço(s) · Óleo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Ao serem incendiados, os alvos ficam Em Chamas (Cd4, ou até o fogo ser apagado).

**Regra EN.** Once ignited, targets are Burning (Cd4, or until the fire is put out).

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dano de condição aparece no marcador de referência. Potência pode preparar o dado contextual. A aplicação em arma baixa uma unidade e grava a cópia e o efeito.

**Avaliação.** O revestimento por cópia funciona. O Cd4 só se aplica após ignição; não predefinir dano automático no teste da arma.

**Manter.** A ficha conserva o revestimento e seu texto na arma. Confirmar as condições sobre o alvo na mesa. Precedente em Revestimento por cópia e Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-oil-anointing"></a>

## Óleo de unção · Oil, Anointing

**Fonte.** Alpha 5, p. 85 · 50 p · 1 espaço(s) · Óleo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Armas cobertas com este óleo contam como Prateadas (p. 74).

**Regra EN.** Weapons coated in this oil count as Silvered (p. 74).

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. A aplicação em arma baixa uma unidade e grava a cópia e o efeito.

**Avaliação.** O óleo aparece como efeito na arma, sem integrar a propriedade Prateada ao mesmo modelo que Bênção ou material prateado.

**Implementar.** Reusar revestimento por cópia. Para prateamento, derivar a marca funcional já usada por Bênção. Para veneno, oferecer o registro de acerto apenas por confirmação e término por Jornada ou retirada manual. Precedente em Arma Imbuída, Bênção e Inventário. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A2 a Óleo de unção. Ver [decisão conjunta](owner-review.md#a2).

<a id="alquimia-oil-bladefire"></a>

## Óleo de lâmina flamejante · Oil, Bladefire

**Fonte.** Alpha 5, p. 85 · 50 p · 1 espaço(s) · Óleo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** A arma coberta emite luz a distância Próxima. Seus ataques deixam o alvo Em Chamas (Cd4, ou até o fogo ser apagado).

**Regra EN.** The coated weapon sheds Near light. Its attacks leave the target Burning (Cd4, or until the fire is put out).

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dano de condição aparece no marcador de referência. Potência pode preparar o dado contextual. A aplicação em arma baixa uma unidade e grava a cópia e o efeito.

**Avaliação.** O texto da arma registra luz e Em Chamas. A incidência no alvo e extinguir o fogo continuam manuais.

**Manter.** A ficha conserva o revestimento e seu texto na arma. Confirmar as condições sobre o alvo na mesa. Precedente em Revestimento por cópia e Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-oil-bloodletter"></a>

## Óleo sangrador · Oil, Bloodletter

**Fonte.** Alpha 5, p. 86 · 5 o · 1 espaço(s) · Óleo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O dano de ataques da arma coberta pode explodir quando acertar um ser com metade dos PV ou menos. Se explodir, os testes para rastrear esse ser recebem Vantagem.

**Regra EN.** Attacks with the coated weapon can Explode when they hit a Being at half HP or less. When they Explode, Checks to track that Being have Favor.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. A aplicação em arma baixa uma unidade e grava a cópia e o efeito.

**Avaliação.** O limiar de metade dos PV e a Vantagem de rastreio dependem do alvo. O rolador aceita explosão declarada manualmente.

**Manter.** A ficha conserva o revestimento e seu texto na arma. Confirmar as condições sobre o alvo na mesa. Precedente em Revestimento por cópia e Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-oil-crones-ire"></a>

## Óleo da Ira da Bruxa · Oil, Crone's Ire

**Fonte.** Alpha 5, p. 86 · 5 o · 1 espaço(s) · Óleo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O dano de ataques da arma coberta pode explodir ao ferir um ser capaz de Conjurar. Se explodir, a Concentração do alvo termina.

**Regra EN.** Damage from the coated weapon can Explode when it hurts a Being capable of Casting. An Explosion ends the target’s Focus.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. A aplicação em arma baixa uma unidade e grava a cópia e o efeito.

**Avaliação.** Conjuração do alvo, explosão e término da Concentração são consequência externa.

**Manter.** A ficha conserva o revestimento e seu texto na arma. Confirmar as condições sobre o alvo na mesa. Precedente em Revestimento por cópia e Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-oil-ghostflame"></a>

## Óleo de chama espectral · Oil, Ghostflame

**Fonte.** Alpha 5, p. 86 · 5 o · 1 espaço(s) · Óleo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Ataques da arma coberta ignoram a Imunidade a dano de seres incorpóreos, como fantasmas.

**Regra EN.** Attacks with the coated weapon ignore damage Immunity of incorporeal Beings such as ghosts.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. A aplicação em arma baixa uma unidade e grava a cópia e o efeito.

**Avaliação.** Ignorar a Imunidade de incorpóreos é uma qualificação do ataque, condicionada ao alvo. O texto aplicado à arma basta.

**Manter.** A ficha conserva o revestimento e seu texto na arma. Confirmar as condições sobre o alvo na mesa. Precedente em Revestimento por cópia e Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-oil-wyrmwound"></a>

## Óleo fere-dragão · Oil, Wyrmwound

**Fonte.** Alpha 5, p. 86 · 5 o · 1 espaço(s) · Óleo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Ataques da arma coberta recebem +2 de dano contra seres do tipo Dragão (Wyrm).

**Regra EN.** Attacks with the coated weapon gain +2 damage against Wyrms.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. A aplicação em arma baixa uma unidade e grava a cópia e o efeito.

**Avaliação.** O +2 depende de Dragão. Preservar o texto na arma em vez de incorporar +2 contra todo alvo.

**Manter.** A ficha conserva o revestimento e seu texto na arma. Confirmar as condições sobre o alvo na mesa. Precedente em Revestimento por cópia e Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-perfume"></a>

## Perfume · Perfume

**Fonte.** Alpha 5, p. 86 · 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Preenche a área a distância Imediata com uma fragrância.

**Regra EN.** Fills the Close area with a pleasant scent.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Fragrância na área é suficiente como referência, carga e gasto de unidade.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-poison-basic"></a>

## Veneno básico · Poison, Basic

**Fonte.** Alpha 5, p. 86 · 20 p · 1 espaço(s) · Veneno · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Afeta quem o ingerir ou for ferido por uma Arma coberta com ele. O Alvo fica Enjoado (dano de Cd4).

**Regra EN.** The Target is Sickened (Cd4 damage). Consumed: Affects Targets who consume it. Injury: Affects Targets who are injured with Weapons coated with it.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dano de condição aparece no marcador de referência. Potência pode preparar o dado contextual.

**Avaliação.** Há retirada da unidade e texto de ingestão. Falta registrar veneno na cópia da arma e encerrá-lo quando o jogador confirmar o primeiro acerto ou a Jornada.

**Implementar.** Reusar revestimento por cópia. Para prateamento, derivar a marca funcional já usada por Bênção. Para veneno, oferecer o registro de acerto apenas por confirmação e término por Jornada ou retirada manual. Precedente em Arma Imbuída, Bênção e Inventário. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A2 a Veneno básico. Ver [decisão conjunta](owner-review.md#a2).

<a id="alquimia-poison-deadly-nightshade"></a>

## Veneno de beladona · Poison, Deadly Nightshade

**Fonte.** Alpha 5, p. 86 · 2 o · 1 espaço(s) · Veneno · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Afeta quem o ingerir ou for ferido por uma Arma coberta com ele. O Alvo fica Enjoado (dano de Cd4). Se o Alvo tiver a maldição da Licantropia, remova-a.

**Regra EN.** The Target is Sickened (Cd4 damage) and, if it is cursed with Lycanthropy, the curse is removed. Consumed: Affects Targets who consume it. Injury: Affects Targets who are injured with Weapons coated with it.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Dano de condição aparece no marcador de referência. Potência pode preparar o dado contextual.

**Avaliação.** Mesmo ciclo de revestimento de Veneno básico. A decisão de remover Licantropia é externa ao inventário.

**Implementar.** Reusar revestimento por cópia. Para prateamento, derivar a marca funcional já usada por Bênção. Para veneno, oferecer o registro de acerto apenas por confirmação e término por Jornada ou retirada manual. Precedente em Arma Imbuída, Bênção e Inventário. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A2 a Veneno de beladona. Ver [decisão conjunta](owner-review.md#a2).

<a id="alquimia-poison-truth-serum"></a>

## Soro da verdade · Poison, Truth Serum

**Fonte.** Alpha 5, p. 86 · 2 o · 1 espaço(s) · Veneno · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O Alvo que o ingerir fica Enjoado (Cd8, incapaz de mentir de propósito).

**Regra EN.** The Target is Sickened (Cd8, can't willingly lie). Consumed: Affects Targets who consume it.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Ingestão é a única aplicação indicada. Enjoado, Cd8 e limitação de mentira são decididos para o alvo.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-anger-i"></a>

## Poção de Fúria I · Potion, Anger I

**Fonte.** Alpha 5, p. 86 · 2 o 50 p · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do Dado Regressivo (Cd4).

**Regra EN.** The consumer becomes Berserk for a number of Rounds equal to the roll of a Cd4 Countdown Die.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A ficha dispõe de estado Em Fúria e d4. Usar após determinar a duração Cd4, com saída manual.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-anger-ii"></a>

## Poção de Fúria II · Potion, Anger II

**Fonte.** Alpha 5, p. 86 · 25 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do Dado Regressivo (Cd6).

**Regra EN.** The consumer becomes Berserk for a number of Rounds equal to the roll of a Cd6 Countdown Die.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A ficha dispõe de estado Em Fúria e d6. Usar após determinar a duração Cd6, com saída manual.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-anger-iii"></a>

## Poção de Fúria III · Potion, Anger III

**Fonte.** Alpha 5, p. 86 · 250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do Dado Regressivo (Cd8).

**Regra EN.** The consumer becomes Berserk for a number of Rounds equal to the roll of a Cd8 Countdown Die.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A ficha dispõe de estado Em Fúria e d8. Usar após determinar a duração Cd8, com saída manual.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-clairaudience"></a>

## Poção de Clariaudiência · Potion, Clairaudience

**Fonte.** Alpha 5, p. 86 · 50 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, ouça o que Seres à sua escolha até distância Distante ouvem. Pedra densa e metal obstruem esse sentido.

**Regra EN.** For 1 Hour, the consumer can hear what other Beings of their choice within Far hear. This sense is obstructed by dense stone and metal.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A escolha de quem se ouve, a distância e a obstrução são situacionais.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-clairvoyance"></a>

## Poção de Clarividência · Potion, Clairvoyance

**Fonte.** Alpha 5, p. 86 · 125 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, veja o que outro Ser à sua escolha até distância Distante vê. Pedra densa e metal obstruem esse sentido.

**Regra EN.** For 1 Hour, the consumer can see what another Being of their choice within Far can see. This sense is obstructed by dense stone and metal.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A escolha de quem se observa, a distância e a obstrução são situacionais.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-control-beast"></a>

## Poção de Controle de Fera · Potion, Control Beast

**Fonte.** Alpha 5, p. 86 · 25 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Durante 1 hora, você pode usar uma Ação ou abrir mão do Movimento para tentar controlar um alvo do tipo indicado, mantendo Concentração. Ao iniciar a Concentração, faça uma Resistência de Vontade. Em caso de sucesso o alvo fica Enfeitiçado e sob seu controle enquanto durar o efeito. Ele se recusa a seguir ordens que causem dano a si mesmo. Tipo: Fera.

**Regra EN.** For 1 Hour, the drinker can use an Action or skip their Move and Focus to try to control a target of the listed type. Make a Will Save when Focus begins. On a pass, the target is Charmed and under their control for the duration. It refuses orders that would cause it to harm itself. Eligible type: Beast.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A Resistência de Vontade e Concentração são conhecidas. A fera externa e sua obediência ficam na mesa.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-control-person"></a>

## Poção de Controle de Pessoa · Potion, Control Person

**Fonte.** Alpha 5, p. 86 · 250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Durante 1 hora, você pode usar uma Ação ou abrir mão do Movimento para tentar controlar um alvo do tipo indicado, mantendo Concentração. Ao iniciar a Concentração, faça uma Resistência de Vontade. Em caso de sucesso o alvo fica Enfeitiçado e sob seu controle enquanto durar o efeito. Ele se recusa a seguir ordens que causem dano a si mesmo. Alvos: Anões, Elfos, Humanos e Goblins.

**Regra EN.** For 1 Hour, the drinker can use an Action or skip their Move and Focus to try to control a target of the listed type. Make a Will Save when Focus begins. On a pass, the target is Charmed and under their control for the duration. It refuses orders that would cause it to harm itself. Eligible type: Person (Dwarves, Elves, Humans, Goblins).

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Alvos são a lista de povos da poção; nenhum herói inimigo deve ser transferido automaticamente para Criaturas.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-control-monster"></a>

## Poção de Controle de Monstro · Potion, Control Monster

**Fonte.** Alpha 5, p. 86 · 1250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Durante 1 hora, você pode usar uma Ação ou abrir mão do Movimento para tentar controlar um alvo do tipo indicado, mantendo Concentração. Ao iniciar a Concentração, faça uma Resistência de Vontade. Em caso de sucesso o alvo fica Enfeitiçado e sob seu controle enquanto durar o efeito. Ele se recusa a seguir ordens que causem dano a si mesmo. Alvos: Dragões, Plantas, Gigantes e Mortos-Vivos.

**Regra EN.** For 1 Hour, the drinker can use an Action or skip their Move and Focus to try to control a target of the listed type. Make a Will Save when Focus begins. On a pass, the target is Charmed and under their control for the duration. It refuses orders that would cause it to harm itself. Eligible type: Monster (Plant, Giant, Undead, Wyrm).

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Alvos são Dragões, Plantas, Gigantes e Mortos-Vivos. Ordens e possibilidade do alvo ficam na mesa.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-esp"></a>

## Poção de Percepção Extrassensorial · Potion, ESP

**Fonte.** Alpha 5, p. 86 · 250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, ganhe Telepatia a distância Distante enquanto mantiver Concentração. Pedra densa e metal bloqueiam esse sentido.

**Regra EN.** For 1 Hour, gain Telepathy out to Far while Focusing. Dense stone and metal block this sense.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Preserva a referência da Telepatia e as barreiras de pedra/metal. Duração, alvos e conversas são decididos na mesa.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-diminution"></a>

## Poção de Diminuição · Potion, Diminution

**Fonte.** Alpha 5, p. 86 · 25 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, seu tamanho e os dados de dano dos seus ataques diminuem um tamanho.

**Regra EN.** For 1 Hour, the drinker’s size and attack damage dice each decrease one size.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** Duração de 1 hora; diminuição de tamanho e categoria dos dados exige um efeito com término único.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Diminuição. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-flying"></a>

## Poção de Voo · Potion, Flying

**Fonte.** Alpha 5, p. 87 · 1250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, ganhe Velocidade de Voo de 120 pés.

**Regra EN.** For 1 Hour, the consumer has a 120' Fly Speed.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** Voo de 120 pés é um modo novo de locomoção durante 1 hora. O modificador manual de velocidade não distingue Voo.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Voo. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-freedom"></a>

## Poção de Liberdade · Potion, Freedom

**Fonte.** Alpha 5, p. 87 · 250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, ganhe Imunidade a Contido e Paralisado.

**Regra EN.** For 1 Hour, the consumer is Immune to the Restrained and Paralyzed Statuses.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** As duas imunidades são conhecidas e o efeito dura 1 hora. Evitar confundir imunidade com remissão dos estados atuais.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-gaseous-form"></a>

## Poção de Forma Gasosa · Potion, Gaseous Form

**Fonte.** Alpha 5, p. 87 · 250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, o consumidor se torna uma nuvem de gás. Solta imediatamente tudo que tem equipado e não pode equipar nada, atacar nem Conjurar. Pode passar por frestas e é Imune ao dano de ataques feitos sem Relíquias.

**Regra EN.** For 1 Hour, the drinker becomes a cloud of gas. They immediately drop everything equipped and cannot equip anything, attack, or Cast. They can seep through cracks and are Immune to damage from attacks made without Relics.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Soltar equipamento, frestas e ataques de Relíquia exigem confirmação do jogador sobre o estado do mundo. Evitar desequipar automaticamente.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-giant-strength"></a>

## Poção de Força de Gigante · Potion, Giant Strength

**Fonte.** Alpha 5, p. 87 · 250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Aumenta em um tamanho o dado de dano dos ataques que não sejam à distância. Um ser só pode se beneficiar de uma dessas poções por vez.

**Regra EN.** Increases the damage die of attacks other than Ranged attacks by one size. A Being can benefit from only one of these potions at a time.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** Aumento de categoria apenas para dano de ataques que não sejam à distância; não alterar Força nem Defesa universalmente.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Força de Gigante. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-growth"></a>

## Poção de Crescimento · Potion, Growth

**Fonte.** Alpha 5, p. 87 · 175 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, você aumenta um tamanho e seus ataques ganham um dado de dano extra. Um ser só pode se beneficiar de uma dessas poções por vez.

**Regra EN.** For 1 Hour, you grow one size and your attacks gain one damage die. A Being can benefit from only one of these potions at a time.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** O efeito de 1 hora aumenta tamanho e quantidade de dados de ataque. Não é o efeito de aumentar categoria.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Crescimento. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-healing-i"></a>

## Poção de Cura I · Potion, Healing I

**Fonte.** Alpha 5, p. 87 · 2 o 50 p · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Recupere d6 + 1 PV ao beber.

**Regra EN.** The consumer regains d6 + 1 HP.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Potência pode preparar a rolagem de cura indicada; a alteração de PV é feita pelo jogador.

**Avaliação.** Perfil d6 + 1. Potência já preenche rolagem para Alquimista elegível; outros rolam e ajustam PV manualmente.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Cura I. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-healing-ii"></a>

## Poção de Cura II · Potion, Healing II

**Fonte.** Alpha 5, p. 87 · 25 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Recupere 2d6 + 2 PV ao beber.

**Regra EN.** The consumer regains 2d6 + 2 HP.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Potência pode preparar a rolagem de cura indicada; a alteração de PV é feita pelo jogador.

**Avaliação.** Perfil 2d6 + 2. Preservar multiplicidade, bônus de Potência apenas uma vez e limite de PV no beneficiário local.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Cura II. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-healing-iii"></a>

## Poção de Cura III · Potion, Healing III

**Fonte.** Alpha 5, p. 87 · 250 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Recupere 3d6 + 3 PV ao beber.

**Regra EN.** The consumer regains 3d6 + 3 HP.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Potência pode preparar a rolagem de cura indicada; a alteração de PV é feita pelo jogador.

**Avaliação.** Perfil 3d6 + 3. Preservar multiplicidade, bônus de Potência apenas uma vez e limite de PV no beneficiário local.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Cura III. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-invisibility"></a>

## Poção de Invisibilidade · Potion, Invisibility

**Fonte.** Alpha 5, p. 87 · 50 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Você e tudo que veste ou carrega ficam Invisíveis por até 1 hora. O efeito termina quando você ataca ou Conjura.

**Regra EN.** You and everything you wear or carry become Invisible for up to 1 Hour. The effect ends when you attack or Cast.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Estados já permite registrar Invisível. Ataque, Conjuração e o limite de 1 hora ficam sob encerramento manual.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-invulnerability-i"></a>

## Poção de Invulnerabilidade I · Potion, Invulnerability I

**Fonte.** Alpha 5, p. 87 · 20 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 minuto, ganhe +1 de Armadura e em Testes de Resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.

**Regra EN.** For 1 Minute, gain +1 to Armor and Saves. Afterward, you cannot benefit from another Invulnerability Potion for 1 Day.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** +1 à Armadura e às três Resistências por 1 minuto. A espera de um dia permanece declarada pelo jogador.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Invulnerabilidade I. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-invulnerability-ii"></a>

## Poção de Invulnerabilidade II · Potion, Invulnerability II

**Fonte.** Alpha 5, p. 87 · 500 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 minuto, ganhe +2 de Armadura e em Testes de Resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.

**Regra EN.** For 1 Minute, gain +2 to Armor and Saves. Afterward, you cannot benefit from another Invulnerability Potion for 1 Day.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** +2 à Armadura e às três Resistências por 1 minuto. Um único efeito deve encerrar os modificadores juntos.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Invulnerabilidade II. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-invulnerability-iii"></a>

## Poção de Invulnerabilidade III · Potion, Invulnerability III

**Fonte.** Alpha 5, p. 87 · 12500 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 minuto, ganhe +3 de Armadura e em Testes de Resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.

**Regra EN.** For 1 Minute, gain +3 to Armor and Saves. Afterward, you cannot benefit from another Invulnerability Potion for 1 Day.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** +3 à Armadura e às três Resistências por 1 minuto. Um único efeito deve encerrar os modificadores juntos.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Invulnerabilidade III. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-levitation"></a>

## Poção de Levitação · Potion, Levitation

**Fonte.** Alpha 5, p. 87 · 40 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, você pode subir ou descer pelo ar como se tivesse Voo.

**Regra EN.** For 1 Hour, you can ascend or descend through the air as if by Fly.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Subida e descida em vez de Voo lateral. Um bônus de velocidade genérico registraria o efeito errado.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-mana-i"></a>

## Poção de Mana I · Potion, Mana I

**Fonte.** Alpha 5, p. 87 · 7 o 50 p · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Recupere d6 + 1 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.

**Regra EN.** The consumer regains d6 + 1 Mana. They must regain Mana from a Rest before regaining Mana from one of these potions again.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** Perfil d6 + 1 Mana. Permitir registrar recuperação local, com uma permissão por Descanso para a família.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Mana I. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-mana-ii"></a>

## Poção de Mana II · Potion, Mana II

**Fonte.** Alpha 5, p. 87 · 15 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Recupere 2d6 + 2 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.

**Regra EN.** The consumer regains 2d6 + 2 Mana. They must regain Mana from a Rest before regaining Mana from one of these potions again.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** Perfil 2d6 + 2 Mana. A limitação é partilhada com os outros Graus, independentemente do frasco.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Mana II. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-mana-iii"></a>

## Poção de Mana III · Potion, Mana III

**Fonte.** Alpha 5, p. 87 · 50 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Recupere 3d6 + 3 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.

**Regra EN.** The consumer regains 3d6 + 3 Mana. They must regain Mana from a Rest before regaining Mana from one of these potions again.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** Perfil 3d6 + 3 Mana. A limitação é partilhada com os outros Graus; Potência de cura e dano não se aplica à Mana.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Mana III. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-polymorph"></a>

## Poção de Metamorfose · Potion, Polymorph

**Fonte.** Alpha 5, p. 87 · 70 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, transforme-se conforme Metamorfose. Use Velocidade, sentidos, Armadura, imunidades, fraquezas, Ações e habilidades da Fera. Mantenha seus PV e, quando possível, suas Ações e habilidades. Se você não souber que está bebendo a poção ou se não escolher uma forma, determine-a aleatoriamente. Role dois d6 para formar o d66: o primeiro indica a dezena. 11 sapo, 12 ovelha, 13 galinha, 14 raposa, 15 javali, 16 falcão, 21 cabra, 22 rato, 23 texugo, 24 polvo, 25 coelho, 26 coruja, 31 camelo, 32 cavalo, 33 lhama, 34 gato, 35 crocodilo, 36 vaca, 41 alce, 42 uapiti, 43 aranha gigante, 44 víbora, 45 lobo, 46 símio, 51 golfinho, 52 pombo, 53 tigre, 54 leão, 55 touro, 56 tubarão, 61 águia, 62 urso, 63 elefante, 64 caranguejo, 65 enguia elétrica, 66 tiranossauro.

**Regra EN.** The consumer transforms into a Beast for 1 Hour, as with Polymorph. Use the Beast’s Speed, Senses, Armor, immunities, weaknesses, Actions, and Abilities. Keep the consumer’s HP and, if possible, their Actions and Abilities. If they do not know they are drinking the potion or do not choose a form, roll d66: 11 toad, 12 sheep, 13 chicken, 14 fox, 15 boar, 16 hawk, 21 goat, 22 rat, 23 badger, 24 octopus, 25 rabbit, 26 owl, 31 camel, 32 horse, 33 llama, 34 cat, 35 crocodile, 36 cow, 41 moose, 42 elk, 43 giant spider, 44 viper, 45 wolf, 46 ape, 51 dolphin, 52 pigeon, 53 tiger, 54 lion, 55 bull, 56 shark, 61 eagle, 62 bear, 63 elephant, 64 crab, 65 electric eel, 66 tyrannosaurus.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** Metamorfose por 1 hora e tabela d66 já consultável. Origem do efeito é a poção, sem custo, amplificação ou perícia de Conjuração presumida.

**Implementar.** Após confirmação do uso próprio, usar os seletores de formas/criaturas existentes. Registrar a origem de item e deixar durações, troca e sangue sob decisão explícita. Precedente em Metamorfose, Invocar Animais e Inventário. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A5 a Poção de Metamorfose. Ver [decisão conjunta](owner-review.md#a5).

<a id="alquimia-potion-regeneration-i"></a>

## Poção de Regeneração I · Potion, Regeneration I

**Fonte.** Alpha 5, p. 88 · 5 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Quem consumir a poção recupera PV em quantidade igual à rolagem de um Dado Regressivo Cd4.

**Regra EN.** The consumer regains HP equal to the roll of a Cd4 Countdown Die.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Potência pode preparar a rolagem de cura indicada; a alteração de PV é feita pelo jogador.

**Avaliação.** Cd4. Potência oferece dado preparado para Alquimista; distinguir rolar a cura de avançar o Dado Regressivo.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Regeneração I. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-regeneration-ii"></a>

## Poção de Regeneração II · Potion, Regeneration II

**Fonte.** Alpha 5, p. 88 · 10 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Quem consumir a poção recupera PV em quantidade igual à rolagem de um Dado Regressivo Cd6.

**Regra EN.** The consumer regains HP equal to the roll of a Cd6 Countdown Die.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Potência pode preparar a rolagem de cura indicada; a alteração de PV é feita pelo jogador.

**Avaliação.** Cd6. Não converter a etiqueta do Dado Regressivo em contagem automática de tempo.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Regeneração II. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-regeneration-iii"></a>

## Poção de Regeneração III · Potion, Regeneration III

**Fonte.** Alpha 5, p. 88 · 100 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Quem consumir a poção recupera PV em quantidade igual à rolagem de um Dado Regressivo Cd8.

**Regra EN.** The consumer regains HP equal to the roll of a Cd8 Countdown Die.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. Potência pode preparar a rolagem de cura indicada; a alteração de PV é feita pelo jogador.

**Avaliação.** Cd8. Confirmar cada uso de cura e eventual redução do Dado Regressivo, com término explícito.

**Implementar.** Oferecer um fluxo comum de uso próprio com dado, bônus e confirmação explícita de gasto e de PV/Mana. Permitir rolagem física. Manter a variação de Potência e um único limite explícito da família Mana, reiniciado no Descanso. Precedente em Potência, recursos e confirmação de Conjuração. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A3 a Poção de Regeneração III. Ver [decisão conjunta](owner-review.md#a3).

<a id="alquimia-potion-cold-resistance"></a>

## Poção de Resistência a Frio · Potion, Cold Resistance

**Fonte.** Alpha 5, p. 88 · 25 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, você fica protegido contra o Frio Extremo, seus Testes de Resistência contra ataques e magia de frio recebem +2 e você reduz dano de frio recebido em 1 por dado de dano.

**Regra EN.** For 1 Hour, the consumer gains these benefits: • They aren't harmed by Blistering Cold. • They gain a +2 bonus to Saves against Cold-based attacks and magic. • They reduce any Cold damage they take by 1 per die used for the damage.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Frio extremo, Bônus numérico condicional e redução por dado se aplicam a contextos diferentes do alvo interno. Os valores já constam na ficha do item.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-fire-resistance"></a>

## Poção de Resistência a Fogo · Potion, Fire Resistance

**Fonte.** Alpha 5, p. 88 · 25 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, você fica protegido contra o Calor Sufocante, seus Testes de Resistência contra ataques e magia de fogo recebem +2 e você reduz dano de fogo recebido em 1 por dado de dano.

**Regra EN.** For 1 Hour, the consumer gains these benefits: • They aren't harmed by Sweltering Heat. • They gain a +2 bonus to Saves against Fire-based attacks and magic. • They reduce any Fire damage they take by 1 per die used for the damage.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Calor sufocante e redução por dado de Fogo. Não converter em +2 permanente para Resistências de qualquer origem.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-shock-resistance"></a>

## Poção de Resistência a Choque · Potion, Shock Resistance

**Fonte.** Alpha 5, p. 88 · 25 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, seus Testes de Resistência contra Atordoado, Paralisado, ataques e magia de choque recebem +2. Reduza dano de choque recebido em 1 por dado de dano.

**Regra EN.** For 1 Hour, the consumer gains these benefits: • They gain a +2 bonus to Saves against being Dazed, Paralyzed, and Shock-based attacks and magic. • They reduce any Shock damage they take by 1 per die used for the damage.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** +2 além de magia de Choque, também contra Atordoado/Paralisado. A decisão da fonte evita aumentar todas as Resistências.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-potion-speed-i"></a>

## Poção de Velocidade I · Potion, Speed I

**Fonte.** Alpha 5, p. 88 · 2 o 50 p · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, seu Velocidade aumenta em 5 pés.

**Regra EN.** For 1 Hour, the consumer’s Speed increases by 5 feet.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** +5 pés por 1 hora. A Velocidade já tem o mesmo consumidor que (Des)Acelerar.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Velocidade I. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-speed-ii"></a>

## Poção de Velocidade II · Potion, Speed II

**Fonte.** Alpha 5, p. 88 · 7 o 50 p · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, seu Velocidade aumenta em 10 pés.

**Regra EN.** For 1 Hour, the consumer’s Speed increases by 10 feet.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** +10 pés por 1 hora. Validar o grau antes de derivar a conversão métrica.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Velocidade II. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-potion-speed-iii"></a>

## Poção de Velocidade III · Potion, Speed III

**Fonte.** Alpha 5, p. 88 · 25 o · 1 espaço(s) · Poção · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Por 1 hora, seu Velocidade aumenta em 15 pés.

**Regra EN.** For 1 Hour, the consumer’s Speed increases by 15 feet.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** +15 pés por 1 hora. Remover o modificador da poção sem retirar outro efeito ativo de velocidade.

**Implementar.** Vincular o efeito próprio confirmado à mesma origem e término para velocidade, Armadura, Resistências e modificadores de ataque; o caso de Voo usa modo separado. Duração e exceções seguem confirmação do jogador. Precedente em Escudo Arcano, (Des)Acelerar e perfis de ataque. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A4 a Poção de Velocidade III. Ver [decisão conjunta](owner-review.md#a4).

<a id="alquimia-shriek-paste"></a>

## Pasta estridente · Shriek Paste

**Fonte.** Alpha 5, p. 88 · 50 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Cubra uma área de 5 pés de lado ou um Ser Médio ou menor por até 1 semana. Ao receber Luz até distância Próxima, a pasta se cristaliza rapidamente e solta um grito audível até 300 pés por 1 minuto. Se a luz sair do alcance, o grito cessa no fim do Turno. Depois, a pasta fica inerte.

**Regra EN.** The paste can coat either a 5' square area or a Medium or smaller Being for as long as 1 week. When light is shed Near the paste, the paste rapidly crystallizes and emits a shriek audible within 300' for 1 Minute. If the light moves out of range, the shriek ends at the end of the Turn. Afterward, the paste is inert.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Área, luz, alcance sonoro e duração em três escalas pertencem ao cenário externo.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-smelling-salts"></a>

## Sais aromáticos · Smelling Salts

**Fonte.** Alpha 5, p. 88 · 5 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Passe o líquido de cheiro forte sob o nariz de um Ser. Se estiver Inconsciente por sono, ele acorda de imediato.

**Regra EN.** This pungent fluid can be administered by wafting the contents under a Being's nose. If the Being is Unconscious from sleep, it immediately wakes up.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Acordar só se o efeito de sono causou Inconsciente. A interface de Estados já permite a retirada após adjudicação.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-smoke-stick"></a>

## Bastão de fumaça · Smokestick

**Fonte.** Alpha 5, p. 88 · 10 p · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Ao ar livre, produz uma coluna de fumaça de 10 pés de largura, visível a até 1 milha. Em local fechado, a fumaça preenche uma esfera de até 60 pés. A fumaça dura 1 minuto ou até o vento dispersá-la.

**Regra EN.** Outdoors it produces a 10-foot-wide column of smoke visible up to 1 mile away. Indoors it fills up to a 60-foot sphere. The smoke lasts 1 Minute or until the wind disperses it.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Formas interna e externa, vento e visibilidade são decisões do cenário.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-soap"></a>

## Sabonete · Soap

**Fonte.** Alpha 5, p. 88 · 2 c · 1 espaço(s) · Preparado · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Barra perfumada de gordura e óleo para banho.

**Regra EN.** Fragrant bar of fat and oil, used for bathing.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Uso de inventário e higiene, sem modificador persistente.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-splash-catalyst"></a>

## Catalisador de salpicos · Splash Catalyst

**Fonte.** Alpha 5, p. 88 · 2 o 50 p · 1 espaço(s) · Explosivo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Combine com outro item alquímico. Num ataque com a mistura, use o mesmo Teste de ataque contra tudo a distância Imediata do alvo.

**Regra EN.** Combine with another Alchemical Item. An attack using the mixture uses the same Attack Check against everything Close to the target.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Mistura e distribuição do mesmo teste entre alvos dependem da mesa. Não presumir segundo teste, área fixa ou custo em Mana.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-sunrod"></a>

## Bastão solar · Sunrod

**Fonte.** Alpha 5, p. 88 · 50 p · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Ao golpear a haste de ferro com ponta de ouro, ela emite Luz até distância Próxima por uma Jornada. A Luz a distância Imediata conta como luz solar.

**Regra EN.** This gold-tipped, iron rod glows brightly when struck. When you do, it sheds Light out to Near for a Shift, and the Light it sheds within Close is Sunlight.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A luz conta como solar só no anel imediato. Evitar estado global de luz solar na ficha.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-tanglefoot-bag"></a>

## Bolsa de Piche · Tanglefoot Bag

**Fonte.** Alpha 5, p. 88 · 50 p · 1 espaço(s) · Explosivo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O piche pegajoso da bolsa Agarra os alvos (p. 13). A bolsa não tem efeito debaixo d’água.

**Regra EN.** The bag’s sticky tar Grapples targets (p. 13). It has no effect underwater.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** O ataque aplica Agarrar, sem rolar dano próprio do preparado; a condição de estar sob água permanece manual.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Bolsa de Piche. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-thunderstone"></a>

## Pedra do trovão · Thunderstone

**Fonte.** Alpha 5, p. 88 · 50 p · 1 espaço(s) · Explosivo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Tudo a distância Próxima do alvo fica sem ouvir até o fim do próprio próximo Turno.

**Regra EN.** Everything Near the target is deafened until the end of its next Turn.

**Hoje · Parcial.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada. O efeito próprio do item é consultado na descrição.

**Avaliação.** O efeito afeta audição na área próxima ao alvo. Recuperar o teste do arremesso sem somar dano inexistente.

**Implementar.** Estender o perfil de arremesso do Frasco de Vidro e usar uma confirmação explícita, opcional e atômica de gasto de uma unidade. Para ataque de efeito puro, preparar apenas o Teste. Para impacto com dano, manter tipo, dado e Potência. Precedente em Ataques, Rolador e transação de óleo. Impacto, intrusão e esforço — Alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de A1 a Pedra do trovão. Ver [decisão conjunta](owner-review.md#a1).

<a id="alquimia-toothpaste"></a>

## Pasta de dente · Toothpaste

**Fonte.** Alpha 5, p. 84 · 5 p · 1 espaço(s) · categoria editorial sem subtipo · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** O valor é de 5 pratas por unidade e se aplicam as regras gerais dos Itens alquímicos.

**Regra EN.** The price is 5 silver per unit. General Alchemical Item rules apply.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Preço e unidade bastam; a regra geral de alquimia é aplicável.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-torch-basic"></a>

## Tocha básica · Torch, Basic

**Fonte.** Alpha 5, p. 84 · 1 p · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Emite Luz a distância Próxima por 1 hora.

**Regra EN.** Casts light out to Near for 1 Hour.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** O uso unitário e a descrição de luz são suficientes.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-torch-frigidflame"></a>

## Tocha de chama fria · Torch, Frigidflame

**Fonte.** Alpha 5, p. 89 · 2 o · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Emite luz lunar a distância Próxima por 1 hora. Sua chama conta como Frio em vez de Fogo.

**Regra EN.** Sheds moonlight out to Near for 1 Hour. Its flame counts as Cold instead of Fire.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Luar e Frio da chama podem importar a outro efeito. Evitar redefinir o tipo de todo ataque do personagem.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-torch-repel-beast"></a>

## Tocha de repelir fera · Torch, Repel Beast

**Fonte.** Alpha 5, p. 89 · 2 o · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** A chama carmesim inquieta Feras. Enquanto queimar, Feras na Luz ficam Amedrontadas até sofrerem dano. Depois disso, uma Fera não pode ficar Amedrontada desse modo por 1 dia. Emite Luz a distância Próxima por 1 hora.

**Regra EN.** A torch that burns with an unnaturally crimson flame that unsettles Beasts. While burning, Beasts in the Light it sheds are Frightened until they take damage. Afterwards, it can't be Frightened this way for 1 Day. The torch sheds light out to Near for 1 Hour.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** Iluminação, Feras afetadas, dano recebido e imunidade por um dia são condições de alvo externo.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-torch-sentry"></a>

## Tocha sentinela · Torch, Sentry

**Fonte.** Alpha 5, p. 89 · 5 o · 1 espaço(s) · Tocha · uso único. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Emite luz a distância Próxima por 1 hora. Tudo o que estiver Invisível fica visível sob essa luz.

**Regra EN.** Sheds light out to Near for 1 Hour. Invisible things become visible in the light.

**Hoje · Texto e controles genéricos.** Consulta de fórmula e registro de compra/carga. O inventário permite retirar explicitamente uma unidade carregada.

**Avaliação.** A luz revela Invisíveis na área. Não equivale a remover o estado das fichas.

**Deixar manual.** A regra individual e o controle genérico bastam para executar na mesa. Precedente em Inventário, Estados, Referência ou Rolador. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="alquimia-tindertwig"></a>

## Graveto de ignição · Torch, Tindertwig

**Fonte.** Alpha 5, p. 89 · 50 p · 1 espaço(s) · Tocha · reutilizável. [Catálogo PT](../../../packages/rulebook/src/magic.ts) · [Catálogo EN](../../../packages/rulebook/src/magic-en.ts)

**Regra PT.** Emite luz a distância Próxima. A tocha não se apaga por se consumir e pode ser reutilizada.

**Regra EN.** Sheds Near light. The torch does not burn out and can be reused.

**Hoje · Implementado.** Consulta de fórmula e registro de compra/carga. Inventário mantém o item reutilizável e sua descrição.

**Avaliação.** O catálogo marca uso repetido. A retirada rápida dos consumíveis não deve aparecer para este item.

**Manter.** Preservar o registro atual. Precedente em Inventário e Referência. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.
