# Seletores do Vagabond Codex

## Inventário e migração

A auditoria de `apps/web/src` encontrou 68 ocorrências de `<select>` em 22 arquivos, uma implementação de `Select` do MUI na ficha e outra no demonstrador de componentes. Havia listas agrupadas com `optgroup` em rolagens da Mesa e importação de fichas da nuvem. A busca existia separadamente nos catálogos de cartões e em filtros de referência. Os menus de ações usavam MUI ou elementos de divulgação. O código da aplicação agora concentra `Select` e `Autocomplete` em `Selection.tsx` e não contém `select`, `option`, `optgroup` ou variantes nativas do MUI.

| Componente | Onde usar | Implementação |
| --- | --- | --- |
| Compacto | Atributos, valores numéricos, níveis, intervalos do rolador e escolhas curtas | `Selection` usa o `Select` do MUI. `SelectField` continua responsável por rótulos, valores iniciais e dados de randomização da ficha. |
| Semântico | Cores e símbolos de marcadores, estados, escolhas com pré-requisitos e tipos de dano | O mesmo seletor aceita ícones, texto auxiliar e opções desabilitadas. Reutiliza os ícones e as cores existentes. |
| Com busca | Listas longas de fichas, contas, formas de fera, rolagens e feitiços do Arquimago | `Selection` usa o `Autocomplete` do MUI. A busca é insensível a maiúsculas e acentos. As fontes agrupadas mantêm os cabeçalhos. |
| Filtro múltiplo | Facetas dos catálogos de cartões e categorias da transmutação | `ChoiceFilterMenu` usa itens `menuitemcheckbox` com marca de seleção. Permite marcar várias opções sem fechar o menu a cada clique. |
| Catálogo | Ancestralidades, classes, feitiços, habilidades, fórmulas e pacotes iniciais | `CatalogChooser` mantém cartões, regras completas, contagens de filtros, detalhes e confirmação. |

| Área | Consumidores revisados |
| --- | --- |
| Ficha e progressão | `PeopleSheet`, `MagicSheet`, `SpellPicker`, `PlayProgress`, seletores contextuais de perícia, recursos, familiar, forma selvagem e concentração |
| Magia | `SpellDeliveryCalculator` e `GmTacticalRange`, incluindo formas de entrega e opções da conjuração |
| Inventário e loja | `GearSheet`, `InventoryRecords`, `InventoryShop`, `MerchantTransmutation` e catálogos de equipamento |
| Referência e Bestiário | `RulesReference`, `ReferenceFilter`, `GmBestiaryLibrary` e filtros de perfis em `GmEnemies` |
| Mesa | `GmWorkspace`, `GmMap`, `GmMapOverlays`, `GmParticipants`, `GmClocks`, `GmDiceRolls`, `GmDruidPanel`, `GmTableLibrary`, `GmTacticalEvents`, `GmTacticalMovement` e `GmTacticalResolution` |
| Nuvem | `CampaignLibrary`, `HeroSharingDialog`, menus de conta e herói |
| Navegação e controles secundários | `SectionJump`, `ReferenceCategoryHeader`, menus de arquivos e exportação, seletor de prévia e demonstrador Neutral Owl |
| Dados | Ajustes de explosão do `QuickDiceRoller`, incluindo lista aberta por cima do rolador |

Os menus compartilham tipografia, superfície, borda, foco, opção selecionada, marca de seleção e scrollbar. Os seletores curtos mantêm altura compacta com mouse e alvos de toque maiores. A lista usa a janela visível como limite. O fechamento devolve o foco ao seletor, salvo quando a própria ação navega para outra seção. Valores de formulários nomeados continuam disponíveis no `FormData`. Campos com valor inicial respondem a `form.reset()` e campos controlados seguem seu estado externo.

## Controles nativos preservados

- **Arquivo.** Retratos, mapas e importações de JSON continuam usando a interface do sistema para escolher arquivos. Os gatilhos próprios da aplicação permanecem onde já existiam.
- **Cor livre da grade.** O seletor nativo de cor em `GmMapUnderlay` recebe uma cor arbitrária, enquanto as cores predefinidas de marcadores usam opções do seletor semântico.
- **Checkboxes, rádios, abas e botões.** Permanecem para marcações visíveis, escolhas binárias, seleção direta com poucas alternativas e ações. Isso inclui loja, treinamento, condições da ficha e preferências.
- **Menus de ações e links.** Menus da conta, exportação, ações da Mesa e navegação da Referência preservam a semântica de menu ou link. A navegação não altera um valor de formulário.

## Verificação

As capturas de menus abertos ficam em `test-results/selection-review/`. O teste `tests/e2e/selection-review.spec.ts` grava os arquivos quando `VAGABOND_SELECTION_REVIEW` aponta para o destino.

| Cenário | Capturas |
| --- | --- |
| Desktop, tema claro, português | [Valores numéricos](../../test-results/selection-review/desktop-light-numeric.png), [filtros múltiplos](../../test-results/selection-review/desktop-light-multiselect.png) e [busca em diálogo](../../test-results/selection-review/desktop-light-search-dialog.png) |
| Tablet, tema escuro, português | [Lista longa com rolagem](../../test-results/selection-review/tablet-dark-long-list.png) e [busca com ícones semânticos](../../test-results/selection-review/tablet-dark-search-dialog.png) |
| Celular, tema escuro, inglês | [Opção desabilitada](../../test-results/selection-review/mobile-dark-disabled.png) e [busca em diálogo com altura reduzida](../../test-results/selection-review/mobile-dark-search-dialog.png) |

`npm test` passou com 3.675 testes em 37 arquivos. Passaram a checagem de tipos e a compilação web. Foram verificados 140 cenários distintos de Playwright em rodadas de regressão, revisão visual e reexecuções direcionadas. Eles abriram menus reais na ficha, no Bestiário, na Mesa, na nuvem, na loja e no rolador, incluindo a resolução tática sem deslocar o mapa ou o inspetor. Uma verificação adicional com a compilação de produção abriu e selecionou uma opção por toque.

A revisão em Chromium usou teclado, simulação de toque e redução da altura do viewport. Essa redução simulou a área disponível com o teclado virtual. Leitores de tela e teclados virtuais em dispositivos físicos ficam fora dessa verificação.
