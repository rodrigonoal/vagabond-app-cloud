# Mesa ao Vivo · Correr e mapas maiores

No branch `vtt`, o jogador pode arrastar um peão autorizado assim que o Mestre libera o movimento. **Acompanhar** mostra o alcance e consome o saldo a cada soltura válida. **Livre** permite reposicionar o peão e guarda o registro do turno. **Novo turno** restaura o orçamento do peão selecionado.

## Regra em jogo

A edição Alpha 5 do livro-base, pp. 12–13, concede um Movimento extra igual à Velocidade do turno pela Ação Correr. Com Velocidade de 16 m e 8 m gastos, Correr aumenta o máximo para 32 m e deixa 24 m. O controle mostra o custo de uma Ação e o valor concedido antes do clique. Uma segunda declaração ordinária requer um novo turno ou correção pelo Mestre.

A Mesa do Mestre e a do jogador usam `gmParticipantMovement` e `gmDeclareRush`. O mesmo registro guarda percurso, gasto, ajustes do Mestre e o valor concedido. Trocar a modalidade muda a velocidade-base aplicável e mantém a mesma concessão em metros. O Mestre pode registrar ou desfazer Correr em **Ajustes de movimento**, e pode corrigir percurso, gasto ou velocidade adicional no mesmo painel. O movimento e a declaração passam pelo mesmo controle de autorização, revisões e recibos idempotentes.

- **Ira** e **Vigor incansável** permitem Correr com Fadiga 3 ou 4. A Velocidade do Bárbaro já inclui **Agressor**, quando presente na ficha. Inventário cheio, Caído, Atordoado e imobilidade impedem a declaração ordinária. As modalidades e imunidades de uma forma seguem a ficha da criatura.
- **Investida desarmada** mantém o custo de uma Ação e permite o ataque previsto na habilidade. A revisão do Alpha 5 (pp. 31, 35, 39, 64, 68 e 74) encontrou concessões de Ações adicionais e exceções à Fadiga. Ações adicionais e combinações extraordinárias podem ser resolvidas pelo Mestre com o ajuste de Velocidade adicional. Ataques, Conjuração e gasto de Ações continuam sob adjudicação da mesa.
- O Mestre habilita **Permitir Correr com uma Ação da criatura** para o peão apropriado. Conceder controle, por si só, permite deslocá-lo. Um companheiro comandado deve observar o custo de comando da habilidade (p. 64). O piloto autoriza Fagulha e Bruma nesse contexto. Junco tem movimento autorizado, com a decisão sobre Correr reservada ao Mestre.
- Alcance e prévias usam geometria pública. O Mestre resolve passagem, obstáculos e terreno desenhados. O jogador pode medir ou atravessar a posição de um marcador oculto sem descobrir seu conteúdo pela resposta do servidor.

## Encontros

Disponíveis no seletor **Encontro** da campanha local **Piloto · Mesa ao Vivo**. As imagens esquemáticas somam cerca de 90 kB e são exclusivas da fixture local.

| Encontro | Grade | Uso principal |
| --- | --- | --- |
| Galerias da Cisterna | 40 × 30 | Salas, portas, corredores, pilares, exploração e deslocamento diagonal |
| Várzea do Corvo | 50 × 40 | Espaço aberto, rio, Arco Curto, Feitiços, Correr e voo longo |
| Fortaleza da Vigia Partida | 30 × 25 | Ruínas, passagens, peão alongado a 90°, forma de Lagarto-Dragão Gigante e guardião Grande |

Lia, Nilo, Mara e Iara usam fichas derivadas do jogo. Nilo tem Companheiro animal e Fagulha está registrada em sua ficha. Fagulha, Bruma, Junco e os inimigos usam perfis do bestiário. Cada encontro inclui duas áreas publicáveis, uma área privada, um inimigo oculto e uma barreira oculta. O seletor do Mestre mantém o pátio original disponível para regressão. As três janelas abertas para o piloto mantêm as consultas ativas quando outro perfil recebe o foco, para simular três dispositivos no mesmo computador.

