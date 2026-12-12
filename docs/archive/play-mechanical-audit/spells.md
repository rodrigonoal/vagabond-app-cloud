# Feitiços

[Índice](README.md) · [Cobertura completa](coverage.md)

As avaliações de impacto são estimativas para personagens que possuem a habilidade ou o feitiço. A evidência de código identifica o ponto relevante do fluxo. Um teste que apenas menciona a entrada confirma a referência ou o cenário coberto, e não implica teste de todas as cláusulas.

<a id="spells-adhere"></a>

## Aderir · Adhere

**Origem e fonte.** Feitiço. p. 92. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Um limo pegajoso cobre os espaços da Forma de Entrega ou os que os alvos ocupam. Ele cria Terreno Difícil e quem estiver em contato com o limo precisa gastar uma Ação para usar o Movimento. Seres com mais DV que seu nível ignoram esse terreno. O limo fixa Objetos àquilo que tocavam na Conjuração. Seres com Força ou DV iguais ou inferiores ao seu nível não conseguem movê-los.

- **Dano base**. Ácido
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. Dobre seu nível efetivo para esta Conjuração.
- **Amplificação**. Aumente seu nível efetivo em 1 por ponto de Mana gasto nesta Amplificação.

**Implementação e avaliação.** Parcialmente implementado. Mostra o limite efetivo. Explicitar no mesmo valor que DV acima do limite ignora o terreno e Força ou DV até o limite retém objetos. A mesa decide contato, movimento e objetos. [SpellDeliveryCalculator.tsx, linha 247](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L247), [SpellText.tsx, linha 35](../../../apps/web/src/sheet/SpellText.tsx#L35).

**Testes relacionados.** [magic-source.test.ts, linha 50](../../../tests/magic-source.test.ts#L50). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Aderir.

<a id="spells-amplify"></a>

## Ressoar · Amplify

**Origem e fonte.** Feitiço. p. 92. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Todo som emitido pelo Alvo fica dez vezes mais forte. Durante a duração, Alvos ficam impedidos de surpreender outras criaturas e os testes para encontrá-los pelo som que emitem têm Vantagem.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. Nível de ruído, surpresa e rastreamento pelo som são situacionais. A duração pode ser acompanhada por Concentração e a Vantagem pelo rolador. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-animate"></a>

## Animar objetos · Animate

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Anime um Item de 1 Espaço na Forma de Entrega ou carregado pelo alvo. Ele se torna um Artificial com Voo de 30 pés e usa a Armadura e os PV de Objetos. Você o controla conforme a regra de criaturas Conjuradas (p. 93).

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Aumente em 1 o limite de Espaços e o número de Itens por ponto de Mana gasto.

**Implementação e avaliação.** Parcialmente implementado. Calcula Espaços e quantidade. Se a mesa cria um servo persistente, registrar nome, armadura, PV e origem na lista existente após resolução, com perfil de objeto editável já que o catálogo de Feras seria inadequado. [SpellText.tsx, linha 33](../../../apps/web/src/sheet/SpellText.tsx#L33).

**Testes relacionados.** [class-choices.test.ts, linha 69](../../../tests/class-choices.test.ts#L69), [magic-source.test.ts, linha 853](../../../tests/magic-source.test.ts#L853). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Animar objetos.

<a id="spells-apoplex"></a>

## Frenesi · Apoplex

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O Alvo fica em Fúria durante a duração.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. O alvo fica em Fúria. Para a própria ficha já existe a condição Em Fúria. As consequências de classe do Bárbaro exigem a habilidade e os alvos de terceiros ficam a cargo da mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-aqua"></a>

## Hidrocinese · Aqua

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Crie ou destrua água. Encha de água ou esvazie o espaço da Entrega. Se um Ser ocupar a área, faça um Teste de Conjuração. Como alternativa, empurre até 5 pés um alvo Pequeno ou um Item solto de até 2 Espaços. O livro diz que você escolhe se a água permanece ou seca ao fim do efeito, mas também afirma que toda água criada permanece. Combine com a mesa qual cláusula usar.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Por ponto de Mana gasto, aumente em uma categoria o tamanho de alvo elegível ou em 5 pés a distância do empurrão.

**Implementação e avaliação.** Sem verificação conclusiva. Concede ajuste de amplificação e mostra o texto das alternativas. Decidir a contradição de permanência da água apontada no próprio catálogo antes de estruturar esse efeito. Empurrão e ocupação permanecem manuais. [spell-calculator.ts, linha 101](../../../packages/domain/src/spell-calculator.ts#L101).

**Testes relacionados.** [build-matrix.test.ts, linha 158](../../../tests/build-matrix.test.ts#L158), [class-choices.test.ts, linha 63](../../../tests/class-choices.test.ts#L63). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Requer decisão do proprietário. Nível **0** · prioridade **P3** · precedente **Calculadora e resolução**. A decisão antecede qualquer ajuste.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — incerta / situacional / incerto / zero até decisão / indeterminada / alto.

- [ ] Registrar decisão sobre Hidrocinese.

<a id="spells-babble"></a>

## Ventriloquismo · Babble

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Controle o que o alvo diz ou o que os outros entendem ao ler algo escrito por ele. Você pode forçá-lo a falar.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. Fala e interpretação de texto são decididas na mesa. O registro genérico de Concentração basta para a duração aplicável. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 855](../../../tests/magic-source.test.ts#L855), [session-play.spec.ts, linha 1737](../../../tests/e2e/session-play.spec.ts#L1737). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-beast"></a>

## Invocar animais · Beast

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Invoque Feras que caibam na Forma de Entrega ou no espaço livre mais próximo do alvo. A soma de DV das Feras pode chegar ao seu nível. Use a regra de criaturas Conjuradas (p. 93) para comandá-las. O efeito termina cedo se você ou seus aliados as ferirem de propósito ou se elas deixarem de vê-lo como aliado.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Aumente seu nível efetivo em 1 por ponto de Mana gasto nesta Amplificação.

**Implementação e avaliação.** Parcialmente implementado. Mostra orçamento de DV, mas falta registrar as Feras invocadas por este feitiço em Jogar. Reusar seletor e lista de Criaturas no resultado confirmado, com orçamento total e remoção pelo término da origem ou manual. [SpellText.tsx, linha 33](../../../apps/web/src/sheet/SpellText.tsx#L33).

**Testes relacionados.** [creation-regressions.test.ts, linha 616](../../../tests/creation-regressions.test.ts#L616), [magic-source.test.ts, linha 856](../../../tests/magic-source.test.ts#L856). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P1** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Invocar animais.

<a id="spells-bless"></a>

## Bênção · Bless

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Objetos visados contam como Prateados e Seres visados recebem +d4 em Testes de Resistência. Água acumulada que for alvo se torna água benta permanentemente.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Totalmente implementado. PlaySaveModifiers mostra o bônus de Resistências durante a concentração da ficha. Pratear o objeto e fabricar água benta são ações manuais condicionadas ao alvo. O lembrete não precisa de uma nova ação. [PlaySaveModifiers.tsx, linha 57](../../../apps/web/src/sheet/PlaySaveModifiers.tsx#L57), [SpellText.tsx, linha 36](../../../apps/web/src/sheet/SpellText.tsx#L36).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-blink"></a>

## Teletransporte · Blink

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O Alvo pode abrir mão do Movimento para se teleportar a um espaço vazio e visível a distância Próxima. Ele pode passar por espaços ocupados por outros Seres. Os demais espaços no trajeto precisam ser atravessáveis por ele com Movimento normal. Para abrir mão do Movimento, o Alvo precisa poder se mover e ainda não ter usado seu Movimento no Turno. Abrir mão do Movimento não gasta Velocidade.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. Abrir mão do Movimento, visibilidade e trajetos dependem de turno e mapa. A linha de Feitiços e Concentração basta na ficha. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 102](../../../tests/build-matrix.test.ts#L102), [class-choices.test.ts, linha 69](../../../tests/class-choices.test.ts#L69). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-burn"></a>

## Combustão · Burn

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O alvo fica Em Chamas (Cd4 ou até apagar). A condição dispensa Concentração.

- **Dano base**. Fogo
- **Duração**. Cd4 ou até apagar as chamas. Sem Concentração.
- **Crítico**. Use Cd6 no lugar de Cd4.

**Implementação e avaliação.** Totalmente implementado. Calcula dano e trata condição que dispensa Concentração. Em Chamas existe no controle genérico de Estados quando a própria ficha é alvo. Dado regressivo de terceiro fica na mesa. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 102](../../../tests/build-matrix.test.ts#L102), [casting-equipment.test.ts, linha 17](../../../tests/casting-equipment.test.ts#L17). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-charm"></a>

## Enfeitiçar · Charm

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O alvo fica Enfeitiçado enquanto o feitiço durar. Se sofrer dano, o efeito termina antes.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. Estados permite Enfeitiçado na própria ficha. Dano e duração fora da ficha exigem adjudicação, de modo que basta a descrição. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 166](../../../tests/build-matrix.test.ts#L166), [session-play.spec.ts, linha 1715](../../../tests/e2e/session-play.spec.ts#L1715). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-color"></a>

## Rajada Cromática · Color

**Origem e fonte.** Feitiço. p. 93. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Durante a duração, os Seres afetados ficam Cegos e os Objetos afetados mudam de cor.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. Cego já existe em Estados. Mudança de cor de objetos requer apenas o texto, com duração na concentração quando aplicável. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Testes relacionados.** [session-play.spec.ts, linha 593](../../../tests/e2e/session-play.spec.ts#L593). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-confuse"></a>

## Confusão · Confuse

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos ficam Confusos. Um Objeto não mágico com partes móveis passa a funcionar mal e concede Vantagem nos Testes de Resistência que provocar.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. Confuso já existe em Estados. Falha de objetos não mágicos e Vantagem em testes provocados são resolvidas pela mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-cure"></a>

## Restauração · Cure

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Encerre as condições Cego e Enjoado dos alvos. Eles ficam imunes a ambas enquanto o feitiço durar.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Os alvos recuperam d6 PV por ponto de Mana gasto.

**Implementação e avaliação.** Totalmente implementado. Calcula a cura amplificada. O jogador usa PV e Estados se for alvo, podendo remover Cego e Enjoado. A imunidade transitória a terceiros segue a resolução manual. [SpellDeliveryCalculator.tsx, linha 251](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L251).

**Testes relacionados.** [magic-source.test.ts, linha 857](../../../tests/magic-source.test.ts#L857), [session-play.spec.ts, linha 1705](../../../tests/e2e/session-play.spec.ts#L1705). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-disintegrate"></a>

## Desintegrar · Disintegrate

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Destrua Itens não metálicos de até 1 Espaço que não sejam Relíquias. Todo alvo reduzido a 0 PV ou destruído por este feitiço vira cinzas.

- **Dano base**. Choque
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Aumente em 1 o limite de Espaços por ponto de Mana gasto.

**Implementação e avaliação.** Totalmente implementado. O resumo calcula dano e limite de Espaços na amplificação. Relíquias, metal, cinzas e limiar de PV do alvo ficam na mesa. [SpellDeliveryCalculator.tsx, linha 252](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L252).

**Testes relacionados.** [magic-source.test.ts, linha 54](../../../tests/magic-source.test.ts#L54). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-dispel"></a>

## Quebrar feitiço · Dispel

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Suspenda os efeitos mágicos na Forma de Entrega. Trate-os como alvos involuntários para os Testes de Conjuração.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração se torna permanente para efeitos que não sejam Poderes de Relíquia.

**Implementação e avaliação.** Somente texto. O cálculo comum e o texto sustentam o teste. Identificar e suspender efeitos mágicos involuntários cabe à mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 859](../../../tests/magic-source.test.ts#L859). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-enchant"></a>

## Encantar · Enchant

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Um Item visado na Forma de Entrega ou equipado pelo alvo conta como Relíquia enquanto o feitiço durar.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Uma Relíquia visada recebe Poderes de Relíquia de valor total de até 100 ouros por ponto de Mana gasto.

**Implementação e avaliação.** Parcialmente implementado. Calcula a amplificação e oferece modo contínuo/preparo. Para item próprio identificado, avaliar etiqueta temporária de Relíquia no equipamento e limpar no encerramento, preservando a ficha base e a escolha manual de poderes. [spell-calculator.ts, linha 9](../../../packages/domain/src/spell-calculator.ts#L9).

**Testes relacionados.** [magic-source.test.ts, linha 929](../../../tests/magic-source.test.ts#L929), [spell-calculator-sheet.test.tsx, linha 17](../../../tests/spell-calculator-sheet.test.tsx#L17). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Concentração e Arma Imbuída**. Usar a ação existente de Concentração ou o indicador da arma elegível. Guardar o vínculo e removê-lo com o encerramento da origem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Encantar.

<a id="spells-enflesh"></a>

## Encarnar · Enflesh

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Tecido, pedra, metal ou madeira que não sejam Relíquias e sejam alvo viram pelos, tecidos orgânicos e ossos enquanto o feitiço durar. O feitiço também encerra efeitos de petrificação no alvo.

- **Dano base**. Ácido
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Totalmente implementado. O cálculo comum informa dano. Petrificação, materiais e reversão de cenário ficam na mesa e dispensam estado dedicado. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 51](../../../tests/magic-source.test.ts#L51). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-erupt"></a>

## Erupção · Erupt

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O magma cobre os espaços da Forma de Entrega ou dos alvos e cria Terreno Difícil. Quem estiver sobre o magma fica Em Chamas (d6) enquanto permanecer nele.

- **Dano base**. Fogo
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. As chamas causam d8 no lugar de d6.

**Implementação e avaliação.** Totalmente implementado. Dano e Forma de Entrega no cálculo, terreno e Em Chamas no texto. A mesa decide quem continua em contato. [SpellText.tsx, linha 35](../../../apps/web/src/sheet/SpellText.tsx#L35).

**Testes relacionados.** [build-matrix.test.ts, linha 276](../../../tests/build-matrix.test.ts#L276), [magic-source.test.ts, linha 62](../../../tests/magic-source.test.ts#L62). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-fade"></a>

## Invisibilidade · Fade

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos ficam Invisíveis. O efeito termina antes em Cd4 rodadas e também acaba para um alvo que atacar ou Conjurar. Você pode gastar 1 Mana por alvo para rerrolar o Dado Regressivo.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. Invisível e Concentração já existem. O rolador e Mana dão suporte à rerrolagem por alvo. A mesa controla dano temporizado e encerramento por ação de cada alvo. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 862](../../../tests/magic-source.test.ts#L862). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-fear"></a>

## Medo · Fear

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos ficam Amedrontados de um alvo à sua escolha. Se um dos afetados não puder percebê-lo ao fim do próprio turno, o efeito termina para ele.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. Amedrontado já existe na própria ficha. Origem do medo e percepção a cada turno são fatos da mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 863](../../../tests/magic-source.test.ts#L863). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-fog"></a>

## Névoa · Fog

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Crie uma nuvem que obscurece uma área do tamanho da Forma de Entrega (mínimo de um cubo de 5 pés de lado). Ela impõe Desvantagem aos testes que dependem de enxergar um Alvo dentro da nuvem e aos testes que dependem da visão feitos por Seres dentro dela.

- **Dano base**. Frio
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. A Entrega informa a área. A regra do mínimo e a Desvantagem dependem de posição e visão. A linha do próprio feitiço resolve este caso sem controle adicional. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 64](../../../tests/magic-source.test.ts#L64). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-forge"></a>

## Forjar · Forge

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Materialize um Item sólido de até 2 Espaços e 2 ouros. Ele aparece em um espaço livre ou já segurado ou vestido pelo alvo. O Item desaparece ao fim do feitiço.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. O valor máximo passa a 5 ouros com 1 Mana. Cada ponto adicional aumenta esse máximo em 5 ouros.

**Implementação e avaliação.** Totalmente implementado. Mostra o valor-limite escalonado. Itens improvisados e eventual desaparecimento são transitórios. O inventário já aceita ajuste manual se o objeto precisar ficar visível. [SpellDeliveryCalculator.tsx, linha 253](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L253).

**Testes relacionados.** [magic-source.test.ts, linha 74](../../../tests/magic-source.test.ts#L74). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-freeze"></a>

## Congelar · Freeze

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Escolha um efeito. Você pode congelar água acumulada na Forma de Entrega, criando Objetos de gelo com 4 PV, 1 Armadura e Fraqueza a Fogo. Também pode reduzir em 10 pés a Velocidade de alvos sem imunidade a Frio.

- **Dano base**. Frio
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Totalmente implementado. Calcula dano e entrega. O texto preserva a escolha de gelo ou lentidão e os dados do objeto. Elegibilidade, alvos e terreno são manuais. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 160](../../../tests/build-matrix.test.ts#L160), [class-choices.test.ts, linha 25](../../../tests/class-choices.test.ts#L25). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-frostburn"></a>

## Fogo frio · Frostburn

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Alvos sem imunidade a Frio ficam Em Chamas (d4) e perdem 10 pés de Velocidade enquanto o efeito durar. Calor extremo encerra o efeito antes.

- **Dano base**. Frio
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. Substitua o efeito normal por Em Chamas (d6).

**Implementação e avaliação.** Totalmente implementado. Calcula dano e expõe as condições. Calor, imunidade, penalidade ao alvo e dado regressivo cabem à mesa. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 274](../../../tests/build-matrix.test.ts#L274), [magic-source.test.ts, linha 66](../../../tests/magic-source.test.ts#L66). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-gas"></a>

## Gás Tóxico · Gas

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Uma nuvem de gás preenche a Forma de Entrega, com o mínimo de um cubo de 5 pés de lado. Quem respirar dentro da nuvem fica Enjoado enquanto permanecer nela. Como efeito adicional dessa condição, também fica Vulnerável. Ventos fortes dispersam o gás.

- **Dano base**. Veneno
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A nuvem dura 1 hora, salvo se for dispersa antes.

**Implementação e avaliação.** Totalmente implementado. Calcula dano e Forma de Entrega. Respiração, vento, Enjoado e Vulnerável dependem da zona e do alvo. Estados cobre a própria ficha. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 169](../../../tests/build-matrix.test.ts#L169), [magic-source.test.ts, linha 68](../../../tests/magic-source.test.ts#L68). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-goop"></a>

## Gosma · Goop

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Lodo ácido cobre a superfície mais próxima do alvo, com o mínimo de um quadrado de 5 pés de lado. O lodo cria Terreno Difícil. Quem estiver nele fica Em Chamas (d6) enquanto permanecer ali.

- **Dano base**. Ácido
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. Os alvos no lodo também ficam Contidos.

**Implementação e avaliação.** Totalmente implementado. Calcula dano e Entrega. O texto explica superfície, contato e dado regressivo. A mesa controla exposição. [SpellText.tsx, linha 35](../../../apps/web/src/sheet/SpellText.tsx#L35).

**Testes relacionados.** [build-matrix.test.ts, linha 162](../../../tests/build-matrix.test.ts#L162), [magic-source.test.ts, linha 52](../../../tests/magic-source.test.ts#L52). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-guide"></a>

## Marca mística · Guide

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Testes feitos contra o Alvo e que dependam da visão recebem Vantagem durante a duração.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser de 1 minuto, sem exigir Concentração.

**Implementação e avaliação.** Somente texto. Vantagem é local ao teste contra o alvo quando depende de visão. Usar QuickDiceRoller e manter a descrição. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 102](../../../tests/build-matrix.test.ts#L102), [class-choices.test.ts, linha 135](../../../tests/class-choices.test.ts#L135). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-gust"></a>

## Brisa · Gust

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Uma rajada amortece a queda de alvos Pequenos a uma velocidade segura. Como alternativa, empurre até 5 pés um alvo Pequeno ou um Item solto de até 2 Espaços.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Por ponto de Mana gasto, aumente em uma categoria o tamanho de alvo elegível, em 1 o limite de Espaços e em 5 pés a distância do empurrão.

**Implementação e avaliação.** Totalmente implementado. O resumo deriva categoria elegível, limite de Espaços e empurrão. Queda ou deslocamento é escolha manual do jogador. [SpellDeliveryCalculator.tsx, linha 254](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L254).

**Testes relacionados.** [build-matrix.test.ts, linha 163](../../../tests/build-matrix.test.ts#L163), [magic-source.test.ts, linha 868](../../../tests/magic-source.test.ts#L868). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-hold"></a>

## Imobilizar · Hold

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Seres com DV iguais ou inferiores ao seu nível ficam Paralisados. Objetos que caibam na Forma de Entrega ficam fixos. Na primeira tentativa de manipular um Objeto fixado a cada rodada, passe em um Teste de Conjuração ou o feitiço termina.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Aumente seu nível efetivo em 1 por ponto de Mana gasto nesta Amplificação.

**Implementação e avaliação.** Totalmente implementado. O resumo informa o nível efetivo. Paralisia e tentativa repetida sobre objeto são resolvidas com Estados e rolador genéricos quando aplicável. [SpellDeliveryCalculator.tsx, linha 247](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L247).

**Testes relacionados.** [magic-source.test.ts, linha 870](../../../tests/magic-source.test.ts#L870). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-hymn"></a>

## Calmaria · Hymn

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Encerre Em Fúria e Amedrontado nos alvos. Eles ficam imunes a ambas as condições enquanto o feitiço durar.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Os alvos recuperam d6 PV por ponto de Mana gasto.

**Implementação e avaliação.** Totalmente implementado. Calcula dados de cura e lista as duas condições. Na própria ficha, Estados e PV permitem a resolução manual. [SpellDeliveryCalculator.tsx, linha 251](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L251).

**Testes relacionados.** [magic-source.test.ts, linha 871](../../../tests/magic-source.test.ts#L871). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-junk"></a>

## Desfazer · Junk

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Desmonte um Item de até 1 Espaço que não seja Relíquia, na Forma de Entrega ou como alvo direto. O Item vira 1 prata em materiais.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Por ponto de Mana gasto, aumente em 1 o número de Itens e o limite de Espaços e em 5 pratas os materiais produzidos.

**Implementação e avaliação.** Totalmente implementado. Expõe quantidade de itens, limite de Espaços e valor de sucata. Inventário e saldo já têm controles manuais. [SpellDeliveryCalculator.tsx, linha 255](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L255).

**Testes relacionados.** [magic-source.test.ts, linha 872](../../../tests/magic-source.test.ts#L872). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-kinesis"></a>

## Telecinese · Kinesis

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Arremesse um alvo Pequeno e solto para um ponto a alcance Próximo dele. Seus DV ou Espaços podem chegar ao seu nível. Se o alvo atingir um Ser ou Objeto, a Conjuração causa seu dano aos dois.

- **Dano base**. Contusão
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Aumente em 1 o tamanho de alvo elegível e seu nível efetivo por ponto de Mana gasto.

**Implementação e avaliação.** Totalmente implementado. Mostra dano, tamanho e limite efetivo no resumo. Dois alvos só recebem dano quando há colisão confirmada na mesa. [SpellDeliveryCalculator.tsx, linha 256](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L256).

**Testes relacionados.** [magic-source.test.ts, linha 56](../../../tests/magic-source.test.ts#L56). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-knock"></a>

## Abrir · Knock

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Manipule os Objetos visados como se usasse a Ação Usar. Se fizer isso para abrir uma fechadura, ouve-se uma batida forte a até 300 pés.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. Manipulação de objeto e ruído são efeitos sobre a cena. O texto na linha do feitiço é suficiente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 874](../../../tests/magic-source.test.ts#L874). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-leech"></a>

## Drenar vida · Leech

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Enquanto o feitiço durar, cada vez que ferir o alvo com Drenar vida, recupere metade dos PV que ele perdeu. O alvo também envelhece um número de anos igual a 1d6 mais o dano causado por este feitiço. A idade volta ao normal após uma Jornada.

- **Dano base**. Veneno
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Parcialmente implementado. O dano sai da calculadora, mas a cura depende dos PV realmente perdidos. Pode reaproveitar a revisão pós-rolagem para explicar o cálculo com entrada manual, apenas quando o feitiço causar dano. Envelhecimento permanece textual. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 69](../../../tests/magic-source.test.ts#L69). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P3** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — baixa / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Drenar vida.

<a id="spells-levitate"></a>

## Levitar · Levitate

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O alvo flutua até 1 pé acima de solo sólido e pode se mover como se andasse. Objetos Grandes ou maiores são inelegíveis.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Com 1 Mana, o alvo flutua a até 5 pés de altura. Cada ponto adicional acrescenta 5 pés.

**Implementação e avaliação.** Parcialmente implementado. A altura fica no resumo, porém falta um lembrete de deslocamento flutuante próprio quando a ficha declarar ser alvo. Reusar a anotação de Velocidades com indicação de alvo próprio, sem trocar caminhada por voo. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 876](../../../tests/magic-source.test.ts#L876). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Levitar.

<a id="spells-life"></a>

## Reviver · Life

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O alvo revive com 1 PV e ganha 1 ponto de Fadiga. A Conjuração falha se ele morreu antes do fim do seu turno anterior ou tem 5 de Fadiga. O feitiço não cria um novo corpo. Se você mantiver Concentração, a reanimação ocorre no início do seu turno.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Os alvos recuperam d6 PV por ponto de Mana gasto.

**Implementação e avaliação.** Totalmente implementado. Calcula cura amplificada. Reviver, Fadiga e janela de morte dependem de alvo e turno. Controles de PV/Fadiga dão suporte na ficha aplicável. [SpellDeliveryCalculator.tsx, linha 251](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L251).

**Testes relacionados.** [build-matrix.test.ts, linha 46](../../../tests/build-matrix.test.ts#L46), [magic-source.test.ts, linha 877](../../../tests/magic-source.test.ts#L877). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-light"></a>

## Luz · Light

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos emitem Luz até a distância Próxima. Você pode criar um ponto luminoso flutuante que segue um alvo para produzir a iluminação.

- **Dano base**. Fogo
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. Os alvos ficam Cegos (Cd4).

**Implementação e avaliação.** Somente texto. A origem móvel e a área iluminada são decididas fora da ficha. A duração já pode ficar em Concentração. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [casting-equipment.test.ts, linha 17](../../../tests/casting-equipment.test.ts#L17), [class-choices.test.ts, linha 61](../../../tests/class-choices.test.ts#L61). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-mend"></a>

## Reparar · Mend

**Origem e fonte.** Feitiço. p. 96. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Repare um Objeto de até 1 Espaço que não seja Relíquia, na Forma de Entrega ou como alvo direto. O feitiço pode remontá-lo se as partes forem mantidas juntas durante a Conjuração.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Aumente em 1 o máximo de Espaços por ponto de Mana gasto.

**Implementação e avaliação.** Totalmente implementado. Mostra limite de Espaços após amplificação. Fragmentos e remontagem são ações de cena, descritas no feitiço. [SpellDeliveryCalculator.tsx, linha 252](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L252).

**Testes relacionados.** [build-matrix.test.ts, linha 102](../../../tests/build-matrix.test.ts#L102), [class-choices.test.ts, linha 55](../../../tests/class-choices.test.ts#L55). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-mirage"></a>

## Miragem · Mirage

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Crie uma imagem ou efeito ilusório, intangível e estacionário, dentro da Forma de Entrega. Você controla a aparência e o som da ilusão e pode mudá-los ao manter Concentração. Faça Testes de Conjuração para resolver interações com a ilusão.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. Aparência/som e testes quando alguém investiga dependem da mesa. A concentração registra o efeito sem modelar a ilusão. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 74](../../../tests/magic-source.test.ts#L74). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-moon"></a>

## Luar · Moon

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O Alvo emite Luz Lunar até a distância Próxima durante a duração. Metamorfos ficam Em Chamas (d6) enquanto estiverem iluminados por essa Luz Lunar.

- **Dano base**. Frio
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. A emissão de luz, os metamorfos iluminados e Em Chamas são situacionais, com estados e rolador à disposição. [gm-table.ts, linha 23](../../../packages/domain/src/gm-table.ts#L23).

**Testes relacionados.** [magic-source.test.ts, linha 67](../../../tests/magic-source.test.ts#L67), [reference-coverage.test.ts, linha 111](../../../tests/reference-coverage.test.ts#L111). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-morph"></a>

## Disfarce · Disguise

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Alvos que caibam inteiramente na Forma de Entrega assumem a aparência ilusória de algo do mesmo tamanho.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. A aparência ilusória não muda a ficha estatística. Forma de Entrega, tamanho e alvo continuam subordinados à descrição. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 858](../../../tests/magic-source.test.ts#L858). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-mute"></a>

## Silêncio · Mute

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos ficam impedidos de produzir som. Também se impede a produção de som dentro da Forma de Entrega.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. A duração passa a ser contínua.

**Implementação e avaliação.** Somente texto. Bloqueio de som é situacional e a duração pode ser registrada em Concentração. Nenhum atributo próprio muda. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 881](../../../tests/magic-source.test.ts#L881). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-polymorph"></a>

## Metamorfose · Polymorph

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Transforme os alvos que caibam na Forma de Entrega e tenham DV iguais ou inferiores ao seu nível em uma Fera com DV iguais ou inferiores ao seu nível. Os alvos usam a Velocidade, os sentidos, a Armadura, as imunidades, as fraquezas, as Ações e as habilidades da Fera. Conservam seus próprios PV e, quando a forma permitir, também podem usar suas próprias Ações e habilidades.

- **Duração**. A Concentração custa 1 Mana nos seus turnos mesmo para alvos voluntários.
- **Amplificação**. Aumente seu nível efetivo em 1 por ponto de Mana gasto.

**Implementação e avaliação.** Parcialmente implementado. PlayWildShape oferece o modal para qualquer ficha que conheça o feitiço e usa o limite ampliado só com Forma Selvagem. A seleção registra forma e Concentração diretamente, separada do fluxo da Calculadora, e usa o nível base da ficha para a forma comum. Explicitar se a ação é registro pós-resolução e reaproveitar os valores do lançamento confirmado, distinguindo o alvo próprio de terceiros. [player-creatures.ts, linha 8](../../../packages/domain/src/player-creatures.ts#L8), [sheet-tracking.ts, linha 134](../../../packages/domain/src/sheet-tracking.ts#L134), [PlayWildShape.tsx, linha 28](../../../apps/web/src/sheet/PlayWildShape.tsx#L28).

**Testes relacionados.** [build-matrix.test.ts, linha 45](../../../tests/build-matrix.test.ts#L45), [magic-source.test.ts, linha 882](../../../tests/magic-source.test.ts#L882). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P1** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Metamorfose.

<a id="spells-portal"></a>

## Portal · Portal

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Abra dois portais ligados em superfícies, cada um com o mínimo de um quadrado de 5 pés de lado. Crie o primeiro na Forma de Entrega e o segundo a alcance Próximo dele. Tudo o que couber pode passar a um espaço livre a alcance Imediato do outro portal. Objetos atravessam sem Mana. Cada Ser custa 1 Mana e exige um Teste de Conjuração bem-sucedido se for involuntário.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Parcialmente implementado. O resumo cobre dimensões. O Mana posterior por Ser fica no controle genérico. Considerar ação no item de Concentração com lançamento de Mana manualmente confirmado por passagem, sem inferir se a criatura foi voluntária. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 883](../../../tests/magic-source.test.ts#L883). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P3** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — baixa / por uso / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Portal.

<a id="spells-raise"></a>

## Despertar os mortos · Raise

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Escolha cadáveres que estejam na Forma de Entrega, de Seres que não sejam Artificiais nem Mortos-Vivos. A soma dos DV pode chegar ao seu nível. Eles conservam o perfil original e tornam-se Mortos-Vivos com visão no escuro e imunidade a veneno e Enjoado. Use a regra de criaturas Conjuradas (p. 93) para comandá-los.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Aumente seu nível efetivo em 1 por ponto de Mana gasto.

**Implementação e avaliação.** Parcialmente implementado. Permite escolher cadáveres e registrar na resolução. A lista controla PV e vínculo. Revisar elegibilidade de cadáveres e explicitar a origem quando Necromante ou magia contínua também estiverem ativos. [play-creatures.ts, linha 6](../../../packages/domain/src/play-creatures.ts#L6), [player-creatures.ts, linha 8](../../../packages/domain/src/player-creatures.ts#L8), [SpellText.tsx, linha 33](../../../apps/web/src/sheet/SpellText.tsx#L33).

**Testes relacionados.** [class-choices.test.ts, linha 26](../../../tests/class-choices.test.ts#L26), [magic-source.test.ts, linha 884](../../../tests/magic-source.test.ts#L884). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Despertar os mortos.

<a id="spells-rust"></a>

## Corrosão · Rust

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Objetos de metal que não sejam Relíquias enferrujam dentro da Forma de Entrega. A cada turno em que mantiver Concentração, role d6 para cada um. Com 1, ele quebra. Se for maior que Médio, abre-se um buraco cúbico de 1 pé de lado no lugar de quebrar o Objeto por inteiro.

- **Dano base**. Ácido
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Totalmente implementado. A estimativa cobre dano e Entrega quando aplicável. A quebra a cada rodada depende dos objetos e sua composição, de modo que o d6 genérico é suficiente. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 53](../../../tests/magic-source.test.ts#L53). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-shade"></a>

## Escuridão · Shade

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** A escuridão mágica envolve o Alvo até a distância Imediata durante a duração e apaga luzes comuns.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. Escuridão e fontes de luz da cena são avaliadas na mesa. A Concentração existente acompanha o efeito. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-shrink"></a>

## Reduzir · Shrink

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos diminuem uma categoria de tamanho. Seus dados de dano de ataque também diminuem uma categoria. O feitiço falha se um alvo não couber inteiramente na Forma de Entrega antes da Conjuração.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. Dura Cd6 rodadas sem Concentração.

**Implementação e avaliação.** Parcialmente implementado. A resolução genérica e o texto existem. Se o usuário declarar a si como alvo, vale uma anotação contextual de tamanho e dado afetado, preservando as propriedades e o personagem original. Interação com formas requer decisão explícita. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 886](../../../tests/magic-source.test.ts#L886). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P3** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — baixa / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Reduzir.

<a id="spells-sleep"></a>

## Sono · Sleep

**Origem e fonte.** Feitiço. p. 98. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Deixe Inconscientes alvos conscientes cuja soma de DV seja de até 1 + seu nível. Mortos-Vivos e Seres imunes a Enfeitiçado são inelegíveis. Dura 1 minuto sem Concentração. O efeito termina antes para um alvo se ele sofrer dano ou for sacudido até acordar.

- **Duração**. 1 minuto sem Concentração. Termina antes para quem sofrer dano ou for sacudido até acordar.
- **Crítico**. Dobre seu nível efetivo para esta Conjuração.
- **Amplificação**. Aumente seu nível efetivo em 1 por ponto de Mana gasto.

**Implementação e avaliação.** Totalmente implementado. Calcula DV total elegível e trata duração própria. A mesa distribui o orçamento, valida imunidades e encerra por dano ou quando um alvo é sacudido. [SpellDeliveryCalculator.tsx, linha 249](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L249).

**Testes relacionados.** [casting-equipment.test.ts, linha 17](../../../tests/casting-equipment.test.ts#L17), [class-choices.test.ts, linha 126](../../../tests/class-choices.test.ts#L126). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-speak"></a>

## Dom da fala · Speak

**Origem e fonte.** Feitiço. p. 98. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O Alvo pode falar, compreender você e ser compreendido por você. Um Alvo que só ganhou a capacidade de falar com este feitiço perde a fala quando a Conjuração acaba e nunca mais pode falar por meio deste feitiço.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. A condição de ter falado anteriormente pode ser anotada pela mesa. Um cadastro de todos os alvos no personagem geraria manutenção desproporcional. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-sprout"></a>

## Brotar · Sprout

**Origem e fonte.** Feitiço. p. 98. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Plantas Agarram qualquer alvo que tenha ao menos metade do corpo dentro da Forma de Entrega. Use Testes de Conjuração para manter o agarrão com Concentração. O espaço livre dentro da Entrega vira Terreno Difícil. Plantas e fungos na Entrega amadurecem para colheita.

- **Dano base**. Contusão
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Totalmente implementado. O estimador conhece a restrição de entrega inicial. O jogador usa o teste de manutenção e a mesa arbitra sobreposição de área, terreno e plantas. [spell-calculator.ts, linha 119](../../../packages/domain/src/spell-calculator.ts#L119), [SpellText.tsx, linha 35](../../../apps/web/src/sheet/SpellText.tsx#L35).

**Testes relacionados.** [build-matrix.test.ts, linha 1091](../../../tests/build-matrix.test.ts#L1091), [magic-source.test.ts, linha 59](../../../tests/magic-source.test.ts#L59). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-tempo"></a>

## (Des)Acelerar · Tempo

**Origem e fonte.** Feitiço. p. 98. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Aumente ou reduza a Velocidade dos alvos em 5 pés enquanto o feitiço durar.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. Dura 1 minuto sem Concentração.
- **Amplificação**. Cada ponto de Mana gasto acrescenta mais 5 pés ao ajuste escolhido.

**Implementação e avaliação.** Parcialmente implementado. O resumo calcula a alteração, mas Jogar não a incorpora à Velocidade do próprio alvo. Oferecer anotação compacta vinculada à Concentração após declarar alvo próprio e escolher aumento ou redução. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 46](../../../tests/magic-source.test.ts#L46). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para (Des)Acelerar.

<a id="spells-terraform"></a>

## Geocinese · Terraform

**Origem e fonte.** Feitiço. p. 98. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Molde terra e pedra soltas na Forma de Entrega ou no espaço que o alvo estiver tocando. Crie ou remova Terreno Difícil a alcance Imediato ou escave e mova cubos de 5 pés para espaços livres a alcance Próximo. Você pode repetir o efeito sempre que mantiver Concentração.

- **Dano base**. Contusão
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. Concentração e texto dão suporte à repetição. Escavar e mover blocos são ações do cenário e ficam com a mesa. [SpellText.tsx, linha 35](../../../apps/web/src/sheet/SpellText.tsx#L35).

**Testes relacionados.** [build-matrix.test.ts, linha 1091](../../../tests/build-matrix.test.ts#L1091), [magic-source.test.ts, linha 60](../../../tests/magic-source.test.ts#L60). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-truth"></a>

## Compelir à verdade · Truth

**Origem e fonte.** Feitiço. p. 98. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos ficam incapazes de mentir de propósito. Gaste 1 Mana para obrigar um alvo a responder a uma pergunta. Palavras falsas por escrito ficam destacadas dentro da Forma de Entrega.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Somente texto. O jogador já consegue gastar 1 Mana. Perguntas, veracidade e destaque de palavras são adjudicados pela mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 890](../../../tests/magic-source.test.ts#L890). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-ward"></a>

## Escudo Arcano · Ward

**Origem e fonte.** Feitiço. p. 98. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos recebem +1 de Armadura. Quando um alvo sofrer dano de um ataque ou Conjuração, você pode gastar Mana e fazer um Teste de Conjuração. Se passar, reduza o dano sofrido em 1d6 por Mana gasto.

- **Duração**. Manter a Concentração custa 1 Mana por alvo, inclusive voluntários.

**Implementação e avaliação.** Parcialmente implementado. A calculadora tem modos defensivos distintos e a ficha permite resolução manual. Validar o +1 de Armadura apenas para alvo próprio e oferecer redução com a mesma revisão de Conjuração durante efeito válido. [spell-calculator.ts, linha 9](../../../packages/domain/src/spell-calculator.ts#L9).

**Testes relacionados.** [build-matrix.test.ts, linha 110](../../../tests/build-matrix.test.ts#L110), [casting-equipment.test.ts, linha 17](../../../tests/casting-equipment.test.ts#L17). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Escudo Arcano.

<a id="spells-zap"></a>

## Relâmpago · Zap

**Origem e fonte.** Feitiço. p. 98. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** O Alvo fica Atordoado durante a duração se puder sofrer dano de choques.

- **Dano base**. Choque
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. O Alvo fica Paralisado durante a duração em lugar de Atordoado.

**Implementação e avaliação.** Totalmente implementado. Dano de choque é calculado. Atordoado e elegibilidade podem ser resolvidos com Estados e decisão do alvo, sem impor efeitos ao resultado confirmado. [ancestry-appearance.ts, linha 14](../../../packages/domain/src/ancestry-appearance.ts#L14), [gm-table.ts, linha 24](../../../packages/domain/src/gm-table.ts#L24).

**Testes relacionados.** [build-matrix.test.ts, linha 161](../../../tests/build-matrix.test.ts#L161), [class-choices.test.ts, linha 33](../../../tests/class-choices.test.ts#L33). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="spells-doom"></a>

## Flagelo · Doom

**Origem e fonte.** Feitiço. p. 94. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Os alvos ficam impedidos de recuperar PV.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. Os alvos também ficam Vulneráveis.

**Implementação e avaliação.** Somente texto. Bloqueio de recuperação em terceiro é manual. Para a própria ficha, lembrete só faria sentido com um fluxo compartilhado de alvo próprio. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Testes relacionados.** [magic-source.test.ts, linha 860](../../../tests/magic-source.test.ts#L860). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="spells-hand"></a>

## Mão Mágica · Hand

**Origem e fonte.** Feitiço. p. 95. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Conjure apêndices etéreos flutuantes que caibam na Forma de Entrega ou tenham o tamanho de uma mão humana. Use a regra de criaturas Conjuradas (p. 93) para controlá-los. A mão tem Velocidade terrestre 0 e Voo de 30 pés. Pode servir de montaria se tiver tamanho adequado.

- **Dano base**. Contusão
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Conjure mais um apêndice por ponto de Mana gasto.

**Implementação e avaliação.** Parcialmente implementado. Amplificação expõe número de apêndices, mas não gera criaturas. Reusar registro em Criaturas, opcional e ligado à origem, com perfil do apêndice e escolha de seu tamanho. [SpellText.tsx, linha 33](../../../apps/web/src/sheet/SpellText.tsx#L33).

**Testes relacionados.** [build-matrix.test.ts, linha 188](../../../tests/build-matrix.test.ts#L188), [magic-source.test.ts, linha 57](../../../tests/magic-source.test.ts#L57). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Mão Mágica.

<a id="spells-missile"></a>

## Míssil Mágico · Missile

**Origem e fonte.** Feitiço. p. 97. [magic.ts](../../../packages/rulebook/src/magic.ts), [magic-en.ts](../../../packages/rulebook/src/magic-en.ts).

**Regra na ficha.** Dispare um projétil mágico por dado de dano. Use dados uma categoria menores e escolha um alvo para cada projétil. Este feitiço dispensa Teste de Conjuração.

- **Dano base**. Magia
- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.

**Implementação e avaliação.** Totalmente implementado. Estima dados menores por projétil e dispensa o teste. O jogador escolhe a distribuição de alvos sem rastreamento no personagem. [spell-calculator.ts, linha 91](../../../packages/domain/src/spell-calculator.ts#L91).

**Testes relacionados.** [build-matrix.test.ts, linha 187](../../../tests/build-matrix.test.ts#L187), [magic-source.test.ts, linha 58](../../../tests/magic-source.test.ts#L58). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.
