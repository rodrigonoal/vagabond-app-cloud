# Habilidades gerais

[Índice](README.md) · [Cobertura completa](coverage.md)

As avaliações de impacto são estimativas para personagens que possuem a habilidade ou o feitiço. A evidência de código identifica o ponto relevante do fluxo. Um teste que apenas menciona a entrada confirma a referência ou o cenário coberto, e não implica teste de todas as cláusulas.

<a id="general-natural-instinct"></a>

## Instinto Natural · Natural Instinct

**Origem e fonte.** Habilidade geral. regra suplementar do projeto, sem página no livro. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao fazer um Teste de perícia para obter informações a partir de sinais físicos ou naturais, como rastros, corpos, cheiros, animais ou o terreno, você pode gastar 1 Sorte para usar Sobrevivência no lugar da perícia original.

**Requisitos estruturados.** Treino em Sobrevivência · Percepção ≥ 4.

**Implementação e avaliação.** Somente texto. A ficha oferece Sorte, Sobrevivência e rolador separados. A mesa decide se os sinais são naturais; gaste a Sorte nos recursos e use a dificuldade já exibida. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 185](../../../tests/build-matrix.test.ts#L185). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-abjurer"></a>

## Abjurador · Abjurer

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Enquanto mantiver Concentração em Escudo Arcano com outro ser como alvo, você também recebe os benefícios do feitiço.

**Requisitos estruturados.** Conhecer Escudo Arcano.

**Implementação e avaliação.** Ausente. Escudo Arcano aparece em Concentração, mas o registro não distingue o alvo próprio do outro aliado. Reaproveitar a anotação junto a Resistências somente quando o jogador indicar outro alvo; manter reação e dano manuais. [PlayConcentration.tsx](../../../apps/web/src/sheet/PlayConcentration.tsx), [concentration.ts](../../../packages/domain/src/concentration.ts).

**Testes relacionados.** [class-choices.test.ts, linha 60](../../../tests/class-choices.test.ts#L60), [play-progress.test.ts, linha 178](../../../tests/play-progress.test.ts#L178). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Implementar suporte funcional. Nível **2** · prioridade **P2** · precedente **Concentração e Arma Imbuída**. Usar a ação existente de Concentração ou o indicador da arma elegível. Guardar o vínculo e removê-lo com o encerramento da origem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Abjurador.

<a id="general-advancement"></a>

## Aprimorar atributo · Advancement

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Aumente um atributo de sua escolha em 1, até o máximo de 7. Você pode pegar essa habilidade mais de uma vez.

**Requisitos estruturados.** chosen-stat.

**Implementação e avaliação.** Totalmente implementado. A derivação valida a variante, aplica +1 até 7 e recalcula a ficha. A escolha repetível pertence a Criar/Avançar. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Testes relacionados.** [build-matrix.test.ts, linha 1220](../../../tests/build-matrix.test.ts#L1220), [class-choices.test.ts, linha 93](../../../tests/class-choices.test.ts#L93). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-akimbo-trigger"></a>

## Gatilhos duplos · Akimbo Trigger

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Enquanto empunhar duas armas à distância de uma mão, ignore a Desvantagem que seus ataques à distância teriam por visar alvos Imediatos.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em Pontaria.

**Implementação e avaliação.** Totalmente implementado. Gear exige duas armas de uma mão à distância e verifica quantidade de espaços; informa a exceção de alcance nas linhas elegíveis. O alvo e a Desvantagem continuam manuais. [gear.ts, linha 385](../../../packages/domain/src/gear.ts#L385).

**Testes relacionados.** [creation-regressions.test.ts, linha 202](../../../tests/creation-regressions.test.ts#L202). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-ambusher"></a>

## De Botuca · Ambusher

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem nos ataques que iniciam o combate e nos ataques contra seres que ainda não agiram nesse combate.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em sneak.

**Implementação e avaliação.** Somente texto. O rolador já recebe Vantagem. Saber se o ataque iniciou o combate ou se o alvo já agiu depende da mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 549](../../../tests/build-matrix.test.ts#L549), [creation-regressions.test.ts, linha 93](../../../tests/creation-regressions.test.ts#L93). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-animal-companion"></a>

## Companheiro animal · Animal Companion

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Durante uma Jornada, dome e treine uma Fera não hostil com quantidade de DV igual ou inferior ao seu nível para que ela o acompanhe. Comande-a gastando sua Ação ou abrindo mão do Movimento. Sem comando, ela ataca seus inimigos por instinto. Ela usa sua perícia Sobrevivência nos testes. Você pode ter somente um companheiro assim por vez.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Liderança · Treino em Sobrevivência.

**Implementação e avaliação.** Totalmente implementado. Registro único por habilidade, filtro de Fera/DV, PV persistentes e Sobrevivência apresentados. Treino, comportamento e gasto de Ação/Movimento são decisões externas à ficha. [play-creatures.ts, linha 35](../../../packages/domain/src/play-creatures.ts#L35), [PlayDetails.tsx, linha 43](../../../apps/web/src/sheet/PlayDetails.tsx#L43).

**Testes relacionados.** [build-matrix.test.ts, linha 51](../../../tests/build-matrix.test.ts#L51), [play-creatures.spec.ts, linha 28](../../../tests/e2e/play-creatures.spec.ts#L28). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Forma Selvagem e Criaturas**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-arcane-artisan"></a>

## Artífice Arcano · Arcane Artisan

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao fabricar, você pode complementar os materiais em 5 pratas por ponto de Mana gasto. Também pode realizar um ritual de 10 minutos para desmontar magicamente um item que não seja relíquia, ocupe até dois espaços e valha pelo menos 5 pratas. Toque-o durante todo o ritual. O item vira 5 pratas em materiais por espaço que ocupava.

**Requisitos estruturados.** Conhecer um feitiço · Treino em Arcanismo · Treino em Ofício.

**Implementação e avaliação.** Parcialmente implementado. Ritual desmonta itens e credita o material, porém fabricar não recebe a substituição de materiais por Mana. Reusar cotação e confirmação de fabricação, debitando recursos juntos apenas se o jogador optar. [sheet-inventory.ts, linha 53](../../../packages/domain/src/sheet-inventory.ts#L53), [PlayRituals.tsx, linha 20](../../../apps/web/src/sheet/PlayRituals.tsx#L20).

**Testes relacionados.** [play-creatures.spec.ts, linha 300](../../../tests/e2e/play-creatures.spec.ts#L300). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Fabricação, Inventário e Ritual**. Reaproveitar o seletor e a confirmação da transação na seção pertinente. Debitar recursos e atualizar item ou vínculo juntos após confirmação. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / alto / baixa / média / moderado.

- [ ] Aprovar a proposta para Artífice Arcano.

<a id="general-archaeologist"></a>

## Arqueólogo · Archaeologist

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem nos Testes de perícia e de Resistência contra armadilhas. Se for afetado por uma Relíquia Amaldiçoada, pode fazer um Teste de Resistência de Vontade para tentar quebrar imediatamente o controle da maldição sobre você.

**Requisitos estruturados.** Razão ≥ 4 · Treino em Ofício.

**Implementação e avaliação.** Totalmente implementado. Resistências exibe a Vantagem contra armadilhas e a saída por Vontade contra controle de uma Relíquia Amaldiçoada. A escolha de teste fica na mesa. [save-reminders.ts, linha 12](../../../packages/domain/src/save-reminders.ts#L12).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-assured-healer"></a>

## Cura aprimorada · Assured Healer

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** As rolagens de cura dos seus feitiços explodem ao tirar 1.

**Requisitos estruturados.** Conhecer Reviver.

**Implementação e avaliação.** Parcialmente implementado. A linha Conjurar avisa que a cura explode no 1, mas a cotação não oferece rolagem de cura com dado configurado. Preservar lembrete; se houver demanda, oferecer preseleção contextual em cura, junto ao rolador existente. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Cura aprimorada.

<a id="general-athame"></a>

## Adaga ritual · Athame

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Faça um ritual de 10 minutos com uma adaga para torná-la sua adaga ritual até realizar o ritual novamente. Ela se torna uma relíquia e pode ser seu Foco. Quando vinculada, seu poder Lealdade a faz voltar magicamente à sua mão após ser arremessada para atacar. Vincule-se à relíquia em um ritual de 10 minutos com ela. Cada relíquia só pode estar vinculada a um ser por vez e você pode se vincular a até três relíquias.

**Requisitos estruturados.** Treino em Arcanismo ou Misticismo.

**Implementação e avaliação.** Totalmente implementado. Ritual e vínculo criam a cópia, conferem limite e habilitam Foco/Relíquia. O retorno da adaga não exige baixa de inventário e permanece resolvido na mesa. [gear.ts, linha 322](../../../packages/domain/src/gear.ts#L322), [sheet-inventory.ts, linha 18](../../../packages/domain/src/sheet-inventory.ts#L18), [GearSheet.tsx, linha 207](../../../apps/web/src/sheet/GearSheet.tsx#L207).

**Testes relacionados.** [casting-equipment.test.ts, linha 57](../../../tests/casting-equipment.test.ts#L57), [play-creatures.spec.ts, linha 191](../../../tests/e2e/play-creatures.spec.ts#L191). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Fabricação, Inventário e Ritual**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-beat-rush"></a>

## Investida desarmada · Beat Rush

**Origem e fonte.** Habilidade geral. p. 64. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao fazer a Ação Correr, você também pode fazer um ataque.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Briga ou Armas Brancas.

**Implementação e avaliação.** Somente texto. A combinação Correr e atacar usa o ataque já disponível. A ficha não contabiliza Ações por rodada. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-bookworm"></a>

## Rato de biblioteca · Bookworm

**Origem e fonte.** Habilidade geral. p. 67. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha um Dado de Estudo adicional quando Estuda. Cada Dado de Estudo é um d6 que você pode gastar para obter Vantagem em uma rolagem de d20 nas próximas quatro Jornadas. Você pode pegar essa habilidade mais de uma vez.

**Requisitos estruturados.** Razão ≥ 4.

**Implementação e avaliação.** Somente texto. Dado de Estudo tem contador genérico e gasto manual. A ficha não administra sessões de Estudo ou a janela de quatro Jornadas; acrescentar cronômetro isolado traria duplicação. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 49](../../../tests/build-matrix.test.ts#L49), [class-choices.test.ts, linha 59](../../../tests/class-choices.test.ts#L59). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-bravado"></a>

## Duelista · Bravado

**Origem e fonte.** Habilidade geral. p. 67. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se o alvo Imediato do seu ataque não estiver Imediato a nenhum dos próprios aliados, ele conta como Flanqueado para os seus ataques. Aplique Vulnerável ao alvo para esses ataques e cause 2 de dano a mais ao acertar.

**Requisitos estruturados.** Treino em Briga ou Acuidade ou Armas Brancas.

**Implementação e avaliação.** Somente texto. Flanqueamento depende de adjacências do alvo e dos aliados dele. Mesa aplica Vulnerável e soma 2 ao dano confirmado. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-briar-healer"></a>

## Cura espinhosa · Briar Healer

**Origem e fonte.** Habilidade geral. p. 67. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se o alvo de um feitiço Reviver no qual você mantém Concentração sofrer dano de um ataque de Armas Brancas, o atacante sofre 1d6 de dano.

**Requisitos estruturados.** Conhecer Reviver.

**Implementação e avaliação.** Ausente. Há Concentração em Reviver, mas a retaliação não aparece no efeito ativo. Lembrete de 1d6 no chip/detalhe de Reviver para o jogador acionar no ataque relevante. [PlayConcentration.tsx](../../../apps/web/src/sheet/PlayConcentration.tsx), [concentration.ts](../../../packages/domain/src/concentration.ts).

**Recomendação.** Implementar suporte funcional. Nível **2** · prioridade **P1** · precedente **Concentração e Arma Imbuída**. Usar a ação existente de Concentração ou o indicador da arma elegível. Guardar o vínculo e removê-lo com o encerramento da origem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Cura espinhosa.

<a id="general-bully"></a>

## Brutamontes · Bully

**Origem e fonte.** Habilidade geral. p. 67. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem em testes para Agarrar ou Empurrar alvos menores. Pode usar um ser do seu tamanho ou menor como arma de Briga de duas mãos com Defesa e dano de 1d4. Ao acertar, cause esse dano ao alvo e ao ser usado como arma. Se reduzir dano com Defesa usando esse ser, ele ainda sofre o dano integral. Seus ataques com o ser mantêm o agarrão.

**Requisitos estruturados.** Força ≥ 7 · Treino em Briga.

**Implementação e avaliação.** Parcialmente implementado. Controle Agarrar e modo Marreta Orgânica equipam o ataque com Defesa e dano. A ficha não conhece o tamanho do alvo nem a distribuição de dano; explicitar os dois destinatários no detalhe do ataque antes de qualquer automação. [decisions-codec.ts, linha 19](../../../packages/domain/src/decisions-codec.ts#L19), [gear.ts, linha 357](../../../packages/domain/src/gear.ts#L357), [PlayDetails.tsx, linha 179](../../../apps/web/src/sheet/PlayDetails.tsx#L179).

**Testes relacionados.** [build-matrix.test.ts, linha 120](../../../tests/build-matrix.test.ts#L120), [session-play.spec.ts, linha 878](../../../tests/e2e/session-play.spec.ts#L878). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Brutamontes.

<a id="general-cardistry"></a>

## Cartomancia · Cardistry

**Origem e fonte.** Habilidade geral. p. 67. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode usar um baralho como Foco e atacar com as cartas usando sua perícia de Conjuração. As cartas atacam como adagas: alcance Imediato, empunhadura de uma mão, 1d4 de dano e propriedades Afiada e Arremessável. Elas são repostas magicamente depois de usadas.

**Requisitos estruturados.** Conhecer um feitiço · Destreza ≥ 4.

**Implementação e avaliação.** Totalmente implementado. Baralho elegível vira arma de uma mão com a perícia de Conjuração e pode ser Foco; dados e propriedades derivam da linha. Reposição é inerente e não precisa de contador. [gear.ts, linha 232](../../../packages/domain/src/gear.ts#L232).

**Testes relacionados.** [casting-equipment.test.ts, linha 122](../../../tests/casting-equipment.test.ts#L122). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-cat-like-reflexes"></a>

## Reflexos felinos · Cat-Like Reflexes

**Origem e fonte.** Habilidade geral. p. 67. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você sofre metade do dano de queda e pode se levantar gastando 5 pés de velocidade.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Acuidade.

**Implementação e avaliação.** Totalmente implementado. Resumo de Velocidades informa o custo para levantar e a redução da queda. Aplicar queda e mover fica manual. [gm-movement.ts, linha 44](../../../packages/domain/src/gm-movement.ts#L44).

**Testes relacionados.** [build-matrix.test.ts, linha 167](../../../tests/build-matrix.test.ts#L167). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-celestial-illuminator"></a>

## Luz celestial · Celestial Illuminator

**Origem e fonte.** Habilidade geral. p. 67. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao Conjurar Luz, escolha se ela emite luz solar ou a luz lunar do feitiço Luar. Você pode trocar essa escolha usando sua Ação ou abrindo mão do Movimento.

**Requisitos estruturados.** Conhecer Luz · Conhecer Luar.

**Implementação e avaliação.** Somente texto. O tipo da luz pode mudar como parte do efeito ambiental; o feitiço Luz já é consultável e sua concentração rastreável. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-climber"></a>

## Escalador · Climber

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha Escalada. Ignore terreno difícil causado por escalada.

**Requisitos estruturados.** Destreza ≥ 4.

**Implementação e avaliação.** Totalmente implementado. Escalada aparece em Velocidades por meio dos modos de movimento. A exceção ao terreno difícil fica nas regras porque a ficha não conhece terreno. [character.ts, linha 377](../../../packages/domain/src/character.ts#L377).

**Testes relacionados.** [session-play.spec.ts, linha 1186](../../../tests/e2e/session-play.spec.ts#L1186). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-conjurer"></a>

## Invocador · Conjurer

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Em um ritual de 10 minutos, escolha um Ser com DV iguais ou inferiores ao seu nível. Use a Ação Conjurar e gaste Mana igual aos DV para invocá-lo. Comande-o usando sua Ação ou abrindo mão do Movimento. Ele usa sua perícia de Conjuração nos Testes de perícia e de Resistência. Mantenha Concentração e pague 1 Mana por turno para conservá-lo. Ele é banido se você interromper a Concentração ou se ele cair a 0 PV. Conjurá-lo novamente não restaura suas recargas nem seus usos limitados.

**Requisitos estruturados.** Treino em Arcanismo ou Influência ou Misticismo.

**Implementação e avaliação.** Parcialmente implementado. Ritual guarda escolha, desconta DV em Mana, mantém Foco e PV/usos persistentes. Cobrança de 1 Mana por turno é manual e o catálogo exclui Humanoides. Mostrar o custo junto ao efeito ativo e submeter a restrição de catálogo à decisão da mesa. [concentration.ts, linha 7](../../../packages/domain/src/concentration.ts#L7), [play-creatures.ts, linha 5](../../../packages/domain/src/play-creatures.ts#L5).

**Testes relacionados.** [play-creatures.spec.ts, linha 61](../../../tests/e2e/play-creatures.spec.ts#L61). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Invocador.

<a id="general-cross-counter"></a>

## Contra-ataque arriscado · Cross Counter

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Uma vez por rodada, você pode escolher falhar no Teste de Resistência de Reflexo contra o ataque de um ser Imediato para fazer um ataque contra ele.

**Requisitos estruturados.** Força ≥ 7 · Treino em Briga ou Armas Brancas.

**Implementação e avaliação.** Somente texto. A falha voluntária e a reação à arma de um alvo imediato usam opções e ataques já disponíveis. Não rastrear reações de todos os inimigos. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-cryptozoologist"></a>

## Criptozoólogo · Cryptozoologist

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Escolha um tipo de Ser. Gaste um Dado de Estudo e use sua Ação ou abra mão do Movimento. Os Seres do tipo escolhido têm Fraqueza contra o próximo dano que você causar nesta rodada. Você pode escolher esta habilidade mais vezes, selecionando um novo tipo a cada vez.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em Misticismo · Treino em Sobrevivência.

**Implementação e avaliação.** Parcialmente implementado. O tipo de Ser é validado por escolha e impedido de repetir. Destacar o tipo escolhido na linha da habilidade caso ainda esteja apenas no detalhe de criação; custo e próximo dano continuam manuais. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Testes relacionados.** [creation-regressions.test.ts, linha 637](../../../tests/creation-regressions.test.ts#L637). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Concessões e progressão**. Derivar a concessão nas escolhas do personagem e reaproveitar a linha de Habilidades ou o valor calculado associado. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Criptozoólogo.

<a id="general-deft-hands"></a>

## Mãos rápidas · Deft Hands

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode abrir mão do Movimento para fazer a Ação Usar.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Acuidade.

**Implementação e avaliação.** Somente texto. A conversão de Movimento em Usar não altera recursos ou valores da ficha. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-diplomat"></a>

## Diplomata · Diplomat

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao passar em um teste de Liderança para negociar ou encerrar um combate, ganhe um Dado de Estudo.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Liderança.

**Implementação e avaliação.** Somente texto. Somar um Dado de Estudo com o controle existente após a negociação mantém a decisão social na mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-drunken-master"></a>

## Mestre bêbado · Drunken Master

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode atacar com armas Improvisadas usando Briga ou Acuidade. Use o perfil de uma arma convencional comparável. A arma improvisada quebra em uma rolagem de dano de 1.

**Requisitos estruturados.** Treino em Briga ou Acuidade.

**Implementação e avaliação.** Ausente. Inventário admite itens descritos, mas não empresta temporariamente perfil convencional para ataque improvisado. Reusar escolha/linha de ataque existente, declarar equivalência na mesa e deixar quebra manual. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Mestre bêbado.

<a id="general-dusted-knuckle"></a>

## Punhos de ferro · Dusted Knuckle

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode usar d4 para os dados de dano das suas armas de Briga. Esses dados explodem quando tiram 4.

**Requisitos estruturados.** Força ≥ 4 · Treino em Briga.

**Implementação e avaliação.** Totalmente implementado. Ataques de Briga têm rolagem alternativa d4 explosivo derivada e explicitada. O jogador escolhe a variante. [gear.ts, linha 450](../../../packages/domain/src/gear.ts#L450).

**Testes relacionados.** [class-choices.test.ts, linha 114](../../../tests/class-choices.test.ts#L114). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-endless-stamina"></a>

## Vigor incansável · Endless Stamina

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** A Fadiga não impede que você faça a Ação Correr. Uma vez por dia, você pode remover 1 ponto de Fadiga durante uma Pausa.

**Requisitos estruturados.** Força ≥ 4 · Treino em Briga.

**Implementação e avaliação.** Parcialmente implementado. Pausa repõe PV conforme o fluxo comum; redução de Fadiga diária e exceção para Correr ficaram no texto. Incluir opção de retirar um ponto na Pausa usando o mesmo controle, se for registrável por Jornada. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [PlayConditions.tsx](../../../apps/web/src/sheet/PlayConditions.tsx).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Fúria, Estados e Recursos**. Reusar recursos, condições e recuperação já visíveis. Mostrar controle ou nota somente quando a regra do personagem for aplicável. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Vigor incansável.

<a id="general-esoteric-recall"></a>

## Repertório flexível · Esoteric Recall

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Gaste uma Ação ou abra mão do Movimento para trocar um dos seus feitiços conhecidos. Para usar essa habilidade novamente, você precisa Descansar ou ganhar 1 ponto de Fadiga.

**Requisitos estruturados.** Conhecer um feitiço · Treino em Arcanismo ou Misticismo.

**Implementação e avaliação.** Ausente. Há editor e substituição permanente por revisão, sem troca contextual com a condição de reuso. Reusar seletor de feitiço com troca e registro de Descanso/Fadiga na ficha, sem modificar avanço anterior. [class-choices.ts, linha 26](../../../packages/domain/src/class-choices.ts#L26).

**Testes relacionados.** [class-choices.test.ts, linha 17](../../../tests/class-choices.test.ts#L17), [class-choices.spec.ts, linha 23](../../../tests/e2e/class-choices.spec.ts#L23). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Repertório flexível.

<a id="general-extrovert"></a>

## Extrovertido · Extrovert

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Uma vez por Jornada, ganhe um Dado de Estudo ao conhecer uma pessoa amistosa pela primeira vez ou ao superar por 10 ou mais a dificuldade de um teste social de Influência.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Influência.

**Implementação e avaliação.** Somente texto. Evento social e frequência de Jornada dependem da mesa; prêmio usa o Dado de Estudo já disponível. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-fallaway-reverse"></a>

## Passar a rasteira · Fallaway Reverse

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se tirar um crítico em um Teste de Resistência contra um ataque de Armas Brancas, o atacante fica Caído.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Acuidade.

**Implementação e avaliação.** Totalmente implementado. O lembrete fica em Resistências para crítico contra Armas Brancas. A condição pertence ao atacante, que a mesa conhece. [save-reminders.ts, linha 13](../../../packages/domain/src/save-reminders.ts#L13).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-familiar"></a>

## Familiar · Familiar

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Faça um ritual de 10 minutos para Conjurar um Ser Pequeno com 1 DV. Controle-o usando sua Ação ou abrindo mão do Movimento. Ele usa sua perícia de Conjuração para os testes. O familiar é banido se cair a 0 PV ou se você repetir o ritual.

**Requisitos estruturados.** Conhecer um feitiço · Treino em Arcanismo ou Misticismo.

**Implementação e avaliação.** Totalmente implementado. Registro, filtro Pequeno/1 DV, dados, testes e PV persistem; o familiar anterior é substituído e o de 0 PV some. Comando/tempo do ritual são manuais. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 52](../../../tests/build-matrix.test.ts#L52), [reference-coverage.test.ts, linha 39](../../../tests/reference-coverage.test.ts#L39). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Forma Selvagem e Criaturas**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-favors-the-bold"></a>

## Sorte dos ousados · Favors the Bold

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se gastar Sorte para dar um bônus a um teste que passaria mesmo sem o bônus, recupere a Sorte gasta.

**Requisitos estruturados.** Sorte ≥ 7.

**Implementação e avaliação.** Somente texto. A diferença entre o teste puro e o bonificado pode ser observada no rolador; devolver Sorte no contador evita botão redundante. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-fluid-motion"></a>

## Movimento fluido · Fluid Motion

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Durante seu movimento, você pode caminhar sobre líquidos ou pelas paredes. Se terminar o movimento fora de solo firme, afunde ou caia.

**Requisitos estruturados.** Destreza ≥ 7.

**Implementação e avaliação.** Somente texto. Percurso sobre paredes e líquidos depende do mapa, do fim do movimento e do piso. Texto basta. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-gish"></a>

## Mago de Batalha · Gish

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode usar armas como Focos de Conjuração.

**Requisitos estruturados.** Conhecer um feitiço · Treino em Armas Brancas ou Pontaria.

**Implementação e avaliação.** Totalmente implementado. A regra de mãos reconhece as armas como Foco e Feitiços informa a exceção. O estado vem do equipamento. [gear.ts, linha 365](../../../packages/domain/src/gear.ts#L365), [PlayDetails.tsx, linha 103](../../../apps/web/src/sheet/PlayDetails.tsx#L103).

**Testes relacionados.** [session-play.spec.ts, linha 1414](../../../tests/e2e/session-play.spec.ts#L1414). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-grim-harvest"></a>

## Colheita sombria · Grim Harvest

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando seus feitiços matarem inimigos que não sejam Artificiais nem Mortos-Vivos, recupere PV iguais à rolagem de dano.

**Requisitos estruturados.** Conhecer Despertar os mortos.

**Implementação e avaliação.** Somente texto. Morte confirmada, tipo do alvo e dano realmente rolado estão fora da ficha local; use PV existentes para a cura. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-harmonic-resonance"></a>

## Ressonância harmônica · Harmonic Resonance

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode usar um instrumento musical como Foco. Ao usá-lo para Conjurar um feitiço sem causar dano, reduza em 1 Mana o custo da Forma de Entrega Aura ou Cone.

**Requisitos estruturados.** Conhecer um feitiço · Treino em Atuação.

**Implementação e avaliação.** Parcialmente implementado. Estima desconto de instrumento empunhado em Aura/Cone sem dano. Conferir se toda opção textual de instrumento é aceita pela seleção; manter o desconto dentro da cotação. [gear.ts, linha 318](../../../packages/domain/src/gear.ts#L318), [spell-calculator.ts, linha 117](../../../packages/domain/src/spell-calculator.ts#L117).

**Testes relacionados.** [casting-equipment.test.ts, linha 154](../../../tests/casting-equipment.test.ts#L154), [spell-calculator.test.ts, linha 135](../../../tests/spell-calculator.test.ts#L135). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **1** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / zero / baixa / baixo.

- [ ] Aprovar a proposta para Ressonância harmônica.

<a id="general-heavy-arms"></a>

## Mestre em armas grandes · Heavy Arms

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando tirar 1 ou 2 em um dado de dano de uma única arma empunhada com duas mãos, você pode rerrolá-lo. Se fizer um ataque de Armas Brancas com duas mãos e rolar 10 acima da sua dificuldade, pode Empurrar o alvo como parte do ataque.

**Requisitos estruturados.** Força ≥ 7 · Treino em Armas Brancas.

**Implementação e avaliação.** Somente texto. Rerrolar resultados 1/2 e Empurrar em margem alta dependem do dado corrente e do alvo. O rolador e a regra expandida são suficientes. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 50](../../../tests/build-matrix.test.ts#L50), [class-choices.test.ts, linha 104](../../../tests/class-choices.test.ts#L104). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-heightened-cognition"></a>

## Instinto aguçado · Heightened Cognition

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode gastar um Dado de Estudo para passar em um Teste de Detecção, Misticismo ou Sobrevivência que tenha falhado.

**Requisitos estruturados.** Percepção ≥ 7.

**Implementação e avaliação.** Somente texto. O jogador já consegue gastar Estudo e declarar êxito em Detecção, Misticismo ou Sobrevivência; sem contador novo. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-heightened-intellect"></a>

## Mente aguçada · Heightened Intellect

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode gastar um Dado de Estudo para passar em um Teste de Arcanismo, Ofício ou Medicina que tenha falhado.

**Requisitos estruturados.** Razão ≥ 7.

**Implementação e avaliação.** Somente texto. O gasto de Estudo para corrigir falha em Arcanismo, Ofício ou Medicina usa ferramenta comum. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-heightened-magnetism"></a>

## Personalidade magnética · Heightened Magnetism

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode gastar 1 ponto de Sorte para passar em um teste de Influência, Liderança ou Atuação que tenha falhado.

**Requisitos estruturados.** Carisma ≥ 7.

**Implementação e avaliação.** Somente texto. O gasto de Sorte para corrigir falha social já é feito pelo contador; perícias elegíveis vêm do texto. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-ice-knife"></a>

## Gelo afiado · Ice Knife

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Objetos de gelo que você cria com Congelar duram até 1 minuto sem exigir Concentração.

**Requisitos estruturados.** Conhecer Congelar.

**Implementação e avaliação.** Somente texto. A duração do objeto de gelo depende dessa ramificação de Congelar; registrar o objeto é tarefa da mesa. Não alterar a duração da outra ramificação. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-impersonator"></a>

## Imitador de vozes · Impersonator

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode imitar sem falhas a voz de qualquer humanoide que já tenha ouvido falar.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Influência.

**Implementação e avaliação.** Somente texto. Imitação é efeito narrativo sem valor ou estado determinístico nesta ficha. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-infesting-burst"></a>

## Cadáver Explosivo · Infesting Burst

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando cria um Morto-vivo com Despertar os Mortos, você pode escolher reanimá-lo como Zumbi explosivo. Esse Morto-vivo Médio tem 3 DV, 13 PV, velocidade de 20 pés, Moral 12, Visão no escuro e Armadura 0. É imune a veneno e às condições Em Fúria, Enfeitiçado, Confuso, Fadiga, Amedrontado, Enjoado e Sufocando. Explodir é uma Ação em Aura a alcance Próximo com Teste de Resistência de Reflexo que causa 7 (2d6) de dano. O alvo deve passar num Teste de Resistência de Fortitude ou fica Enjoado (dano Cd4). O zumbi morre ao explodir. Ele não pode se mover ou visar através de linhas de sal ou em áreas iluminadas pela luz solar. Sob o sol, fica Incapacitado e Em Chamas (d8). Seus PV não caem abaixo de 1, salvo por dano de um crítico, de uma fonte à qual tenha fraqueza ou sob luz solar. Consulte também as regras de Despertar os Mortos, como Fraqueza contra armas prateadas e o controle durante a Concentração.

**Requisitos estruturados.** Conhecer Despertar os mortos.

**Implementação e avaliação.** Parcialmente implementado. Na resolução de Despertar os Mortos troca o perfil, oferece Explodir e remove o zumbi confirmado. Proteção contra chegar a 0 e sol/sal pertencem à mesa; discriminar que o orçamento foi do corpo e confirmar a interpretação impressa. [play-creatures.ts, linha 54](../../../packages/domain/src/play-creatures.ts#L54).

**Testes relacionados.** [build-matrix.test.ts, linha 185](../../../tests/build-matrix.test.ts#L185), [play-progress.test.ts, linha 154](../../../tests/play-progress.test.ts#L154). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **4** · prioridade **P2** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / alto / moderada e contextual / alta / alto.

- [ ] Aprovar a proposta para Cadáver Explosivo.

<a id="general-infravision"></a>

## Visão Noturna · Infravision

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você consegue enxergar na escuridão.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em detect.

**Implementação e avaliação.** Totalmente implementado. Sentido é derivado e apresentado em Resistências/forma. Visibilidade do ambiente continua com a mesa. [character.ts, linha 365](../../../packages/domain/src/character.ts#L365).

**Testes relacionados.** [build-matrix.test.ts, linha 603](../../../tests/build-matrix.test.ts#L603), [creation-regressions.test.ts, linha 117](../../../tests/creation-regressions.test.ts#L117). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-inspiring-presence"></a>

## Presença inspiradora · Inspiring Presence

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Gaste uma Ação ou abra mão do Movimento. Aliados que consigam vê-lo ou ouvi-lo e estejam em Fúria, Enfeitiçados, Confusos ou Amedrontados podem repetir o Teste de Resistência contra essas condições com Vantagem.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Liderança.

**Implementação e avaliação.** Somente texto. As condições e rerrolagens são dos aliados, não do usuário; texto e rolador individual bastam. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-instant-weapon"></a>

## Arma instantânea · Instant Weapon

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando cria uma arma com um feitiço, você pode fazer um ataque como parte da Ação.

**Requisitos estruturados.** Conhecer um feitiço que crie objetos.

**Implementação e avaliação.** Somente texto. Criar a arma e realizar o ataque são escolhas no mesmo momento. Pode usar item descrito e ataque padrão; não criar entrada permanente por conjuração. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 1096](../../../tests/build-matrix.test.ts#L1096), [play-progress.test.ts, linha 179](../../../tests/play-progress.test.ts#L179). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-knife-juggler"></a>

## Atirador de facas · Knife Juggler

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Suas armas Arremessáveis de uma mão ocupam 0 Espaços enquanto estiverem desequipadas. Atacar com elas a alcance Distante não impõe Desvantagem.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Acuidade.

**Implementação e avaliação.** Totalmente implementado. A carga exclui peças elegíveis fora das mãos e a linha de ataques elegíveis avisa exceção de alcance. O jogador ainda resolve alvo e alcance. [gear.ts, linha 266](../../../packages/domain/src/gear.ts#L266), [GearSheet.tsx, linha 477](../../../apps/web/src/sheet/GearSheet.tsx#L477).

**Testes relacionados.** [creation-regressions.test.ts, linha 315](../../../tests/creation-regressions.test.ts#L315), [session-play.spec.ts, linha 1804](../../../tests/e2e/session-play.spec.ts#L1804). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-limit-break"></a>

## Superar limites · Limit Break

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando seus PV caírem abaixo da metade, se você estiver sem Fadiga, pode imediatamente fazer uma Ação e ganhar 1 ponto de Fadiga.

**Requisitos estruturados.** Força ≥ 7.

**Implementação e avaliação.** Somente texto. PV e Fadiga estão visíveis e ajustáveis. A oportunidade de Ação imediata depende de quando os PV caíram; não duplicar o contador. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-magical-secret"></a>

## Segredo arcano · Magical Secret

**Origem e fonte.** Habilidade geral. p. 69. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Aprenda um feitiço de sua escolha. Ao Conjurá-lo, você pode usar Arcanismo, Influência ou Misticismo. Você pode pegar essa habilidade mais de uma vez.

**Requisitos estruturados.** Treino em Arcanismo ou Influência ou Misticismo.

**Implementação e avaliação.** Totalmente implementado. Escolha de feitiço validada e fontes de Arcanismo/Influência/Misticismo mostradas. Revisão e sobreposição têm tratamento específico. [abilities.ts, linha 195](../../../packages/domain/src/abilities.ts#L195), [class-choices.ts, linha 42](../../../packages/domain/src/class-choices.ts#L42).

**Testes relacionados.** [build-matrix.test.ts, linha 897](../../../tests/build-matrix.test.ts#L897), [class-choices.test.ts, linha 130](../../../tests/class-choices.test.ts#L130). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-marksmanship"></a>

## Pontaria letal · Marksmanship

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Os dados de dano das suas armas à distância aumentam uma categoria.

**Requisitos estruturados.** Percepção ≥ 7 · Treino em Pontaria.

**Implementação e avaliação.** Totalmente implementado. O passo do dado é acrescentado só ao ataque com perícia à distância. Mantém alternativas do equipamento. [gear.ts, linha 441](../../../packages/domain/src/gear.ts#L441).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-master-artisan"></a>

## Mestre artesão · Master Artisan

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando passa uma Jornada fabricando, ela conta como duas Jornadas de trabalho na fabricação do item.

**Requisitos estruturados.** Razão ≥ 4 · Treino em Ofício.

**Implementação e avaliação.** Somente texto. O dobro de trabalho é progresso de Jornada do projeto; não criar um cronômetro separado na ficha. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-master-breaker"></a>

## Mestre arrombador · Master Breaker

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se falhar em um teste de Acuidade para abrir uma fechadura, sua gazua não quebra e você tem Vantagem nos Testes de Resistência contra armadilhas acionadas pela tentativa.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Acuidade.

**Implementação e avaliação.** Totalmente implementado. Resistências exibe a exceção da armadilha e a descrição conserva a gazua. Nenhuma rolagem é forçada. [save-reminders.ts, linha 15](../../../packages/domain/src/save-reminders.ts#L15).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-master-chef"></a>

## Mestre-cuca · Master Chef

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Durante uma cena, use materiais no valor de 5 pratas para cozinhar 1d6+1 rações. Quem consumir uma durante uma Pausa recupera 1d6 PV. Depois de uma Jornada, elas funcionam como rações comuns.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Sobrevivência.

**Implementação e avaliação.** Somente texto. Materiais, rolagem e entrada de rações já têm controles. Consumo e validade por Jornada são informação do grupo. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-medic"></a>

## Curandeiro · Medic

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Use uma Ação para curar um Ser Imediato em 1d6 mais sua Percepção ou Razão, e remover Cego ou Enjoado. Durante o combate, passe em um teste de Medicina ou Sobrevivência. Um Ser curado não pode ser afetado por esta habilidade novamente por uma Jornada.

**Requisitos estruturados.** Treino em Medicina ou Sobrevivência.

**Implementação e avaliação.** Somente texto. A mesa escolhe Medicina/Sobrevivência, alvo e uso na Jornada; o alvo usa PV e Estados existentes. Evitar diário de curas por alvo. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-medium"></a>

## Médium · Medium

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Faça um ritual de 10 minutos para fazer ao mestre até três perguntas que só possam ser respondidas com “sim” ou “não”. O mestre responde com a verdade se possível. Depois desse ritual, complete uma missão antes de realizá-lo novamente.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em Misticismo.

**Implementação e avaliação.** Somente texto. Perguntas binárias, verdade possível e missão completada são adjudicação narrativa. [custom-gear.ts, linha 8](../../../packages/domain/src/custom-gear.ts#L8), [gm-size.ts, linha 21](../../../packages/domain/src/gm-size.ts#L21), [gm-table.ts, linha 88](../../../packages/domain/src/gm-table.ts#L88).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-mesmer"></a>

## Hipnotista · Mesmer

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando superar por 10 ou mais a dificuldade do Teste de Conjuração ao deixar um alvo Enfeitiçado ou Amedrontado, você também pode escolher como o alvo agirá no turno seguinte: mover-se até metade da velocidade, atacar um alvo (inclusive a si mesmo) ou largar ou apanhar um item.

**Requisitos estruturados.** Conhecer Enfeitiçar ou Medo.

**Implementação e avaliação.** Somente texto. Margem, condição e comando sobre o alvo são decididos na mesa. Ruído alto para um controle de alvo externo. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-mithridatism"></a>

## Resistência a venenos · Mithridatism

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem nos Testes de Resistência contra ficar Enjoado e reduz o dano de veneno recebido em 2 por dado do efeito.

**Requisitos estruturados.** Força ≥ 4 · Treino em Medicina.

**Implementação e avaliação.** Totalmente implementado. Resistências exibe Vantagem contra Enjoado e −2 por dado de veneno. O jogador calcula o dano recebido com esse lembrete e atualiza PV. [save-reminders.ts, linha 16](../../../packages/domain/src/save-reminders.ts#L16).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-mounted-combatant"></a>

## Combatente montado · Mounted Combatant

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem nos testes para evitar cair de uma montaria. Montado, pode empunhar armas brancas de duas mãos ou Versáteis com uma mão e recebe os benefícios da empunhadura de duas mãos.

**Requisitos estruturados.** Força ≥ 4 · Treino em Sobrevivência.

**Implementação e avaliação.** Ausente. A empunhadura tem lógica de mãos, mas não estado montado para arma branca empunhada em uma mão com benefícios de duas. Reusar edição de empunhadura contextual, sem subsistema de montarias. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Combatente montado.

<a id="general-necromancer"></a>

## Necromante · Necromancer

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao manter Concentração em Despertar os Mortos, escolha um Morto-vivo sob seu controle. Ele recupera PV iguais à metade do seu nível, arredondada para cima.

**Requisitos estruturados.** Conhecer Despertar os mortos.

**Implementação e avaliação.** Ausente. PV de mortos concentrados são editáveis, mas a cura por nível não está exposta. Ao manter Despertar, oferecer valor calculado/seleção de um morto na seção existente, sem avançar turno. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P1** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Necromante.

<a id="general-new-training"></a>

## Treinamento adicional · New Training

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha um treinamento de sua escolha. Você pode pegar essa habilidade mais de uma vez.

**Implementação e avaliação.** Totalmente implementado. Admissão valida perícia sem treino e recomputa dificuldade e origem. Repetições ficam em Criar/Avançar. [abilities.ts](../../../packages/domain/src/abilities.ts), [character.ts](../../../packages/domain/src/character.ts).

**Testes relacionados.** [build-matrix.test.ts, linha 115](../../../tests/build-matrix.test.ts#L115), [session-play.spec.ts, linha 1533](../../../tests/e2e/session-play.spec.ts#L1533). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-pack-mule"></a>

## Burro de carga · Pack Mule

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha dois espaços para itens. Você pode pegar essa habilidade mais de uma vez.

**Requisitos estruturados.** Força ≥ 4 · Treino em Briga.

**Implementação e avaliação.** Totalmente implementado. Capacidade usa +2 por ocorrência, aproveitada no inventário. Nenhum controle de combate necessário. [gear.ts, linha 303](../../../packages/domain/src/gear.ts#L303).

**Testes relacionados.** [build-matrix.test.ts, linha 218](../../../tests/build-matrix.test.ts#L218), [class-choices.test.ts, linha 70](../../../tests/class-choices.test.ts#L70). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-panache"></a>

## Floreio defensivo · Panache

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se acertar um ataque em um inimigo ao seu alcance, o próximo Teste de Resistência que fizer contra um ataque antes do seu próximo turno tem Vantagem.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Briga ou Acuidade ou Armas Brancas.

**Implementação e avaliação.** Totalmente implementado. A regra reaparece em Resistências; basta declarar a Vantagem do próximo teste antes do próprio turno. [save-reminders.ts](../../../packages/domain/src/save-reminders.ts), [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-patience"></a>

## Guarda paciente · Patience

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se encerrar o turno com uma arma de Briga, de Acuidade ou do tipo Armas Brancas equipada e não a tiver usado para atacar ou Conjurar, ela recebe a propriedade Defesa até o seu próximo turno ou até você rolar um dado de dano dela.

**Requisitos estruturados.** Força ≥ 4 · Treino em detect.

**Implementação e avaliação.** Ausente. A arma não ganha Defesa por pausa de uso na ficha. Reusar estado por cópia semelhante a Imbuir, com ativação/encerramento explícitos e sem inferir todos os usos da arma. [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Guarda paciente.

<a id="general-peerless-athlete"></a>

## Atleta exímio · Peerless Athlete

**Origem e fonte.** Habilidade geral. p. 70. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** No início do seu turno, você pode se levantar da condição Caído sem gastar Ação. Você pode abrir mão do Movimento para Saltar.

**Requisitos estruturados.** Força ≥ 4 · Treino em Briga.

**Implementação e avaliação.** Somente texto. O jogador retira Caído na ficha e declara Saltar ou levantar conforme a regra. Não rastrear Ações. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-perfect-parry"></a>

## Aparada perfeita · Perfect Parry

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando obtiver um crítico em um Teste de Resistência contra um ataque de Armas Brancas, você pode desviá-lo para outro alvo válido ou para o atacante. Role o dano novamente.

**Requisitos estruturados.** Destreza ≥ 7.

**Implementação e avaliação.** Totalmente implementado. Resistências lembra que o crítico permite redirecionar. Alvo válido e novo dano ficam à mesa. [save-reminders.ts, linha 14](../../../packages/domain/src/save-reminders.ts#L14).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-poisoner"></a>

## Envenenador · Poisoner

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao atacar com sua arma equipada, você pode revesti-la com veneno.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Acuidade.

**Implementação e avaliação.** Somente texto. Posse e consumo de veneno são inventário, a aplicação imediata a um ataque é manual; não adicionar botão sem conhecer o veneno. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-protector"></a>

## Protetor · Protector

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se um aliado Imediato falhar em Reflexo e sofrer dano, você pode usar Defesa para protegê-lo. Você deve ter uma arma com Defesa equipada e estar fora dos alvos daquele teste.

**Requisitos estruturados.** Força ≥ 4 · Treino em Armas Brancas.

**Implementação e avaliação.** Somente texto. Defesa já aparece para arma equipada. A elegibilidade por proximidade do aliado e exclusão entre alvos exige decisão manual. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-provoker"></a>

## Provocador · Provoker

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Use sua Ação para intimidar ou provocar um inimigo que consiga vê-lo ou ouvi-lo. Faça um teste de Influência. Se passar, seus aliados têm Vantagem em todos os Testes de Resistência provocados pelos ataques desse inimigo até o início do próximo turno do seu grupo.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Influência.

**Implementação e avaliação.** Totalmente implementado. Resistências lembra a Vantagem de aliados após provocação bem-sucedida e o prazo. Sucesso e alvo são informados pela mesa. [save-reminders.ts, linha 18](../../../packages/domain/src/save-reminders.ts#L18).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-quality-assurance"></a>

## Recuperação de Mana · Quality Assurance

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se gastar Mana em uma Conjuração e o alvo não for afetado ou o Teste de Conjuração falhar, recupere metade da Mana gasta, arredondada para baixo.

**Requisitos estruturados.** Conhecer um feitiço.

**Implementação e avaliação.** Ausente. Resolução tem pagamento integral opcional ou nenhum. Se falhar ou alvo não afetado, oferecer reembolso opcional de metade da Mana efetivamente paga, arredondada para baixo, no rodapé existente. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Testes relacionados.** [play-progress.test.ts, linha 175](../../../tests/play-progress.test.ts#L175). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Recuperação de Mana.

<a id="general-quick-draw"></a>

## Saque rápido · Quick Draw

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando começar um combate, você pode fazer um ataque à distância ou com uma arma Arremessável antes do primeiro turno. O ataque sofre Desvantagem se usar uma arma de duas mãos.

**Requisitos estruturados.** Percepção ≥ 7 · Treino em detect · Treino em Pontaria.

**Implementação e avaliação.** Somente texto. O ataque já consta na ficha. Início do combate e Desvantagem por empunhadura são feitos no rolador. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-rally"></a>

## Brado retumbante · Rally

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Uma vez por Jornada, use uma Ação para elevar a moral dos aliados. Cada um ganha 1 ponto de Sorte e perde uma condição entre Enfeitiçado ou Amedrontado que o esteja afetando.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Liderança.

**Implementação e avaliação.** Somente texto. Cada aliado aplica Sorte e remove a condição com seus controles. A frequência de Jornada é anotação de grupo. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-reanimator"></a>

## Reanimador · Reanimator

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Faça um ritual de 10 minutos com o cadáver de um Ser que não era Artificial nem Morto-Vivo e cujos DV eram iguais ou inferiores ao seu nível. Ele se ergue como em Despertar os mortos e permanece sob seu controle até você repetir o ritual. Ele usa seu Arcanismo, Ofício ou Misticismo para os testes.

**Requisitos estruturados.** Treino em Ofício · Treino em Arcanismo ou Misticismo.

**Implementação e avaliação.** Totalmente implementado. Ritual filtra cadáver, salva um por vez, exibe três perícias e injeta sentidos/imunidades. Substituição não usa Concentração. [play-creatures.ts, linha 35](../../../packages/domain/src/play-creatures.ts#L35).

**Testes relacionados.** [play-creatures.spec.ts, linha 166](../../../tests/e2e/play-creatures.spec.ts#L166). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Forma Selvagem e Criaturas**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-resourceful"></a>

## Sempre preparado · Resourceful

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Gaste 1 ponto de Sorte para lembrar que colocou no seu inventário um item de até 50 pratas. O item sempre esteve lá. Faça isso gastando sua Ação ou abrindo mão do Movimento.

**Requisitos estruturados.** Sorte ≥ 4 · Treino em Ofício.

**Implementação e avaliação.** Somente texto. Subtraia Sorte e adicione o item pelos controles de Recursos e Inventário. Admissão do objeto ficcional fica com a mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 604](../../../tests/build-matrix.test.ts#L604), [casting-equipment.test.ts, linha 16](../../../tests/casting-equipment.test.ts#L16). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-ricochet"></a>

## Ricochete · Ricochet

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Seus ataques com armas à distância e Arremessáveis podem visar alvos do outro lado de uma esquina, desde que você tenha visto ou ouvido o alvo na última rodada.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em detect.

**Implementação e avaliação.** Somente texto. Linha de visão/escuta da última rodada e quinas são informação tática externa; texto é suficiente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-ritualist"></a>

## Ritualista · Ritualist

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Uma vez por Jornada, você pode realizar um ritual de 10 minutos como uma Ação.

**Requisitos estruturados.** Treino em Arcanismo ou Misticismo.

**Implementação e avaliação.** Somente texto. Botões de Ritual registram conclusões e não simulam relógio. A exceção de uma Ação por Jornada não exige outro painel. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-sage"></a>

## Sábio · Sage

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Gaste uma Ação ou abra mão do Movimento para dar um dos seus Dados de Estudo a um aliado que possa vê-lo ou ouvi-lo.

**Requisitos estruturados.** Razão ≥ 4 · Treino em Liderança.

**Implementação e avaliação.** Somente texto. Transferência manual em dois contadores evita dupla aplicação; a ficha local não escolhe o aliado. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-salbenist"></a>

## Mestre dos óleos · Salbenist

**Origem e fonte.** Habilidade geral. p. 71. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Faça um ritual de 10 minutos com uma arma e um óleo. Até repetir o ritual, você pode usar Ofício para atacar com a arma. No seu turno, você pode revesti-la com o óleo do ritual sem gastar Ação nem consumir o óleo. A arma fica revestida até você encerrar o efeito ou aplicar outro óleo.

**Requisitos estruturados.** Treino em Ofício · Treino em Misticismo.

**Implementação e avaliação.** Totalmente implementado. Registro por cópia permite Ofício, reveste sem consumir e oferece encerramento persistente. O próprio efeito do óleo permanece regra de ataque. [gear.ts, linha 377](../../../packages/domain/src/gear.ts#L377), [PlayRituals.tsx, linha 19](../../../apps/web/src/sheet/PlayRituals.tsx#L19).

**Testes relacionados.** [play-creatures.spec.ts, linha 274](../../../tests/e2e/play-creatures.spec.ts#L274). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **3** · prioridade **N/A** · precedente **Fabricação, Inventário e Ritual**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-scout"></a>

## Batedor · Scout

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode coletar ou caçar enquanto passa uma Jornada viajando e não pode se perder durante a viagem. Você também ganha um Dado de Estudo ao passar uma Jornada viajando.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em detect · Treino em Sobrevivência.

**Implementação e avaliação.** Somente texto. Recurso genérico recebe Dado de Estudo; deslocamento, coleta e ritmo são adjudicados fora de Jogar. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 747](../../../tests/build-matrix.test.ts#L747). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-second-wind"></a>

## Retomar o fôlego · Second Wind

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Uma vez por Jornada, gaste uma Ação ou abra mão do Movimento para recuperar PV iguais a 1d6 mais sua Força.

**Requisitos estruturados.** Força ≥ 4 · Treino em Briga.

**Implementação e avaliação.** Somente texto. O jogador rola d6 e soma Força da ficha; registra cura em PV e frequência por Jornada se necessário. Não duplicar controles genéricos. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [session-play.spec.ts, linha 474](../../../tests/e2e/session-play.spec.ts#L474). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-secret-of-mana"></a>

## Reserva arcana · Secret of Mana

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Sua Mana máxima aumenta em 2 e seu limite de Conjuração em 1. Você pode pegar essa habilidade mais de uma vez.

**Requisitos estruturados.** Conhecer um feitiço.

**Implementação e avaliação.** Totalmente implementado. Cada escolha aplica +2 Mana e +1 limite na derivação, consumidos pelo mesmo estimador. [abilities.ts, linha 437](../../../packages/domain/src/abilities.ts#L437).

**Testes relacionados.** [build-matrix.test.ts, linha 1265](../../../tests/build-matrix.test.ts#L1265), [creation-regressions.test.ts, linha 763](../../../tests/creation-regressions.test.ts#L763). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-selfless"></a>

## Sacrifício · Selfless

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Uma vez por turno, quando um aliado Próximo sofrer dano, você pode sofrer o dano por ele. Esse dano não pode ser reduzido.

**Requisitos estruturados.** Conhecer Bênção.

**Implementação e avaliação.** Somente texto. Transferência de dano obrigatório sem redução envolve outra ficha e decisão da mesa; ajuste PV diretamente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-sentinel"></a>

## Sentinela · Sentinel

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Se você acertar com um ataque de Briga ou de Armas Brancas um inimigo ao seu alcance que poderia Agarrar, ele não pode se mover pelo resto do turno.

**Requisitos estruturados.** Força ≥ 4 · Treino em Briga ou Armas Brancas.

**Implementação e avaliação.** Somente texto. Elegibilidade depende de arma, alcance e possibilidade de Agarrar. Bloqueio de movimento pertence ao inimigo. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [build-matrix.test.ts, linha 750](../../../tests/build-matrix.test.ts#L750). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-shapechanger"></a>

## Metamorfo · Shapechanger

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando você é alvo da própria Metamorfose, usa sua perícia de Conjuração para as Ações da forma assumida e não gasta Mana para manter a Concentração exigida por esse feitiço.

**Requisitos estruturados.** Conhecer Metamorfose.

**Implementação e avaliação.** Parcialmente implementado. Forma aplica a perícia de Conjuração da classe quando disponível; conjuradores sem perfil de classe podem ficar sem teste. Mostrar a perícia da fonte de Metamorfose e lembrar dispensa de Mana na forma própria. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx).

**Testes relacionados.** [creation-regressions.test.ts, linha 628](../../../tests/creation-regressions.test.ts#L628). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Metamorfo.

<a id="general-sharpshooter"></a>

## Atirador de elite · Sharpshooter

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Abra mão do movimento para começar a manter Concentração nessa habilidade. A rolagem necessária para causar crítico nos seus ataques à distância diminui em 1 até você se mover.

**Requisitos estruturados.** Percepção ≥ 7 · Treino em Pontaria.

**Implementação e avaliação.** Parcialmente implementado. Concentração guarda o efeito, mas Gear não reduz crítico à distância enquanto ativo. Calcular só enquanto ativo e permitir encerrar quando a mesa declarar movimento. [concentration.ts, linha 7](../../../packages/domain/src/concentration.ts#L7).

**Testes relacionados.** [class-choices.test.ts, linha 108](../../../tests/class-choices.test.ts#L108). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **1** · prioridade **P2** · precedente **Concentração e Arma Imbuída**. Usar a ação existente de Concentração ou o indicador da arma elegível. Guardar o vínculo e removê-lo com o encerramento da origem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / zero / baixa / baixo.

- [ ] Aprovar a proposta para Atirador de elite.

<a id="general-silver-tongued"></a>

## Língua de prata · Silver Tongued

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** A rolagem necessária para obter crítico nos testes sociais de Influência diminui em 1. Você pode pegar essa habilidade até quatro vezes. Uma vez por cena, se falhar em um teste social de Influência, você pode rerrolá-lo.

**Requisitos estruturados.** Carisma ≥ 7 · Treino em Influência.

**Implementação e avaliação.** Totalmente implementado. Crítico social reduz conforme ocorrências e aparece na perícia. A rerrolagem por Cena permanece manual. [character.ts, linha 257](../../../packages/domain/src/character.ts#L257).

**Testes relacionados.** [creation-regressions.test.ts, linha 590](../../../tests/creation-regressions.test.ts#L590). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-situational-awareness"></a>

## Alerta · Situational Awareness

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você tem Vantagem nos testes contra surpresa e ser Flanqueado não deixa você Vulnerável.

**Requisitos estruturados.** Percepção ≥ 7 · Treino em detect.

**Implementação e avaliação.** Somente texto. Surpresa e flanco dependem de terceiros. O jogador pode desconsiderar a imposição indevida de Vulnerável. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Testes relacionados.** [session-play.spec.ts, linha 785](../../../tests/e2e/session-play.spec.ts#L785). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-sixth-sense"></a>

## Sexto sentido · Sixth Sense

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ignora a condição Cego para Testes de perícia e de Resistência que dependam da visão.

**Requisitos estruturados.** Percepção ≥ 6 · Treino em detect.

**Implementação e avaliação.** Parcialmente implementado. Há lembrete para Resistências; a exceção afeta Perícias de visão também. Reusar notas de Perícias sem remover Cego globalmente. [save-reminders.ts, linha 19](../../../packages/domain/src/save-reminders.ts#L19).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Sexto sentido.

<a id="general-skirmisher"></a>

## Mobilidade Tática · Skirmisher

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Sua penalidade de armadura nos Testes de Resistência de Reflexo diminui em 1 e sua velocidade aumenta em 5 pés. Você também pode atravessar espaços ocupados por seres. Você pode pegar essa habilidade até três vezes.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Acuidade ou Armas Brancas.

**Implementação e avaliação.** Totalmente implementado. Aumenta Velocidade e reduz penalidade de Reflexo por ocorrência. Passar por espaços ocupados é uso manual da mesa. [character.ts, linha 152](../../../packages/domain/src/character.ts#L152), [gear.ts, linha 383](../../../packages/domain/src/gear.ts#L383), [gm-movement.ts, linha 42](../../../packages/domain/src/gm-movement.ts#L42).

**Testes relacionados.** [build-matrix.test.ts, linha 1281](../../../tests/build-matrix.test.ts#L1281), [class-choices.test.ts, linha 109](../../../tests/class-choices.test.ts#L109). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Ataque Furtivo e propriedades**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-snareroot-trapper"></a>

## Armadilha de raízes · Snareroot Trapper

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode manter uma Conjuração de Brotar com a Forma de Entrega Glifo ativa sem manter Concentração. Essa Conjuração não gasta Mana na Forma de Entrega.

**Requisitos estruturados.** Conhecer Brotar.

**Implementação e avaliação.** Parcialmente implementado. Domínio aceita desconto opcional de Brotar em Glifo, mas preparação em Jogar não usa a opção nem registra persistência fora de Concentração. Reusar preparo e combinação feitiço/forma, sem custo duplicado. [spell-calculator.ts, linha 119](../../../packages/domain/src/spell-calculator.ts#L119).

**Testes relacionados.** [spell-calculator.test.ts, linha 140](../../../tests/spell-calculator.test.ts#L140). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Refinar a implementação existente. Nível **3** · prioridade **P2** · precedente **Calculadora e resolução**. Usar a configuração ou confirmação da Conjuração existente. Separar custos calculáveis de efeitos que dependem do alvo e vinculá-los à duração já registrada. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / por uso / moderado / baixa / média / moderado.

- [ ] Aprovar a proposta para Armadilha de raízes.

<a id="general-steady-aim"></a>

## Mira firme · Steady Aim

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** No seu turno, seus ataques à distância causam +2 de dano contra alvos que não se moveram desde o seu último turno.

**Requisitos estruturados.** Treino em detect · Treino em Pontaria.

**Implementação e avaliação.** Somente texto. Último movimento do alvo depende de histórico externo. Somar +2 manualmente é compatível com a linha de ataque comum. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-storm-raiser"></a>

## Invocador de tempestades · Storm Raiser

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Faça um ritual de 10 minutos para provocar ou encerrar tempestades a até 6 milhas. O efeito dura Cd4 Jornadas.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em Misticismo.

**Implementação e avaliação.** Somente texto. Tempestade em região e duração em Jornadas são efeitos ambientais, administrados pelo mestre. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-strategist"></a>

## Estrategista · Strategist

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Seus ataques contra inimigos a alcance Imediato de um aliado têm Vantagem se esse aliado não estiver Incapacitado. Você pode usar sua Ação ou abrir mão do Movimento para fazer um teste de Liderança. Se passar, conceda essa Vantagem também a um aliado que possa vê-lo ou ouvi-lo.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em Liderança.

**Implementação e avaliação.** Somente texto. Adjacência, aliado capaz e concessão de Vantagem são externos. Rolador já oferece Vantagem quando declarada. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-swimmer"></a>

## Nadador · Swimmer

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você ganha Natação e ignora terreno difícil causado por líquidos. Se já tem Natação, só começa a Sufocar depois de ficar uma cena inteira sem ar. Você pode pegar essa habilidade duas vezes.

**Requisitos estruturados.** Força ≥ 4.

**Implementação e avaliação.** Parcialmente implementado. Natação derivada está em Velocidades. A segunda escolha e atraso de Sufocando merecem nota naquele modo, sem relógio automático. [character.ts, linha 382](../../../packages/domain/src/character.ts#L382).

**Recomendação.** Refinar a implementação existente. Nível **2** · prioridade **P2** · precedente **Lembretes de Resistências**. Reaproveitar a métrica ou o lembrete compacto da seção afetada, visível com a habilidade qualificada ou enquanto o efeito informado estiver ativo. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / baixa / baixa / moderado.

- [ ] Aprovar a proposta para Nadador.

<a id="general-telepath"></a>

## Telepata · Telepath

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Gaste uma Ação ou abra mão do Movimento para começar a manter Concentração nessa habilidade. Enquanto mantiver Concentração, você percebe por Telepatia seres capazes de pensar até a distância Distante.

**Requisitos estruturados.** Razão ≥ 7.

**Implementação e avaliação.** Totalmente implementado. Concentração ativa/encerra a percepção; alcance e capacidade de pensar são interpretativos. O painel existente basta. [concentration.ts, linha 7](../../../packages/domain/src/concentration.ts#L7).

**Testes relacionados.** [session-play.spec.ts, linha 807](../../../tests/e2e/session-play.spec.ts#L807). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Concentração e Arma Imbuída**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-tough"></a>

## Robusto · Tough

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Seus PV máximos recebem bônus igual ao seu nível. Você pode pegar essa habilidade mais de uma vez.

**Requisitos estruturados.** Força ≥ 7.

**Implementação e avaliação.** Totalmente implementado. PV máximos usam nível × ocorrências, propagados a Recursos e recuperação. [character.ts, linha 149](../../../packages/domain/src/character.ts#L149).

**Testes relacionados.** [build-matrix.test.ts, linha 114](../../../tests/build-matrix.test.ts#L114), [class-choices.test.ts, linha 98](../../../tests/class-choices.test.ts#L98). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Concessões e progressão**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-transvection"></a>

## Animador de Objetos · Transvection

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Quando Conjura Levitar em um item, ele ganha velocidade de voo de 30 pés. A Conjuração tem duração contínua e termina antes se você usar essa habilidade de novo.

**Requisitos estruturados.** Conhecer Levitar.

**Implementação e avaliação.** Ausente. Levitar tem regra de deslocamento, mas não persiste item voador com expiração pela próxima ativação. Reusar registro de item alvo de Imbuir com duração contínua, sem mapa de voo. [PlayConcentration.tsx](../../../apps/web/src/sheet/PlayConcentration.tsx), [concentration.ts](../../../packages/domain/src/concentration.ts).

**Recomendação.** Implementar suporte funcional. Nível **4** · prioridade **P1** · precedente **Concentração e Arma Imbuída**. Usar a ação existente de Concentração ou o indicador da arma elegível. Guardar o vínculo e removê-lo com o encerramento da origem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / recorrente com a opção ativa / alto / moderada e contextual / alta / alto.

- [ ] Aprovar a proposta para Animador de Objetos.

<a id="general-treads-lightly"></a>

## Passos leves · Treads Lightly

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Sua velocidade aumenta em 5 pés. Terreno difícil não mágico não reduz sua velocidade, exceto água e superfícies verticais. Você não aciona armadilhas ao passar sobre elas. Você pode pegar essa habilidade mais de uma vez.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em sneak.

**Implementação e avaliação.** Totalmente implementado. Bônus de velocidade deriva por ocorrência. Terreno e armadilhas continuam contextuais, e descrição permanece consultável. [character.ts, linha 152](../../../packages/domain/src/character.ts#L152), [gm-movement.ts, linha 41](../../../packages/domain/src/gm-movement.ts#L41).

**Recomendação.** Manter a implementação atual. Nível **1** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-unfailing-guidance"></a>

## Guia infalível · Unfailing Guidance

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Seus aliados ignoram Desvantagem nos Testes de Resistência provocados pelo alvo do seu feitiço Marca Mística.

**Requisitos estruturados.** Conhecer Marca mística.

**Implementação e avaliação.** Totalmente implementado. Regra exibida em Resistências; a validade do alvo de Marca Mística e aliados é declarada pela mesa. [save-reminders.ts, linha 20](../../../packages/domain/src/save-reminders.ts#L20).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-ungarmax"></a>

## Fúria devastadora · Ungarmax

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Aliados que você coloca em Fúria com Frenesi ganham bônus de +1 em cada dado de dano que causarem.

**Requisitos estruturados.** Conhecer Frenesi.

**Implementação e avaliação.** Somente texto. Bônus vai ao aliado em Fúria criada pelo feitiço e depende de cada dado de dano. A ficha do conjurador não é dona do estado dele. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-vehement-magic"></a>

## Magia explosiva · Vehement Magic

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** As rolagens de dano de feitiços que você Conjura explodem ao tirar 1.

**Requisitos estruturados.** Conhecer um feitiço.

**Implementação e avaliação.** Totalmente implementado. Estimador anota explosão no 1 e Ataques lembra Conjuração de dano, sem misturar dado de Teste com dado de dano. [spell-calculator.ts, linha 141](../../../packages/domain/src/spell-calculator.ts#L141).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Calculadora e resolução**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-vigilance"></a>

## Vigilância · Vigilance

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode Descansar sem dormir. Para remover Fadiga, continua precisando do Descanso normal.

**Requisitos estruturados.** Força ≥ 4 · Treino em detect.

**Implementação e avaliação.** Somente texto. Sono e duração normal do Descanso são escolhas narrativas; o recurso Fadiga mantém controle já existente. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-vituperation"></a>

## Afronta imperdoável · Vituperation

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Gaste sua Ação ou abra mão do Movimento para fazer um teste de Influência contra um inimigo com penalidade igual à Moral dele. Se passar, ele fica Vulnerável até o seu próximo turno ou até causar dano. Seres sem Moral não podem ser afetados.

**Requisitos estruturados.** Carisma ≥ 4 · Treino em Influência.

**Implementação e avaliação.** Somente texto. Moral e Vulnerável pertencem ao alvo. Texto, Influência e rolador cobrem o uso sem tracker duplicado. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-wander-the-wooded"></a>

## Andarilho das estepes · Wander the Wooded

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Terreno difícil natural não reduz sua velocidade e você tem Vantagem nos Testes de Resistência contra perigos naturais, como avalanches e calor extremo.

**Requisitos estruturados.** Destreza ≥ 4 · Treino em Sobrevivência.

**Implementação e avaliação.** Totalmente implementado. A nota de Resistência aparece para perigos naturais; terreno é decidido pela mesa. [save-reminders.ts, linha 21](../../../packages/domain/src/save-reminders.ts#L21).

**Recomendação.** Manter a implementação atual. Nível **2** · prioridade **N/A** · precedente **Lembretes de Resistências**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-water-walker"></a>

## Caminhar sobre as águas · Water Walker

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Você pode caminhar sobre a água.

**Requisitos estruturados.** Conhecer Hidrocinese.

**Implementação e avaliação.** Somente texto. Área de água e superfície transitável são dados de cenário, não velocidade adicional. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-witchsight"></a>

## Visão verdadeira · Witchsight

**Origem e fonte.** Habilidade geral. p. 73. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Gaste sua Ação ou abra mão do Movimento para começar a manter Concentração nessa habilidade. Enquanto mantiver Concentração, você tem Visão plena e não é enganado por ilusões nem invisibilidade.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em Arcanismo ou Misticismo.

**Implementação e avaliação.** Totalmente implementado. Concentração guarda o efeito; o jogador e a mesa resolvem ilusão e invisibilidade. Reusar indicação ativa existente. [concentration.ts, linha 7](../../../packages/domain/src/concentration.ts#L7).

**Testes relacionados.** [session-play.spec.ts, linha 1259](../../../tests/e2e/session-play.spec.ts#L1259). A referência aponta para os cenários encontrados para a entrada.

**Recomendação.** Manter a implementação atual. Nível **4** · prioridade **N/A** · precedente **Concentração e Arma Imbuída**. Preservar a superfície atual e a resolução manual dos detalhes que dependem da mesa.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — preservada / conforme elegibilidade / preservada / zero adicional / zero / baixo.

<a id="general-corpse-exploder"></a>

## Explosão Cadavérica · Corpse Exploder

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Conjure sobre um cadáver ou Morto-Vivo que você tenha criado. Gaste 2 Mana para fazê-lo explodir com seu Teste de Conjuração. A explosão causa 2d6! de dano a todos a alcance Próximo e os deixa Enjoados (Cd4 de dano). Você também pode gastar os 2 Mana para conceder ao alvo a Ação Explodir do Zumbi Explosivo (p. 181) no lugar da explosão imediata.

**Requisitos estruturados.** Conhecer Gás Tóxico · Conhecer Despertar os mortos.

**Implementação e avaliação.** Ausente. Explodir existe para o perfil de Cadáver Explosivo, sem opção própria de gastar 2 Mana em corpo ou morto criado. Usar controle junto a alvo/corpo e reutilizar confirmação de custo; esclarecer distinção da variante de Zumbi Explosivo. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx).

**Recomendação.** Implementar suporte funcional. Nível **3** · prioridade **P1** · precedente **Forma Selvagem e Criaturas**. Reusar seletor, lista e remoção de Criaturas ou a Forma Selvagem ativa. Derivar apenas os dados da forma ou criatura selecionada e separar o estado do personagem base. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — alta / por uso / alto / baixa / média / alto.

- [ ] Aprovar a proposta para Explosão Cadavérica.

<a id="general-covering-fire"></a>

## Fogo de Cobertura · Covering Fire

**Origem e fonte.** Habilidade geral. p. 68. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Uma vez por rodada, quando um inimigo visar um aliado, você pode gastar 1 ponto de Sorte para atacar esse inimigo imediatamente. Se acertar, ele fica Vulnerável pelo turno.

**Requisitos estruturados.** Percepção ≥ 4 · Treino em Armas Brancas ou Pontaria.

**Implementação e avaliação.** Somente texto. O alvo ataca um aliado, e a ficha não conhece a declaração inimiga. Gastar Sorte e efetuar ataque existentes é suficiente; registre Vulnerável na mesa. [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [QuickDiceRoller.tsx](../../../apps/web/src/sheet/QuickDiceRoller.tsx).

**Recomendação.** Manter somente em texto. Nível **0** · prioridade **N/A** · precedente **PV, Sorte e Rolador**. Usar os recursos e o rolador já disponíveis. A linha expansível guarda o gatilho e a decisão da mesa. O custo de manter controles específicos supera o ganho para esse efeito.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — situacional / situacional / baixo / zero / zero / decisão de mesa.

<a id="general-shieldmaster"></a>

## Mestre do Escudo · Shieldmaster

**Origem e fonte.** Habilidade geral. p. 72. [people.ts](../../../packages/rulebook/src/people.ts), [people-en.ts](../../../packages/rulebook/src/people-en.ts).

**Regra na ficha.** Ao usar a propriedade Defesa, some à rolagem de redução de dano seu nível dividido por 4, arredondado para cima.

**Requisitos estruturados.** Força ≥ 7 · Treino em Armas Brancas.

**Implementação e avaliação.** Parcialmente implementado. O Mestre tem modificador de Defesa, mas a ficha do jogador não o inclui no lembrete de redução. Mostrar valor por nível junto à Defesa sem ajustar PV automaticamente. [gm-resolution.ts, linha 132](../../../packages/domain/src/gm-resolution.ts#L132).

**Recomendação.** Refinar a implementação existente. Nível **1** · prioridade **P2** · precedente **Ataque Furtivo e propriedades**. Reaproveitar a linha de Ataques e suas propriedades. Exibir junto ao ataque elegível quando equipamento, perícia e estado coincidirem. A proposta usa as superfícies e o estado existentes. Avaliar código compartilhado novo apenas onde a mecânica precisa de dados ainda ausentes.

**Impacto.** Utilidade / frequência / redução de controle manual / intrusão / esforço / risco — moderada / recorrente com a opção ativa / moderado / zero / baixa / baixo.

- [ ] Aprovar a proposta para Mestre do Escudo.
