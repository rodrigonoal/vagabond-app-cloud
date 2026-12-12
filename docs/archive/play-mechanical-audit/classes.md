# Habilidades de classe

[Índice](README.md) · [Cobertura completa](coverage.md)

As avaliações de impacto são estimativas para personagens que possuem a habilidade ou o feitiço. A evidência de código identifica o ponto relevante do fluxo. Um teste que apenas menciona a entrada confirma a referência ou o cenário coberto, e não implica teste de todas as cláusulas.

## Alquimista · Alchemist

<a id="classes-alchemy"></a>

### Alquimia · Alchemy

**Origem e fonte.** Alquimista, nível 1. p. 29. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Escolha quatro fórmulas de itens alquímicos com valor de até 50 pratas cada. Para fabricar qualquer uma delas, você precisa apenas de 5 pratas em materiais e de ferramentas de alquimia equipadas.

**Texto da referência inglesa.** Choose 4 Alchemical Items (p. 84) with a value no higher than (your Level × 50s). You only need 5s of Materials and Alchemy Tools equipped to Craft them. You learn to Craft 1 other Alchemical Item this way every 3 Levels hereafter.

**Implementação e avaliação.** Parcialmente implementado. Progressão abre fórmulas e Jogar lista e registra fabricação. Conferir exigência de equipamento no verificador de fabricação, além de saldo e carga. [custom-gear.ts, linha 5](../../../packages/domain/src/custom-gear.ts#L5), [GearSheet.tsx, linha 111](../../../apps/web/src/sheet/GearSheet.tsx#L111).

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Fabricação, Inventário e Ritual**. Reaproveitar o seletor e a confirmação da transação na seção pertinente. Debitar recursos e atualizar item ou vínculo juntos após confirmação. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / alto / baixa / média / moderado.

- [ ] Aprovar a proposta para Alquimia.

<a id="classes-catalyze"></a>

### Catálise · Catalyze

**Origem e fonte.** Alquimista, nível 1. p. 29. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Mãos Rápidas. Pode fabricar itens alquímicos com a Ação Usar. Fabricar com uma Ação não conta como passar uma Jornada nessa atividade.

**Texto da referência inglesa.** You gain the Deft Hands Perk (p. 68), and can Craft Alchemical Items with the Use Action.

**Implementação e avaliação.** Totalmente implementado. Mãos Rápidas é concedida por classe. Tempo de fabricar e a Jornada continuam decisão da mesa. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [PlayRituals.tsx](../../../apps/web/src/sheet/PlayRituals.tsx).

**Recomendação.** Manter a implementação atual. Nível **0** · prioridade **N/A** · precedente **Fabricação, Inventário e Ritual**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-alchemist-eureka"></a>

### Eureca · Eureka

**Origem e fonte.** Alquimista, nível 2. p. 29. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao superar a dificuldade de um Teste de Ofício por 10 ou mais, ganhe um Dado de Estudo. A margem cai em 1 a cada 4 níveis.

**Implementação e avaliação.** Somente texto. A margem de Ofício escala pela regra. Confirmada a margem, some Estudo pelo contador existente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-alchemist-potency"></a>

### Potência · Potency

**Origem e fonte.** Alquimista, nível 4. p. 29. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Os itens alquímicos que você usar recebem +1 no total de dano ou de cura, e seus dados podem explodir. O bônus passa a +2 no nível 8.

**Implementação e avaliação.** Ausente. Ataques e fórmulas leem o item, sem aplicar o bônus nem explosão de uso alquímico de classe. Anotar o bônus e habilitar a configuração no rolador junto ao efeito pertinente. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Implementar suporte funcional. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Potência.

<a id="classes-alchemist-mix"></a>

### Mistura · Mix

**Origem e fonte.** Alquimista, nível 6. p. 29. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Use a Ação Usar e gaste um Dado de Estudo para misturar dois itens alquímicos. Ambos fazem efeito juntos quando usados. A mistura perde o efeito no seu próximo turno.

**Implementação e avaliação.** Ausente. Fabricar/usar itens existe; não há registro do par misturado nem pagamento de Estudo. Reusar seleção de inventário e anotação temporária, com término manual no turno. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [PlayRituals.tsx](../../../apps/web/src/sheet/PlayRituals.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P1** · precedente **Fabricação, Inventário e Ritual**. Reaproveitar o seletor e a confirmação da transação na seção pertinente. Debitar recursos e atualizar item ou vínculo juntos após confirmação. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / moderado.

- [ ] Aprovar a proposta para Mistura.

<a id="classes-alchemist-prima-materia"></a>

### Matéria-prima · Prima Materia

**Origem e fonte.** Alquimista, nível 10. p. 29. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Gaste um Dado de Estudo para fabricar um item alquímico de até 10 ouros sem materiais.

**Implementação e avaliação.** Ausente. Fabricar cobra materiais; falta cotação especial de 10 ouros com Estudo no lugar de materiais. Reusar o diálogo e debitar só ao confirmar. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [PlayRituals.tsx](../../../apps/web/src/sheet/PlayRituals.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P1** · precedente **Fabricação, Inventário e Ritual**. Reaproveitar o seletor e a confirmação da transação na seção pertinente. Debitar recursos e atualizar item ou vínculo juntos após confirmação. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / moderado.

- [ ] Aprovar a proposta para Matéria-prima.

## Bárbaro · Barbarian

<a id="classes-rage"></a>

### Fúria · Rage

**Origem e fonte.** Bárbaro, nível 1. p. 31. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você pode entrar em Fúria quando atacar um inimigo ou sofrer dano.

Enquanto estiver Em Fúria, aumente em uma categoria os dados de dano das suas armas. Se estiver sem armadura ou usando armadura leve, reduza em 1 o dano recebido por dado de dano.

A Fúria termina se, ao fim do seu Turno, você não tiver atacado um inimigo nem sofrido dano desde o seu último Turno.

**Implementação e avaliação.** Totalmente implementado. Botão registra e encerra Em Fúria, alterando dados da arma e redução condicional de ataque em armadura leve. Inconsciência reconcilia a condição, término de turno continua manual. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-wrath"></a>

### Ira · Wrath

**Origem e fonte.** Bárbaro, nível 1. p. 31. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Superar limites e pode usá-la a qualquer momento enquanto estiver Em Fúria. A Fadiga não impede que você use Correr ou Superar limites.

**Implementação e avaliação.** Parcialmente implementado. Superar Limites é concedida e Correr consulta a isenção em Fúria. A exceção que amplia o momento de usar Superar Limites fica textual, pois a ficha não executa o turno. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Ira.

<a id="classes-barbarian-aggressor"></a>

### Agressor · Aggressor

**Origem e fonte.** Bárbaro, nível 2. p. 31. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ganhe 5 pés de velocidade, com mais 5 pés a cada 4 níveis. Na primeira rodada de combate, dobre esse bônus.

**Implementação e avaliação.** Parcialmente implementado. O bônus permanente entra por nível; dobro da primeira rodada não está calculado. Lembrete contextual em Velocidades, sem novo contador de rodada. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Agressor.

<a id="classes-barbarian-rip-and-tear"></a>

### Dilacerar · Rip and Tear

**Origem e fonte.** Bárbaro, nível 4. p. 31. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Enquanto estiver Em Fúria, o dano das suas armas recebe +1 e seus dados podem explodir. Aplique o bônus também a cada dado adicional gerado pela explosão. O bônus passa a +2 no nível 8.

**Implementação e avaliação.** Parcialmente implementado. Perfil de dano ganha explosão e bônus por dado enquanto em Fúria. O rolador lê a expressão do ataque; verificar se o total de cadeia incorpora o bônus por cada dado adicional, em vez de mostrar só faces. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Dilacerar.

<a id="classes-barbarian-bloodthirsty"></a>

### Sede de sangue · Bloodthirsty

**Origem e fonte.** Bárbaro, nível 6. p. 31. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Seus ataques contra seres com PV abaixo do máximo têm Vantagem. Você os percebe à distância Distante como com Visão às cegas.

**Implementação e avaliação.** Somente texto. PV do alvo e percepção Distante são da mesa; Vantagem tem controle genérico. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-barbarian-rancor"></a>

### Rancor · Rancor

**Origem e fonte.** Bárbaro, nível 10. p. 31. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Enquanto estiver Em Fúria, você só pode morrer por Fadiga.

**Implementação e avaliação.** Somente texto. Jogar permite PV 0 e não decreta morte por ataque automaticamente. A exceção de morte por Fadiga fica no texto. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

## Bardo · Bard

<a id="classes-virtuoso"></a>

### Virtuoso · Virtuoso

**Origem e fonte.** Bardo, nível 1. p. 33. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Gaste uma Ação ou abra mão do Movimento para escolher um benefício e fazer um teste de Atuação. Se passar, seu grupo recebe o benefício nesta rodada. Inspiração: bônus de d6 em rolagens de cura. Resolução: Vantagem nos Testes de Resistência. Valor: Vantagem nos Testes de ataque e Conjuração.

**Implementação e avaliação.** Totalmente implementado. Controle escolhe benefício e registra estado; Resistências e Ataques mostram Resolução/Valor, e Inspiração tem lembrete. Atuação e fim de rodada continuam manuais. [character.ts, linha 126](../../../packages/domain/src/character.ts#L126), [play-layout.ts, linha 4](../../../packages/domain/src/play-layout.ts#L4), [progress.ts, linha 13](../../../packages/domain/src/progress.ts#L13).

**Testes relacionados.** [build-matrix.test.ts, linha 197](../../../tests/build-matrix.test.ts#L197), [play-progress.test.ts, linha 29](../../../tests/play-progress.test.ts#L29). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-well-versed"></a>

### Versatilidade · Well-Versed

**Origem e fonte.** Bardo, nível 1. p. 33. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ignora os pré-requisitos de valor mínimo de atributo das habilidades gerais e ganha uma habilidade de sua escolha. Os demais pré-requisitos continuam valendo.

**Texto da referência inglesa.** You ignore Stat minimum Prerequisites for Perks, and gain a Perk of your choice.

**Implementação e avaliação.** Totalmente implementado. A derivação ignora só mínimos de atributo e concede a vaga do Bardo; os demais requisitos continuam verificados. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-bard-overtuned"></a>

### Afinação perfeita · Overtuned

**Origem e fonte.** Bardo, nível 2. p. 33. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ganhe 1 Sorte quando um bônus de d6 que você concede elevar o resultado de um d20 a 21 ou mais. O limite cai em 1 a cada 4 níveis.

**Implementação e avaliação.** Somente texto. O dado pode ter sido concedido a outra pessoa. Conferir margem e receber Sorte no controle existente é suficiente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-bard-audacity"></a>

### Audácia · Audacity

**Origem e fonte.** Bardo, nível 4. p. 33. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Quando obtiver um crítico em um teste de Atuação de Virtuoso ou em um Teste de Resistência, você pode deixar um Ser que possa ouvi-lo Em Fúria, Enfeitiçado, Confuso ou Amedrontado por Cd4. A partir do nível 8, use Cd6. Quando a condição acabar, o Ser fica imune a esta habilidade até o fim da Jornada.

**Implementação e avaliação.** Somente texto. Escolha de Ser, condição, contagem e imunidade do alvo são de mesa. Evitar painel para terceiros. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-bard-enjoy-the-silence"></a>

### Aprecie o silêncio · Enjoy the Silence

**Origem e fonte.** Bardo, nível 6. p. 33. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ignore efeitos que dependam de você ouvi-los e tenha Vantagem em Testes de Resistência contra ficar Em Fúria, Enfeitiçado, Confuso ou Amedrontado.

**Implementação e avaliação.** Totalmente implementado. Resistências lembra as quatro condições e a imunidade a efeitos auditivos fica textual. [save-reminders.ts, linha 8](../../../packages/domain/src/save-reminders.ts#L8).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-bard-climax"></a>

### Clímax · Climax

**Origem e fonte.** Bardo, nível 10. p. 33. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Seus dados de bônus e os que você concede podem explodir.

**Implementação e avaliação.** Parcialmente implementado. O painel Virtuoso reconhece Clímax e comunica explosão. Rolagens de bônus fora dele continuam manuais e devem receber a mesma nota apenas quando relevantes. [PlayHunterMark.tsx](../../../apps/web/src/sheet/PlayHunterMark.tsx), [PlayHex.tsx](../../../apps/web/src/sheet/PlayHex.tsx).

**Testes relacionados.** [play-progress.test.ts, linha 29](../../../tests/play-progress.test.ts#L29). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Marca do Caçador e Maldição**. Reaproveitar o registro de alvo/efeito e o indicador contextual somente quando ativo. O jogador informa o alvo e encerra o efeito quando a mesa confirmar. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Clímax.

## Arlequim · Jester

<a id="classes-jester-hybrid"></a>

### Arquétipo Híbrido · Archetype: Hybrid

**Origem e fonte.** Arlequim, nível 1. prévia do Spellbook, sem página registrada no catálogo. Níveis na referência local **1, 6, 10**. Entrada ou mudança na lista de progressão em **1, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Use seu nível de Arlequim para as habilidades que recebe do Bardo e do Ladino.

**Implementação e avaliação.** Totalmente implementado. Habilidades herdadas são inseridas em deriveCharacter com o nível do Arlequim; Virtuoso e Furtivo usam as mesmas superfícies. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-jester-sickle-and-lute"></a>

### Foice e Alaúde · Sickle & Lute

**Origem e fonte.** Arlequim, nível 1. prévia do Spellbook, sem página registrada no catálogo. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Escolha Virtuoso, do Bardo, ou Ataque Furtivo, do Ladino. No nível 6, você ganha a outra habilidade.

**Implementação e avaliação.** Totalmente implementado. Escolha inicial guarda trilha e injeta a habilidade selecionada; o restante passa por progressão. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-jester-mockery"></a>

### Zombaria · Mockery

**Origem e fonte.** Arlequim, nível 1. prévia do Spellbook, sem página registrada no catálogo. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Provocador. Pode usar seu efeito abrindo mão do Movimento e afetar todos os seres Próximos à sua escolha que possam ouvir ou ver você.

**Implementação e avaliação.** Totalmente implementado. Provocador é concessão fixa e seus alvos múltiplos e troca de Movimento ficam no texto da classe. Teste de Influência já existe. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-jester-tricky-maneuvers"></a>

### Manobras Ardilosas · Tricky Maneuvers

**Origem e fonte.** Arlequim, nível 2. prévia do Spellbook, sem página registrada no catálogo. Níveis na referência local **2**. Entrada ou mudança na lista de progressão em **2**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Reduza o resultado necessário para obter um crítico em Reflexo em um valor igual ao seu nível de Arlequim dividido por 4, arredondado para cima.

**Implementação e avaliação.** Totalmente implementado. A ficha apresenta limiar de Reflexo calculado com teto da divisão por quatro, sem impor efeitos ao resultado. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-jester-lucky-streak"></a>

### Maré de Sorte · Lucky Streak

**Origem e fonte.** Arlequim, nível 4. prévia do Spellbook, sem página registrada no catálogo. Níveis na referência local **4**. Entrada ou mudança na lista de progressão em **4**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Quando obtiver um crítico, ganhe 2 pontos de Sorte em vez de 1. Se estiver sem Sorte durante uma Pausa, ganhe 1 ponto de Sorte.

**Implementação e avaliação.** Parcialmente implementado. Pausa a Sorte zero dá um ponto do nível previsto. O prêmio por crítico permanece manual; lembrar valor junto a Sorte só se confusão recorrente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Maré de Sorte.

<a id="classes-jester-sickle-lute-enhancement"></a>

### Aprimoramento de Foice e Alaúde · Sickle & Lute Enhancement

**Origem e fonte.** Arlequim, nível 6. prévia do Spellbook, sem página registrada no catálogo. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ganhe a habilidade que faltava entre Virtuoso e Ataque Furtivo.

**Implementação e avaliação.** Totalmente implementado. Nível 6 injeta a trilha que faltava em vez de repetir a inicial. Testes de avanço e classificação de visibilidade atestam a escolha. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-jester-perfect-goad"></a>

### Provocação Perfeita · Perfect Goad

**Origem e fonte.** Arlequim, nível 8. prévia do Spellbook, sem página registrada no catálogo. Níveis na referência local **8**. Entrada ou mudança na lista de progressão em **8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Escolha um ser que você tenha provocado com Provocador. Enquanto mantiver o Foco nesta habilidade, seus aliados obtêm um crítico nos Testes de Resistência contra os ataques desse alvo ao superar a dificuldade em 10 ou mais. Gaste 1 Sorte cada vez que iniciar o Foco nesta habilidade.

**Implementação e avaliação.** Parcialmente implementado. Pode registrar Concentração genérica, mas o fluxo não registra o Ser provocado nem debita 1 Sorte. Reusar nome de alvo da Marca no próprio efeito, condicionando a confirmação ao pagamento. [concentration.ts, linha 9](../../../packages/domain/src/concentration.ts#L9).

**Recomendação.** Refinar a implementação existente. Nível **4** · prioridade **P2** · precedente **Concentração e Arma Imbuída**. Usar a ação existente de Concentração ou o indicador da arma elegível. Guardar o vínculo e removê-lo com o encerramento da origem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / alto / moderada e contextual / alta / alto.

- [ ] Aprovar a proposta para Provocação Perfeita.

<a id="classes-jester-finale"></a>

### Grande Final · Finale

**Origem e fonte.** Arlequim, nível 10. prévia do Spellbook, sem página registrada no catálogo. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Escolha e ganhe Clímax, do Bardo, ou Arma Letal, do Ladino.

**Implementação e avaliação.** Parcialmente implementado. O avanço salva variante e injeta a habilidade selecionada. Arma Letal herdada tem texto específico de dados furtivos, porém o gatilho de explosão em GearSheet testa o ID do doador; validar se dados comuns do ataque também passam a explodir indevidamente. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Refinar a implementação existente. Nível **1** · prioridade **P2** · precedente **Concessões e progressão**. Derivar a concessão nas escolhas do personagem e reaproveitar a linha de Habilidades ou o valor calculado associado. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / zero / baixa / baixo.

- [ ] Aprovar a proposta para Grande Final.

## Dançarino · Dancer

<a id="classes-step-up"></a>

### Passo inspirador · Step Up

**Origem e fonte.** Dançarino, nível 1. p. 35. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por rodada, quando se move, você pode fazer um teste de Acuidade. Se passar, outro ser à sua escolha que possa vê-lo pode realizar imediatamente uma Ação extra.

**Implementação e avaliação.** Somente texto. Teste de Acuidade e Ação extra de quem vê o Dançarino são jogados com a mesa; não marcar ações de aliados. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-footloose"></a>

### Pés ligeiros · Footloose

**Origem e fonte.** Dançarino, nível 1. p. 35. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Passar a Rasteira. Ao fazer um Teste de Resistência de Reflexo, role dois d20 e use o resultado maior.

**Texto da referência inglesa.** You gain the Fallaway Reverse Perk (p. 68) and, when you make a Reflex Save, roll two d20s and use the higher result.

**Implementação e avaliação.** Totalmente implementado. Passar a Rasteira é concedida e Reflexo lembra rolar dois d20 e manter o maior. Rolador é manual. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-dancer-evasive"></a>

### Esquiva · Evasive

**Origem e fonte.** Dançarino, nível 2. p. 35. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por rodada, depois de outro ser agir ou se mover, mova-se 10 pés sem gastar velocidade. Você pode continuar com a velocidade restante. A distância gratuita sobe 5 pés a cada 4 níveis.

**Implementação e avaliação.** Somente texto. Deslocamento em reação ao movimento de outro Ser não é parte da velocidade permanente. Mostrar distância calculada seria opcional se houver atrito, mantendo texto agora. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-dancer-captivator"></a>

### Cativar · Captivator

**Origem e fonte.** Dançarino, nível 4. p. 35. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Quando obtiver um crítico em um teste de Acuidade de Passo inspirador ou em um Teste de Resistência, você pode deixar um Ser que possa vê-lo Em Fúria, Enfeitiçado, Confuso ou Amedrontado por Cd4. A partir do nível 8, use Cd6. Quando a condição acabar, o Ser fica imune a esta habilidade até o fim da Jornada.

**Implementação e avaliação.** Somente texto. Crítico e condição/contagem são decididos com alvo externo. Sem monitor individual para cada pessoa imune. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-dancer-don-t-stop-me-now"></a>

### Ritmo imparável · Don’t Stop Me Now

**Origem e fonte.** Dançarino, nível 6. p. 35. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Terreno difícil não afeta sua caminhada. Tenha Vantagem em Resistências contra Paralisado, Contido, ser agarrado ou movido.

**Implementação e avaliação.** Totalmente implementado. Notas de Resistência cobrem condições; terreno difícil depende do mapa, com exceção consultável na habilidade. [save-reminders.ts, linha 9](../../../packages/domain/src/save-reminders.ts#L9).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-dancer-double-time"></a>

### Passo duplo · Double Time

**Origem e fonte.** Dançarino, nível 10. p. 35. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Use Passo inspirador duas vezes por rodada. Os seres afetados podem se mover até 10 pés sem gastar velocidade naquele turno.

**Implementação e avaliação.** Somente texto. Ação do aliado e limite de duas vezes na rodada ficam na mesa. Sem relógio redundante. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

## Druida · Druid

<a id="classes-primal-mystic"></a>

### Magia primal · Primal Mystic

**Origem e fonte.** Druida, nível 1. p. 37. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Conjure com Sobrevivência. Aprenda dois feitiços, um deles obrigatoriamente Metamorfose. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de Conjuração é 2 (1 mais metade do seu nível, arredondada para cima).

**Texto da referência inglesa.** You can Cast Spells using Survival. Spells: You learn 2 Spells, one of which must always be Polymorph. You learn 1 other Spell every 3 Levels hereafter. Mana: Your Max Mana is equal to (2 × your Level), and your Cast Max for Spells is equal to (1 + half your Level, round up).

**Implementação e avaliação.** Totalmente implementado. Metamorfose obrigatória, Sobrevivência, Mana e limite entram na progressão e no estimador. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-feral-shift"></a>

### Forma selvagem · Feral Shift

**Origem e fonte.** Druida, nível 1. p. 37. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Metamorfo. Ao Conjurar Metamorfose sobre si, você também pode realizar uma Ação da fera.

**Texto da referência inglesa.** You get the Shapechanger Perk (p. 72) and, when you Cast Polymorph on yourself, you can also take an Action of the Beast.

**Implementação e avaliação.** Totalmente implementado. Metamorfo é concedido; Forma Selvagem seleciona Fera, deriva ataques, armadura, sentido e movimento. O jogador usa sua Ação de Fera sem simulação de turno. [player-creatures.ts, linha 36](../../../packages/domain/src/player-creatures.ts#L36), [PlayWildShape.tsx, linha 35](../../../apps/web/src/sheet/PlayWildShape.tsx#L35).

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Forma Selvagem e Criaturas**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-druid-tempest-within"></a>

### Tempestade interior · Tempest Within

**Origem e fonte.** Druida, nível 2. p. 37. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Reduza em 1 o dano de Frio, Fogo e Choque que receber. A redução passa a 2 no nível 6 e a 3 no nível 10.

**Implementação e avaliação.** Totalmente implementado. Jogar lista Frio, Fogo e Choque com redução que cresce no 6 e 10. Aplicação por dano recebido é manual. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-druid-savagery"></a>

### Selvageria · Savagery

**Origem e fonte.** Druida, nível 4. p. 37. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Seus ataques em forma de Fera contam como ataques de Relíquia. Some +1 ao dano desses ataques e ao seu nível efetivo para Metamorfose. Ambos os bônus passam a +2 no nível 8.

**Implementação e avaliação.** Parcialmente implementado. O limite efetivo da forma cresce nos níveis 4 e 8 e o bônus aparece em Habilidades da fera. A linha de Ataques e seu atalho do rolador ainda usam o dado bruto do perfil. Apresentar o bônus na ação ofensiva elegível e alinhar o atalho sem duplicar o texto das habilidades. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Selvageria.

<a id="classes-druid-beast-mode"></a>

### Soltar a Fera · Beast Mode

**Origem e fonte.** Druida, nível 6. p. 37. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Quando for o único alvo da sua Metamorfose, você pode tornar a duração do feitiço contínua.

**Implementação e avaliação.** Ausente. A forma de Jogar exige Metamorfose em Concentração e some junto; falta escolher a duração contínua quando único alvo. Reusar o controle da Forma, preservando a saída para forma original, sem ocupar vaga de Foco. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx).

**Recomendação.** Implementar suporte funcional. Nível **4** · prioridade **P1** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / moderada e contextual / alta / alto.

- [ ] Aprovar a proposta para Soltar a Fera.

<a id="classes-druid-force-of-nature"></a>

### Força da natureza · Force of Nature

**Origem e fonte.** Druida, nível 10. p. 37. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por Jornada, ao chegar a 0 PV, você pode se transformar em fera e recuperar o total de PV da ficha dela.

**Implementação e avaliação.** Ausente. Existe escolha de Fera e editor de PV, mas não gatilho opcional em 0 nem recuperação máxima da Fera com limite de Jornada. Reusar Forma e Recursos, com ação quando cabível e sem transformar automaticamente. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P1** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Força da natureza.

## Guerreiro · Fighter

<a id="classes-fighting-style"></a>

### Estilo de combate · Fighting Style

**Origem e fonte.** Guerreiro, nível 1. p. 39. Níveis na referência local **1, 4, 8**. Entrada ou mudança na lista de progressão em **1, 4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha uma habilidade que tenha como pré-requisito treinamento em Briga, Acuidade, Armas Brancas ou Pontaria. Cumpra um desses requisitos de treinamento e ignore os demais pré-requisitos da habilidade.

**Texto da referência inglesa.** You gain a Perk with either the Brawl, Finesse, Melee, or Ranged Training prerequisite (p. 64), ignoring other prerequisites. You gain another Perk this way at 4th Level and every 4 Levels thereafter.

**Implementação e avaliação.** Totalmente implementado. Seleções de estilo em criação e avanço seguem requisitos de treino permitidos, inclusive revisões. O comportamento em Jogar advém de cada perícia/habilidade escolhida. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-momentum"></a>

### Ímpeto · Momentum

**Origem e fonte.** Guerreiro, nível 1. p. 39. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Se passar em um Teste de Resistência contra um ataque inimigo ou reduzir o dano dele a 0, seu próximo ataque até o fim do seu turno tem Vantagem.

**Implementação e avaliação.** Somente texto. A ficha não sabe se o ataque foi reduzido a zero nem se o próximo ataque é válido. Preencher Vantagem no rolador basta. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-fighter-valor"></a>

### Valor · Valor

**Origem e fonte.** Guerreiro, nível 2. p. 39. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Reduza em 1 o resultado necessário para obter um crítico em ataques e em Resistências contra ataques. A redução aumenta a cada 4 níveis.

**Implementação e avaliação.** Totalmente implementado. Limiar de ataque é calculado por nível e Afiada; Resistências mostra redução no contexto de ataque. O usuário resolve o crítico. [save-reminders.ts, linha 31](../../../packages/domain/src/save-reminders.ts#L31).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-fighter-muster-for-battle"></a>

### Pronto para a batalha · Muster for Battle

**Origem e fonte.** Guerreiro, nível 6. p. 39. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você tem duas Ações no primeiro turno.

**Implementação e avaliação.** Somente texto. Duas Ações na abertura mudam o turno, não um valor de ficha persistente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-fighter-harrying"></a>

### Pressão · Harrying

**Origem e fonte.** Guerreiro, nível 10. p. 39. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao usar a Ação Atacar, faça um ataque extra.

**Implementação e avaliação.** Somente texto. Ataque adicional usa a mesma linha de Ataques. Não contar Ações nem criar segundo botão. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

## Pistoleiro · Gunslinger

<a id="classes-deadeye"></a>

### Mira letal · Deadeye

**Origem e fonte.** Pistoleiro, nível 1. p. 41. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Quando fizer um ataque à distância, reduza em 1 o resultado necessário no d20 para obter um crítico nos seus ataques à distância seguintes. A redução acumula até três vezes. Zere os acúmulos ao fim do seu turno se você não tiver acertado um ataque à distância nesse turno.

**Implementação e avaliação.** Ausente. Ataques não registram os acúmulos de redução de crítico até três. Reusar contador contextual de Ataques com ajuste no limiar e limpar manualmente no fim do turno previsto. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P1** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / recorrente com a opção ativa / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Mira letal.

<a id="classes-shooting-irons"></a>

### Tiro defensivo · Shooting Irons

**Origem e fonte.** Pistoleiro, nível 1. p. 41. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Saque Rápido. Uma vez por rodada, pode responder a um ataque que acertaria com um ataque à distância. Se passar no teste, reduza o dano do ataque do alvo pelo dano do seu próprio ataque.

**Texto da referência inglesa.** You gain the Quick Draw Perk (p. 71) and, once per Round, you can make a Ranged attack against an attack that would hit. If you pass, reduce the damage dealt by the Target’s attack by your attack’s damage.

**Implementação e avaliação.** Totalmente implementado. Saque Rápido já é concedido. A resposta uma vez por rodada usa o ataque existente e redução decidida pela mesa. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-gunslinger-bad-medicine"></a>

### Remédio Amargo · Bad Medicine

**Origem e fonte.** Pistoleiro, nível 2. p. 41. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao superar a dificuldade de um ataque à distância por 10 ou mais, o alvo fica Vulnerável e o ataque também atinge os Seres em linha atrás dele que estiverem no alcance da arma. A margem necessária cai para 9 no nível 6 e 8 no nível 10.

**Implementação e avaliação.** Implementado incorretamente. GearSheet associa o valor calculado à nota de críticos com dados extras, enquanto a regra trata de superar margem 10/9/8, Vulnerável e atingir a linha. Substituir a nota pelo limiar correto e separar Grit. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P0** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / recorrente com a opção ativa / moderado / baixa / baixa / alto.

- [ ] Aprovar a proposta para Remédio Amargo.

<a id="classes-gunslinger-grit"></a>

### Fibra · Grit

**Origem e fonte.** Pistoleiro, nível 4. p. 41. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você tem Vantagem nos Testes de Resistência contra Cego, Confuso, Atordoado e Amedrontado. Seus críticos com ataques à distância podem explodir e recebem +1 de dano. O bônus passa a +2 no nível 8.

**Implementação e avaliação.** Implementado incorretamente. Resistências mostra as quatro Vantagens. Em Ataques o indicador usa a progressão de Remédio Amargo e só anuncia a explosão a partir do nível 6. Fibra concede explosão desde o nível 4 e bônus fixo de dano +1/+2 nos níveis 4/8. Corrigir a origem, o limiar e a unidade no mesmo indicador. [save-reminders.ts, linha 11](../../../packages/domain/src/save-reminders.ts#L11).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P0** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / recorrente com a opção ativa / moderado / baixa / baixa / alto.

- [ ] Aprovar a proposta para Fibra.

<a id="classes-gunslinger-headshot"></a>

### Na Cabeça · Headshot

**Origem e fonte.** Pistoleiro, nível 6. p. 41. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Seus críticos com ataques à distância ignoram Armadura.

**Implementação e avaliação.** Ausente. Não há indicação específica de ignorar Armadura nos críticos de Pontaria. Acrescentar ao detalhe de crítico, sem abater dano automaticamente. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Implementar suporte funcional. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Na Cabeça.

<a id="classes-gunslinger-high-noon"></a>

### Duelo ao Meio-dia · High Noon

**Origem e fonte.** Pistoleiro, nível 10. p. 41. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao matar um inimigo com um ataque à distância, você pode fazer outro ataque.

**Implementação e avaliação.** Somente texto. Ataque extra após morte depende do alvo externo; realizar pelo ataque já visível. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

## Caçador · Hunter

<a id="classes-hunters-mark"></a>

### Marca do caçador · Hunter’s Mark

**Origem e fonte.** Caçador, nível 1. p. 43. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao atacar um alvo ou abrir mão do Movimento, você pode declará-lo sua Marca até declarar uma nova. Contra sua Marca, armas com a propriedade Afiada ou Brutal também recebem a outra propriedade e você causa um crítico se um bônus elevar o resultado acima da sua faixa de crítico. Em testes para rastrear a Marca, role dois d20 e use o maior.

**Implementação e avaliação.** Totalmente implementado. Guarda alvo nomeado; mostra concessão cruzada Afiada/Brutal apenas contra a Marca, regra do crítico e rastreio. A condição sobre qual alvo foi atingido fica manual. [PlayHunterMark.tsx, linha 18](../../../apps/web/src/sheet/PlayHunterMark.tsx#L18).

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-survivalist"></a>

### Mestre da sobrevivência · Survivalist

**Origem e fonte.** Caçador, nível 1. p. 43. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha uma habilidade que exija treinamento em Sobrevivência, ignorando os demais pré-requisitos. Você tem Vantagem nos testes de rastrear, navegar e resistir a temperaturas extremas. Pode coletar ao viajar em ritmo normal.

**Implementação e avaliação.** Totalmente implementado. Vaga de habilidade usa Sobrevivência; Resistências exibe a Vantagem a temperaturas. Navegar, rastrear e coletar a ritmo normal continuam contextuais. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-hunter-rover"></a>

### Andarilho · Rover

**Origem e fonte.** Caçador, nível 2. p. 43. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Terreno difícil não afeta a caminhada. Você pode escalar e nadar. Ganhe 5 pés de velocidade, com mais 5 pés a cada 4 níveis.

**Implementação e avaliação.** Totalmente implementado. Velocidade, Escalada e Natação são modos derivados a partir do nível. Terreno difícil é decidido pela mesa. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-hunter-lethal-precision"></a>

### Precisão letal · Lethal Precision

**Origem e fonte.** Caçador, nível 4. p. 43. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Durante seu turno, quando você ou um aliado causa dano ao alvo da sua Marca, some 1 de dano. O bônus sobe em 1 a cada 4 níveis.

**Implementação e avaliação.** Totalmente implementado. Marca ativa informa +1/+2 para ataques contra o alvo durante o turno, inclusive aliados. Não somar aos danos contra outros alvos. [PlayHunterMark.tsx](../../../apps/web/src/sheet/PlayHunterMark.tsx), [PlayHex.tsx](../../../apps/web/src/sheet/PlayHex.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-hunter-killer-instinct"></a>

### Instinto assassino · Killer Instinct

**Origem e fonte.** Caçador, nível 6. p. 43. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Perceba seres à distância Distante como com Visão às cegas se forem sua Marca ou tiverem perdido PV.

**Implementação e avaliação.** Totalmente implementado. Detalhe da Marca mostra percepção do marcado ou feridos com alcance Distante. O estado verdadeiro desses alvos permanece com a mesa. [PlayHunterMark.tsx](../../../apps/web/src/sheet/PlayHunterMark.tsx), [PlayHex.tsx](../../../apps/web/src/sheet/PlayHex.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-hunter-apex-predator"></a>

### Predador supremo · Apex Predator

**Origem e fonte.** Caçador, nível 10. p. 43. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** O alvo da Marca tem Fraqueza contra seus ataques.

**Implementação e avaliação.** Totalmente implementado. A Fraqueza contra os ataques é exibida no detalhe ativo. Resolver dano do alvo é manual. [PlayHunterMark.tsx](../../../apps/web/src/sheet/PlayHunterMark.tsx), [PlayHex.tsx](../../../apps/web/src/sheet/PlayHex.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Clérigo · Luminary

<a id="classes-theurgy"></a>

### Magia divina · Theurgy

**Origem e fonte.** Clérigo, nível 1. p. 45. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Conjure com Misticismo. Aprenda quatro feitiços, um deles obrigatoriamente Reviver. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de Conjuração é 3 (2 mais seu nível).

**Texto da referência inglesa.** You can Cast Spells using Mysticism. Spells: You learn 4 Spells, one of which must always be Life. You learn 1 other Spell every 2 Levels hereafter. Mana: Your Max Mana is equal to (4 × your Level), and your Cast Max for Spells is equal to (2 + your Level).

**Implementação e avaliação.** Totalmente implementado. Progressão e calculadora recebem Misticismo, quatro iniciais, Reviver obrigatório, recursos e limite. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-radiant-healer"></a>

### Cura radiante · Radiant Healer

**Origem e fonte.** Clérigo, nível 1. p. 45. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Cura Aprimorada. Além disso, as rolagens de cura dos seus feitiços também podem explodir no maior resultado do dado.

**Texto da referência inglesa.** You get the Assured Healer Perk (p. 64), and the healing rolls of your Spells can also Explode on their highest value.

**Implementação e avaliação.** Parcialmente implementado. Cura Aprimorada é concedida e a linha de Conjuração informa os extremos de explosão. Se adicionar preseleção de cura, incluir tanto 1 quanto o máximo sem afetar dano. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Cura radiante.

<a id="classes-luminary-overheal"></a>

### Cura excedente · Overheal

**Origem e fonte.** Clérigo, nível 2. p. 45. Níveis na referência local **2**. Entrada ou mudança na lista de progressão em **2**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por Ação em que restaura PV, some metade do seu nível ao total. Uma vez por turno, dê a cura excedente do alvo a você ou a um ser que consiga ver.

**Implementação e avaliação.** Ausente. Curar PV permanece manual; falta mostrar o bônus por Ação e a transferência excedente. Mostrar o valor por nível nas curas aplicáveis, sem transferir PV entre fichas. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Implementar suporte funcional. Nível **2** · prioridade **P1** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Cura excedente.

<a id="classes-luminary-ever-cure"></a>

### Cura de aflições · Ever-Cure

**Origem e fonte.** Clérigo, nível 4. p. 45. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao restaurar PV, você pode encerrar no alvo uma destas condições. Em Fúria, Cego, Enfeitiçado, Confuso, Atordoado, Amedrontado, Paralisado ou Enjoado. O limite sobe em 1 a cada 4 níveis.

**Implementação e avaliação.** Somente texto. A ficha tem Estados removíveis e cura manual. A escolha de condição e limite por escala ficam na regra, inclusive em aliados. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-luminary-revivify"></a>

### Reviver · Revivify

**Origem e fonte.** Clérigo, nível 6. p. 45. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Seu feitiço Reviver pode reviver um ser morto há até 1 hora. Ao morrer, você revive na hora. Você só pode reviver assim uma vez por dia.

**Implementação e avaliação.** Somente texto. Prazo de morte e uso diário são da mesa. Reviver mantém caixa de regras e aplicação manual a alvos. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-luminary-life-giver"></a>

### Doador de vida · Life-Giver

**Origem e fonte.** Clérigo, nível 10. p. 45. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Se um Ser que você reviver tinha mais de 4 pontos de Fadiga, ele volta com 4. O seu feitiço Reviver não acrescenta Fadiga. A descrição de Reviver (p. 96) impede Conjurar sobre um alvo com 5 de Fadiga. O livro não informa se esta habilidade suspende essa restrição.

**Implementação e avaliação.** Sem verificação conclusiva. A aplicação de Reviver é manual. A própria tradução impressa no projeto alerta conflito entre Fadiga 5 como proibição e retorno com Fadiga 4. Exige decisão antes de qualquer controle. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Requer decisão do proprietário. Nível **0** · prioridade **P3** · precedente **Calculadora e resolução**. A decisão antecede qualquer ajuste.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — incerta / situacional / incerto / zero até decisão / indeterminada / alto.

- [ ] Registrar decisão sobre Doador de vida.

## Cavaleiro Arcano · Magus

<a id="classes-arcanum"></a>

### Magia arcana · Arcanum

**Origem e fonte.** Cavaleiro Arcano, nível 1. p. 47. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Mago de Batalha e Conjura com Arcanismo. Aprenda dois feitiços, um deles obrigatoriamente com base de dano. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de Conjuração é 2 (1 mais metade do seu nível, arredondada para cima).

**Texto da referência inglesa.** You gain the Gish Perk (p. 69) and can Cast Spells using Arcana. Spells: You learn 2 Spells, one of which must always have a damage base. You learn 1 other Spell every 3 Levels hereafter. Mana: Your Max Mana is equal to (2 × your Level), and your Cast Max for Spells is equal to (1 + half your Level, round up).

**Implementação e avaliação.** Totalmente implementado. Arcanismo, feitiço de dano obrigatório, Mana e limite são derivados; Mago de Batalha entra pela concessão de classe. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-enspell"></a>

### Arma imbuída · Enspell

**Origem e fonte.** Cavaleiro Arcano, nível 1. p. 47. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você pode manter uma Conjuração de Imbuir continuamente na sua arma e pode abrir mão do Movimento para trocar o feitiço.

**Implementação e avaliação.** Totalmente implementado. A ação Arma Imbuída persiste feitiço/arma e mostra marcador na linha equipada. Custo de Movimento para troca é decisão do turno. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-magus-spell-parry"></a>

### Aparar feitiço · Spell Parry

**Origem e fonte.** Cavaleiro Arcano, nível 2. p. 47. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Com uma arma imbuída equipada, se não sofrer dano de uma Conjuração inimiga e superar a dificuldade da Resistência por 10 ou mais, redirecione o feitiço. Role o dano novamente e ignore Imunidade. A margem cai em 1 a cada 4 níveis.

**Implementação e avaliação.** Somente texto. Margem, ausência de dano, novo alvo e Imunidade do inimigo são confirmados pela mesa. Ataque/rolador existentes bastam. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-magus-arcane-surge"></a>

### Surto arcano · Arcane Surge

**Origem e fonte.** Cavaleiro Arcano, nível 4. p. 47. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por rodada, ao entregar um feitiço com uma arma imbuída, pague 1 Mana a menos para afetar um alvo. O desconto sobe em 1 a cada 4 níveis.

**Implementação e avaliação.** Parcialmente implementado. O domínio calcula desconto opcional de entrega por arma, mas a interface não percorre a cotação dessa entrega imbuída. Reusar estimador ao acionar a linha Imbuída com opção por alvo. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Surto arcano.

<a id="classes-magus-esoteric-flow"></a>

### Fluxo esotérico · Esoteric Flow

**Origem e fonte.** Cavaleiro Arcano, nível 6. p. 47. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Seu ataque pode usar o tipo de dano do feitiço imbuído. Você fica permanentemente sob o efeito do feitiço Teletransporte.

**Implementação e avaliação.** Ausente. Linha de arma mostra feitiço vinculado, mas não expõe o tipo alternativo de dano nem Teletransporte permanente. Anotar a opção e a capacidade no ponto de uso. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Implementar suporte funcional. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Fluxo esotérico.

<a id="classes-magus-sword-sorcery"></a>

### Espada e feitiçaria · Sword & Sorcery

**Origem e fonte.** Cavaleiro Arcano, nível 10. p. 47. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por rodada, ao Atacar, você também pode Conjurar, e vice-versa.

**Implementação e avaliação.** Somente texto. Ataque e Conjuração já estão acessíveis. Combinar Ações sem relógio adicional é decisão da mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

## Mercador · Merchant

<a id="classes-deep-pockets"></a>

### Bolsos fundos · Deep Pockets

**Origem e fonte.** Mercador, nível 1. p. 49. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Mãos Rápidas e recebe 2 espaços extras para itens no nível 1.

**Texto da referência inglesa.** You gain the Deft Hands Perk (p. 68), and you gain 2 extra Item Slots now and every 3 Levels hereafter.

**Implementação e avaliação.** Totalmente implementado. Mãos Rápidas fixa e espaço extra são criados pela classe e acumulam com Burro de Carga. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-gold-sink"></a>

### Transmutação mercantil · Gold Sink

**Origem e fonte.** Mercador, nível 1. p. 49. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Com a Ação Usar, coloque itens que não sejam Relíquias Lendárias dentro de um recipiente. Escolha um item de valor igual ou menor que o valor total dos itens depositados. O item escolhido surge no lugar dos originais. Se o valor do item escolhido exceder 1 ouro, gaste 1 ponto de Sorte.

**Implementação e avaliação.** Totalmente implementado. Transmutar verifica valores e tipos, remove originais, adiciona destino e cobra Sorte quando devido. Ação Usar permanece manual. [sheet-inventory.ts, linha 171](../../../packages/domain/src/sheet-inventory.ts#L171), [PlayDetails.tsx, linha 182](../../../apps/web/src/sheet/PlayDetails.tsx#L182).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Fabricação, Inventário e Ritual**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-merchant-line-goes-up"></a>

### Em alta · Line Goes Up

**Origem e fonte.** Mercador, nível 2. p. 49. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ganhe 1 Sorte ao fazer uma Pausa ou passar uma Jornada fabricando ou viajando. Ao Descansar, ganhe 1 Sorte extra, com mais 1 a cada 4 níveis.

**Implementação e avaliação.** Totalmente implementado. Pausa e Descanso aplicam Sorte conforme nível. Ganho por Jornada fabricando ou viajando usa o contador manual porque a ficha não governa a viagem. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-merchant-diamond-hands"></a>

### Mãos de diamante · Diamond Hands

**Origem e fonte.** Mercador, nível 4. p. 49. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Com a Ação Usar, troque o poder de uma Relíquia que estiver segurando por outro de valor igual ou menor. Cada poder pode valer até 250 ouros no nível 4 ou 1.250 ouros a partir do nível 8.

**Implementação e avaliação.** Ausente. Inventário lida com Relíquias e poderes, mas não há troca de poder por valor na ação de classe. Reusar seleção de Relíquia e validação de valor quando houver regra de mesa suficiente. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [PlayRituals.tsx](../../../apps/web/src/sheet/PlayRituals.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P1** · precedente **Fabricação, Inventário e Ritual**. Reaproveitar o seletor e a confirmação da transação na seção pertinente. Debitar recursos e atualizar item ou vínculo juntos após confirmação. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / moderado.

- [ ] Aprovar a proposta para Mãos de diamante.

<a id="classes-merchant-opportunist"></a>

### Oportunista · Opportunist

**Origem e fonte.** Mercador, nível 6. p. 49. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por rodada, depois que outro ser agir ou se mover, você pode usar imediatamente a Ação Usar.

**Implementação e avaliação.** Somente texto. O gatilho é a ação ou movimento de outro Ser. Usar os controles existentes sem contador de turno. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-merchant-midas-touch"></a>

### Toque de Midas · Midas Touch

**Origem e fonte.** Mercador, nível 10. p. 49. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Aumente em 1 o Bônus ou Grau de relíquias equipadas.

**Implementação e avaliação.** Ausente. Não há ajuste geral de Grau/Bônus de Relíquias equipadas observado no inventário de Jogar. Aplicar só às métricas de item que já sejam estruturadas e listar o resto. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [PlayRituals.tsx](../../../apps/web/src/sheet/PlayRituals.tsx).

**Recomendação.** Implementar suporte funcional. Nível **1** · prioridade **P1** · precedente **Fabricação, Inventário e Ritual**. Reaproveitar o seletor e a confirmação da transação na seção pertinente. Debitar recursos e atualizar item ou vínculo juntos após confirmação. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / moderado / zero / baixa / baixo.

- [ ] Aprovar a proposta para Toque de Midas.

## Pugilista · Pugilist

<a id="classes-fisticuffs"></a>

### Arte dos punhos · Fisticuffs

**Origem e fonte.** Pugilista, nível 1. p. 51. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Punhos de ferro. Seus ataques de Briga têm a propriedade Brutal. Ao resolver um dado de dano de um desses ataques, aumente em uma categoria os seus dados de dano de Briga seguintes até o início do seu turno, ou Agarre ou Empurre o alvo, se puder.

**Implementação e avaliação.** Parcialmente implementado. Punhos de Ferro é fixo e Brutal entra nas armas de Briga. Falta aumento encadeado de dano após dado resolvido; usar seleção condicional na linha, com limpeza voluntária no início do turno. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Arte dos punhos.

<a id="classes-rope-a-dope"></a>

### Desvia e Devolve · Rope-a-Dope

**Origem e fonte.** Pugilista, nível 1. p. 51. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Se não sofrer dano de um ataque de um inimigo Imediato, você pode fazer imediatamente um ataque de Briga ou mover-se 5 pés sem gastar Velocidade.

**Implementação e avaliação.** Somente texto. Negar o dano de alvo Imediato precede opção de reagir. Novo ataque usa o perfil próprio; deslocamento é da mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-pugilist-haymaker"></a>

### Golpe demolidor · Haymaker

**Origem e fonte.** Pugilista, nível 2. p. 51. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao superar a dificuldade de um ataque de Briga por 10 ou mais, deixe o alvo Atordoado até seu próximo turno. A margem cai em 1 a cada 4 níveis.

**Implementação e avaliação.** Somente texto. Margem e estado Atordoado do alvo são externos. Preservar regra textual, não aplicar condição em outro personagem. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-pugilist-moxie"></a>

### Coragem · Moxie

**Origem e fonte.** Pugilista, nível 4. p. 51. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Tenha Vantagem em Resistências contra Atordoado, Amedrontado, ser agarrado e Contido. A 0 PV, sobreviva por Cd4 rodadas (Cd6 no nível 8). Role o dado de contagem também a cada vez que sofrer dano.

**Implementação e avaliação.** Parcialmente implementado. Vantagem nas Resistências tem lembrete. Sobrevida em 0 PV usa Cd escalável; anotação em Recursos quando 0 PV teria mais valor que tentar simular morte. [save-reminders.ts, linha 10](../../../packages/domain/src/save-reminders.ts#L10).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Coragem.

<a id="classes-pugilist-title-holder"></a>

### Campeão · Title Holder

**Origem e fonte.** Pugilista, nível 6. p. 51. Níveis na referência local **6, 10**. Entrada ou mudança na lista de progressão em **6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Use d6 para os dados de dano dos seus ataques de Briga. Os dois maiores resultados do dado podem explodir. No nível 10, use d8.

**Implementação e avaliação.** Parcialmente implementado. Dado d6/d8 e nota dos dois maiores aparecem; a configuração do rolador por texto de dano não carrega a faixa especial de explosão de mechanics.explosionFrom. Reusar esse valor estruturado se oferecer preseleção. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Campeão.

## Paladino · Revelator

<a id="classes-righteous"></a>

### Magia do juramento · Righteous

**Origem e fonte.** Paladino, nível 1. p. 53. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Mago de Batalha e Conjura com Liderança. Aprenda dois feitiços, um deles obrigatoriamente com base de dano. Sua Mana máxima é 2 no nível 1 (duas vezes seu nível), e seu limite de Conjuração é 2 (1 mais metade do seu nível, arredondada para cima).

**Texto da referência inglesa.** You gain the Gish Perk (p. 69), can Cast Spells using Leadership. Spells: You learn 2 Spells, one of which must always have a damage base. You learn 1 other Spell every 3 Levels hereafter. Mana: Your Max Mana is equal to (2 × your Level), and your Cast Max for Spells is equal to (1 + half your Level, round up).

**Implementação e avaliação.** Totalmente implementado. Liderança, escolha de feitiço de dano, Mana, limite e Mago de Batalha derivam da classe. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-nimbus"></a>

### Aura sagrada · Nimbus

**Origem e fonte.** Paladino, nível 1. p. 53. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você pode manter uma Conjuração de Imbuir continuamente na sua arma e tem desconto de 1 Mana na Forma de Entrega Aura.

**Implementação e avaliação.** Totalmente implementado. Arma Imbuída contínua e desconto de Aura estão operacionais. Não confundir preparo contínuo com o custo de afetar o alvo. [sheet-tracking.ts, linha 409](../../../packages/domain/src/sheet-tracking.ts#L409).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-revelator-lay-on-hands"></a>

### Imposição de mãos · Lay on Hands

**Origem e fonte.** Paladino, nível 2. p. 53. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Gaste 1 Mana e sua Ação ou abra mão do Movimento para curar d4 + seu nível em PV de si ou de um ser Imediato. O dado aumenta um tamanho a cada 4 níveis.

**Implementação e avaliação.** Ausente. Mana e PV genéricos permitem registrar à mão. Expor ação contextual com 1 Mana e dado por nível, deixando escolha dos PV do alvo com a mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P1** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / moderado.

- [ ] Aprovar a proposta para Imposição de mãos.

<a id="classes-revelator-paragon-s-aura"></a>

### Aura exemplar · Paragon’s Aura

**Origem e fonte.** Paladino, nível 4. p. 53. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Aumente em 1 o desconto de Mana da entrega Aura, com mais 1 a cada 4 níveis. Uma vez por rodada, cause um dado de dano extra na primeira vez que acertar um inimigo em sua Aura com arma imbuída.

**Implementação e avaliação.** Parcialmente implementado. O desconto escalável em Aura entra na cotação. Primeiro acerto da rodada com arma imbuída tem dado extra apenas na regra; lembrar no ataque com Imbuir, sem certificar a rodada. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Aura exemplar.

<a id="classes-revelator-divine-resolve"></a>

### Determinação divina · Divine Resolve

**Origem e fonte.** Paladino, nível 6. p. 53. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você fica imune a Cego, Paralisado e Enjoado. Imposição de mãos remove esses estados do alvo.

**Implementação e avaliação.** Totalmente implementado. Imunidades próprias removem opções incompatíveis em Estados. Remoção no alvo de Imposição de Mãos segue adjudicação manual. [character.ts, linha 358](../../../packages/domain/src/character.ts#L358).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-revelator-holy-diver"></a>

### Graça divina · Holy Diver

**Origem e fonte.** Paladino, nível 10. p. 53. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você e as armas que empunhar ficam sob os efeitos de Bênção e Exaltar. O Alpha 5 cita Exaltar nesta habilidade, mas não traz uma descrição oficial do feitiço.

**Implementação e avaliação.** Parcialmente implementado. Bênção implementa lembrete de Resistências e armas prateadas. Exaltar não tem entrada oficial no Alpha 5; proprietário deve definir se há fonte antes de modelar. [gm-hero-combat.ts, linha 90](../../../packages/domain/src/gm-hero-combat.ts#L90), [PlaySaveModifiers.tsx, linha 56](../../../apps/web/src/sheet/PlaySaveModifiers.tsx#L56).

**Recomendação.** Refinar a implementação existente. Nível **1** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / zero / baixa / baixo.

- [ ] Aprovar a proposta para Graça divina.

## Ladino · Rogue

<a id="classes-sneak-attack"></a>

### Ataque furtivo · Sneak Attack

**Origem e fonte.** Ladino, nível 1. p. 55. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** A primeira vez em cada turno que acertar um ataque com Vantagem usando uma arma de Acuidade, Afiada ou à distância, role um número de d4 de dano extra igual ao seu nível dividido por 3, arredondado para cima. O ataque ignora 1 ponto de Armadura por dado extra.

**Implementação e avaliação.** Totalmente implementado. Exibe escala e Armadura ignorada e oferece rolador para armas elegíveis com Vantagem. Primeiro acerto do turno é manual. [character.ts, linha 126](../../../packages/domain/src/character.ts#L126), [progress.ts, linha 13](../../../packages/domain/src/progress.ts#L13).

**Testes relacionados.** [build-matrix.test.ts, linha 628](../../../tests/build-matrix.test.ts#L628), [play-progress.test.ts, linha 18](../../../tests/play-progress.test.ts#L18). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-infiltrator"></a>

### Infiltrador · Infiltrator

**Origem e fonte.** Ladino, nível 1. p. 55. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Sempre Preparado e tem Vantagem nos testes para preparar uma emboscada e contra armadilhas das quais tem conhecimento.

**Texto da referência inglesa.** You gain the Resourceful Perk (p. 71), and you have Favor on Checks made to ambush and against traps that you are aware of.

**Implementação e avaliação.** Totalmente implementado. Sempre Preparado é concedido e Resistências lembra armadilhas conhecidas. Preparar emboscada é uso contextual de Vantagem. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Testes relacionados.** [build-matrix.test.ts, linha 628](../../../tests/build-matrix.test.ts#L628). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-rogue-evasive"></a>

### Esquiva · Evasive

**Origem e fonte.** Ladino, nível 2. p. 55. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por rodada, depois de outro ser agir ou se mover, mova-se 10 pés sem gastar velocidade. Você pode continuar com a velocidade restante. A distância gratuita sobe 5 pés a cada 4 níveis.

**Implementação e avaliação.** Somente texto. Movimento reativo e distância gratuita dependem do turno alheio. Texto basta. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-rogue-knack"></a>

### Talento natural · Knack

**Origem e fonte.** Ladino, nível 4. p. 55. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ganhe 1 Sorte ao fazer uma Pausa ou obter um crítico, além dos benefícios do crítico. Ao Descansar, ganhe 1 Sorte extra, com mais 1 a cada 4 níveis.

**Implementação e avaliação.** Totalmente implementado. Pausa e Descanso premiam Sorte pela escala; o prêmio de crítico é aplicado no contador após confirmação manual. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-rogue-agile-maneuver"></a>

### Manobra Furtiva · Agile Maneuver

**Origem e fonte.** Ladino, nível 6. p. 55. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por rodada, no seu turno, você pode usar uma Ação ou habilidade que exigiria abrir mão do Movimento e ainda conservar o Movimento.

**Implementação e avaliação.** Somente texto. Conservar Movimento altera a economia de Ações da mesa. Não criar controle permanente de turnos. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-rogue-lethal-weapon"></a>

### Arma letal · Lethal Weapon

**Origem e fonte.** Ladino, nível 10. p. 55. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Todos os dados de dano de um ataque com Ataque furtivo podem explodir. Ao matar um inimigo ou mover-se com Esquiva, você pode gastar 1 ponto de Sorte para agir imediatamente. Você só pode gastar 1 ponto de Sorte por uso.

**Implementação e avaliação.** Parcialmente implementado. O alerta informa explosão de todos os dados e o botão marca a parte furtiva; dano base passa pela expressão padrão. Conferir a configuração dos dados base e distinguir a variante do Arlequim. [GearSheet.tsx, linha 377](../../../apps/web/src/sheet/GearSheet.tsx#L377).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Arma letal.

## Feiticeiro · Sorcerer

<a id="classes-glamour"></a>

### Magia inata · Glamour

**Origem e fonte.** Feiticeiro, nível 1. p. 57. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Conjure com Influência. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de Conjuração é 3 (2 mais seu nível).

**Texto da referência inglesa.** You can Cast Spells using Influence. Spells: You learn 4 Spells. You learn 1 other Spell every 2 Levels hereafter. Mana: Your Max Mana is equal to (4 × your Level), and your Cast Max for Spells is equal to (2 + your Level).

**Implementação e avaliação.** Totalmente implementado. Influência, quatro feitiços, Mana e limite se refletem em criação, avanço e conjuração. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-tap"></a>

### Sacrifício vital · Tap

**Origem e fonte.** Feiticeiro, nível 1. p. 57. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Magia Explosiva. Pode gastar PV como Mana, reduzindo também seus PV máximos pelo mesmo valor até Descansar. Se morrer por essa redução, a Conjuração ainda é resolvida e seu corpo é vaporizado.

**Texto da referência inglesa.** You gain the Vehement Magic Perk (p. 73), and you can spend your HP as Mana, which also reduces your Max HP by the same amount until you Rest. If you die from this reduction, the Cast still resolves and your body is vaporized.

**Implementação e avaliação.** Totalmente implementado. Drenagem troca Mana por PV, registra redução cumulativa de PV máximos até Descanso e mantém adjudicação de resultado. Vaporização não é automatizada. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-sorcerer-quickening"></a>

### Conjuração rápida · Quickening

**Origem e fonte.** Feiticeiro, nível 2. p. 57. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Abra mão do movimento para Conjurar. O limite de Mana desta Conjuração começa em 0 e sobe em 1 a cada 4 níveis.

**Implementação e avaliação.** Totalmente implementado. Controle optativo usa limite especial por nível e conserva o cálculo de demais custos. Abrir mão do Movimento é confirmado pelo jogador. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-sorcerer-spell-slinger"></a>

### Atirador de feitiços · Spell-Slinger

**Origem e fonte.** Feiticeiro, nível 4. p. 57. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Os dados de dano dos seus feitiços aumentam um tamanho. Reduza em 1 o resultado necessário para obter crítico em Testes de Conjuração e em Resistências contra Conjurações. A redução aumenta em 1 a cada 4 níveis.

**Implementação e avaliação.** Parcialmente implementado. Dado de Conjuração muda e Resistências recebe lembrete de crítico. A resolução não apresenta o limiar de crítico em Teste de Conjuração; acrescentar junto à Dificuldade. [save-reminders.ts, linha 31](../../../packages/domain/src/save-reminders.ts#L31).

**Recomendação.** Refinar a implementação existente. Nível **1** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / zero / baixa / baixo.

- [ ] Aprovar a proposta para Atirador de feitiços.

<a id="classes-sorcerer-twinned-spell"></a>

### Feitiço gêmeo · Twinned Spell

**Origem e fonte.** Feiticeiro, nível 6. p. 57. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Se Conjurar o mesmo feitiço duas vezes no turno, o segundo teste tem Vantagem.

**Implementação e avaliação.** Somente texto. Reconhecer repetição do mesmo feitiço no turno é ação do jogador, que marca Vantagem no rolador existente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-sorcerer-overpowered"></a>

### Poder avassalador · Overpowered

**Origem e fonte.** Feiticeiro, nível 10. p. 57. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao Conjurar, você pode ganhar 1 Fadiga. Se fizer isso, recupere Cd4! PV e PV máximos no início dos seus turnos e some a rolagem à Mana Máx. por Feitiço do turno. Se uma habilidade fosse matar você durante a contagem, inclusive a Fadiga desta habilidade, você morre ao fim da contagem e seu corpo é vaporizado.

**Implementação e avaliação.** Ausente. Há Fadiga, ajuste de PV máximos e limite de conjuração genérico, mas sem efeito expresso Cd4! e vínculo entre os três. Reusar estados/modificadores por origem e controle de início de turno manual. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Implementar suporte funcional. Nível **4** · prioridade **P1** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / moderada e contextual / alta / moderado.

- [ ] Aprovar a proposta para Poder avassalador.

## Vanguarda · Vanguard

<a id="classes-crowd-control"></a>

### Controle de campo · Crowd Control

**Origem e fonte.** Vanguarda, nível 1. p. 59. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Sem gastar Ação, tente Empurrar um alvo Imediato quando ele se mover para perto o bastante para ficar Imediato a você ou quando você rolar um dado de dano de uma arma com Defesa. No mesmo turno, você pode mover-se enquanto empurra esses alvos à sua frente. Se empurrar um alvo para um espaço ocupado, o alvo e o ocupante sofrem o dano da sua arma.

**Implementação e avaliação.** Somente texto. Aproximação, reação, empurrão e dano de colisão são mapa/mesa. Ataque e dados já estão disponíveis. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="classes-stalwart"></a>

### Baluarte · Stalwart

**Origem e fonte.** Vanguarda, nível 1. p. 59. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Protetor. Quando faz a Ação Preparar, pode usar a Ação ou o Movimento preparado até o fim do seu próximo turno.

**Texto da referência inglesa.** You gain the Protector Perk (p. 71) and, when you take the Hold Action, you can use the held Action or Move as late as the end of your next Turn.

**Implementação e avaliação.** Totalmente implementado. Concede Protetor; prazo da Ação preparada permanece textual e não precisa de contador próprio. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-vanguard-wall"></a>

### Muralha · Wall

**Origem e fonte.** Vanguarda, nível 2. p. 59. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Conte como um tamanho maior ao Empurrar. Aumente um tamanho os dados de dano de armas de Defesa equipadas. Ambos aumentam mais um tamanho a cada 4 níveis.

**Implementação e avaliação.** Parcialmente implementado. Dado da arma com Defesa já aumenta por nível. Tamanho efetivo para Empurrar não fica claro no ataque; mostrar nota em manobras/Defesa. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Muralha.

<a id="classes-vanguard-indestructible"></a>

### Indestrutível · Indestructible

**Origem e fonte.** Vanguarda, nível 4. p. 59. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Some +1 ao dado de dano das armas com Defesa. O bônus passa a +2 no nível 8.

**Implementação e avaliação.** Totalmente implementado. Bônus aplica-se por nível às armas com Defesa; nenhum botão separado. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-vanguard-armored-titan"></a>

### Titã blindado · Armored Titan

**Origem e fonte.** Vanguarda, nível 6. p. 59. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Some +1 aos testes para Empurrar um alvo por categoria de tamanho que você contar acima dele.

**Implementação e avaliação.** Ausente. O bônus depende de comparar tamanho alvo, sem entrada em Jogar. Anotar a relação com Muralha na manobra sem resolver tamanho de terceiro. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Implementar suporte funcional. Nível **2** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Titã blindado.

<a id="classes-vanguard-force-unrelenting"></a>

### Força implacável · Force Unrelenting

**Origem e fonte.** Vanguarda, nível 10. p. 59. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao Empurrar com sucesso, deixe o alvo Atordoado por Cd4 e, se quiser, arremesse-o até a distância que você percorreu antes do empurrão neste turno.

**Implementação e avaliação.** Somente texto. Atordoado e distância já percorrida pertencem à mesa. O botão de dado não precisa adjudicar deslocamento alheio. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

## Bruxa · Witch

<a id="classes-occultist"></a>

### Magia oculta · Occultist

**Origem e fonte.** Bruxa, nível 1. p. 61. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ganhe uma habilidade com o pré-requisito de treinamento em Misticismo, cumprindo os demais requisitos da habilidade. Conjure com Misticismo. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de Conjuração é 3 (2 mais seu nível).

**Texto da referência inglesa.** You gain a Perk with the Trained: Mysticism Prerequisite, and you can Cast Spells using Mysticism. Spells: You learn 4 Spells. You learn 1 other Spell every 2 Levels hereafter. Mana: Your Max Mana is equal to (4 × your Level), and your Cast Max for Spells is equal to (2 + your Level).

**Implementação e avaliação.** Totalmente implementado. Vaga filtra Misticismo com demais pré-requisitos, e Conjuração/recursos entram no fluxo comum. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Testes relacionados.** [build-matrix.test.ts, linha 745](../../../tests/build-matrix.test.ts#L745). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-hex"></a>

### Maldição · Hex

**Origem e fonte.** Bruxa, nível 1. p. 61. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Quando o efeito de um feitiço seu afeta inimigos, você pode amaldiçoar um dos inimigos visados. O efeito fica ativo continuamente sem manter Concentração até você amaldiçoar um novo alvo, encerrar o efeito ou morrer.

**Texto da referência inglesa.** When you affect Enemies with the effect of a Spell, you can hex one of the Targeted Enemies. Doing so causes the effect to be continual (p. 91) until you hex a new Target.

**Implementação e avaliação.** Parcialmente implementado. Resolução escolhe um alvo, aplica efeito contínuo sem Concentração, permite limpar e persiste. Não foi observado fim por morte do personagem; a mesa ainda precisa limpar o estado nessa hipótese. [gm-movement.ts, linha 66](../../../packages/domain/src/gm-movement.ts#L66), [gm-opposition.ts, linha 68](../../../packages/domain/src/gm-opposition.ts#L68), [gm-presentation.ts, linha 112](../../../packages/domain/src/gm-presentation.ts#L112).

**Testes relacionados.** [spell-calculator.spec.ts, linha 220](../../../tests/e2e/spell-calculator.spec.ts#L220). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **4** · prioridade **P2** · precedente **Marca do Caçador e Maldição**. Reaproveitar o registro de alvo/efeito e o indicador contextual somente quando ativo. O jogador informa o alvo e encerra o efeito quando a mesa confirmar. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / alto / moderada e contextual / alta / alto.

- [ ] Aprovar a proposta para Maldição.

<a id="classes-witch-widdershins"></a>

### Contracorrente · Widdershins

**Origem e fonte.** Bruxa, nível 2. p. 61. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Contra o alvo da sua Maldição, some +1 ao dano dos efeitos dos seus feitiços e considere seu nível 1 ponto maior para esses efeitos. Ambos os bônus aumentam em 1 nos níveis 6 e 10.

**Implementação e avaliação.** Totalmente implementado. O painel de Maldição mostra dano de efeitos e nível efetivo por faixa. Dano contra terceiros não recebe o bônus. [PlayHex.tsx, linha 43](../../../apps/web/src/sheet/PlayHex.tsx#L43).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-witch-grudge-bearer"></a>

### Rancor · Grudge Bearer

**Origem e fonte.** Bruxa, nível 4. p. 61. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Aumente em 1 o número de feitiços contínuos que a Maldição permite manter no alvo, com mais 1 a cada 4 níveis. Ao amaldiçoar um novo alvo, transfira para ele os feitiços que estavam no anterior.

**Implementação e avaliação.** Totalmente implementado. Limite aumenta por nível e a troca de alvo transfere os feitiços a partir do nível 4. Teste verifica fluxo de resolução. [PlayHex.tsx, linha 42](../../../apps/web/src/sheet/PlayHex.tsx#L42).

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-witch-soul-link"></a>

### Vínculo de almas · Soul Link

**Origem e fonte.** Bruxa, nível 6. p. 61. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Uma vez por Ação, quando causar dano a um inimigo à distância Distante do amaldiçoado, cause o mesmo dano ao amaldiçoado.

**Implementação e avaliação.** Totalmente implementado. Painel ativo mostra transferência de dano e condição de alcance. Valor e alvo são decididos na mesa. [PlayHex.tsx, linha 44](../../../apps/web/src/sheet/PlayHex.tsx#L44).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-witch-misery-business"></a>

### Crueldade · Misery Business

**Origem e fonte.** Bruxa, nível 10. p. 61. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Seu alvo amaldiçoado tem Fraqueza ao dano que você causar a ele.

**Implementação e avaliação.** Totalmente implementado. Fraqueza fica visível só com a Maldição relevante. A ficha não altera PV do alvo automaticamente. [PlayHex.tsx, linha 45](../../../apps/web/src/sheet/PlayHex.tsx#L45).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Marca do Caçador e Maldição**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

## Mago · Wizard

<a id="classes-spellcaster"></a>

### Conjuração arcana · Spellcaster

**Origem e fonte.** Mago, nível 1. p. 63. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Conjure com Arcanismo. Aprenda quatro feitiços. Sua Mana máxima é 4 no nível 1 (quatro vezes seu nível), e seu limite de Conjuração é 3 (2 mais seu nível).

**Texto da referência inglesa.** You can Cast Spells using Arcana. Spells: You learn 4 Spells, and 1 other Spell every 2 Levels hereafter. Mana: Your Max Mana is equal to (4 × your Level), and your Cast Max for Spells is equal to (2 + your Level).

**Implementação e avaliação.** Totalmente implementado. Arcanismo, quatro feitiços iniciais, progressão de Mana e limite são derivados e apresentados. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-page-master"></a>

### Mestre dos grimórios · Page Master

**Origem e fonte.** Mago, nível 1. p. 63. Níveis na referência local **1**. Entrada ou mudança na lista de progressão em **1**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você ganha a habilidade Rato de Biblioteca. Pode gastar um Dado de Estudo para aprender um feitiço pela Jornada.

**Texto da referência inglesa.** You gain the Bookworm Perk (p. 67), and you can spend a Studied Die to learn a Spell for the Shift.

**Implementação e avaliação.** Parcialmente implementado. Dados de Estudo e feitiços temporários existem na derivação, mas a operação de aprender pela Jornada precisa ser verificada no fluxo atual de Jogar. Se faltar, reusar seletor e manutenção de recurso/expiração. [abilities.ts, linha 449](../../../packages/domain/src/abilities.ts#L449).

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Mestre dos grimórios.

<a id="classes-wizard-manifold-mind"></a>

### Mente múltipla · Manifold Mind

**Origem e fonte.** Mago, nível 2. p. 63. Níveis na referência local **2, 6, 10**. Entrada ou mudança na lista de progressão em **2, 6, 10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Aumente em 1 o número de feitiços em que você pode manter Concentração ao mesmo tempo, com mais 1 a cada 4 níveis.

**Implementação e avaliação.** Totalmente implementado. PlanConcentration calcula limite por nível de Mago e combina feitiços. Interações com preparo de Imbuir e habilidades de concentração ficam explicitadas na auditoria de interações. [PlayConcentration.tsx](../../../apps/web/src/sheet/PlayConcentration.tsx), [concentration.ts](../../../packages/domain/src/concentration.ts).

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Concentração e Arma Imbuída**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-wizard-sculpt-spell"></a>

### Esculpir feitiço · Sculpt Spell

**Origem e fonte.** Mago, nível 4. p. 63. Níveis na referência local **4, 8**. Entrada ou mudança na lista de progressão em **4, 8**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Pague 1 Mana a menos ao amplificar a Entrega. O desconto sobe em 1 a cada 4 níveis.

**Implementação e avaliação.** Totalmente implementado. Cotação limita o desconto ao valor da amplificação de Entrega, preservando custo base. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="classes-wizard-extracurricular"></a>

### Disciplina Extracurricular · Extracurricular

**Origem e fonte.** Mago, nível 6. p. 63. Níveis na referência local **6**. Entrada ou mudança na lista de progressão em **6**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Ao passar em um Teste de Conjuração, você pode gastar um Dado de Estudo para acrescentar à mesma Conjuração o efeito de outro feitiço que conheça.

**Implementação e avaliação.** Ausente. Domínio sinaliza permissão a partir do nível 6, mas a resolução não recebe segundo feitiço mais Dado de Estudo. Reusar seleção contextual após êxito com pagamento explícito. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Disciplina Extracurricular.

<a id="classes-wizard-archwizard"></a>

### Arquimago · Archwizard

**Origem e fonte.** Mago, nível 10. p. 63. Níveis na referência local **10**. Entrada ou mudança na lista de progressão em **10**. [people.ts](../../../packages/rulebook/src/people.ts), [class-reference.json](../../../packages/rulebook/src/class-reference.json).

**Regra na ficha.** Você pode Conjurar feitiços desconhecidos. Eles não podem ser amplificados com Mana.

**Implementação e avaliação.** Totalmente implementado. No nível 10 a lista permite desconhecidos por opção, bloqueia amplificações e identifica origem. Concentração aceita o feitiço efetivamente registrado. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.
