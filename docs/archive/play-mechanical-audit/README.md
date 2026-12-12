# Auditoria mecânica da ficha Jogar

## 1. Resumo executivo

A auditoria cobriu **337 ocorrências de regras** no catálogo atual, incluindo as 21 ancestralidades, as 19 classes entre os níveis 1 e 10, todas as habilidades gerais e todos os feitiços. O erro de maior prioridade está em **Ataques do Pistoleiro**. A ficha apresenta Remédio Amargo como dados extras de crítico. A mesma etiqueta exibe a explosão de Fibra em uma janela de níveis diferente da regra.

As lacunas mais relevantes para a rotina de jogo concentram-se em **formas persistentes**, **criaturas conjuradas**, **acúmulos de crítico** e **efeitos que combinam recursos com uma transação ou lançamento**. As propostas usam as seções que o jogador já consulta. Das 337 entradas, 104 podem ficar exclusivamente na descrição.

A base é o checkout local `full-stack-preview`, em `b2a804d` com as alterações de trabalho presentes durante a auditoria. As regras vêm do catálogo em execução e das referências em português e inglês do próprio projeto. Prévia sem página e regra suplementar aparecem explicitamente na origem de cada entrada.

## 2. Cobertura e verificação

| Catálogo | Ocorrências |
|---|---:|
| Habilidades gerais | 108 |
| Habilidades ancestrais | 55 |
| Habilidades de classe | 114 |
| Feitiços | 60 |
| **Total** | **337** |

**152 integrais, 51 parciais, 2 incorretas, 104 somente texto, 26 ausentes e 2 inconclusivas.** Foram reconciliados 330 identificadores de catálogo, com sete ocorrências adicionais por reuso de identificadores em ancestralidades distintas. Variantes e concessões têm um inventário vinculado a esses registros. Formas e criaturas têm fichas de auditoria próprias.

Os 3.684 testes do Vitest e 36 cenários selecionados de navegador passaram. Os cenários de navegador incluem fluxo de Conjuração e pagamento, resolução manual, Concentração, Conjuração em português e inglês, 320/1.440 px nos temas claro e escuro, PV e vínculo de criaturas, Forma Selvagem, Metamorfose, Fúria, Marca e resistências ancestrais. A classificação individual combina inspeção de código e regras com os cenários executados. [Tabela mestra e reconciliação](coverage.md) · [Procedimento e evidências](verification.md).

## 3. Padrões reutilizáveis

