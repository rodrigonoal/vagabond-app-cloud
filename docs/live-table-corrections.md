# Mesa ao Vivo · Correções após o teste contínuo

A rodada de verificação usou Mestre e dois jogadores autenticados, Chromium de desktop a 1280 × 900 e toque emulado a 390 × 844. O cenário passou pelas Galerias da Cisterna, pela Várzea do Corvo e pela Fortaleza da Vigia Partida. A prova de terreno isolou o vau, a parede pública, a estrutura sem regras publicadas e a parede privada em uma mesma grade. [Relatório de referência](live-table-stress.md)

| Problema reproduzido | Comportamento após a correção |
| --- | --- |
| O painel subia 81,5 px durante o arraste de Fagulha. A linha da prévia e a linha enviada divergiam. | O painel mantém o estado durante o gesto. A posição é registrada na prévia montada no mapa. A soltura valida essa posição e a revisão do peão antes de enviar o comando. Uma mudança de geometria, permissão, modalidade ou terreno durante o gesto pode cancelar a operação. O deslocamento da câmera pelo próprio gesto é incorporado à prévia. |
| O vau indicava custo dobrado, mas o servidor cobrava a distância normal. Uma parede publicada aceitava a soltura. | A travessia de uma casa dentro do vau cobrou 4 m. A parede pública bloqueou a prévia e o destino. Duas casas de terreno sem regras publicadas custaram 4 m. O modo Livre continua sem consumo de saldo. |
| A ficha de outro herói ou a criação de personagem abria no lugar da ficha do peão. O retorno perdia a seleção. | O cabeçalho abre a ficha vinculada ao peão autorizado. Fagulha abriu Nilo e continuou selecionado ao voltar à Cisterna. A posição, o zoom e o saldo vêm da vista salva e da cena autorizada. Peões sem vínculo só ganham contexto após uma seleção válida. |
| A identidade da rolagem dependia da seleção sem aviso no rolador. | O rolador mostra o personagem vinculado ou informa que a rolagem está sem personagem. Com Lia selecionada, o histórico da campanha registrou a ficha de Lia. |
| A transformação devolvia 409, fechava o diálogo e deixava a mesa em conflito. | O diálogo manteve a escolha. Depois que o movimento de Iara foi aceito, o Mestre recebeu o estado atualizado e reaplicou a forma. O novo corpo foi recalculado a partir da posição aceita e conservou o gasto. |
| A prévia de ataque impedia arrastar o peão. | O arraste intencional muda para movimento ao terminar. A alça da área move apenas a prévia, Escape cancela o gesto, e arrastar o fundo navega pelo mapa. |
| Reabrir exigia repetir publicação e atribuição. | **Reutilizar publicação anterior** carrega uma proposta para o encontro, sujeita à revisão e à aprovação do Mestre. Controles dependem de vínculo vigente e instância de peão. Imagens e áreas são conferidas contra as instâncias antes de aparecerem na proposta. |
| Na borda ampliada, um arraste de mouse parava no limite da vista. | A borda do mapa ampliado desloca a câmera durante o arraste de mouse. O movimento da câmera para ao sair da borda e a interação permanece local até a soltura. No toque, pinça, pan e ajuste à tela continuam explícitos. |

## Regras aplicadas

A prévia e o comando usam `gmTerrainAt` e `gmTraceMovement`, as funções de terreno e trajetória da Mesa do Mestre. Cada soltura declara um trecho reto com a pegada original. Desvios são compostos como movimentos parciais. O traçado considera modalidade, Passos Leves, rastejo, Correr e a pegada, e usa apenas objetos com regras de terreno publicadas. Bloqueios e ocupação que a projeção pública não descreve ficam a cargo do Mestre. O servidor confere o destino, o saldo, a permissão e as revisões dentro da gravação existente. [Regras compartilhadas](../packages/domain/src/gm-movement.ts) · [API](../packages/server/src/live-table.ts)

A transformação é gravada com a revisão conhecida. Em caso de conflito, a interface lê o encontro mais recente, mantém a escolha e pede que o Mestre reaplique a forma sobre a nova posição. A reaplicação verifica a elegibilidade, as dimensões e a nova sobreposição com paredes do mapa do Mestre. [Fluxo de gravação](../apps/web/src/cloud/campaign-desk.ts) · [Controles da forma](../apps/web/src/sheet/GmDruidPanel.tsx)

## Medições locais

O arraste mede do evento de ponteiro até o quadro que exibiu a prévia. A confirmação mede o término do pedido HTTP. A propagação mede da confirmação até a posição aparecer para o outro jogador. As amostras atuais têm menos de 20 observações por linha. A coluna do ensaio mostra mediana e máximo observado. Os percentis do teste inicial são os registrados na rodada de referência. [Amostras e contagens](ui-review/live-table-corrections/medicoes.json)

