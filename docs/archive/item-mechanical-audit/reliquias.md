# Relíquias nomeadas

[Índice](README.md) · [Cobertura mestra](coverage.md)

Os efeitos de referência, reconhecimento no inventário, Vínculo e execução de um poder são camadas distintas. Bônus e Graus já passaram pela implementação aprovada de Midas. A auditoria trata as partes que ainda faltam e preserva exceções externas. [Referência](../../../apps/web/src/sheet/GmMagicItemLibrary.tsx) · [Inventário e Vínculo](../../../packages/domain/src/sheet-inventory.ts) · [Efeitos derivados](../../../packages/domain/src/gear.ts) · [Midas](../play-mechanical-audit/implementation.md)

<a id="reliquias-alchemists-beaker"></a>

## Béquer do alquimista · Alchemist's Beaker

**Fonte.** Alpha 5, pp. 102 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** No ritual de Vínculo, forneça até três itens alquímicos comuns. O béquer fornece um uso diário de cada item. Vale 3.000 ouros.

**Regra EN.** Provide up to three non-Relic Alchemical Items during the Bonding Ritual. The beaker supplies one use of each item per day. Worth 3,000 gold.

**Hoje · Ausente em estado por cópia.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Até três usos diários de itens escolhidos no Vínculo. Reusar escolha de fórmula e usos por opção. Encerrar ou repor só por confirmação do jogador.

