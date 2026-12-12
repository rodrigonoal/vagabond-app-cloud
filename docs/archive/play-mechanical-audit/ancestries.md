# Habilidades ancestrais

[Índice](README.md) · [Cobertura completa](coverage.md)

As avaliações de impacto são estimativas para personagens que possuem a habilidade ou o feitiço. A evidência de código identifica o ponto relevante do fluxo. Um teste que apenas menciona a entrada confirma a referência ou o cenário coberto, e não implica teste de todas as cláusulas.

## Anão · Dwarf

<a id="ancestries-dwarf-darksight"></a>

### Noturno · Darksight

**Origem e fonte.** Anão. p. 24. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha a habilidade Visão Noturna.

**Implementação e avaliação.** Totalmente implementado. Concede Visão Noturna fixa; a derivação mostra o sentido. A linha da concessão pode ficar recolhida. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-dwarf-sturdy"></a>

### Resiliência anã · Sturdy

**Origem e fonte.** Anão. p. 24. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem nos Testes de Resistência contra ficar Amedrontado, Enjoado ou ser Empurrado.

**Implementação e avaliação.** Totalmente implementado. Resistências mostra Vantagem contra Amedrontado, Enjoado e Empurrar; escolher o efeito do teste é manual. [ancestry-appearance.ts, linha 5](../../../packages/domain/src/ancestry-appearance.ts#L5), [character.ts, linha 282](../../../packages/domain/src/character.ts#L282), [PlaySaveModifiers.tsx, linha 61](../../../apps/web/src/sheet/PlaySaveModifiers.tsx#L61).

**Testes relacionados.** [build-matrix.test.ts, linha 623](../../../tests/build-matrix.test.ts#L623), [creation-regressions.test.ts, linha 545](../../../tests/creation-regressions.test.ts#L545). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-dwarf-dwarf-tough"></a>

### Duro Como Rocha · Tough

**Origem e fonte.** Anão. p. 24. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha a habilidade Robusto.

**Implementação e avaliação.** Totalmente implementado. Concede Robustez fixa; o aumento por nível já entra nos PV máximos. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Testes relacionados.** [build-matrix.test.ts, linha 623](../../../tests/build-matrix.test.ts#L623). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Boreal · Frost Kindled

<a id="ancestries-frost-kindled-affinity-frost-kindled"></a>

### Afinidade com o gelo · Ice Affinity

**Origem e fonte.** Boreal. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você conhece o feitiço Congelar e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.

**Implementação e avaliação.** Totalmente implementado. Congelar, perícia escolhida e desconto de Entrega vêm de innateCasting. Apenas o custo recebe o desconto. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-frost-kindled-frost-form"></a>

### Forma glacial · Frost Form

**Origem e fonte.** Boreal. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Reduza o dano de frio que sofrer pela metade do seu nível, arredondada para cima.

**Implementação e avaliação.** Totalmente implementado. Resistências exibe a redução de Frio de metade do nível arredondada para cima. Dano recebido é manual. [ancestry-appearance.ts, linha 13](../../../packages/domain/src/ancestry-appearance.ts#L13).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Centauro · Centaur

<a id="ancestries-centaur-burden-bearer"></a>

### Porte de carga · Burden Bearer

**Origem e fonte.** Centauro. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem +2 Espaços. Seres do seu tamanho ou menores podem usar você como Montaria. O Inventário deles não conta nos seus Espaços enquanto estiverem montados.

**Implementação e avaliação.** Totalmente implementado. Capacidade ganha dois espaços. Levar passageiro não soma seu inventário; peso e permissão são decisões de mesa. [ancestry-appearance.ts, linha 24](../../../packages/domain/src/ancestry-appearance.ts#L24).

**Testes relacionados.** [build-matrix.test.ts, linha 171](../../../tests/build-matrix.test.ts#L171). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-centaur-one-with-nature"></a>

### Em sintonia com a natureza · One with Nature

**Origem e fonte.** Centauro. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Escolha o treino em Medicina, Sobrevivência ou Pontaria.

**Implementação e avaliação.** Totalmente implementado. Seleção limita a Medicina, Sobrevivência e Pontaria e recalcula a perícia escolhida. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-centaur-swift"></a>

### Veloz · Swift

**Origem e fonte.** Centauro. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você recebe um bônus de 5 pés na Velocidade.

**Implementação e avaliação.** Totalmente implementado. Os cinco pés entram na velocidade base do personagem; a ficha converte a unidade. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Draconato · Draken

<a id="ancestries-draken-breath-attack"></a>

### Sopro do dragão · Breath Attack

**Origem e fonte.** Draconato. p. 25. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Para preparar o Sopro do Dragão, gaste uma Ação. Em um turno posterior da mesma cena, você pode gastar uma Ação ou abrir mão do Movimento para exalar energia em um cone de 15 pés, causando 2d6! de dano. Use um Teste de Resistência de Fortitude ou de Vontade.

**Implementação e avaliação.** Totalmente implementado. Preparar no cabeçalho, escolher elemento, mostrar cone 2d6! e Resistência e consumir preparo ao rolar. Mestra decide quando passou o turno e a Cena. [ancestry-appearance.ts, linha 8](../../../packages/domain/src/ancestry-appearance.ts#L8), [character.ts, linha 426](../../../packages/domain/src/character.ts#L426).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-draken-scale"></a>

### Escamas · Scale

**Origem e fonte.** Draconato. p. 25. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem +1 de Armadura.

**Implementação e avaliação.** Totalmente implementado. O ponto de Armadura já está incorporado no total. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-draken-draconic-resilience"></a>

### Resistência dracônica · Draconic Resilience

**Origem e fonte.** Draconato. p. 25. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você sofre metade do dano, arredondada para baixo, de um tipo à sua escolha entre ácido, frio, fogo e choque.

**Implementação e avaliação.** Totalmente implementado. A ficha mostra o elemento escolhido e diz para reduzir à metade arredondada para baixo. Mantém interpretação e lançamento de dano manuais. [PlaySaveModifiers.tsx, linha 85](../../../apps/web/src/sheet/PlaySaveModifiers.tsx#L85).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Dúplice · Changeling

<a id="ancestries-changeling-beguiler"></a>

### Lábia · Beguiler

**Origem e fonte.** Dúplice. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem treino em Influência e Vantagem nos testes para convencer outros Seres de que você é um Aliado deles.

**Implementação e avaliação.** Totalmente implementado. Treino de Influência incorpora a dificuldade prevista; convencer alguém de que é aliado é situação de mesa e usa Vantagem genérica. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-changeling-doppelgang"></a>

### Tomar a forma · Doppelgang

**Origem e fonte.** Dúplice. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Use sua Ação ou abra mão do Movimento para assumir a forma de um Humanoide com a aparência que escolher enquanto mantiver Concentração nesta habilidade ancestral. Seu equipamento e suas habilidades permanecem os mesmos.

**Implementação e avaliação.** Parcialmente implementado. A ficha registra e encerra Concentração sem trocar estatísticas. Pode guardar a descrição da aparência escolhida como anotação do efeito, sem painel de transformação para uma mudança cosmética. [ancestry-appearance.ts, linha 23](../../../packages/domain/src/ancestry-appearance.ts#L23), [concentration.ts, linha 8](../../../packages/domain/src/concentration.ts#L8).

**Testes relacionados.** [build-matrix.test.ts, linha 170](../../../tests/build-matrix.test.ts#L170), [session-play.spec.ts, linha 63](../../../tests/e2e/session-play.spec.ts#L63). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **4** · prioridade **P2** · precedente **Concentração e Arma Imbuída**. Usar a ação existente de Concentração ou o indicador da arma elegível. Guardar o vínculo e removê-lo com o encerramento da origem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / alto / moderada e contextual / alta / alto.

- [ ] Aprovar a proposta para Tomar a forma.

## Elfo · Elf

<a id="ancestries-elf-ascendancy"></a>

### Aptidão élfica · Ascendancy

**Origem e fonte.** Elfo. p. 24. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você é treinado em Detecção e em mais uma perícia de sua escolha.

**Implementação e avaliação.** Totalmente implementado. Detecção é concedida e outra perícia é escolhida entre as disponíveis. Os dois treinos aparecem na ficha. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-elf-elven-eyes"></a>

### Visão aguçada · Elven Eyes

**Origem e fonte.** Elfo. p. 24. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem nos Testes de Detecção baseados na visão.

**Implementação e avaliação.** Somente texto. A ficha não sabe se Detecção usa a visão. Vantagem no rolador é suficiente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="ancestries-elf-naturally-attuned"></a>

### Afinidade mágica · Naturally Attuned

**Origem e fonte.** Elfo. p. 24. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você conhece um feitiço de sua escolha e pode Conjurá-lo com uma perícia de sua escolha. Uma vez por rodada, pode Conjurá-lo com desconto de 1 Mana na Forma de Entrega.

**Implementação e avaliação.** Totalmente implementado. Feitiço e perícia vêm da criação; o desconto é optativo na calculadora. Limite de uma vez por rodada é decidido pela mesa, sem relógio adicional. [abilities.ts, linha 216](../../../packages/domain/src/abilities.ts#L216), [ancestry-appearance.ts, linha 6](../../../packages/domain/src/ancestry-appearance.ts#L6), [SpellDeliveryCalculator.tsx, linha 377](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L377).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Goblin · Goblin

<a id="ancestries-goblin-darksight"></a>

### Noturno · Darksight

**Origem e fonte.** Goblin. p. 26. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha a habilidade Visão Noturna.

**Implementação e avaliação.** Totalmente implementado. A derivação concede Visão Noturna e a mostra entre os sentidos. Nenhuma condição é removida manualmente pela escolha. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-goblin-nimble"></a>

### Ágil · Nimble

**Origem e fonte.** Goblin. p. 26. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha a habilidade Mobilidade Tática e ignora Desvantagem nos Testes de Resistência de Reflexo.

**Implementação e avaliação.** Totalmente implementado. Mobilidade Tática é concedida e Reflexo lembra a exceção à Desvantagem. A mesa decide a origem de cada teste. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-goblin-scavenger"></a>

### Catador · Scavenger

**Origem e fonte.** Goblin. p. 26. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem nos Testes de Resistência contra ficar Enjoado.

**Implementação e avaliação.** Totalmente implementado. Vantagem contra Enjoado tem lembrete no resumo de Resistências. [character.ts, linha 290](../../../packages/domain/src/character.ts#L290), [PlaySaveModifiers.tsx, linha 43](../../../apps/web/src/sheet/PlaySaveModifiers.tsx#L43).

**Testes relacionados.** [creation-regressions.test.ts, linha 559](../../../tests/creation-regressions.test.ts#L559). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Golem · Golem

<a id="ancestries-golem-antimagic-susceptible"></a>

### Suscetível à antimagia · Antimagic Susceptible

**Origem e fonte.** Golem. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se falhar em um teste contra um efeito antimagia, você fica Atordoado (Cd4).

**Implementação e avaliação.** Somente texto. A condição Atordoado pode ser adicionada pelos Estados depois de falhar contra antimagia. O CD é resolvido pela mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="ancestries-golem-false-life"></a>

### Vida artificial · False Life

**Origem e fonte.** Golem. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você não precisa respirar e não ganha Fadiga por falta de comida ou água.

**Implementação e avaliação.** Somente texto. Respirar, comer e beber não são consumidos automaticamente, então a isenção não precisa de contador ou nova imunidade à Fadiga. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 168](../../../tests/build-matrix.test.ts#L168). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="ancestries-golem-constructed-body"></a>

### Corpo construído · Constructed Body

**Origem e fonte.** Golem. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você é Imune a veneno e recebe +1 de Armadura.

**Implementação e avaliação.** Totalmente implementado. Armadura +1 e imunidade de dano a Veneno são derivadas. Não confundir imunidade ao dano com imunidade universal a Enjoado. [ancestry-appearance.ts, linha 21](../../../packages/domain/src/ancestry-appearance.ts#L21).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Grimalkin · Grimalkin

<a id="ancestries-grimalkin-grimalkin-claws"></a>

### Garras · Claws

**Origem e fonte.** Grimalkin. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Escalada.

**Implementação e avaliação.** Totalmente implementado. Escalada aparece como modo de movimento, sem ativação. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-grimalkin-darksight"></a>

### Noturno · Darksight

**Origem e fonte.** Grimalkin. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** A escuridão não deixa você Cego.

**Implementação e avaliação.** Totalmente implementado. A ficha exibe Visão Noturna pelo campo da ancestralidade, sem exigir perk duplicado. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-grimalkin-righting-reflex"></a>

### Sempre de pé · Righting Reflex

**Origem e fonte.** Grimalkin. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha a habilidade Reflexos Felinos.

**Implementação e avaliação.** Totalmente implementado. Reflexos Felinos concedidos; custo para levantar e redução de queda aparecem em Velocidades quando pertinentes. [ancestry-appearance.ts, linha 20](../../../packages/domain/src/ancestry-appearance.ts#L20).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Harpia · Harpy

<a id="ancestries-harpy-harpy-flight"></a>

### Voo de harpia · Harpy Flight

**Origem e fonte.** Harpia. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Com os braços livres e no máximo metade dos Espaços do Inventário ocupados, você pode usar uma Ação e iniciar a Concentração para ganhar Voo até parar de se Concentrar nesta habilidade.

**Implementação e avaliação.** Totalmente implementado. A habilidade usa Concentração, verifica mãos livres e meia carga e o modo Voo some quando a elegibilidade deixa de valer. [ancestry-appearance.ts, linha 19](../../../packages/domain/src/ancestry-appearance.ts#L19), [concentration.ts, linha 8](../../../packages/domain/src/concentration.ts#L8).

**Testes relacionados.** [build-matrix.test.ts, linha 166](../../../tests/build-matrix.test.ts#L166), [session-play.spec.ts, linha 1234](../../../tests/e2e/session-play.spec.ts#L1234). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Concentração e Arma Imbuída**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-harpy-enthralling-song"></a>

### Canto enfeitiçante · Enthralling Song

**Origem e fonte.** Harpia. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Sua voz conta como um Foco para Conjurar. Você também conhece o feitiço Enfeitiçar e pode Conjurá-lo com uma perícia de sua escolha.

**Implementação e avaliação.** Totalmente implementado. A voz vale como Foco nas verificações da calculadora e o feitiço Enfeitiçar vem com perícia selecionável. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Hobbit · Halfling

<a id="ancestries-halfling-fearless"></a>

### Destemido · Fearless

**Origem e fonte.** Hobbit. p. 25. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode rerrolar um Teste de Resistência de Vontade fracassado contra ficar Amedrontado uma vez por Teste de Resistência.

**Implementação e avaliação.** Totalmente implementado. A ficha lembra a rerrolagem de Vontade contra Amedrontado; a mesa escolhe quando rolar novamente. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-halfling-nimble"></a>

### Ágil · Nimble

**Origem e fonte.** Hobbit. p. 25. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha a habilidade Mobilidade Tática e ignora Desvantagem nos Testes de Resistência de Reflexo.

**Implementação e avaliação.** Totalmente implementado. Concessão Mobilidade Tática e exceção de Reflexo coexistem sem duplicar linha de ataque ou contador. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-halfling-tricksy"></a>

### Sortudo · Tricksy

**Origem e fonte.** Hobbit. p. 25. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando recupera Sorte com um Descanso, ganha 1 ponto adicional de Sorte.

**Implementação e avaliação.** Totalmente implementado. Descanso aplica a Sorte adicional e a ação exibe o lembrete. A Pausa não usa a regra de Descanso. [ancestry-appearance.ts, linha 7](../../../packages/domain/src/ancestry-appearance.ts#L7).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Humano · Human

<a id="ancestries-human-aptitude"></a>

### Aptidão · Aptitude

**Origem e fonte.** Humano. p. 23. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ganhe uma habilidade de sua escolha para a qual cumpra os pré-requisitos e um treinamento de sua escolha.

**Implementação e avaliação.** Totalmente implementado. O treino e a habilidade extra são opções validadas e passam às respectivas origens em Jogar. [ancestry-appearance.ts, linha 4](../../../packages/domain/src/ancestry-appearance.ts#L4).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-human-strong-potential"></a>

### Alto potencial · Strong Potential

**Origem e fonte.** Humano. p. 23. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Aumente um atributo de sua escolha em 1, até o máximo de 7.

**Implementação e avaliação.** Totalmente implementado. O bônus vai ao atributo escolhido com teto 7, refletindo em valores derivados. [abilities.ts, linha 113](../../../packages/domain/src/abilities.ts#L113).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Ifrite · Flame Kindled

<a id="ancestries-flame-kindled-affinity-flame-kindled"></a>

### Afinidade com o fogo · Fire Affinity

**Origem e fonte.** Ifrite. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você conhece o feitiço Combustão e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.

**Implementação e avaliação.** Totalmente implementado. Combustão conhecida, perícia ancestral e desconto seguem a mesma entrada de Entrega do estimador. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-flame-kindled-flame-form"></a>

### Forma flamejante · Flame Form

**Origem e fonte.** Ifrite. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Reduza o dano de fogo que sofrer pela metade do seu nível, arredondada para cima.

**Implementação e avaliação.** Totalmente implementado. Fogo recebe redução de metade do nível com arredondamento para cima, visível no resumo. [ancestry-appearance.ts, linha 12](../../../packages/domain/src/ancestry-appearance.ts#L12).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Infernal · Fiend

<a id="ancestries-fiend-darksight"></a>

### Noturno · Darksight

**Origem e fonte.** Infernal. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** A escuridão não deixa você Cego.

**Implementação e avaliação.** Totalmente implementado. A ancestralidade expõe Visão Noturna por sua própria definição de sentidos. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-fiend-abyssal-magics"></a>

### Magia abissal · Abyssal Magics

**Origem e fonte.** Infernal. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Escolha um feitiço entre Combustão, Fogo Frio e Gás Tóxico. Você o conhece e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.

**Implementação e avaliação.** Totalmente implementado. Concede exatamente uma das três opções e a perícia escolhida. O custo de Entrega usa o desconto ancestral. [ancestry-appearance.ts, linha 22](../../../packages/domain/src/ancestry-appearance.ts#L22).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-fiend-devilish-resilience"></a>

### Resistência diabólica · Devilish Resilience

**Origem e fonte.** Infernal. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Reduza todo dano do mesmo tipo que o feitiço escolhido em Magia abissal pela metade do seu nível, arredondada para cima.

**Implementação e avaliação.** Totalmente implementado. A redução acompanha o tipo de dano de Combustão, Fogo Frio ou Gás Tóxico em qualquer origem. O teste de navegador cobre Fogo; os outros dois dependem da mesma derivação por damageBase. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Kobold · Kobold

<a id="ancestries-kobold-darksight"></a>

### Noturno · Darksight

**Origem e fonte.** Kobold. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** A escuridão não deixa você Cego.

**Implementação e avaliação.** Totalmente implementado. Visão Noturna é campo direto no resumo de sentidos. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-kobold-pack-instincts"></a>

### Instinto de matilha · Pack Instincts

**Origem e fonte.** Kobold. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Alvos Próximos aos seus Aliados ficam Vulneráveis aos seus Ataques.

**Implementação e avaliação.** Somente texto. A distância dos aliados e o alvo do ataque são informações táticas. Aplicar Vulnerável é decisão da mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="ancestries-kobold-trap-craft"></a>

### Armadilheiro · Trap Craft

**Origem e fonte.** Kobold. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem treino em Ofício. Pode dedicar uma Cena para fabricar qualquer item que custe até 1 ouro usando só 5 pratas em materiais. O item quebra no primeiro uso.

**Implementação e avaliação.** Parcialmente implementado. Ofício fica treinado. A fabricação especial de item de um ouro por cinco pratas e quebra no primeiro uso não aparece no fluxo de inventário; se adotada, oferecer opção de custo e nota de item consumível no mesmo inventário. [ancestry-appearance.ts, linha 18](../../../packages/domain/src/ancestry-appearance.ts#L18).

**Testes relacionados.** [build-matrix.test.ts, linha 165](../../../tests/build-matrix.test.ts#L165). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Fabricação, Inventário e Ritual**. Reaproveitar o seletor e a confirmação da transação na seção pertinente. Debitar recursos e atualizar item ou vínculo juntos após confirmação. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / alto / baixa / média / moderado.

- [ ] Aprovar a proposta para Armadilheiro.

## Lepus · Lepus

<a id="ancestries-lepus-jumper"></a>

### Salto longo · Jumper

**Origem e fonte.** Lepus. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao Saltar, você pode percorrer 5 pés a mais na horizontal ou na vertical.

**Implementação e avaliação.** Somente texto. O salto depende de alcance disponível e da escolha horizontal/vertical; regra textual é suficiente. [ancestry-appearance.ts, linha 17](../../../packages/domain/src/ancestry-appearance.ts#L17).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="ancestries-lepus-spry"></a>

### Arranque · Spry

**Origem e fonte.** Lepus. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Sua Velocidade dobra na primeira Rodada do combate.

**Implementação e avaliação.** Somente texto. O dobro de Velocidade exige primeira rodada, que Jogar não conta. Leia a velocidade impressa e aplique o dobro sem campo permanente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 164](../../../tests/build-matrix.test.ts#L164). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="ancestries-lepus-swift"></a>

### Veloz · Swift

**Origem e fonte.** Lepus. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você recebe um bônus de 5 pés na Velocidade.

**Implementação e avaliação.** Totalmente implementado. Velocidade inclui cinco pés via campo ancestral e segue a conversão normal da ficha. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Ondino · Water Kindled

<a id="ancestries-water-kindled-affinity-water-kindled"></a>

### Afinidade com a água · Water Affinity

**Origem e fonte.** Ondino. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você conhece o feitiço Hidrocinese e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.

**Implementação e avaliação.** Totalmente implementado. Hidrocinese é concedida com a perícia escolhida e desconto de Entrega, sem contagem separada. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-water-kindled-aquatic"></a>

### Aquático · Aquatic

**Origem e fonte.** Ondino. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Natação e pode respirar no ar e na água.

**Implementação e avaliação.** Totalmente implementado. A ficha exibe Natação. Respirar nos dois meios é regra textual para decidir Sufocando, sem cronômetro. [ancestry-appearance.ts, linha 11](../../../packages/domain/src/ancestry-appearance.ts#L11).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Orc · Orc

<a id="ancestries-orc-darksight"></a>

### Noturno · Darksight

**Origem e fonte.** Orc. p. 26. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha a habilidade Visão Noturna.

**Implementação e avaliação.** Totalmente implementado. A concessão Visão Noturna é fixa e chega ao resumo de sentidos. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-orc-beefy"></a>

### Força bruta · Beefy

**Origem e fonte.** Orc. p. 26. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha Brutamontes ou Burro de Carga, à sua escolha. Esta concessão dispensa os pré-requisitos da habilidade.

**Implementação e avaliação.** Totalmente implementado. Escolha entre Brutamontes e Burro de Carga tem vaga própria e dispensa requisitos; escolhe a mecânica que já consta em Jogar. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-orc-hulking"></a>

### Imponente · Hulking

**Origem e fonte.** Orc. p. 26. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Para Agarrar e Empurrar, você conta como uma categoria de tamanho maior.

**Implementação e avaliação.** Parcialmente implementado. A habilidade é marcada como incorporada, mas a ficha de jogador não mostra o tamanho efetivo para Agarrar e Empurrar no ataque pertinente. Usar lembrete contextual, sem mudar tamanho de ancestralidade. [ancestry-appearance.ts, linha 10](../../../packages/domain/src/ancestry-appearance.ts#L10).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Imponente.

## Raijin · Spark Kindled

<a id="ancestries-spark-kindled-affinity-spark-kindled"></a>

### Afinidade com a eletricidade · Shock Affinity

**Origem e fonte.** Raijin. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você conhece o feitiço Relâmpago e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.

**Implementação e avaliação.** Totalmente implementado. Relâmpago, perícia escolhida e desconto da Entrega têm origem ancestral no resumo e na cotação. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-spark-kindled-lightning-form"></a>

### Forma elétrica · Lightning Form

**Origem e fonte.** Raijin. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Reduza o dano de choque que sofrer pela metade do seu nível, arredondada para cima.

**Implementação e avaliação.** Totalmente implementado. Redução de Choque aparece em Resistências com escala de metade do nível arredondada para cima. [ancestry-appearance.ts, linha 14](../../../packages/domain/src/ancestry-appearance.ts#L14).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Silfo · Air Kindled

<a id="ancestries-air-kindled-affinity-air-kindled"></a>

### Afinidade com o ar · Air Affinity

**Origem e fonte.** Silfo. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você conhece o feitiço Brisa e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.

**Implementação e avaliação.** Totalmente implementado. Brisa concedida, perícia selecionável e desconto ancestral entram pelo mesmo caminho de Conjuração. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-air-kindled-jetstream"></a>

### Corrente de ar · Jetstream

**Origem e fonte.** Silfo. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Enquanto não estiver Incapacitado, você fica sob o efeito do feitiço Levitar.

**Implementação e avaliação.** Ausente. O texto dá Levitar automaticamente enquanto capaz, mas o conjunto de modos de Jogar não representa esse movimento. Exibir nota em Velocidades enquanto não Incapacitado; não cobrar Mana nem ocupar Concentração. [ancestry-appearance.ts, linha 16](../../../packages/domain/src/ancestry-appearance.ts#L16).

**Testes relacionados.** [build-matrix.test.ts, linha 163](../../../tests/build-matrix.test.ts#L163). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Implementar suporte funcional. Nível **2** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Corrente de ar.

## Slime · Acid Kindled

<a id="ancestries-acid-kindled-affinity-acid-kindled"></a>

### Afinidade com o ácido · Acid Affinity

**Origem e fonte.** Slime. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você conhece o feitiço Gosma e pode Conjurá-lo com uma perícia de sua escolha e desconto de 1 Mana na Forma de Entrega.

**Implementação e avaliação.** Totalmente implementado. Gosma entra como feitiço conhecido com perícia escolhida e desconto de Entrega. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="ancestries-acid-kindled-amorphous"></a>

### Amorfo · Amorphous

**Origem e fonte.** Slime. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode se mover pelo espaço de outros Seres e se espremer por espaços apertados sem prejudicar seu Movimento.

**Implementação e avaliação.** Somente texto. Passagem por corpos e frestas depende do mapa; qualquer suporte de ocupação da Mesa é distinto da ficha Jogar. [gm-footprint.ts, linha 8](../../../packages/domain/src/gm-footprint.ts#L8).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="ancestries-acid-kindled-corrosive-form"></a>

### Forma corrosiva · Corrosive Form

**Origem e fonte.** Slime. prévia do Spellbook, sem página registrada no catálogo. Traço disponível desde o nível 1. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Reduza o dano de ácido que sofrer pela metade do seu nível, arredondada para cima.

**Implementação e avaliação.** Totalmente implementado. Redução de Ácido escala com o nível e aparece no mesmo resumo de Resistências, sem aplicar dano automaticamente. [ancestry-appearance.ts, linha 15](../../../packages/domain/src/ancestry-appearance.ts#L15).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.