| Medida | Referência anterior | Ensaio após a correção |
| --- | --- | --- |
| Prévia no desktop | 20,0 ms mediana, 23,6 ms p95 | 21 ms mediana, 36 ms máximo · n = 7 |
| Prévia no celular | 18,3 ms mediana, 29,6 ms p95 | 16,5 ms mediana, 23 ms máximo · n = 4 |
| Confirmação no desktop | 15,3 ms mediana, 30,3 ms p95 | 20,8 ms mediana, 25,8 ms máximo · n = 7 |
| Confirmação no celular | 19,9 ms mediana, 31,4 ms p95 | 17,6 ms mediana, 30,6 ms máximo · n = 4 |
| Desktop até o outro jogador | 1,63 s mediana, 2,02 s p95 | 1,85 s mediana, 1,88 s máximo · n = 7 |
| Celular até o outro jogador | 89 ms mediana, 2,02 s p95 | 1,83 s mediana, 2,33 s máximo · n = 3 |
| Volta da ficha | 335 ms mediana | 218 ms mediana, 257 ms máximo · n = 2 |
| Pintura do alcance no mapa de 50 × 40 | 1.439 destinos. Uma tarefa de 71 ms na transição | 1.439 destinos. 86 ms mediana e 131 ms máximo do clique ao quadro · n = 3 |
| Corpo de resposta da mesa do Mestre | 24 corpos. 32.863 B mediana, 33.449 B p95. 769 KiB no total | 15 corpos. 32.655 B mediana, 33.026 B máximo. 477 KiB no total |

- **Posição e gasto.** O arraste emulado de Fagulha com o painel recolhido moveu o mapa 0 px. Prévia, pedido HTTP e posição aceita tiveram coluna 10 e linha 6, com numeração a partir de zero. O gasto foi 30,414 pés, ou 12,17 m, com saldo de 19,83 m. O ensaio repetiu arrastes parciais com o painel recolhido e expandido, além de cancelamento por mudança do tamanho da janela e revogação. [Fagulha e Correr](ui-review/live-table-corrections/cisterna-mobile-correr.png) · [Pegada na Fortaleza](ui-review/live-table-corrections/fortaleza-pegada-rotacionada.png)
- **Terreno e ferramentas.** O navegador verificou custo, saldo e deslocamento sobre o vau e a passagem bloqueada. O teste confirmou a travessia das duas casas com conteúdo reservado sem custo adicional. A manipulação da área e a navegação pela borda terminaram sem gravar movimento. [Vau publicado](ui-review/live-table-corrections/inspecao-terreno-publicado.png) · [Parede bloqueada](ui-review/live-table-corrections/passagem-publica-bloqueada.png) · [Prévia de área](ui-review/live-table-corrections/varzea-area-e-publicacao.png)
- **Transformação.** O teste reteve o PATCH do Mestre, aceitou Iara em (13, 18), liberou o PATCH antigo e verificou o pedido de reaplicação. O corpo voltou à forma original em (14, 19), a âncora recalculada para o centro preservado. O registro manteve os 5 pés gastos na jogada aceita. [Reaplicação no diálogo](ui-review/live-table-corrections/fortaleza-transformacao-conflito-reaplicar.png)
- **Contexto e preparação.** O retorno de Fagulha restaurou o mesmo peão e a mesma posição após consultar Nilo. A reabertura da Fortaleza levou quatro ações no Mestre, incluindo abrir o diálogo, reutilizar, confirmar e liberar o movimento. A abertura manual da Fortaleza havia exigido 30 interações. O ensaio inicial contou 18, 27 e 30 para as três cenas. [Ficha e retorno](ui-review/live-table-corrections/cisterna-retorno-ao-peao.png) · [Atribuição no rolador](ui-review/live-table-corrections/dados.png) · [Proposta de publicação](ui-review/live-table-corrections/fortaleza-reutilizacao-publicacao.png)
- **Rede.** A rodada inicial registrou 122 consultas à lista e 136 à sala, incluindo entradas e transições. No intervalo ativo do novo ensaio, dois jogadores fizeram 55 consultas à sala e zero à lista, inclusive ao recarregar e ao voltar da ficha. A lista voltou nos intervalos entre encontros. São janelas e quantidades de jogadas distintas. Os totais de carga do Mestre não medem ganho por resposta. Os corpos observados ficaram próximos de 32 KiB por consulta.
- **Propagação.** O transporte continua condicional. Um jogador que também faz um comando costuma forçar a leitura da cena antes do próximo ciclo nominal. As amostras sequenciais no celular desta rodada tiveram a propagação mais lenta que a mediana da rodada inicial.

O build de produção passou. O Vitest passou 3.330 testes em 43 arquivos. O Playwright passou quatro cenários de Mesa ao Vivo e formas do Druida, e repetiu a travessia pelas três cenas maiores com coleta adicional. [Casos de navegador](../tests/e2e/live-table.spec.ts) · [Integração da Mesa ao Vivo](../tests/integration/live-table.test.ts)

## Preservação e limites

A descoberta pausa enquanto a aba observa um encontro. O navegador guarda somente o identificador da última sala por conta na aba. A consulta da cena valida a associação e as concessões em cada retorno. A descoberta volta quando o encontro termina, o acesso expira ou o jogador escolhe trocar de encontro.

O Mestre ainda recebe a mesa completa na reconciliação. A revisão é compartilhada com outras alterações da campanha. Aplicar apenas uma posição sem comprovar que as revisões intermediárias contêm exclusivamente movimentos pode ocultar mudanças concorrentes. Os tamanhos registrados são corpos HTTP observados no ensaio local.

A alça foi exercitada com mouse. A câmera foi exercitada com mouse e toque emulado. Um novo arraste após cancelamento é necessário quando muda a transformação da grade de maneira externa ao gesto. O piloto continua temporário, com três contas separadas e as quatro cenas de demonstração. [Como abrir o piloto](live-table-local.md)