**Implementar.** Usar um contador por cópia só para recursos efetivamente recorrentes. Vincular débito e efeito à confirmação. Término e reposição vêm do jogador. Precedente em Inventário, contadores de recurso e confirmação de Conjuração. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R2 a Béquer do alquimista. Ver [decisão conjunta](owner-review.md#r2).

<a id="reliquias-armor-of-vulnerability"></a>

## Armadura da vulnerabilidade · Armor of Vulnerability

**Fonte.** Alpha 5, pp. 102 · Vínculo, Amaldiçoada. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Em vez de conceder Armadura, aumenta o dano de ataques recebidos pelo grau da maldição, de 1 a 3. Identificação revela o bônus de sinal oposto. Romper o Vínculo exige quebrar a maldição. Valores por grau de 150, 600 ou 2.400 ouros.

**Regra EN.** Instead of granting Armor, increases incoming attack damage by its curse rank, from 1 to 3. Identification shows the opposite positive bonus. Breaking the Bond requires removing the curse. Values by rank are 150, 600 or 2,400 gold.

**Hoje · Parcial no modelo atual.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** A maldição substitui a proteção por vulnerabilidade a ataques, com vínculo que exige remoção da maldição. Guardar o grau e evidenciar o efeito; aplicação de dano recebido segue manual.

**Implementar opcionalmente.** Estender o modelo por tipo de Poder e sua elegibilidade, consumindo os valores conhecidos no perfil adequado. Tratar os gatilhos ou efeitos fora da tabela como manuais. Precedente em Relíquias tipadas, Vínculo, Armadura e capacidade. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R4 a Armadura da vulnerabilidade. Ver [decisão conjunta](owner-review.md#r4-malicoes).

<a id="reliquias-bag-of-devouring"></a>

## Bolsa devoradora · Bag of Devouring

**Fonte.** Alpha 5, pp. 102 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Qualquer coisa que permanecer 1 hora no volume interno de 1 pé de lado desaparece.

**Regra EN.** Anything left for 1 Hour inside its 1-foot cube of interior space vanishes.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Volume interno e desaparecimento após 1 hora são narrativa. Não apagar objetos salvos automaticamente.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-bag-of-holding"></a>

## Bolsa de capacidade · Bag of Holding

**Fonte.** Alpha 5, pp. 102 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Ocupa 1 espaço e comporta até 5 espaços de itens que não contam na carga de quem a transporta. Valor 1.000 ouros.

**Regra EN.** Occupies 1 Slot and holds up to 5 Slots of items that do not count against the carrier’s load. Value 1,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Ocupa 1 Espaço e isenta até 5 espaços de conteúdo. Se usar capacidade derivada, exigir que o conteúdo seja registrado e preservar o peso real fora da bolsa.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Bolsa de capacidade. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-black-wing"></a>

## Asa negra · Black Wing

**Fonte.** Alpha 5, pp. 103 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** O ser vinculado tem Visão no Escuro. Com a Ação Usar, extingue a luz não mágica a distância Próxima por 1 minuto. Vale 1.350 ouros.

**Regra EN.** The Bound Being gains Darksight. Use it to put out Near nonmagical light for 1 Minute. Worth 1,350 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Perfil de besta leve e Visão no Escuro quando vinculada são equipáveis. Extinguir a luz próxima permanece ação de cenário.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Asa negra. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-blink-dagger"></a>

## Adaga do salto espacial · Blink Dagger

**Fonte.** Alpha 5, pp. 103 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Gaste uma Ação ou abra mão do Movimento para se teleportar até a adaga a alcance Distante. Ela pode retornar à sua mão quando quiser, sem Ação. Valor 3.000 ouros.

**Regra EN.** Use an Action or skip your Move to teleport to the dagger within Far. It can return to your hand whenever desired without an Action. Value 3,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Preservar os dados da adaga e Vínculo. A devolução é semelhante à Adaga Ritual, mas o teletransporte depende de alcance e posição.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Adaga do salto espacial. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-boots-of-levitation"></a>

## Botas de levitação · Boots of Levitation

**Fonte.** Alpha 5, pp. 103 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Permitem voar para cima ou para baixo, usando a Velocidade do portador, sem deslocamento lateral. Valor 500 ouros.

**Regra EN.** Let the wearer Fly up or down at their Speed, without lateral flight. Value 500 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Deslocamento vertical tem regra própria. Não conceder Voo lateral nem alterar a Velocidade base.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-boots-of-the-hare"></a>

## Botas da lebre · Boots of the Hare

**Fonte.** Alpha 5, pp. 103 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Elevam Velocidade inferior a 30 pés até esse mínimo e triplicam a distância de saltos horizontais. Valor 2.500 ouros.

**Regra EN.** Raise Speed below 30 feet to that minimum and triple horizontal jump distance. Value 2,500 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Mínimo de 30 pés pode ser derivado enquanto vestida. Os saltos são resolvidos na mesa com o multiplicador à vista.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Botas da lebre. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-boots-of-the-spider"></a>

## Botas da aranha · Boots of the Spider

**Fonte.** Alpha 5, pp. 103 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Concedem Aderência. O portador ignora terreno difícil de teias e não fica Contido por teias ou filamentos. Valor 3.000 ouros.

**Regra EN.** Grant Cling. The wearer ignores difficult terrain caused by webs and cannot be Restrained by webs or filaments. Value 3,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Aderência é modalidade definida. Teias e imunidade a Contido só valem para a origem indicada.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Botas da aranha. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-broom-of-flying"></a>

## Vassoura voadora · Broom of Flying

**Fonte.** Alpha 5, pp. 103 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Vassoura animada com Voo de 30 pés que obedece ao ser vinculado. Valor 1.000 ouros.

**Regra EN.** An animated broom with 30-foot Fly Speed that obeys its Bound Being. Value 1,000 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** É um item animado e sua operação pode ficar como anotação de transporte. Voo 30 pés não altera todo o movimento a pé.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-cloak-of-displacement"></a>

## Manto de deslocamento · Cloak of Displacement

**Fonte.** Alpha 5, pp. 103 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Armadura leve. Quem fizer um ataque que depende de visão contra o portador é tratado como Vulnerável. Valor 1.000 ouros.

**Regra EN.** Light Armor. A sight-dependent attacker is treated as Vulnerable when attacking the wearer. Value 1,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** A armadura leve pode usar o perfil equipado existente. Vulnerável de atacantes depende de visão.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Manto de deslocamento. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-cloak-of-invisibility"></a>

## Manto de invisibilidade · Cloak of Invisibility

**Fonte.** Alpha 5, pp. 103 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Armadura leve. Use uma Ação ou abra mão do Movimento para ficar Invisível até depois da próxima Ação. Valor 5.000 ouros.

**Regra EN.** Light Armor. Use an Action or skip your Move to become Invisible until after your next Action. Value 5,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Derivar armadura leve. Estados já registra Invisível quando o jogador aciona o poder; a próxima Ação indica o fim.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Manto de invisibilidade. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-cube-of-force"></a>

## Cubo de força · Cube of Force

**Fonte.** Alpha 5, pp. 103 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Possui 36 cargas renovadas por dia e cria uma barreira Imediata que acompanha seu portador. Na ativação e por Rodada, as faces custam 1 para gases e vento, 2 para matéria inanimada, 3 para seres, 4 para magia ou 6 para tudo. A sexta face desativa. Outros efeitos custam 1 carga por dado de dano. Valor 2.000 ouros.

**Regra EN.** Has 36 charges renewed daily and makes a Close barrier that follows its holder. On activation and per Round, the sides cost 1 for gas and wind, 2 for nonliving matter, 3 for Beings, 4 for magic or 6 for everything. The sixth side deactivates it. Other effects cost 1 charge per damage die. Value 2,000 gold.

**Hoje · Ausente em estado por cópia.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** 36 cargas com custos por face e por dado de ataque. Somente custos confirmados pelo jogador, com reposição diária explícita.

**Implementar.** Usar um contador por cópia só para recursos efetivamente recorrentes. Vincular débito e efeito à confirmação. Término e reposição vêm do jogador. Precedente em Inventário, contadores de recurso e confirmação de Conjuração. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R2 a Cubo de força. Ver [decisão conjunta](owner-review.md#r2).

<a id="reliquias-decanter-of-endless-water"></a>

## Jarro de água infinita · Decanter of Endless Water

**Fonte.** Alpha 5, pp. 103 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Produz água doce ou salgada por comando. A vazão por Rodada pode ser 1 galão em fio, 5 em fonte ou 30 em jato de alcance Próximo. Para resistir ao empurrão do jato, o portador testa Fortitude ou cai. Valor 1.000 ouros.

**Regra EN.** A command produces fresh or salt water. The flow per Round can be 1 gallon as a stream, 5 as a fountain or 30 as a line out to Near. The wielder makes an Endure Save against the geyser’s shove or falls Prone. Value 1,000 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Fluxo, espaço e Fortitude em reação ao jato são circunstâncias do cenário. Não rastrear volume de água na ficha.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-deck-of-many-things"></a>

## Baralho das muitas coisas · Deck of Many Things

**Fonte.** Alpha 5, pp. 104 · Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Baralho de 22 cartas sem preço definido. Cada ser pode tirar até quatro e recebe os efeitos correspondentes. As cartas retornam ao baralho conforme a regra geral e as exceções da tabela.

**Regra EN.** A priceless 22-card deck. A Being may draw up to four and receives their effects. Cards return to the deck except where an entry says otherwise.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** O sorteador de cartas comum não aplica efeitos da Relíquia. A tabela de resultados e o sorteio genérico já permitem adjudicar as cartas, seus retornos e consequências especiais.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-dyrnwyn"></a>

## Dyrnwyn · Dyrnwyn

**Fonte.** Alpha 5, pp. 104 · Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Espada longa prateada com +2 de dano e um dado adicional contra Infernais e Mortos-Vivos. Alvos acertados ficam Em Chamas (Cd4), ignorando Imunidade. Vale 28.250 ouros.

**Regra EN.** A Silvered longsword with +2 damage and an extra die against Hellspawn and Undead. Targets hit become Burning (Cd4), ignoring Immunity. Worth 28,250 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Ligar espada longa, bônus +2 e Prateada ao item. Dado contra Infernais/Mortos-Vivos e Em Chamas têm alvos externos.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Dyrnwyn. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-elven-chain"></a>

## Cota de malha élfica · Elven Chain

**Fonte.** Alpha 5, pp. 104 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Armadura média de mitral que concede +1 à Armadura enquanto equipada. Valor 2.100 ouros.

**Regra EN.** Medium mythral armor that gives +1 Armor while equipped. Value 2,100 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Armadura média de mitral com +1 próprio. Compor material e Bônus estrutural antes de recalcular Midas.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Cota de malha élfica. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-golden-needle"></a>

## Agulha dourada · Golden Needle

**Fonte.** Alpha 5, pp. 104 · Consumível. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Toque um ser petrificado com a ponta para desfazer a maldição. A agulha se funde à pedra. Valor 50 ouros.

**Regra EN.** Touch a petrified Being with the tip to end the curse. The needle melts into the stone. Value 50 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** A retirada manual de uma unidade acompanha a decisão de desfazer a petrificação de outro Ser.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-harpys-cloak"></a>

## Manto da harpia · Harpy's Cloak

**Fonte.** Alpha 5, pp. 104 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Armadura leve com +1 de Armadura. As penas atacam como adagas +1, voltam a ser penas comuns após o ataque e são repostas instantaneamente. Valor 1.150 ouros.

**Regra EN.** Light Armor with +1 Armor. Its feathers can attack as +1 daggers, become ordinary feathers after the attack and regrow immediately. Value 1,150 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Bônus de Armadura +1 e ataque concedido de pena como adaga +1. Um perfil de ataque da peça evita registrar adagas consumíveis fictícias.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Manto da harpia. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-helm-of-telepathy"></a>

## Elmo de telepatia · Helm of Telepathy

**Fonte.** Alpha 5, pp. 105 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Concede Telepatia até alcance Distante e exige Concentração. Valor 10.000 ouros.

**Regra EN.** Grants Telepathy out to Far and requires Focus. Value 10,000 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Alcance e manutenção de Concentração são suficientes na referência. Contato mental e alvo são externos.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-loyalty-shield"></a>

## Escudo leal · Loyalty Shield

**Fonte.** Alpha 5, pp. 105 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Escudo padrão com +1 no dado de dano. O ser vinculado pode fazê-lo voltar quando quiser, sem gastar Ação. Vale 1.000 ouros.

**Regra EN.** A standard shield with +1 to its damage die. The Bound Being can will it to return without an Action. Worth 1,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Escudo de Defesa, bônus +1 e retorno vinculado. Reusar a semântica de Lealdade da Adaga Ritual.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Escudo leal. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-magistaff"></a>

## Cajado arcano · Magistaff

**Fonte.** Alpha 5, pp. 105 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Num ritual, grave uma Conjuração que você conhece e consegue realizar. Sua Mana máxima diminui pelo custo registrado até o Vínculo acabar. Com o cajado equipado, o ser vinculado pode repetir a Conjuração com o teste e a dificuldade de quem a gravou, depois rola Cd4 para determinar se o poder se esgota. O poder volta após um dia. Vale 15.000 ouros.

**Regra EN.** Use a Ritual to store a Casting you know and can perform. Your Max Mana drops by its cost until the Bond ends. The Bound wielder can repeat the Casting with the original caster’s Check and Difficulty, then rolls Cd4 to see if the power is depleted. The power returns after a day. Worth 15,000 gold.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Preservar a configuração e a perícia de quem grava. Debitar Mana máxima enquanto vinculado e retirar o débito ao romper o Vínculo. Esgotamento Cd4 é declarado.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Cajado arcano. Ver [decisão conjunta](owner-review.md#r3).

<a id="reliquias-moonlit-blade"></a>

## Lâmina de luar · Moonlit Blade

**Fonte.** Alpha 5, pp. 105 · Vínculo, Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Espada grande com +3 de dano e luar a alcance Próximo. Pode atacar um alvo Próximo com arco de luar, anulando o benefício de Invisível e restaurando a forma original do alvo metamorfoseado. A iluminação dura uma Rodada. Valor 25.000 ouros.

**Regra EN.** A greatsword with +3 damage that sheds Moonlight out to Near. A Moonlight arc can hit a Near Target, negating Invisible and restoring a shapeshifted Target’s original form. The light lasts one Round. Value 25,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Espada grande +3 como base. O arco e a revelação do alvo ficam na mesa.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Lâmina de luar. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-necklace-of-adaptation"></a>

## Colar dos abismos · Necklace of Abysses

**Fonte.** Alpha 5, pp. 105 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Quem usa o Colar dos Abismos dispensa respirar e é protegido do vácuo e da pressão extrema. Vale 10.000 ouros.

**Regra EN.** The wearer does not need to breathe and is unaffected by vacuum and extreme pressure. Worth 10,000 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Dispensar respiração e resistir a pressão/vácuo é contextual. Não remover automaticamente todos os estados de sufocamento.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-orb-of-many-energies"></a>

## Orbe de muitas energias · Orb of Many Energies

**Fonte.** Alpha 5, pp. 105 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Role d8 para definir a cor inicial e repita sempre que o ser vinculado Conjurar gastando uma carga. A cor define o feitiço disponível. Tem Cd6 cargas, fica cinza quando se esgotam e volta a funcionar ao amanhecer. Valor 2.500 ouros.

**Regra EN.** Roll d8 for the initial color and again whenever the Bound Being Casts for a charge. The color determines the available Spell. It has Cd6 charges, turns gray when they run out, and works again at dawn. Value 2,500 gold.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Tabela d8 e Conjuração escolhida pela cor. Manter as cargas Cd6, a última cor e a fonte da Conjuração em uma única cópia.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Orbe de muitas energias. Ver [decisão conjunta](owner-review.md#r3).

<a id="reliquias-peacemaker"></a>

## Pacificador · Peacemaker

**Fonte.** Alpha 5, pp. 105 · Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Revólver com +2 de dano e ataques prateados. Só dispara contra inimigos hostis. Valor 5.000 ouros.

**Regra EN.** A revolver with +2 damage and Silvered attacks. It only fires at hostile foes. Value 5,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Revólver +2 e Prateada são dados. A arma só funciona quando o jogador confirma hostilidade.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Pacificador. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-philosophers-stone"></a>

## Pedra filosofal · Philosopher's Stone

**Fonte.** Alpha 5, pp. 106 · Vínculo, Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** O ser vinculado não envelhece e é imune a Enjoado. Consuma a pedra para reviver um morto com PV máximos, recriando o corpo se necessário e se o Destino permitir, ou para criar até 50 ouros em materiais utilizáveis apenas para fabricar um item alquímico. Os materiais desaparecem após uma semana.

**Regra EN.** The Bound Being does not age and is Immune to Sickened. Consume the stone to revive a corpse at full HP, recreating the body as needed if the Fates allow, or to make up to 50 gold in materials for crafting an Alchemical Item only. The materials disappear after one week.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Ressurreição, Destino e recriação de corpo externos. Materiais restritos podem ser anotados e retirados na sessão pelo jogador.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-phoenix-down"></a>

## Penugem de fênix · Phoenix Down

**Fonte.** Alpha 5, pp. 106 · Consumível. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Coloque sobre o corpo de um ser que tenha morrido no último minuto para revivê-lo com PV máximos. Não funciona em Artificiais ou Mortos-Vivos. Vale 2.500 ouros.

**Regra EN.** Place on the corpse of a Being that died within the past Minute to revive it at full HP. This excludes Artificials and Undead. Worth 2,500 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Validar corpo, janela de um minuto e tipo do Ser na mesa. Inventário pode registrar a retirada manual.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-pixie-dust"></a>

## Pó de fada · Pixie Dust

**Fonte.** Alpha 5, pp. 106 · Consumível. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Polvilhe sobre um ser Médio ou menor para lhe conceder Voo por 1 hora. Vale 10 ouros.

**Regra EN.** Sprinkle on a Medium or smaller Being to grant Fly for 1 Hour. Worth 10 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Voo situacional em um Ser Médio ou menor pode ser registrado pelo jogador quando relevante. Nenhuma Velocidade de Voo numérica é fornecida pelo item.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-ring-of-fire-resistance"></a>

## Anel de Proteção contra Fogo · Ring of Fire Resistance

**Fonte.** Alpha 5, pp. 106 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** O portador tem Vantagem em Resistências contra dano de Fogo e reduz esse dano em 1 por dado. Vale 2.500 ouros.

**Regra EN.** The wearer has Favor on Saves against Fire damage and reduces it by 1 per die. Worth 2,500 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Vantagem e redução por dado se aplicam a um tipo, já descrito. O teste externo e quantidade de dados não são inferidos.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-spellbook"></a>

## Grimório · Spellbook

**Fonte.** Alpha 5, pp. 106 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Foco que permite Conjurar um feitiço escrito como se fosse conhecido. Quem fabrica precisa conhecer os feitiços e pode escrever durante Estudo. Valor de 30 ouros no primeiro feitiço, multiplicado por dez a cada feitiço adicional.

**Regra EN.** A Trinket that lets the reader Cast an inscribed Spell as if known. The crafter must know the Spells and can inscribe them while Studying. Value 30 gold for the first Spell, multiplied by ten for each additional one.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. O ID também está no estoque normal como Foco. A linha de Inventário não guarda feitiços inscritos.

**Avaliação.** O livro também existe no equipamento comum como Foco. O conteúdo inscrito, a fonte do feitiço conhecido e o preço por inscrição ainda precisam de dados da cópia.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Grimório. Ver [decisão conjunta](owner-review.md#r3).

<a id="reliquias-enchantment-scroll"></a>

## Pergaminho de encantamento · Scroll, Enchantment

**Fonte.** Alpha 5, pp. 106 · Consumível. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** A leitura concede a um objeto que você tem em mãos o poder de Relíquia indicado. O pergaminho vaporiza. Vale o valor do poder concedido.

**Regra EN.** Reading grants an item in the reader’s hand the given Relic Power. The scroll vaporizes. Its value equals that Power’s value.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Após leitura confirmada, usar a estrutura de Poder com registro na cópia do item e consumir o pergaminho na mesma transação. Combinação de poderes segue a p. 99.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Pergaminho de encantamento. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-spell-scroll"></a>

## Pergaminho de feitiço · Scroll, Spell

**Fonte.** Alpha 5, pp. 106 · Consumível. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** A leitura Conjura a configuração inscrita sem Mana ou teste. Quem lê declara os alvos. Quem fabrica durante Estudo precisa conhecer o feitiço e ser capaz de fazer a Conjuração. Consulte o valor pela Mana da configuração.

**Regra EN.** Reading Casts the inscribed configuration without Mana or a Check. The reader declares the Targets. A crafter Studying must know the Spell and be able to Cast it that way. The value depends on the configuration’s Mana.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Guardar a Conjuração inscrita e usar seus parâmetros, dispensando débito de Mana e Teste. Confirmar a leitura antes de retirar a unidade.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Pergaminho de feitiço. Ver [decisão conjunta](owner-review.md#r3).

<a id="reliquias-protection-scroll"></a>

## Pergaminho de proteção · Scroll, Protection

**Fonte.** Alpha 5, pp. 106 · Consumível. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Cria uma Aura de 10 pés que acompanha quem lê por 1 hora. Quem leu e seus aliados na Aura têm Vantagem nas Resistências forçadas por Infernais e Mortos-Vivos, ou por Divinos e Feéricos, conforme a variante. O pergaminho vaporiza. Vale 10 ouros.

**Regra EN.** Creates a moving 10-foot Aura around the reader for 1 Hour. The reader and Allies in the Aura have Favor on Saves forced by Hellspawn and Undead, or Divines and Fae, depending on the variant. The scroll vaporizes. Worth 10 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** As duas variantes e a Aura de vantagem condicional são descritas. Conservar alvos e Resistências sob decisão da mesa.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-skyhowel"></a>

## Skyhowel · Skyhowel

**Fonte.** Alpha 5, pp. 107 · Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Chicote de corrente com +1 no dado de dano, que é de Choque. Uma vez por dia, faça um ataque que deixa inimigos Próximos sem Imunidade a Choque Atordoados (Cd4). Vale 1.600 ouros.

**Regra EN.** A chain whip with +1 to its damage die, which deals Shock. Once daily, attack to Daze Near foes that lack Shock Immunity (Cd4). Worth 1,600 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Chicote de corrente +1, dano de Choque e texto de uso diário. Estado Atordoado de inimigos externos continua manual.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Skyhowel. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-standard-of-the-herald"></a>

## Estandarte do arauto · Standard of the Herald

**Fonte.** Alpha 5, pp. 107 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Lança que, fincada no chão, dá +1 de Armadura e Vantagem em Resistências contra Amedrontado a aliados Próximos. O ser vinculado pode fazê-la voltar quando quiser, sem gastar Ação. O estandarte pode mudar de aparência e permanece limpo.

**Regra EN.** A spear that, when planted, gives Near Allies +1 Armor and Favor on Saves against Frightened. The Bound Being can will it to return without an Action. The standard can change appearance and stays clean.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Plantar muda a área e os aliados beneficiados. Não aplicar +1 de Armadura passivamente a todo portador.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-sunder"></a>

## Sunder · Sunder

**Fonte.** Alpha 5, pp. 107 · Vínculo, Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Martelo de guerra com +3 de dano, um dado adicional contra gigantes e um dado extra no arremesso. O ser vinculado pode fazê-lo voltar quando quiser, sem Ação. Detecta ouro e gemas a distância Próxima. Uma vez por dia, faça um ataque que deixa inimigos Próximos Atordoados (Cd4). Vale 15.000 ouros.

**Regra EN.** A warhammer with +3 damage, an extra die against giants and an extra die on thrown attacks. The Bound Being can will it to return without an Action. It senses Near gold and gems. Once daily, attack to Daze Near foes (Cd4). Worth 15,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Martelo de guerra +3. Um dado ao arremessar pode ser configurado explicitamente; gigantes, detecção e efeito diário ficam manuais.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Sunder. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-sylph-scope"></a>

## Óculos de sílfide · Sylph Scope

**Fonte.** Alpha 5, pp. 107 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Permitem enxergar seres Invisíveis. Valor 1.000 ouros.

**Regra EN.** Lets the wearer see Invisible Beings. Value 1,000 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Perceber um alvo Invisível não o revela para todos. A referência é suficiente.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-undertow"></a>

## Undertow · Undertow

**Fonte.** Alpha 5, pp. 107 · Vínculo, Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Tridente com +3 de dano. Respire na água e converse com Feras nadadoras, ou use uma de três cargas para tentar Enfeitiçá-las por um minuto. Uma Ação ativa ou desativa uma barreira Imediata de 36 PV renovados diariamente. Ela sofre 1 por dado de dano, sem usar o resultado. Enquanto íntegra, impede passagem, magia e ataques externos. Um crítico soma dano igual ao dobro dos Dados de Vida do alvo. Protege de surpresa quem estiver consciente e desperta o portador com inimigos Próximos.

**Regra EN.** A trident with +3 damage. Breathe water and talk to swimming Beasts, or spend one of three charges to attempt to Charm one for a minute. An Action activates or deactivates a Close barrier with 36 HP renewed daily. It takes 1 per damage die, regardless of the result. While intact, it prevents passage and outside attacks and magic. A Crit adds damage equal to twice the Target’s Hit Dice. It prevents surprise while awake and wakes you when enemies are Near.

**Hoje · Ausente em estado por cópia.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Tridente +3 deriva do mesmo perfil. As três cargas e a barreira de 36 PV são recursos distintos; perda de PV e Enfeitiçar o alvo continuam declaradas.

**Implementar.** Usar um contador por cópia só para recursos efetivamente recorrentes. Vincular débito e efeito à confirmação. Término e reposição vêm do jogador. Precedente em Inventário, contadores de recurso e confirmação de Conjuração. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R2 a Undertow. Ver [decisão conjunta](owner-review.md#r2).

<a id="reliquias-voidedge"></a>

## Voidedge · Voidedge

**Fonte.** Alpha 5, pp. 107 · Vínculo, Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Espada grande com +3 de dano. Uma vez por dia, por um minuto, duplica a Velocidade, concede Vantagem em Reflexo e uma segunda Ação por Rodada. Ao abater, cura d8 PV ou causa d8 de dano ao portador se a vítima for Artificial ou Morto-Vivo. Concede Imunidade a Enfeitiçado e Amedrontado, detecta vivos a alcance Distante e devora almas, cuja ressurreição exige um desejo.

**Regra EN.** A greatsword with +3 damage. Once per day, for one minute, it doubles Speed, grants Favor on Reflex Saves and grants a second Action per Round. A kill heals d8 HP, or deals d8 damage to the wielder if the victim is Artificial or Undead. It grants Immunity to Charmed and Frightened, senses living Beings at Far range and devours souls, which can only return by wish.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Espada grande +3, com arma base. O efeito de uma vez por dia usa os conceitos existentes de velocidade temporária e Vantagem, sem automatizar alvos abatidos.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Voidedge. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-vorpal-blade"></a>

## Lâmina vorpal · Vorpal Blade

**Fonte.** Alpha 5, pp. 107 · Lendária. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Adaga com +3 de dano que decapita o alvo ao acertar um crítico. Vale 55.000 ouros.

**Regra EN.** A dagger with +3 damage that beheads the target on a Crit. Worth 55,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Adaga +3 é estrutural. A decapitação não é consequência automática de uma rolagem da ficha.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Lâmina vorpal. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-amulet-of-health"></a>

## Amuleto da vitalidade · Amulet of Health

**Fonte.** Alpha 5, pp. 102 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Se os PV máximos do ser vinculado forem menores que seu nível × 6, aumentam até esse valor. Vale 15.000 ouros.

**Regra EN.** The Bound Being’s maximum HP rises to Level × 6 if it was lower. Worth 15,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Piso de PV máximos igual ao nível × 6 para quem estiver vinculado. Preservar PV atuais dentro dos limites quando o Vínculo termina.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Amuleto da vitalidade. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-bracers-of-archery"></a>

## Braçadeiras de arqueiro · Bracers of Archery

**Fonte.** Alpha 5, pp. 103 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Concedem +2 de dano com armas à distância. Valem 5.000 ouros.

**Regra EN.** Grants +2 damage with Ranged Weapons. Worth 5,000 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** +2 ao dano de armas à distância, sem afetar corpo a corpo ou Conjuração.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Braçadeiras de arqueiro. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-luck-blade"></a>

## Lâmina da sorte · Luck Blade

**Fonte.** Alpha 5, pp. 105 · Lendária, Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Espada longa com +1 de dano e três cargas, cada uma capaz de conceder um desejo. Vale 3.000.100 ouros.

**Regra EN.** A longsword with +1 damage and three charges that each grant a wish. Worth 3,000,100 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Preservar espada longa +1 e marcar uso de carga apenas quando um desejo for declarado. Desejos ficam na mesa.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Lâmina da sorte. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-mantle-of-spell-resistance"></a>

## Manto de Proteção contra Feitiços · Mantle of Spell Resistance

**Fonte.** Alpha 5, pp. 105 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Nas Resistências contra Ações de Conjuração, role dois d20 e use o maior. Vale 50.000 ouros.

**Regra EN.** On Saves against Cast Actions, roll two d20s and use the higher result. Worth 50,000 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Vantagem especificamente contra Conjurações. O jogador já seleciona Vantagem após identificar a origem do teste.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-pearl-mox"></a>

## Pérola Mox · Pearl Mox

**Fonte.** Alpha 5, pp. 105 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** O ser vinculado pode Conjurar e gastar uma carga para recuperar 10 Mana. O poder volta ao amanhecer. Vale 500 ouros.

**Regra EN.** The Bound Being can Cast and spend one charge to recover 10 Mana. The power returns at dawn. Worth 500 gold.

**Hoje · Ausente em estado por cópia.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Um uso recupera 10 Mana do ser vinculado. A recarga ao amanhecer é ato explícito e não equivale a Descanso.

**Implementar.** Usar um contador por cópia só para recursos efetivamente recorrentes. Vincular débito e efeito à confirmação. Término e reposição vêm do jogador. Precedente em Inventário, contadores de recurso e confirmação de Conjuração. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R2 a Pérola Mox. Ver [decisão conjunta](owner-review.md#r2).

<a id="reliquias-portable-hole"></a>

## Buraco portátil · Portable Hole

**Fonte.** Alpha 5, pp. 106 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Abra esta manta sobre uma superfície plana para acessar uma dimensão de bolso de 5 × 5 × 10 pés. Vale 5.000 ouros.

**Regra EN.** Lay the blanket flat to open a 5 × 5 × 10-foot pocket dimension. Worth 5,000 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** A colocação e o espaço extradimensional são do cenário. Evitar transformar o item numa Mochila permanente.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-ring-of-spell-storing"></a>

## Anel de armazenamento de feitiços · Ring of Spell Storing

**Fonte.** Alpha 5, pp. 106 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Armazena Conjurações somando até 10 Mana. Quem conhece o feitiço pode armazenar uma Conjuração de até 5 Mana que consiga realizar. O ser vinculado pode Conjurá-la mais tarde com a perícia de quem a armazenou, consumindo aquela Conjuração. Vale 10.000 ouros.

**Regra EN.** Stores castings totaling up to 10 Mana. A Being that knows a Spell can store a Casting of up to 5 Mana that they can perform. The Bound Being can later Cast it using the storer’s Skill, expending that Casting. Worth 10,000 gold.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Até 10 Mana em inscrições, cada uma de até 5 Mana. Registrar perícia de quem gravou, configuração e gasto unitário da entrada.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Anel de armazenamento de feitiços. Ver [decisão conjunta](owner-review.md#r3).

<a id="reliquias-robe-of-the-archmagi"></a>

## Manto dos arquimagos · Robe of the Archmagi

**Fonte.** Alpha 5, pp. 106 · Lendária, Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Acrescente +2 ao dano total das Conjurações. O ser vinculado tem Armadura 2 quando estiver sem armadura. Nas Resistências contra Ações de Conjuração, role dois d20 e use o maior. Vale 57.500 ouros.

**Regra EN.** Add +2 to total Casting damage. The unarmored Bound Being has Armor 2. On Saves against Cast Actions, roll two d20s and use the higher. Worth 57,500 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** +2 na Conjuração e piso de Armadura 2 sem armadura. Vantagem contra magia é decidida na mesa.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Manto dos arquimagos. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-tally-ho"></a>

## Ao Ataque! · Tally-Ho

**Fonte.** Alpha 5, pp. 107 · Lendária, Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Arco longo com +2 de dano. Uma vez por dia, marque o alvo como presa por uma semana ou até ele morrer. Enquanto a presa viver, o ser vinculado tem Vantagem para atacá-la e Desvantagem ao atacar com outras armas. Ataques com Vantagem usando o arco também aplicam Vantagem ao dano. Vale 1.750 ouros.

**Regra EN.** A longbow with +2 damage. Once per day, mark its target as prey for one week or until it dies. While it lives, the Bound Being has Favor to attack the prey and Hinder on attacks using other weapons. Favored attacks with the bow also add Favor to damage. Worth 1,750 gold.

**Hoje · Ausente em perfil próprio.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Arco longo +2. A presa e a Vantagem em dano exigem escolha explícita; o precedente é Marca do Caçador, sem inferir morte.

**Implementar.** Associar uma cópia identificada da Relíquia ao perfil existente e derivar apenas as propriedades verificáveis enquanto equipada ou quando o uso aplicável for declarado. Precedente em Equipamento, Relíquias tipadas, Midas e perfis de ataque. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R1 a Ao Ataque!. Ver [decisão conjunta](owner-review.md#r1).

<a id="reliquias-wand-of-apprentices"></a>

## Varinha dos aprendizes · Wand of Apprentices

**Fonte.** Alpha 5, pp. 108 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Quem conhece um feitiço pode ensiná-lo à varinha com um ritual. O feitiço permanece até outro ritual substituí-lo. O portador pode Conjurá-lo, usando Arcanismo se não tiver perícia de Conjuração. Vale 30 ouros.

**Regra EN.** Someone who knows a Spell can tutor the wand with a Ritual. The Spell remains until replaced by another Ritual. The wielder can Cast that Spell, using Arcana if they have no Cast Skill. Worth 30 gold.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Feitiço ensinado persiste até novo ritual, com Arcanismo como perícia subsidiária. Usar fonte da cópia equipada.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Varinha dos aprendizes. Ver [decisão conjunta](owner-review.md#r3).

<a id="reliquias-wand-of-dowsing"></a>

## Varinha de prospecção · Wand of Dowsing

**Fonte.** Alpha 5, pp. 108 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Conjure e gaste uma das três cargas para a varinha apontar para a porta secreta ou armadilha mais próxima a distância Próxima. Vale 200 ouros.

**Regra EN.** Cast and spend one of three charges to make the wand point at the nearest secret door or trap within Near. Worth 200 gold.

**Hoje · Texto e controles genéricos.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Três cargas e descoberta externa. A carga é simples de anotar; evitar um detector automático de armadilhas.

**Deixar manual.** A regra e os controles existentes permitem registrar o fato sem criar uma ação especializada. Precedente em Referência, Rolador e campo de anotação no Inventário. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero.

<a id="reliquias-wand-of-fireballs"></a>

## Varinha de bolas de fogo · Wand of Fireballs

**Fonte.** Alpha 5, pp. 108 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** O portador pode Conjurar Combustão, usando Arcanismo se não tiver perícia de Conjuração. O ser vinculado pode usar as 10 cargas como Mana para esse feitiço. A varinha recupera d4 + 1 cargas por dia. Após a última carga, role d20. Com 1, a varinha vaporiza. Vale 50.000 ouros.

**Regra EN.** The wielder can Cast Burn, using Arcana if they have no Cast Skill. The Bound Being can use its 10 charges as Mana for Burn. It recovers d4 + 1 charges each day. Roll d20 after spending the last charge. On a 1 the wand vaporizes. Worth 50,000 gold.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Combustão pode usar as 10 cargas no lugar da Mana aplicável. Registrar reposição d4 + 1 e última carga com resultados explícitos.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Varinha de bolas de fogo. Ver [decisão conjunta](owner-review.md#r3).

<a id="reliquias-wand-of-missiles"></a>

## Varinha de projéteis · Wand of Missiles

**Fonte.** Alpha 5, pp. 108 · sem rótulo adicional. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** O portador pode Conjurar Míssil Mágico, usando Arcanismo se não tiver perícia de Conjuração. Pode gastar as cinco cargas como Mana para esse feitiço. A varinha recupera d4 + 1 cargas por dia. Após a última carga, role d20. Com 1, a varinha vaporiza. Vale 37.500 ouros.

**Regra EN.** The wielder can Cast Missile, using Arcana if they have no Cast Skill. Its five charges can be spent as Mana for Missile. It recovers d4 + 1 charges each day. Roll d20 after the last charge. On a 1 the wand vaporizes. Worth 37,500 gold.

**Hoje · Ausente como Fonte do item.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Míssil Mágico usa até cinco cargas, com o mesmo fluxo da varinha de Combustão e regra própria de Teste.

**Implementar.** Registrar a Conjuração e sua Fonte na cópia. Reusar Calculadora e confirmação para gastos e descontos definidos pela Relíquia, sem cobrar Mana duas vezes nem pressupor efeito em alvo externo. Precedente em Fontes de Conjuração, Imbuir, Calculadora e Inventário. Impacto, intrusão e esforço — Alto quando a peça é usada · intrusão baixa · esforço médio/alto.

- [ ] Aprovar a aplicação de R3 a Varinha de projéteis. Ver [decisão conjunta](owner-review.md#r3).

<a id="reliquias-winged-boots"></a>

## Botas aladas · Winged Boots

**Fonte.** Alpha 5, pp. 108 · Lendária, Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** O ser vinculado que estiver usando as botas pode gastar uma das quatro cargas para ganhar Voo por 1 hora. As cargas voltam ao amanhecer. Valem 5.000 ouros.

**Regra EN.** The Bound wearer may spend one of four charges to gain Fly for 1 Hour. Charges return at dawn. Worth 5,000 gold.

**Hoje · Ausente em estado por cópia.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** Quatro cargas. Ao ativar uma, ligar o Voo e o término explícito ao mesmo uso. Recarga ao amanhecer é manual.

**Implementar.** Usar um contador por cópia só para recursos efetivamente recorrentes. Vincular débito e efeito à confirmação. Término e reposição vêm do jogador. Precedente em Inventário, contadores de recurso e confirmação de Conjuração. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R2 a Botas aladas. Ver [decisão conjunta](owner-review.md#r2).

<a id="reliquias-wonder-wand"></a>

## Varinha das maravilhas · Wonder Wand

**Fonte.** Alpha 5, pp. 108 · Vínculo. [Catálogo da aplicação](../../../packages/rulebook/src/relics.ts)

**Regra PT.** Tem d20 cargas. Conjure e gaste uma carga para escolher um ponto a alcance Distante. Role d66 na tabela da varinha para aplicar o efeito sem teste. A varinha vaporiza ao gastar a última carga. Vale 50.000 ouros.

**Regra EN.** Has d20 charges. Cast and spend one charge to choose a point within Far and roll d66 on the wand’s table for the effect, with no Check. The wand vaporizes when the last charge is spent. Worth 50,000 gold.

**Hoje · Ausente em estado por cópia.** Referência bilíngue indexada por nome, texto e origem. O verbete não é um item equipável desse ID. O equivalente pode ser representado manualmente por item personalizado, sujeito às opções dessa ficha.

**Avaliação.** d20 cargas e tabela d66. Reusar a tabela existente e vincular o gasto confirmado sem impor o resultado da Conjuração.

**Implementar.** Usar um contador por cópia só para recursos efetivamente recorrentes. Vincular débito e efeito à confirmação. Término e reposição vêm do jogador. Precedente em Inventário, contadores de recurso e confirmação de Conjuração. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio.

- [ ] Aprovar a aplicação de R2 a Varinha das maravilhas. Ver [decisão conjunta](owner-review.md#r2).