## Evidências

- [Ação Correr e custo](ui-review/live-table-rush/varzea-acao-correr.png) · [Correr após gastar parte da Velocidade](ui-review/live-table-rush/varzea-correr.png) · [Esfera de Combustão sobreposta às áreas publicadas](ui-review/live-table-rush/varzea-area-e-publicacao.png)
- [Deslocamento diagonal nas Galerias](ui-review/live-table-rush/cisterna-deslocamento.png) · [Companheiro com Correr no celular](ui-review/live-table-rush/cisterna-mobile-correr.png)
- [Forma da Druida no celular](ui-review/live-table-rush/fortaleza-druida-mobile.png) · [Peão alongado e rotacionado em arraste com zoom](ui-review/live-table-rush/fortaleza-pegada-rotacionada.png)

O roteiro tem três contextos autenticados em Chromium. O jogador usa 1280 × 900 no desktop e 390 × 844 na emulação de toque. Ele exercita Correr antes e depois do deslocamento, gasto parcial e diagonal, reposicionamento livre, troca de modalidade, alcance corpo a corpo, ataque à vista, área baseada num feitiço conhecido, perda de controle durante o arraste, recarga e movimento do Mestre durante o arraste do jogador. As prévias, os arrastes cancelados, a pinça e o pan enviaram zero comandos de movimento. As oito solturas aceitas geraram oito comandos.

O ajuste à tela permite selecionar destinos distantes. O voo de 40 m atravessou 20 quadrados numa única soltura. Na Cisterna, o zoom de cerca de 1,88× ampliou os quadrados de 8,8 para 16,5 px, com cerca de 23 colunas visíveis de uma vez. Pan e ajuste à tela deram acesso ao restante da grade. Mantivemos a câmera fixa durante o arraste. Deslocamentos que atravessam a área visível exigem ajustar à tela ou mover em trechos quando a pessoa prefere manter o zoom alto.

O navegador emulado suprimia o clique sintetizado após o pan. O botão **Ajustar mapa à tela** agora aceita o toque no fim do gesto, assim como o clique e a ativação pelo teclado. A verificação móvel usa emulação, e a latência de rede real varia conforme a conexão.

## Medições locais

Cada valor é uma amostra do roteiro, no Chromium e com três contextos autenticados. As medidas de prévia registram a primeira atualização visual observada após a entrada. As de rede registram a confirmação HTTP ou a chegada da mudança aos outros navegadores.

| Medida | Resultado |
| --- | ---: |
| Prévia de arraste normal e voo longo no desktop | 25 ms e 22 ms |
| Prévia do peão com corpo rotacionado de três quadrados | 24 ms |
| Prévia de arraste com toque | 41 ms |
| Atualização da Esfera com três áreas visíveis | 61 ms |
| Reexibição de 1.439 quadrados de alcance | 113 ms |
| Declaração de Correr em voo até exibir o alcance | 255 ms |
| Pinça e pan no celular, incluindo o gesto emulado | 147 ms e 86 ms |
| Confirmações HTTP dos dois deslocamentos medidos | 33 ms e 29 ms |
| Confirmação até atualização nos outros contextos | 1,69 s |
| Movimento do Mestre até ambos os jogadores | 1,97 s |

A grade quadrada usa um elemento com fundo CSS. O alcance usa uma célula por destino. A prévia de voo com alcance de 1.439 células levou 53 ms numa execução anterior. Estabilizar o alcance durante o arraste reduziu o trabalho de renderização dessa interação. A última execução mediu 22 ms com o mesmo número de células. O cálculo direto que desenha o raio público usa as mesmas distâncias que a confirmação do servidor. O cálculo do Mestre continua usando o terreno registrado. A atualização remota segue o intervalo de consulta de cerca de 2 s.

Passaram o build, os 3.303 testes da suíte Vitest, o roteiro de regressão do Pátio e o roteiro com os três mapas maiores. A suíte Vitest inclui 50 testes focados de geometria, assistência tática e integração da Mesa.
