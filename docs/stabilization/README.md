# Escopo e estabilização

O Vagabond Codex serve à criação, progressão e uso de personagens e à preparação e condução de sessões de Vagabond. A fonte é o *Core Rulebook v3 Alpha 5*, com referências de página, identificadores estáveis, material suplementar identificado e decisões de mesa documentadas. A aplicação oferece português e inglês, tema claro e escuro, uso local e funções autenticadas.

## Escopo do produto

| Situação | Funcionalidade |
|---|---|
| Mantida | Criação e edição, progressão, ficha de Jogar, ataques e rolador contextual, magia e Concentração, uso de itens, alquimia, fabricação, Relíquias, formas, criaturas, sorteador de cartas, Guia, Referência, backups, exportações, conta, persistência local e biblioteca em nuvem, compartilhamento, Mesa, apresentação e referências do Mestre. |
| Aprovada com parte operacional aberta | Glifo e Imbuir originados de itens dependem da interpretação de preparo e acionamento por fonte. Dezessete resultados do d66 da Poção de Metamorfose dependem da mesa. O resultado de duas cores do Orbe é registrado manualmente. Os limites de temporários junto a Relíquias permanentes e ao ouro continuam documentados. |
| Substituída | As três ações simultâneas de Imbuir foram substituídas pelo preparo ou acionamento contextual. A bandeja deslocada do Rolador na revisão foi substituída pela posição compartilhada do Rolador. |
| Fora da entrega | Herbarium pertence à outra branch. Efeitos externos e as funções excluídas nas decisões de escopo continuam com os fluxos de mesa. |
| Temas | Ficha, Guia, Referência e Mesa usam as paletas claro e escuro do produto também em desenvolvimento. A apresentação usa a própria paleta claro/escuro. As capturas de revisão usam as rotas do produto. |

[Decisões mecânicas e casos manuais](../archive/mechanical-consolidation/README.md) · [Auditoria de escopo anterior](../archive/scope-audit.md)

## Responsabilidades e fronteiras

| Parte | Responsabilidade |
|---|---|
| Rulebook | Catálogos, textos bilíngues, referências, perfis, tabelas e identificadores. |
| Domain | Derivação do personagem, progressão e elegibilidade, recursos, perfis e dados de ataques, orçamento de Conjuração, efeitos, identidade de cópias, inventário, transações, formas, criaturas, geometria e validação de dados persistidos. |
| Web | Entrada e revisão de escolhas, apresentação, fluxos responsivos, leitura de regras e adaptação ao armazenamento e à API. O mesmo Rolador digital apresenta dados no contexto da ficha e da Conjuração. |
| Contracts, server e migrations | Contratos de API, autenticação, autorização, acesso a fichas, campanhas, arquivos e compartilhamento. PostgreSQL e o armazenamento privado mantêm as operações de nuvem. |

A interface pede confirmação para efeitos e gastos que dependem do jogador. As regras do domínio determinam custos, limites e modificadores. Permanecem manuais os alvos de fora da ficha, as decisões narrativas, gatilhos que dependem de terceiros e a passagem de tempo. O codec mantém backups Alpha 4 e formatos anteriores suportados, e os testes preservam rascunhos, efeitos por exemplar e a separação das fichas locais e de nuvem. [Derivação](../../packages/domain/src/character.ts) · [Magia](../../packages/domain/src/spell-calculator.ts) · [Transações](../../packages/domain/src/sheet-inventory.ts) · [Backup](../../packages/domain/src/backup.ts) · [Implantação](../migration/architecture.md)

## Mudanças verificáveis

