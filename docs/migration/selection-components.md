# Seletores do Vagabond Codex

## Componentes em uso

Selection reúne Select e Autocomplete do MUI. CatalogChooser é a entrada dos catálogos de seleção com regras e facetas. ChoiceFilterMenu oferece as facetas do catálogo e filtros múltiplos em menus.

| Componente | Onde usar | Implementação |
| --- | --- | --- |
| Compacto | Atributos, valores numéricos, níveis, intervalos do rolador e escolhas curtas | `Selection` usa o `Select` do MUI. `SelectField` continua responsável por rótulos, valores iniciais e dados de randomização da ficha. |
| Semântico | Cores e símbolos de marcadores, estados, escolhas com pré-requisitos e tipos de dano | O mesmo seletor aceita ícones, texto auxiliar e opções desabilitadas. Reutiliza os ícones e as cores existentes. |
| Com busca | Listas longas de fichas, contas, formas de fera na Mesa e controles de rolagem | `Selection` usa o `Autocomplete` do MUI. A busca é insensível a maiúsculas e acentos. As fontes agrupadas mantêm os cabeçalhos. |
| Filtro múltiplo | Facetas dos catálogos de cartões e categorias da transmutação | `ChoiceFilterMenu` usa itens `menuitemcheckbox` com marca de seleção. Permite marcar várias opções sem fechar o menu a cada clique. |
| Catálogo | Ancestralidades, classes, feitiços, habilidades, fórmulas, pacotes iniciais e criaturas nos fluxos de Jogar | `CatalogChooser` mantém cartões, regras completas, contagens de filtros, detalhes e confirmação. |

| Área | Consumidores revisados |
| --- | --- |
| Ficha e progressão | `PeopleSheet`, `MagicSheet`, `SpellPicker`, `PlayProgress`, seletores contextuais de perícia, recursos, familiar, forma selvagem e concentração |
| Magia | `SpellDeliveryCalculator` e `GmTacticalRange`, incluindo formas de entrega e opções da conjuração |
| Inventário e loja | `GearSheet`, `InventoryRecords`, `InventoryShop`, `MerchantTransmutation` e catálogos de equipamento |
| Referência e Bestiário | `RulesReference`, `ReferenceFilter`, `GmBestiaryLibrary` e filtros de perfis em `GmEnemies` |
| Mesa | `GmWorkspace`, `GmMap`, `GmMapOverlays`, `GmParticipants`, `GmClocks`, `GmDiceRolls`, `GmDruidPanel`, `GmTableLibrary`, `GmTacticalEvents`, `GmTacticalMovement` e `GmTacticalResolution` |
| Nuvem | `CampaignLibrary`, `HeroSharingDialog`, menus de conta e herói |
| Navegação e controles secundários | `SectionJump`, `ReferenceCategoryHeader`, menus de arquivos e exportação |
| Dados | Ajustes de explosão do `QuickDiceRoller`, incluindo lista aberta por cima do rolador |

Os menus compartilham tipografia, superfície, borda, foco, opção selecionada, marca de seleção e scrollbar. Os seletores curtos mantêm altura compacta com mouse e alvos de toque maiores. A lista usa a janela visível como limite. O fechamento devolve o foco ao seletor, salvo quando a própria ação navega para outra seção. Valores de formulários nomeados continuam disponíveis no `FormData`. Campos com valor inicial respondem a `form.reset()` e campos controlados seguem seu estado externo.

## Controles nativos preservados

- **Arquivo.** Retratos, mapas e importações de JSON continuam usando a interface do sistema para escolher arquivos. Os gatilhos próprios da aplicação permanecem onde já existiam.
- **Cor livre da grade.** O seletor nativo de cor em `GmMapUnderlay` recebe uma cor arbitrária, enquanto as cores predefinidas de marcadores usam opções do seletor semântico.
- **Checkboxes, rádios, abas e botões.** Permanecem para marcações visíveis, escolhas binárias, seleção direta com poucas alternativas e ações. Isso inclui loja, treinamento, condições da ficha e preferências.
- **Menus de ações e links.** Menus da conta, exportação, ações da Mesa e navegação da Referência preservam a semântica de menu ou link. A navegação não altera um valor de formulário.

## Verificação

O teste de revisão pode registrar os menus abertos fora da árvore do projeto. Informe o diretório de saída pela variável VAGABOND_SELECTION_REVIEW. O cenário cobre teclado no desktop em português, listas longas com toque no tablet e busca curta no celular em inglês. [Cenários de revisão](../../tests/e2e/selection-review.spec.ts)

A regressão de catálogo também verifica a ordem de foco, facetas combinadas, seleção e reabertura das regras em desktop e celular. A compilação e os resultados mais recentes estão no relatório de limpeza. [Catálogo](../../tests/e2e/catalog-chooser.spec.ts) · [Limpeza e verificação](../deep-cleanup.md)