| Padrão | O que já funciona em Jogar | Reuso proposto |
|---|---|---|
| Fúria e Estados | Ativação no cabeçalho, destaque em Ataques, condições que interferem nos recursos e em Concentração. [PlayConditions](../../../apps/web/src/sheet/PlayConditions.tsx) · [sheet-tracking](../../../packages/domain/src/sheet-tracking.ts) | Usar estado persistido e apresentação contextual para efeitos que duram até declaração do jogador. |
| Marca e Maldição | Alvo explícito, efeitos condicionais em Ataques ou ficha, remoção, limite por nível e transferência de Maldição. [PlayHunterMark](../../../apps/web/src/sheet/PlayHunterMark.tsx) · [PlayHex](../../../apps/web/src/sheet/PlayHex.tsx) · [hex](../../../packages/domain/src/hex.ts) | Reusar entrada de alvo, identidade da origem e término. |
| Ataque Furtivo, Sopro e propriedades | Ataque especial, dados e requisitos visíveis na própria linha, com acionamento do rolador. [GearSheet](../../../apps/web/src/sheet/GearSheet.tsx) · [gear](../../../packages/domain/src/gear.ts) | Colocar modificadores na linha do ataque elegível. Compartilhar atalho de rolagem. |
| Forma, companheiro, familiar e invocação | Modal de seleção, dados condicionais da Fera, seção Criaturas, PV de cada perfil e limpeza por vínculo. [PlayWildShape](../../../apps/web/src/sheet/PlayWildShape.tsx) · [PlayCreatures](../../../apps/web/src/sheet/PlayCreatures.tsx) | Reusar o catálogo e cartão, com orçamento de DV, vínculo e controles pequenos. |
| Recursos e recuperação | PV, Mana, Sorte, Fadiga e Dados de Estudo com ajustes explícitos. Pausa e Descanso usam o estado comum. [PlayResources](../../../apps/web/src/sheet/PlayResources.tsx) · [sheet-tracking](../../../packages/domain/src/sheet-tracking.ts#L334) | Debitar no momento da ação já existente e preservar a manutenção manual por turno. |
| Cálculos e lembretes | Vantagens e reduções em Resistências, modificadores de perícia e movimento junto dos valores. [PlayDetails](../../../apps/web/src/sheet/PlayDetails.tsx) · [save-reminders](../../../packages/domain/src/save-reminders.ts) | Preferir o valor derivado de comportamento determinístico e anotações condicionais quando dependem do alvo. |
| Concentração e Arma Imbuída | Resolução confirma efeito, o estado mantém origem e entrega, e a arma mostra o vínculo elegível. [PlayConcentration](../../../apps/web/src/sheet/PlayConcentration.tsx) · [concentration](../../../packages/domain/src/concentration.ts) | Reusar ciclo de vida e expiração com chave de origem. |
| Calculadora, confirmação e rolador | Escolha de feitiço e Entrega, ajustes, resultado explícito, rolagem opcional e registro de consequências. [SpellDeliveryCalculator](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx) · [SpellCastReview](../../../apps/web/src/sheet/SpellCastReview.tsx) · [QuickDiceRoller](../../../apps/web/src/sheet/QuickDiceRoller.tsx) | Adaptar a revisão quando houver uma consequência persistente bem definida. |
| Ritual, equipamento e escolha de classe | Cadastro de criaturas, rituais de item, ajustes de inventário e revisão de escolhas de classe. [PlayRituals](../../../apps/web/src/sheet/PlayRituals.tsx) · [class-choices](../../../packages/domain/src/class-choices.ts) | Usar seletores e confirmações existentes para transações de classe que tenham custo estruturado. |
| Linhas expansíveis de regras | Habilidades e feitiços permanecem consultáveis e a lista distingue concessões já refletidas em Jogar. [PlayDetails](../../../apps/web/src/sheet/PlayDetails.tsx) | Manter situações pontuais na descrição e reaproveitar os controles genéricos. |

## 4–9. Avaliações individuais e interações

4. [Habilidades gerais](general.md).
5. [Habilidades ancestrais por ancestralidade](ancestries.md).
6. [Habilidades de classe por classe e nível](classes.md) · [Progressão, variantes e concessões](variants.md).
7. [Feitiços](spells.md).
8. [Formas, familiares, companheiros e invocações](creatures-interactions.md).
9. [Interações mecânicas](creatures-interactions.md#interações-entre-mecânicas).

## 10. Ordem de prioridade

| Prioridade | Total | O que revisar primeiro |
|---|---:|---|
| P0 · comportamento incorreto | 2 | Corrigir [Remédio Amargo](classes.md#classes-gunslinger-bad-medicine) e [Fibra](classes.md#classes-gunslinger-grit) no mesmo indicador de Ataques. A correção de rótulo, limiar e unidade pode usar a linha atual. |
| P1 · suporte de alto valor | 16 | Priorizar [Mira Letal](classes.md#classes-deadeye), [Metamorfose](spells.md#spells-polymorph), [Forma contínua](classes.md#classes-druid-beast-mode), [Força da Natureza](classes.md#classes-druid-force-of-nature), [Conjurar Fera](spells.md#spells-beast) e transações de recurso que precisam ser mantidas como um único registro. |
| P2 · refinamento útil | 58 | Completar lembretes no ponto de uso, ajustes de preparação, limites e indicações em Ataques e Resistências. A tabela mestra liga cada proposta ao seu registro e checkbox. |
| P3 · opcional ou dependente de decisão | 5 | Avaliar frequência e custo de interface para efeitos de duração ou uso esporádico. Registrar as interpretações antes de automatizar os dois casos inconclusivos. |
| N/A · manter a aplicação atual ou o texto | 256 | Preservar os valores já derivados, os controles genéricos que funcionam e as cláusulas cujo resultado depende da mesa. |

Os níveis de implementação vão de **0**, texto, a **5**, componente especializado. Nenhuma ocorrência precisa de nível 5 na primeira etapa. Para acumular mecânicas de um mesmo personagem, priorizar uma lista por seção e um único controle por estado. Para ações definidas por alvo, mostrar o lembrete apenas no ataque ou lançamento pertinente. Quando uma ação só vale para a forma ativa, usar a própria seção de forma.

## 11. Resolução deliberadamente manual

- Vantagem, Desvantagem e rerrolagem circunstanciais. O rolador e os controles de recursos já atendem ao teste.
- Alcance físico do alvo, cobertura, audição, percepção, iluminação, terreno, escolha de trajetória e objetos de cena. A mesa conhece a situação e usa Entrega e dimensões fornecidas pela ficha.
- Benefícios narrativos, interrogatórios, ilusões e rituais de ambiente. A duração pode ficar em Concentração quando aplicável.
- Resultado sobre outras fichas e criaturas da mesa. Jogar informa números e origem. A mesa aplica PV, condições, resistências e movimento aos alvos.
- Concessões fixas cujo resultado já integra o valor calculado. A linha da habilidade preserva a regra para consulta.

## 12. Decisões do proprietário e divergências de fonte

- [ ] **Hidrocinese.** Definir se a água criada permanece sempre ou se o conjurador escolhe sua permanência ao fim do efeito. As referências PT e EN registram a mesma contradição. [Feitiço](spells.md#spells-aqua).
- [ ] **Doador de Vida.** Decidir se o Clérigo nível 10 pode usar Reviver em quem já tem Fadiga 5. A cláusula de classe prevê retorno com Fadiga 4, enquanto o feitiço proíbe o alvo. [Doador de Vida](classes.md#classes-luminary-life-giver) · [Reviver](spells.md#spells-life).
- [ ] **Selvageria.** Confirmar a referência de níveis. A fonte de classe PT e EN e a ficha usam níveis 4/8. O Guia do Jogador em inglês afirma que o limite de DV cresce em 2/6/10. [Referência de classe](../../../packages/rulebook/src/class-reference.json#L478) · [Guia em inglês](../../../packages/rulebook/src/player-guide-en.ts#L226).
- [ ] **Alquimia de classe.** O texto inicial de Alquimia fala em 50 pratas por fórmula. A referência inglesa e a progressão calculam nível × 50 pratas e uma fórmula adicional a cada três níveis. Definir o texto que deve aparecer na entrada inicial para evitar leitura de teto permanente. [Alquimia](classes.md#classes-alchemy) · [Crescimento](../../../packages/domain/src/progress.ts#L101).
- [ ] **Graça Divina.** Indicar uma fonte para Exaltar, citado por Graça Divina e ausente do catálogo de 60 feitiços. A parte de Bênção é avaliável separadamente. [Graça Divina](classes.md#classes-revelator-holy-diver).
- [ ] **Preparo de Glifo/Imbuir e forma própria.** Confirmar se as ações diretas em Jogar representam um registro após resolução externa e quando a ficha deve oferecer a cobrança. Glifo tem custo de catálogo de 2 Mana. A interface e o teste atuais registram preparo com zero débito. [Interações](creatures-interactions.md#interações-entre-mecânicas).
- [ ] **Invocador.** Confirmar a exclusão de perfis Humanoides. O texto local da habilidade admite um Ser com DV até seu nível, enquanto o filtro de Jogar também exclui o tipo Humanoide. [Invocador](general.md#general-conjurer) · [Filtro](../../../packages/domain/src/player-creatures.ts#L17).

Cada registro de implementação ou correção tem sua própria aprovação em aberto.