- **Fabricar.** O botão do inventário aparece quando a carga inclui ferramentas de ofício e recursos para ao menos um item de catálogo. Itens alquímicos exigem ferramentas de alquimia. Para equipamento comum, o jogador confirma a adequação das ferramentas ou da oficina ao item. A quantidade e a contribuição de Mana por Artesão Arcano são validadas ao registrar. Ferramentas e materiais guardados fora da carga ficam fora do cálculo. O formulário de fabricação de Relíquia personalizada foi retirado. O botão de fabricação por fórmula segue o custo e as ferramentas da alquimia.
- **Imbuir.** O rodapé oferece **Preparar** e o texto **Registrar preparo manual** enquanto falta o preparo. Após o registro, a única ação primária é **Acionar preparo**. Se falta vincular a arma, a interface indica a ação em Concentração. O preparo registra o estado em uma ação, sem abrir o Rolador. A interface anterior exigia escolher Preparar e depois confirmar o preparo. A revisão do acionamento usa o Teste do ataque e confirma o custo aplicável.
- **Calculadora e Rolador.** A largura desktop continua em até 704 px. A altura segue o conteúdo, com altura controlada nos catálogos extensos. Ajustes ficam em uma faixa abaixo de feitiço e entrega. A inspeção continua em telas internas sob demanda. A resolução reaproveita diretamente o Rolador existente, incluindo a bandeja de resultados na coluna dos dados. A outra coluna mantém perícia, dificuldade, custo e resultados centrados.
- **Repositório.** Retirado o caminho de montagem da bandeja por portal, que só servia à revisão. A mesma interface do Rolador agora controla a posição do resultado. Retirada uma declaração duplicada de Vite da raiz. A configuração e o uso direto estão no workspace web. O lockfile mantém a versão resolvida para Vite e Vitest. Os arquivos de build continuam sendo produzidos pelo pipeline existente.
- **Testes.** A matriz de Conjuração ancestral tinha 22 cenários completos de navegador. Permanecem cinco representativos, incluindo Elfo com e sem Conjuração de classe, voz de Harpia, escolha e resistência do Infernal, afinidade concedida e resistência de um primordial. A matriz de 22 combinações continua em domínio/integração, cobre perícia explícita e padrão e verifica a ação após restaurar backup da Mesa. O mapa de fichas de todas as classes continua protegendo progressão e variantes de resistência. Os dois casos intermitentes do seletor de Mago mantêm a assertiva original. O auxiliar agora traz a opção para o viewport antes do clique. [Matriz de domínio](../../tests/gm-tactical-assistance.test.ts) · [Matriz de construção](../../tests/build-matrix.test.ts) · [Navegador](../../tests/e2e/session-play.spec.ts) · [Auxiliar de seleção](../../tests/e2e/selection.ts)

## Capturas e proporções

Capturas do navegador local na mesma personagem e viewport de 1440 × 900. As medidas são do papel do diálogo, arredondadas ao pixel.

| Fluxo | Antes | Depois |
|---|---|---|
| Congelar em Cone | 704 × 576 · [Captura](screenshots/before-spell-1440.png) | 704 × 450 · [Captura](screenshots/after-spell-1440.png) |
| Congelar com Imbuir, sem preparo | 704 × 576 · [Captura](screenshots/before-imbue-1440.png) | 704 × 354 · [Captura](screenshots/after-imbue-1440.png) |
| Revisão após rolar Congelar | 704 × 576 · [Captura](screenshots/before-cast-1440.png) | 704 × 507 · [Captura](screenshots/after-cast-1440.png) |

[Revisão no celular em tema escuro](screenshots/after-cast-390.png)

## Mapa de testes

| Camada | O que protege |
|---|---|
| Domínio | Cotas de Conjuração, dados, tabelas de progressão, perfis, criaturas, redução de dano e modificadores, incluindo os casos de borda que usam a mesma tela. [Ficha e classes](../../tests/build-matrix.test.ts) · [Calculadora](../../tests/spell-calculator.test.ts) · [Dados](../../tests/quick-roll.test.ts) |
| Catálogo | Fonte, identificadores, variantes, traduções e referências em equipamento, feitiços, talentos e pessoas. [Equipamento](../../tests/gear-source.test.ts) · [Magia](../../tests/magic-source.test.ts) · [Referências](../../tests/reference-coverage.test.ts) |
| Integração de jogo e persistência | Consumo e fabricação, efeitos e cópias, exportação, migração de backup, restauração e geometria da Mesa. [Equipamento](../../tests/equipment-integration.test.ts) · [Backups](../../tests/backup.test.ts) · [Mesa](../../tests/gm-tactical-assistance.test.ts) |
| API e conta | Sessões e convites, acesso a fichas e dados privados, revisão de conflitos, compartilhamento e salvamento por escopo. [Integração de servidor](../../tests/integration) · [Biblioteca no navegador](../../tests/e2e/cloud-library.spec.ts) |
| Componentes | Configuração apresentada pela Calculadora, consultas e escolhas ao usar os componentes. [Calculadora](../../tests/spell-calculator-sheet.test.tsx) · [Magia na ficha](../../tests/magic-sheet.test.tsx) |
| Navegador | Percursos completos de criação, avanço, preparação, resolução, consumo, recarga, exportação, restauração, conta e Mesa. [Suítes Playwright](../../tests/e2e) |
| Responsividade e visual | Layout, contraste, foco, idioma, navegação e seletores em dimensões diferentes. Duas capturas opcionais dependem de **UI_REVIEW_CYCLE** e também foram validadas em execução separada. [Revisão visual](../../tests/e2e/theme-review.spec.ts) · [Fluxos móveis](../../tests/e2e/mobile-refinement.spec.ts) |

