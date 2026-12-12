# Revisão seletiva das propostas para Jogar

Esta revisão recomenda **24 de 79 propostas** e retira **55**. Entre as 24, **8 são correções comprovadas** e 16 integram efeitos já identificados na auditoria. As oito exclusões do proprietário aparecem como decisões encerradas na [tabela de retiradas](owner-review-removed.md). Cada proposta restante tem uma aprovação própria em aberto. Este documento é para revisão, sem alterações de implementação.

## Escopo e critérios

A [tabela mestra original](coverage.md) conserva 337 ocorrências. Revisei todas as 53 propostas de ajuste e 26 de novo suporte. As 256 entradas anteriormente indicadas para manter a implementação ou o texto ficaram fora da fila. As duas entradas já inconclusivas continuam em [questões de regra](owner-review-sources.md). A soma é **24 mantidas + 55 retiradas + 256 fora da fila + 2 inconclusivas = 337**. As prioridades de implementação deste documento não mudam as classificações históricas de cobertura.

O Alpha 5 foi conferido no PDF interativo original de 222 páginas, usando os números impressos. As regras vigentes da ficha aparecem em português, com amplificação, duração e crítico quando houver. Quando a regra do livro difere, a divergência é explícita. Os pontos de código correspondem ao checkout local `full-stack-preview` com as alterações de trabalho presentes. [Fontes e evidências](owner-review-sources.md).

Cada registro responde ao filtro pelo efeito visível e pelo cálculo ou estado em **Ficha e manutenção**, pela frequência e pelo custo do trabalho manual em **Benefício**, e pelo reuso, intrusão e esforço nas demais linhas. As estimativas se referem a um personagem elegível em jogo normal. O resultado de um teste e a adjudicação de outros alvos continuam na mesa.

| Família | Candidatos |
|---|---:|
| Correções mecânicas confirmadas | 8 |
| Perfis e modificadores de ataque | 3 |
| Modificações temporárias de estatísticas | 3 |
| Transformações | 3 |
| Integração de Conjuração | 4 |
| Gestão de criaturas | 1 |
| Estados mecânicos persistentes | 1 |
| Outras melhorias justificadas | 1 |

A execução, se aprovada, pode começar pelas correções que já pertencem a Ataques e Fabricação. Metamorfose, Metamorfo e Soltar a Fera podem compartilhar a procedência e o ciclo de vida da forma. Surto Arcano depende da cotação de acionamento de Imbuir em uma arma já vinculada. Armadilha de Raízes aproveita o preparo de Glifo, mas sua exceção tem origem própria.

## Correções mecânicas confirmadas

<a id="classes-gunslinger-bad-medicine"></a>

### Remédio Amargo · Bad Medicine

**Origem e fonte.** Pistoleiro, níveis 2, 6, 10. Alpha 5, p. 41. [Remédio Amargo · Bad Medicine](classes.md#classes-gunslinger-bad-medicine).

**Regra vigente da ficha.** Ao superar a dificuldade de um ataque à distância por 10 ou mais, o alvo fica Vulnerável e o ataque também atinge os Seres em linha atrás dele que estiverem no alcance da arma. A margem necessária cai para 9 no nível 6 e 8 no nível 10.

**Hoje e deficiência.** A ficha anuncia dados extras de crítico. A p. 41 estabelece margem sobre a dificuldade e dois efeitos no alvo, como reproduzido na tabela de defeitos.

**Proposta.** Trocar a etiqueta de Ataques à distância por Remédio Amargo, margem 10/9/8. No detalhe já existente, mostrar Vulnerável e a linha atrás do alvo, mantendo ambas as consequências na mesa.

**Ficha e manutenção.** A mesma linha informa a margem correta. Nenhum controle permanente. Cálculo da margem por nível, sem estado novo.

**Benefício.** Alto. A margem de acerto se repete em cada ataque elegível e escala com o nível. A etiqueta atual induz a rolar dados errados.

**Reuso.** Marca do Caçador, que mostra a consequência no ponto do ataque. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx) e a elegibilidade de Pontaria já calculada no domínio.

**Custo de interface.** Intrusão nenhuma. Esforço baixo.

- [ ] Aprovar Remédio Amargo.

<a id="classes-gunslinger-grit"></a>

### Fibra · Grit

**Origem e fonte.** Pistoleiro, níveis 4, 8. Alpha 5, p. 41. [Fibra · Grit](classes.md#classes-gunslinger-grit).

**Regra vigente da ficha.** Você tem Vantagem nos Testes de Resistência contra Cego, Confuso, Atordoado e Amedrontado. Seus críticos com ataques à distância podem explodir e recebem +1 de dano. O bônus passa a +2 no nível 8.

**Hoje e deficiência.** O aviso atual chega no nível 6 e compartilha a progressão de outra habilidade. A p. 41 concede explosão de críticos à distância desde o nível 4 e bônus fixo, +1 no 4 e +2 no 8.

**Proposta.** Usar o mesmo detalhe de crítico de Ataques para mostrar os dois benefícios com regras distintas. Aplicar bônus fixo uma vez e usar a faixa de explosão quando o jogador acionar Dano crítico no detalhe de Ataques, reaproveitando o rolador e deixando a confirmação do crítico na mesa. Manter as quatro Vantagens de Resistência onde estão.

**Ficha e manutenção.** Corrige a linha e o cálculo quando o jogador rolar dano crítico. Nenhum controle permanente. Cálculo recorrente de dano e faixa de explosão.

**Benefício.** Alto. A regra muda o resultado de crítico de toda arma à distância. O fluxo atual aplica a janela de níveis errada.

**Reuso.** Crítico com Brutal já separa dano e propriedades. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [gear.ts](../../../packages/domain/src/gear.ts) e [quick-roll.ts](../../../packages/domain/src/quick-roll.ts).

**Custo de interface.** Intrusão nenhuma. Esforço médio.

- [ ] Aprovar Fibra.

<a id="classes-alchemy"></a>

### Alquimia · Alchemy

**Origem e fonte.** Alquimista, nível 1. Alpha 5, p. 29. [Alquimia · Alchemy](classes.md#classes-alchemy).

**Regra vigente da ficha.** Escolha quatro fórmulas de itens alquímicos com valor de até 50 pratas cada. Para fabricar qualquer uma delas, você precisa apenas de 5 pratas em materiais e de ferramentas de alquimia equipadas. A p. 29 do livro especifica teto de 50 pratas por nível e uma fórmula adicional a cada três níveis.

**Hoje e deficiência.** No Alpha 5 a fabricação de fórmula descontada exige ferramentas equipadas. O planejador verifica classe, fórmula, materiais e carga, porém aceita fabricar sem ferramentas. O texto inicial simplifica o teto em 50 pratas e a progressão já aplica nível × 50.

**Proposta.** Na confirmação Fabricar existente, validar ferramentas de alquimia equipadas antes de planejar débito, com mensagem ao lado do custo. Corrigir a descrição inicial para mostrar a faixa de nível e a aquisição a cada três níveis. Definir o sentido de equipamento com a mesma representação de mãos usada no inventário.

**Ficha e manutenção.** Usa a mesma ação Fabricar, com motivo visível se indisponível. Nenhum controle permanente. Validação por fabricação, com ferramentas no estado de equipamento existente.

**Benefício.** Alto. O fluxo já compromete materiais e cria o item. A conferência manual fora da confirmação permite uma operação inelegível.

**Reuso.** Vínculo de foco e adaga verificados no inventário. [PlayDetails.tsx](../../../apps/web/src/sheet/PlayDetails.tsx), [sheet-inventory.ts](../../../packages/domain/src/sheet-inventory.ts), [gear-actions.ts](../../../packages/domain/src/gear-actions.ts) e [progress.ts](../../../packages/domain/src/progress.ts).

**Custo de interface.** Intrusão nenhuma. Esforço médio.

- [ ] Aprovar Alquimia.

<a id="classes-barbarian-rip-and-tear"></a>

### Dilacerar · Rip and Tear

**Origem e fonte.** Bárbaro, níveis 4, 8. Alpha 5, p. 31. [Dilacerar · Rip and Tear](classes.md#classes-barbarian-rip-and-tear).

**Regra vigente da ficha.** Enquanto estiver Em Fúria, o dano das suas armas recebe +1 e seus dados podem explodir. Aplique o bônus também a cada dado adicional gerado pela explosão. O bônus passa a +2 no nível 8.

**Hoje e deficiência.** O perfil já tem bônus por dado e explosão, mas o atalho lê a expressão e perde o bônus por dado ao montar a rolagem. No caso d8 com +1 por dado, cadeia 8 e 3 fica em 11 em vez de 13.

**Proposta.** Passar o campo de bônus por dado de gear.ts para o rolador pelo atalho existente. Somar o bônus também aos dados gerados na cadeia e mostrar a contribuição no total com o estado Em Fúria ativo. Preservar dados sem bônus.

**Ficha e manutenção.** A mesma linha passa a preparar o total certo. Nenhum controle permanente. Cálculo por dado enquanto Fúria estiver ativa. Reutiliza o estado de Fúria.

**Benefício.** Alto. Somar um bônus por dado adicional a cada cadeia de Fúria torna o atalho atual enganoso.

**Reuso.** Fúria já aplica mudanças no perfil antes de renderizar. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [gear.ts](../../../packages/domain/src/gear.ts), [attack-dice.ts](../../../packages/domain/src/attack-dice.ts) e [quick-roll.ts](../../../packages/domain/src/quick-roll.ts).

**Custo de interface.** Intrusão nenhuma. Esforço médio.

- [ ] Aprovar Dilacerar.

<a id="classes-pugilist-title-holder"></a>

### Campeão · Title Holder

**Origem e fonte.** Pugilista, níveis 6, 10. Alpha 5, p. 51. [Campeão · Title Holder](classes.md#classes-pugilist-title-holder).

**Regra vigente da ficha.** Use d6 para os dados de dano dos seus ataques de Briga. Os dois maiores resultados do dado podem explodir. No nível 10, use d8.

**Hoje e deficiência.** Ataques expõe os dois valores e o domínio guarda a faixa. O atalho repassa apenas d6! ou d8!, cujo parser explode no maior resultado.

**Proposta.** Passar explosionFrom da mecânica estruturada do ataque ao rolador no nível elegível. Validar 5/6 no nível 6 e 7/8 no 10, preservando o perfil alternativo sem presumir sua faixa.

**Ficha e manutenção.** Corrige o atalho sem outra opção visual. Nenhum controle permanente. Faixa derivada por die e nível, sem estado adicional.

**Benefício.** Alto. Um dos dois resultados de explosão se perde em toda rolagem acionada pelo perfil.

**Reuso.** Os dados que explodem já têm faixa no Rolador. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [gear.ts](../../../packages/domain/src/gear.ts) e [quick-roll.ts](../../../packages/domain/src/quick-roll.ts).

**Custo de interface.** Intrusão nenhuma. Esforço baixo.

- [ ] Aprovar Campeão.

<a id="classes-rogue-lethal-weapon"></a>

### Arma letal · Lethal Weapon

**Origem e fonte.** Ladino, nível 10. Alpha 5, p. 55. [Arma letal · Lethal Weapon](classes.md#classes-rogue-lethal-weapon).

**Regra vigente da ficha.** Todos os dados de dano de um ataque com Ataque furtivo podem explodir. Ao matar um inimigo ou mover-se com Esquiva, você pode gastar 1 ponto de Sorte para agir imediatamente. Você só pode gastar 1 ponto de Sorte por uso.

**Hoje e deficiência.** O botão Furtivo marca a explosão dos dados extras, mas um dado base d8 chega ao rolador sem essa regra. Isso diverge do texto de Ladino da p. 55. A variante de Arlequim fica fora deste registro.

**Proposta.** Ao abrir o modo furtivo do Ladino com Arma Letal, aplicar a explosão também aos dados de dano do ataque base. Preservar dados normais ao rolar fora de Furtivo. A mesa decide se houve morte ou Esquiva e usa a Sorte existente.

**Ficha e manutenção.** O atalho Furtivo existente assume a configuração correta. Nenhum controle permanente. Configuração derivada de ataque furtivo e origem de classe, sem estado adicional.

**Benefício.** Alto. Configurar manualmente todos os tipos de dado depois de usar o atalho anula a finalidade do modo Furtivo.

**Reuso.** Ataque Furtivo já oferece o modo contextual. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx) e [quick-roll.ts](../../../packages/domain/src/quick-roll.ts), distinguindo fonte de classe e concessão de variante.

**Custo de interface.** Intrusão nenhuma. Esforço médio.

- [ ] Aprovar Arma letal.

<a id="general-sharpshooter"></a>

### Atirador de elite · Sharpshooter

**Origem e fonte.** Habilidade geral. Alpha 5, p. 72. [Atirador de elite · Sharpshooter](general.md#general-sharpshooter).

**Regra vigente da ficha.** Abra mão do movimento para começar a manter Concentração nessa habilidade. A rolagem necessária para causar crítico nos seus ataques à distância diminui em 1 até você se mover.

**Requisitos.** Percepção ≥ 7 · Treino em Pontaria.

**Hoje e deficiência.** A ficha pode concentrar em Atirador de Elite, porém a dificuldade de crítico dos ataques à distância permanece igual durante a Concentração.

**Proposta.** Subtrair 1 do limiar de crítico em Ataques à distância enquanto a habilidade do próprio personagem ocupa Concentração. Voltar ao valor base quando o jogador encerra o efeito ao mover-se, sem registrar movimento automaticamente.

**Ficha e manutenção.** O limiar em Ataques reflete o efeito já ativo. Nenhum controle permanente. Deriva limiar enquanto a Concentração da habilidade estiver ativa.

**Benefício.** Alto. Enquanto o estado está ativo, todo ataque à distância exige subtrair um do valor mostrado.

**Reuso.** Fúria usa estados existentes para alterar perfis. [concentration.ts](../../../packages/domain/src/concentration.ts), [gear.ts](../../../packages/domain/src/gear.ts), [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx) e [PlayConcentration.tsx](../../../apps/web/src/sheet/PlayConcentration.tsx).

**Custo de interface.** Intrusão nenhuma. Esforço baixo.

- [ ] Aprovar Atirador de elite.

<a id="general-conjurer"></a>

### Invocador · Conjurer

**Origem e fonte.** Habilidade geral. Alpha 5, p. 68. [Invocador · Conjurer](general.md#general-conjurer).

**Regra vigente da ficha.** Em um ritual de 10 minutos, escolha um Ser com DV iguais ou inferiores ao seu nível. Use a Ação Conjurar e gaste Mana igual aos DV para invocá-lo. Comande-o usando sua Ação ou abrindo mão do Movimento. Ele usa sua perícia de Conjuração nos Testes de perícia e de Resistência. Mantenha Concentração e pague 1 Mana por turno para conservá-lo. Ele é banido se você interromper a Concentração ou se ele cair a 0 PV. Conjurá-lo novamente não restaura suas recargas nem seus usos limitados.

**Requisitos.** Treino em Arcanismo ou Influência ou Misticismo.

**Hoje e deficiência.** O Alpha 5 p. 68 permite escolher um Ser dentro do limite de DV. A ficha aplica esse limite e depois exclui Humanoides por tipo. A página não estabelece essa restrição.

**Proposta.** Retirar a exclusão por tipo do filtro e do carregamento do perfil de Invocador, mantendo DV, origem e validação de PV. Conferir um Humanoide elegível, um Humanoide acima do limite e um perfil de outro tipo. Seguir pagando a manutenção de 1 Mana no recurso existente, conforme a mesa.

**Ficha e manutenção.** O mesmo seletor passa a aceitar perfis válidos. Nenhum controle permanente. Filtro de elegibilidade e validação no carregamento, sem dado persistido novo.

**Benefício.** Alto. O jogador já usa este seletor para escolher o perfil e o PV fica persistido. Contornar a lista impede usar o mesmo fluxo da ficha.

**Reuso.** O seletor de Companheiro aplica apenas as restrições de seu próprio uso. [player-creatures.ts](../../../packages/domain/src/player-creatures.ts), [play-creatures.ts](../../../packages/domain/src/play-creatures.ts) e [CreaturePicker.tsx](../../../apps/web/src/sheet/CreaturePicker.tsx).

**Custo de interface.** Intrusão nenhuma. Esforço baixo.

- [ ] Aprovar Invocador.

## Perfis e modificadores de ataque

<a id="classes-alchemist-potency"></a>

### Potência · Potency

**Origem e fonte.** Alquimista, níveis 4, 8. Alpha 5, p. 29. [Potência · Potency](classes.md#classes-alchemist-potency).

**Regra vigente da ficha.** Os itens alquímicos que você usar recebem +1 no total de dano ou de cura, e seus dados podem explodir. O bônus passa a +2 no nível 8.

**Hoje e deficiência.** As fórmulas e os atalhos de itens arremessados usam o item bruto. Potência passa a alterar a rolagem nos níveis 4/8.

**Proposta.** Mostrar +1/+2 e dados explosivos no detalhe de uso de item alquímico que role dano ou cura. Passar o bônus fixo e a configuração de explosão ao atalho de dano já existente e manter a mesma indicação nas fórmulas de cura. Para efeitos sem rolagem de dano/cura, manter a regra do item.

**Ficha e manutenção.** Aparece no próprio efeito do item. Nenhum controle permanente novo. Derivação por nível e tipo de efeito do item.

**Benefício.** Alto. Bônus e explosão se repetem para todos os itens elegíveis usados pelo Alquimista.

**Reuso.** Dados de dano condicionados pela Fúria e as linhas de Conjuração/itens. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [FormulaText.tsx](../../../apps/web/src/sheet/FormulaText.tsx) e [quick-roll.ts](../../../packages/domain/src/quick-roll.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Potência.

<a id="classes-druid-savagery"></a>

### Selvageria · Savagery

**Origem e fonte.** Druida, níveis 4, 8. Alpha 5, p. 37. [Selvageria · Savagery](classes.md#classes-druid-savagery).

**Regra vigente da ficha.** Seus ataques em forma de Fera contam como ataques de Relíquia. Some +1 ao dano desses ataques e ao seu nível efetivo para Metamorfose. Ambos os bônus passam a +2 no nível 8.

**Hoje e deficiência.** O limite de DV já escala e Habilidades da fera mostra o bônus, mas Ataques e seu atalho mostram o dano bruto de Fera.

**Proposta.** Na ação de ataque da forma ativa, indicar Relíquia e +1/+2 no dano apenas para ações elegíveis. Reutilizar o mesmo valor no atalho de rolagem e desfazer junto à forma. Evitar repetir o bônus em três lugares.

**Ficha e manutenção.** O dano e a propriedade ficam na própria ação da Fera. Nenhum controle permanente novo. Derivação no perfil de ataque da forma ativa.

**Benefício.** Alto. Cada ação da Fera usa a propriedade de Relíquia e o mesmo bônus, que hoje precisam ser consultados longe da rolagem.

**Reuso.** Perfis de arma já derivam modificadores durante Fúria. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [beast-display.ts](../../../apps/web/src/sheet/beast-display.ts) e [quick-roll.ts](../../../packages/domain/src/quick-roll.ts).

**Custo de interface.** Intrusão baixa. Esforço baixo.

- [ ] Aprovar Selvageria.

<a id="classes-deadeye"></a>

### Mira letal · Deadeye

**Origem e fonte.** Pistoleiro, nível 1. Alpha 5, p. 41. [Mira letal · Deadeye](classes.md#classes-deadeye).

**Regra vigente da ficha.** Quando fizer um ataque à distância, reduza em 1 o resultado necessário no d20 para obter um crítico nos seus ataques à distância seguintes. A redução acumula até três vezes. Zere os acúmulos ao fim do seu turno se você não tiver acertado um ataque à distância nesse turno.

**Hoje e deficiência.** A classe faz o jogador recalcular continuamente o crítico até três reduções. Ataques mostra o limiar base e não guarda os acúmulos.

**Proposta.** Colocar um só controle compacto de 0 a 3 junto a Ataques do Pistoleiro. O jogador registra o ataque à distância e zera quando a regra mandar. Derivar o limiar das linhas elegíveis e respeitar Atirador de Elite se aplicável. Nenhuma rolagem deve assumir que houve acerto.

**Ficha e manutenção.** Um controle recorrente exclusivo de Ataques do Pistoleiro, fora de personagens sem a habilidade. Um registro de zero a três acúmulos e limiar derivado.

**Benefício.** Alto. O limiar muda várias vezes entre turnos e vale para todas as armas à distância. Subtrair da linha base e decorar os acúmulos é recorrente.

**Reuso.** O Sopro já usa preparo na ficha e a Marca apresenta um efeito compartilhado por várias linhas. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx) e [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Mira letal.

## Modificações temporárias de estatísticas

<a id="general-shieldmaster"></a>

### Mestre do Escudo · Shieldmaster

**Origem e fonte.** Habilidade geral. Alpha 5, p. 72. [Mestre do Escudo · Shieldmaster](general.md#general-shieldmaster).

**Regra vigente da ficha.** Ao usar a propriedade Defesa, some à rolagem de redução de dano seu nível dividido por 4, arredondado para cima.

**Requisitos.** Força ≥ 7 · Treino em Armas Brancas.

**Hoje e deficiência.** O lembrete de Defesa indica o maior dado da arma equipada, porém o jogador ainda calcula o bônus por nível em todas as reações. A Mesa já tem essa regra separadamente.

**Proposta.** Mostrar +teto(nível ÷ 4) na nota de Defesa, só com Defesa utilizável e a habilidade ativa. Deixar teste, dado e ajuste de PV com o jogador.

**Ficha e manutenção.** Um número no lembrete de Resistências existente. Nenhum controle permanente. Cálculo derivado da classe e nível no ponto de Defesa, sem estado novo.

**Benefício.** Médio. Cada reação de Defesa exige o mesmo cálculo de nível e a consulta de duas regras.

**Reuso.** As reduções de dano de Fúria e de ancestralidade já usam notas no mesmo lugar. [PlaySaveModifiers.tsx](../../../apps/web/src/sheet/PlaySaveModifiers.tsx) e [gm-hero-combat.ts](../../../packages/domain/src/gm-hero-combat.ts).

**Custo de interface.** Intrusão nenhuma. Esforço baixo.

- [ ] Aprovar Mestre do Escudo.

<a id="spells-ward"></a>

### Escudo Arcano · Ward

**Origem e fonte.** Feitiço. Alpha 5, p. 98. [Escudo Arcano · Ward](spells.md#spells-ward).

**Regra vigente da ficha.** Os alvos recebem +1 de Armadura. Quando um alvo sofrer dano de um ataque ou Conjuração, você pode gastar Mana e fazer um Teste de Conjuração. Se passar, reduza o dano sofrido em 1d6 por Mana gasto.

- **Duração**. Manter a Concentração custa 1 Mana por alvo, inclusive voluntários.

**Hoje e deficiência.** O cálculo conhece a reação de Escudo Arcano, porém a Armadura da ficha não reflete o +1 quando o conjurador é o alvo declarado.

**Proposta.** Reusar o registro local de Bênção na confirmação de conjuração. Ao escolher alvo próprio, aplicar +1 de Armadura enquanto o efeito durar e removê-lo com sua origem. Exibir o custo de manutenção conforme a regra atual, deixando custo por alvo, reação e dano na resolução manual.

**Ficha e manutenção.** Armadura mostra o novo valor junto à origem. O seletor fica contextual. Nenhum controle permanente. Estado com vínculo e +1 de Armadura enquanto durar.

**Benefício.** Alto. Alterar a Armadura manualmente e desfazer depois pode deixar na ficha o valor de uma Concentração já encerrada.

**Reuso.** Bênção local e Imbuir ligam efeitos a alvo e duração. [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx), [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts), [tracked-statistics.ts](../../../packages/domain/src/tracked-statistics.ts) e [PlayConcentration.tsx](../../../apps/web/src/sheet/PlayConcentration.tsx).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Escudo Arcano.

<a id="spells-tempo"></a>

### (Des)Acelerar · Tempo

**Origem e fonte.** Feitiço. Alpha 5, p. 98. [(Des)Acelerar · Tempo](spells.md#spells-tempo).

**Regra vigente da ficha.** Aumente ou reduza a Velocidade dos alvos em 5 pés enquanto o feitiço durar.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Crítico**. Dura 1 minuto sem Concentração.
- **Amplificação**. Cada ponto de Mana gasto acrescenta mais 5 pés ao ajuste escolhido.

**Hoje e deficiência.** O resumo calcula magnitude, mas não projeta a alteração em Velocidades quando o alvo é o próprio personagem.

**Proposta.** Na confirmação do alvo próprio, usar os valores já cotados e registrar aumento ou redução com a duração escolhida pelo jogador. Aplicar a variação em Velocidades e removê-la com a origem. Em área, deixar os outros alvos na mesa. Conservar a resolução manual do crítico e do término.

**Ficha e manutenção.** Só aparece na seção Velocidades durante o efeito. Nenhum controle permanente. Estado por origem com direção e magnitude derivadas.

**Benefício.** Alto. O valor varia com Mana e direção. Editar velocidade manualmente e restaurar cada modo cria erro recorrente enquanto o efeito está ativo.

**Reuso.** Bênção já registra alvo próprio e existem modificadores de velocidade e Concentração. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx), [tracked-statistics.ts](../../../packages/domain/src/tracked-statistics.ts) e [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar (Des)Acelerar.

## Transformações

<a id="spells-polymorph"></a>

### Metamorfose · Polymorph

**Origem e fonte.** Feitiço. Alpha 5, p. 97. [Metamorfose · Polymorph](spells.md#spells-polymorph).

**Regra vigente da ficha.** Transforme os alvos que caibam na Forma de Entrega e tenham DV iguais ou inferiores ao seu nível em uma Fera com DV iguais ou inferiores ao seu nível. Os alvos usam a Velocidade, os sentidos, a Armadura, as imunidades, as fraquezas, as Ações e as habilidades da Fera. Conservam seus próprios PV e, quando a forma permitir, também podem usar suas próprias Ações e habilidades. Metamorfo dispensa o custo de manutenção para o alvo próprio e dá as Ações à perícia de Conjuração correspondente, conforme p. 72.

- **Duração**. A Concentração custa 1 Mana nos seus turnos mesmo para alvos voluntários.
- **Amplificação**. Aumente seu nível efetivo em 1 por ponto de Mana gasto.

**Hoje e deficiência.** Existe modal direto para forma própria, mas ele não recebe o nível efetivo confirmado na Calculadora. Assim, a amplificação cotada não libera formas correspondentes no seletor comum.

**Proposta.** Ao confirmar Metamorfose com registro em si, encaminhar o nível efetivo e oferecer o seletor de Feras existente, limitado por DV. Preservar a saída para a forma original e o registro externo de transformação. O atalho independente pode continuar como registro declarado após resolução na mesa.

**Ficha e manutenção.** O seletor existente recebe o limite do lançamento. Nenhum controle permanente novo. Estado da forma inclui a procedência e o limite do lançamento.

**Benefício.** Alto. Anotar o DV não resolve quando o seletor impede a Fera válida, e a ficha precisa trocar vários derivados de uma vez.

**Reuso.** Forma Selvagem e o registro da origem em Concentração já funcionam. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx), [player-creatures.ts](../../../packages/domain/src/player-creatures.ts) e [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts).

**Custo de interface.** Intrusão baixa. Esforço alto.

- [ ] Aprovar Metamorfose.

<a id="general-shapechanger"></a>

### Metamorfo · Shapechanger

**Origem e fonte.** Habilidade geral. Alpha 5, p. 72. [Metamorfo · Shapechanger](general.md#general-shapechanger).

**Regra vigente da ficha.** Quando você é alvo da própria Metamorfose, usa sua perícia de Conjuração para as Ações da forma assumida e não gasta Mana para manter a Concentração exigida por esse feitiço.

**Requisitos.** Conhecer Metamorfose.

**Hoje e deficiência.** As ações da forma consultam a perícia fixa da classe. Um personagem que conheça Metamorfose por outra origem pode não ter essa perícia ou ter uma fonte diferente. A dispensa de Mana no efeito próprio fica no texto.

**Proposta.** Na forma registrada por Metamorfo, usar a perícia da fonte de Metamorfose no lançamento confirmado. Guardar a procedência apenas enquanto a forma estiver ativa e mostrar a dispensa de Mana de manutenção no próprio efeito quando aplicável. Outras fontes e alvos seguem a regra comum.

**Ficha e manutenção.** Perícia e indicação de manutenção ficam no registro ativo. Nenhum controle permanente. Perícia derivada da origem da Metamorfose registrada.

**Benefício.** Alto. Usar uma class skill arbitrária gera dificuldade errada em cada ação de forma. A fonte pode vir da ancestralidade ou de outra escolha.

**Reuso.** A Calculadora já escolhe o perfil do feitiço conhecido por fonte. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [player-creatures.ts](../../../packages/domain/src/player-creatures.ts), [abilities.ts](../../../packages/domain/src/abilities.ts) e [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Custo de interface.** Intrusão nenhuma. Esforço médio.

- [ ] Aprovar Metamorfo.

<a id="classes-druid-beast-mode"></a>

### Soltar a Fera · Beast Mode

**Origem e fonte.** Druida, nível 6. Alpha 5, p. 37. [Soltar a Fera · Beast Mode](classes.md#classes-druid-beast-mode).

**Regra vigente da ficha.** Quando for o único alvo da sua Metamorfose, você pode tornar a duração do feitiço contínua. Duração contínua dispensa Concentração e pode ser encerrada sem Ação conforme as pp. 10 e 91.

**Hoje e deficiência.** A forma depende de Metamorfose permanecer na lista de Concentração. Isso impede duração contínua fora daquela lista no nível 6.

**Proposta.** Na confirmação de Metamorfose apenas em si, oferecer duração contínua junto à escolha de forma. Usar a mesma exibição da forma, com botão Forma original e limpeza no encerramento ou morte, sem ocupar vaga de Concentração. Condição que impede Concentração não derruba por si só uma duração contínua.

**Ficha e manutenção.** Acrescenta apenas uma opção na confirmação elegível. Nenhum controle permanente. Estado de forma contínua com ciclo de vida próprio.

**Benefício.** Alto. O jogador não consegue manter a forma ou suas estatísticas contínuas ao usar Concentração em outro efeito.

**Reuso.** O Imbuir contínuo distingue duração de Concentração e Forma Selvagem já restaura os derivados. [PlayWildShape.tsx](../../../apps/web/src/sheet/PlayWildShape.tsx), [player-creatures.ts](../../../packages/domain/src/player-creatures.ts) e [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Soltar a Fera.

## Integração de Conjuração

<a id="general-snareroot-trapper"></a>

### Armadilha de raízes · Snareroot Trapper

**Origem e fonte.** Habilidade geral. Alpha 5, p. 72. [Armadilha de raízes · Snareroot Trapper](general.md#general-snareroot-trapper).

**Regra vigente da ficha.** Você pode manter uma Conjuração de Brotar com a Forma de Entrega Glifo ativa sem manter Concentração. Essa Conjuração não gasta Mana na Forma de Entrega.

**Requisitos.** Conhecer Brotar.

**Hoje e deficiência.** O estimador conhece a redução para Brotar + Glifo, mas o fluxo de preparo não usa a opção nem registra a exceção à Concentração.

**Proposta.** No preparo existente de Brotar com Glifo, oferecer registro próprio da Armadilha de Raízes. Entrega com zero Mana, um preparo vigente fora da Concentração, encerramento manual e custos do disparo resolvidos no fluxo hoje aplicável. Não generalizar para Glifos comuns.

**Ficha e manutenção.** Uma opção na combinação de feitiço e entrega. Nenhum controle permanente. Um preparo ativo, identificado pela habilidade e independente de Concentração.

**Benefício.** Alto. A exceção ocupa uma vaga que impede usar outras magias. O registro separado também reduz a chance de débito duplo em preparo e disparo.

**Reuso.** Glifo tem preparo e Arma Imbuída contínua guarda origem fora de Concentração. [SpellDeliveryCalculator.tsx](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx), [spell-calculator.ts](../../../packages/domain/src/spell-calculator.ts) e [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Armadilha de raízes.

<a id="classes-magus-arcane-surge"></a>

### Surto arcano · Arcane Surge

**Origem e fonte.** Cavaleiro Arcano, níveis 4, 8. Alpha 5, p. 47. [Surto arcano · Arcane Surge](classes.md#classes-magus-arcane-surge).

**Regra vigente da ficha.** Uma vez por rodada, ao entregar um feitiço com uma arma imbuída, pague 1 Mana a menos para afetar um alvo. O desconto sobe em 1 a cada 4 níveis.

**Hoje e deficiência.** O estimador aceita o desconto por alvo, mas registrar Imbuir na Calculadora não usa a estimativa do acionamento.

**Proposta.** No detalhe da arma já vinculada, oferecer abertura da cotação de acionamento com o feitiço selecionado. Só naquela resolução, em um alvo, permitir declarar Surto disponível para o desconto +1/+2 e pagar no momento do acerto confirmado. Manter o limite por rodada manual e desacoplar do preparo gratuito.

**Ficha e manutenção.** Ação contextual na linha da arma imbuída, sem um contador de rodadas ou controle permanente. Cotação por acionamento. A disponibilidade na rodada é declarada pelo jogador.

**Benefício.** Alto. A cotação de arma com alvo único repete uma interação de custo e desconto dentro de um fluxo que já usa a matemática da ficha.

**Reuso.** O estimador diferencia preparo e acionamento e a arma já mostra seu vínculo. [GearSheet.tsx](../../../apps/web/src/sheet/GearSheet.tsx), [PlayConcentration.tsx](../../../apps/web/src/sheet/PlayConcentration.tsx), [spell-calculator.ts](../../../packages/domain/src/spell-calculator.ts) e [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Surto arcano.

<a id="classes-wizard-extracurricular"></a>

### Disciplina Extracurricular · Extracurricular

**Origem e fonte.** Mago, nível 6. Alpha 5, p. 63. [Disciplina Extracurricular · Extracurricular](classes.md#classes-wizard-extracurricular).

**Regra vigente da ficha.** Ao passar em um Teste de Conjuração, você pode gastar um Dado de Estudo para acrescentar à mesma Conjuração o efeito de outro feitiço que conheça.

**Hoje e deficiência.** O domínio indica disponibilidade no Mago nível 6, mas a resolução não consegue registrar o segundo efeito e o Dado de Estudo juntos.

**Proposta.** Após êxito em Teste de Conjuração, permitir escolher outro feitiço conhecido no reuso da lista existente. Mostrar o efeito adicional no resumo e debitar um Dado de Estudo com a confirmação. Nenhuma segunda rolagem ou custo de Mana presumidos. Manter escolha de alvo e consequências na mesa, sem criar um segundo lançamento automaticamente.

**Ficha e manutenção.** Aparece só após êxito para Mago elegível com recurso disponível. Nenhum controle permanente. Escolha ao confirmar o lançamento. O único débito é de recurso já registrado, e o efeito adicional fica na mesma resolução.

**Benefício.** Alto. Quem usa a habilidade alterna entre dois textos e precisa ligar um Dado de Estudo ao mesmo lançamento confirmado.

**Reuso.** Resolução de Conjuração já confirma consequências e Recursos mantém Dados de Estudo. [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx), [SpellSelection.tsx](../../../apps/web/src/sheet/SpellSelection.tsx) e [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Disciplina Extracurricular.

<a id="classes-page-master"></a>

### Mestre dos grimórios · Page Master

**Origem e fonte.** Mago, nível 1. Alpha 5, p. 63. [Mestre dos grimórios · Page Master](classes.md#classes-page-master).

**Regra vigente da ficha.** Você ganha a habilidade Rato de Biblioteca. Pode gastar um Dado de Estudo para aprender um feitiço pela Jornada.

**Hoje e deficiência.** A derivação reconhece feitiços temporários e o armazenamento preserva a lista, mas o fluxo Jogar não a preenche ao gastar um Dado de Estudo.

**Proposta.** Reusar a ação de seleção de feitiços no cabeçalho de Feitiços do Mago. Confirmar com débito do Dado de Estudo, listar com prazo de Jornada e permitir encerrar quando a Jornada terminar, inclusive por Descanso quando aplicável. Não editar as vagas permanentes.

**Ficha e manutenção.** Ação disponível apenas na classe com recurso, em Feitiços. Um atalho recorrente exclusivo do Mago, sem seção permanente nova. Lista temporária no estado existente e débito de um Dado de Estudo.

**Benefício.** Alto. A seleção manual permanente perderia a proveniência e continuaria após a Jornada. O feitiço também precisa constar do repertório só durante o prazo.

**Reuso.** Feitiços temporários já têm etiqueta e Dados de Estudo já são recurso existente. [PlayDetails.tsx](../../../apps/web/src/sheet/PlayDetails.tsx), [SpellSelection.tsx](../../../apps/web/src/sheet/SpellSelection.tsx), [abilities.ts](../../../packages/domain/src/abilities.ts) e [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Mestre dos grimórios.

## Gestão de criaturas

<a id="spells-beast"></a>

### Invocar animais · Beast

**Origem e fonte.** Feitiço. Alpha 5, p. 93. [Invocar animais · Beast](spells.md#spells-beast).

**Regra vigente da ficha.** Invoque Feras que caibam na Forma de Entrega ou no espaço livre mais próximo do alvo. A soma de DV das Feras pode chegar ao seu nível. Use a regra de criaturas Conjuradas (p. 93) para comandá-las. O efeito termina cedo se você ou seus aliados as ferirem de propósito ou se elas deixarem de vê-lo como aliado. Pela regra de controle na p. 93, comande as Feras com uma Ação ou abrindo mão do Movimento. Todas podem se mover a cada rodada. Só uma age sem custo, e cada Ação adicional custa 1 Mana. Usam a perícia de Conjuração do personagem para testes e Resistências.

- **Duração**. Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.
- **Amplificação**. Aumente seu nível efetivo em 1 por ponto de Mana gasto nesta Amplificação.

**Hoje e deficiência.** A Calculadora indica o orçamento de DV, mas as Feras conjuradas pelo feitiço ainda exigem manter PV, perfis, quantidade e vínculo separadamente.

**Proposta.** Na confirmação bem-sucedida, oferecer seleção opcional de uma ou mais Feras dentro do DV efetivo somado. Mostrar cartões no mesmo grupo de Criaturas, guardar a origem e limpar no fim do efeito. A mesa informa os alvos, quantidade que cabe e encerramento por lesão ou perda de aliança.

**Ficha e manutenção.** Só mostra cartões enquanto existirem Feras registradas. Nenhum controle permanente. Grupo de Feras ligado à origem e à duração declarada.

**Benefício.** Alto. Várias criaturas trazem perfis, PV próprios e um orçamento de DV compartilhado. Hoje esses registros precisam ser montados à parte.

**Reuso.** Despertar os Mortos já monta grupos por orçamento e vincula ao efeito. [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx), [CreaturePicker.tsx](../../../apps/web/src/sheet/CreaturePicker.tsx), [PlayCreatures.tsx](../../../apps/web/src/sheet/PlayCreatures.tsx) e [play-creatures.ts](../../../packages/domain/src/play-creatures.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Invocar animais.

## Estados mecânicos persistentes

<a id="classes-sorcerer-overpowered"></a>

### Poder avassalador · Overpowered

**Origem e fonte.** Feiticeiro, nível 10. Alpha 5, p. 57. [Poder avassalador · Overpowered](classes.md#classes-sorcerer-overpowered).

**Regra vigente da ficha.** Ao Conjurar, você pode ganhar 1 Fadiga. Se fizer isso, recupere Cd4! PV e PV máximos no início dos seus turnos e some a rolagem à Mana Máx. por Feitiço do turno. Se uma habilidade fosse matar você durante a contagem, inclusive a Fadiga desta habilidade, você morre ao fim da contagem e seu corpo é vaporizado.

**Hoje e deficiência.** A habilidade combina duração Cd4, Fadiga, alteração de PV atuais/máximos, limite de Conjuração por turno e morte adiada. Recursos separados não preservam a ligação desses valores.

**Proposta.** Oferecer ativação apenas na confirmação do Feiticeiro elegível, com 1 Fadiga. Usar o estado ativo existente para Cd e deixar o jogador registrar a rolagem no início do turno. Aplicar o mesmo valor à recuperação e ao limite daquele turno, substituindo o ajuste anterior. Ao fim, remover a origem do limite e indicar o fim da contagem para resolver a morte se devida. Sem decidir automaticamente se uma condição seria fatal.

**Ficha e manutenção.** Um indicador temporário que concentra os valores vinculados. Nenhum controle permanente. Uma origem temporária com Dado Regressivo, valor do turno e alterações de PV/limite.

**Benefício.** Alto. Os mesmos dados afetam limites e recuperação durante vários turnos, com Fadiga e possibilidade de morte adiada. Alterações soltas tendem a sobreviver além do efeito.

**Reuso.** Fúria e Drenagem Vital já ligam estados, PV máximos e estimador. [SpellCastReview.tsx](../../../apps/web/src/sheet/SpellCastReview.tsx), [PlayResources.tsx](../../../apps/web/src/sheet/PlayResources.tsx), [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts) e [tracked-statistics.ts](../../../packages/domain/src/tracked-statistics.ts).

**Custo de interface.** Intrusão baixa. Esforço alto.

- [ ] Aprovar Poder avassalador.

## Outras melhorias justificadas

<a id="general-arcane-artisan"></a>

### Artífice Arcano · Arcane Artisan

**Origem e fonte.** Habilidade geral. Alpha 5, p. 64. [Artífice Arcano · Arcane Artisan](general.md#general-arcane-artisan).

**Regra vigente da ficha.** Ao fabricar, você pode complementar os materiais em 5 pratas por ponto de Mana gasto. Também pode realizar um ritual de 10 minutos para desmontar magicamente um item que não seja relíquia, ocupe até dois espaços e valha pelo menos 5 pratas. Toque-o durante todo o ritual. O item vira 5 pratas em materiais por espaço que ocupava.

**Requisitos.** Conhecer um feitiço · Treino em Arcanismo · Treino em Ofício.

**Hoje e deficiência.** O ritual de desmonte funciona. A fabricação existente cobra materiais por inteiro e não combina substituição com o débito de Mana. Ajustes separados tornam fácil aplicar duas vezes a mesma parcela.

**Proposta.** Quando já houver fabricação em Jogar, oferecer na própria confirmação a substituição de até 5 pratas por Mana, limitada à despesa e ao saldo. Recalcular a parte em materiais e confirmar os dois débitos e a criação do item juntos. Quem fabrica fora desse fluxo pode continuar resolvendo na mesa.

**Ficha e manutenção.** A mesma janela de fabricação mostra a divisão de custo quando elegível. Nenhum controle permanente. Cotação combinada, validada e registrada numa única operação existente.

**Benefício.** Médio. A transação já remove materiais e adiciona o produto. Compensar Mana depois duplica o débito ou exige recompor estoque.

**Reuso.** A fabricação descontada e a compra já trabalham com cotação e ajuste atômico, e o ritual já registra material. [PlayDetails.tsx](../../../apps/web/src/sheet/PlayDetails.tsx), [PlayRituals.tsx](../../../apps/web/src/sheet/PlayRituals.tsx), [sheet-inventory.ts](../../../packages/domain/src/sheet-inventory.ts) e [sheet-tracking.ts](../../../packages/domain/src/sheet-tracking.ts).

**Custo de interface.** Intrusão baixa. Esforço médio.

- [ ] Aprovar Artífice Arcano.