## Histórico técnico

Os relatórios de auditoria registram o que foi investigado em cada etapa. A descrição atual do produto é este documento junto com o README da raiz. O material de fonte e as decisões aprovadas permanecem consultáveis nos relatórios. [Auditoria de equipamento](../archive/item-mechanical-audit/README.md) · [Decisões de Jogar](../archive/play-mechanical-audit/implementation.md) · [Baselines de implantação](../migration/baseline.md)

## Medições da árvore de trabalho

A tabela registra a rodada de estabilização da Calculadora, anterior ao ajuste de disponibilidade de **Fabricar**.

A linha de base funcional é a regressão completa anterior sobre o mesmo código de partida. Os dois casos de seleção de Mago falharam na rodada ampla e passaram isoladamente. O build e a contagem foram medidos antes desta rodada de edições. As linhas de produção contam TS, TSX, JS, MJS e CSS em fontes de web e pacotes. A contagem de testes inclui arquivos auxiliares e fixtures. Catálogos JSON, documentos, binários, dependências instaladas e saídas geradas ficam fora dessas duas contagens em ambas as revisões. [Regressão de partida](../archive/mechanical-consolidation/README.md)

| Medida | Antes | Depois |
|---|---:|---:|
| Arquivos de produção | 320 | 320 |
| Linhas de produção | 53.432 | 53.451 |
| Arquivos de teste e apoio | 89 | 89 |
| Suítes Vitest / Playwright | 40 / 37 | 40 / 37 |
| Linhas de teste e apoio | 26.391 | 26.411 |
| Casos Vitest | 3.716 | 3.716 |
| Casos Playwright | 402 | 385 |
| Vitest, um worker | 141,79 s | 137,93 s |
| Playwright, três workers | 23,6 min | 21,3 min |
| TypeScript | 38,36 s | 31,74 s |
| Build local completo | 39,08 s | 49,47 s |
| Saída web, bytes totais | 5.282.739 | 5.284.013 |
| Dependências declaradas | 42 | 41 |
| Entradas resolvidas no lockfile | 377 | 377 |

O build final concluiu com os mesmos 3.171 módulos transformados. O aviso de chunks grandes permanece concentrado na interface e na exportação PDF já separada. A saída cresceu 1.274 bytes. Os tempos foram coletados no mesmo workspace, com verificações concorrentes, e descrevem as execuções observadas. O teste navegado na compilação confirmou que um lote fora da carga não entra na busca nem no débito, que o item fabricado persiste e que Preparar registra Imbuir sem abrir a rolagem.

As medidas e os resultados acima registram a rodada anterior. A auditoria que removeu as entradas de tema experimentais, revisou o bundle e consolidou os testes está no relatório de limpeza. [Limpeza e verificação](../deep-cleanup.md)

## Resultado da regressão

- **Vitest** · 3.716 testes aprovados em 40 arquivos.
- **Playwright** · A linha de base teve 398 aprovados, duas falhas intermitentes e duas capturas opcionais. A regressão final teve 383 aprovados e zero falhas. Os dois casos do seletor de Mago passaram. A matriz ancestral foi consolidada, com 17 percursos repetidos a menos no navegador e a matriz completa ainda em domínio/integração.
- **Capturas opcionais** · Os dois casos que a execução padrão pula também passaram, em uma execução de 57,1 s com a opção visual habilitada.
- **TypeScript e build** · Ambos concluíram com Node.js 24. A instalação a seco confirmou a consistência dos manifests e do lockfile.
- **Ajuste de Fabricar** · O build, os 3.716 testes Vitest e sete cenários de navegador passaram após a mudança. Os cenários cobrem ausência de ferramentas, estoque fora da carga, consumo do último lote, contribuição de Artesão Arcano e Encantar. [Equipamento](../../tests/e2e/equipment-integration.spec.ts) · [Fórmulas](../../tests/e2e/session-play.spec.ts)

## Limites da verificação

A regressão de navegador usa Chromium. As telas de referência, a Calculadora e o Rolador foram exercitados nas duas paletas do produto. Os fluxos de conta, compartilhamento e de restauração legada incluíram autenticação, API e banco isolados. A verificação ocorreu localmente, com armazenamento de teste para imagens e sem implantação. [Ensaio de restauração](../../tests/e2e/campaign-rehearsal.spec.ts) · [Testes de autenticação](../../tests/integration/better-auth.test.ts)
