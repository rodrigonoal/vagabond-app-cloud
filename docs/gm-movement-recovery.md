# Movimento e recuperação da mesa

A base local `37976fcd` restaura a árvore de `5fdae710`, com `apps` e `packages` iguais aos de QA `c05518e6`. O código do jogo usado no ensaio está em `bb045b6a`. A versão usa Three.js 0.187, WebGL 2 e o tabuleiro nativo. O ensaio fica em um contexto descartável, sem acesso ao backend.

## Incidente confirmado

Em uma mesa com um herói, pressione a peça em (5,6), mova uma coluna à direita, tire o foco da janela e solte o botão. O replay de produção `probe 101` gravou (6,6) após a perda de foco. A mesa aceitava a soltura depois da interrupção. Escape também não percorria a mesma limpeza da prévia do Three.js. O replay corrigido mantém (5,6) para perda de foco, Escape e cancelamento. Uma soltura válida produz (6,6).

A origem do relato de encerramento do processo permanece desconhecida. Uma perda simulada de contexto, uma exceção de desenho e um encerramento espontâneo são eventos diferentes. O ensaio não mede memória de vídeo.

## Caminho da ação

1. `main.tsx` e `navigation.ts` encaminham a mesa local para `App`. A entrada autorizada da nuvem continua separada. `GmMap.tsx` e `gm-picking.ts` encontram botões de peças na pilha de elementos do navegador. A captura fica com o botão inicial. A seleção de cenário protegido continua separada.
2. `gm-drag-owner.ts` arbitra a posse do ponteiro e cancela o quadro pendente em cada saída. A projeção inversa usa a grade CSS e o relevo antes de `gmCellAt`. O caminho mantém as amostras em ordem para `gmDragWaypoints`. A prévia livre usa a última por quadro. Para uma figura isolada em grade quadrada o deslocamento nativo não altera o posicionamento confirmado usado pela iluminação e pela composição. Grupos, objetos e hexágonos mantêm suas prévias próprias.
3. Na soltura, as coordenadas são lidas de novo. Clique em célula e teclado passam pelo mesmo `move`. `gmTranslateMarkers`, `gmReliefMove`, `gmRecordManualMove` e `gmTravelRoute` mantêm o custo, a correção pelo mestre e o percurso. O grafo de `gm-path.ts` visita âncoras do tabuleiro limitadas pelo orçamento, com predecessores de custo menor. Não há raycast de cenário neste caminho.
4. `GmWorkspace.tsx` aplica a edição no histórico do encontro. A gravação local usa um efeito de layout, antes da pintura da atualização confirmada. `local-record.ts` compara a revisão lida com a atual. A cópia anterior gira apenas para registros decodificados e depende de cota disponível. O fechamento antes da execução do manipulador ou uma falha de armazenamento ainda pode perder a ação.
5. Na nuvem, o cache de rascunho espera 350 ms e a gravação espera 1.400 ms sem novas alterações. O editor só inicia outra gravação depois que a anterior terminou. `campaign-desk.ts` conserva a identidade de tentativas pendentes e exige a próxima revisão. O cache não confirma a gravação remota. Uma saída forçada antes da confirmação ainda pode perder alterações.
6. `GmPresentation.tsx` projeta apenas a cena pública e envia cenas ou diferenças revisionadas por BroadcastChannel. O receptor ignora revisões antigas e solicita uma cena quando falta a base. `Battlefield.tsx` monta um único `World3D` por visualização. A composição aplica a prévia nas peças, sombras e luzes carregadas antes de `renderer.render`. A métrica termina no envio ao renderizador. O monitor pode exibir o quadro depois.

## Como recuperar

- Se a peça ficar presa, pressione Escape e tente pegá-la de novo. Se a alteração já foi aceita, use Desfazer.
- Em caso de perda do WebGL, a mesa cancela a prévia, suspende os quadros e espera a restauração do navegador. Após falha ou oito segundos sem restauração, escolha **Reabrir mapa**. A segunda opção reduz antialiasing, densidade de pixels e sombras para essa tentativa. A ficha e os controles externos ao mapa permanecem disponíveis.
- Após fechar a aplicação, abra a mesma mesa e o mesmo perfil. Se o registro local for inválido e houver uma cópia anterior legível, **Recuperar sessão** restaura essa cópia. Uma alteração concorrente impede a gravação. Se faltar espaço, baixe um backup antes de sair. Imagens que já foram excluídas do armazenamento não podem ser reconstruídas pelo histórico.
- Na nuvem, aguarde a indicação de campanha salva. Em conflito, preserve o rascunho e confira a versão remota. Não importe uma cópia antiga por cima de uma revisão mais nova.

## Reprodução local

Use Node 24, dependências do lockfile e o Chromium do Playwright. Cada execução grava os últimos passos e um relatório em `test-results/movement/`. O watchdog é externo ao processo da página. Uma expiração conta como falha.

```powershell
npm run build
node --import tsx scripts/gm-replay.mjs probe 101
node --import tsx scripts/gm-replay.mjs short 303
node --import tsx scripts/gm-replay.mjs switch 409
node --import tsx scripts/gm-replay.mjs packets 191
node --import tsx scripts/gm-replay.mjs control 238
node --import tsx scripts/gm-replay.mjs soak 731
```

Para desenvolvimento, use `$env:GM_DEV='1'` antes de uma execução. Para uma ocorrência real, abra a mesa com `?gmTrace=1` e execute `copy(JSON.stringify(window.gmTrace()))` no console do Chromium enquanto a janela ainda responde. O diagnóstico guarda em memória até 512 eventos e 2.048 amostras por série. Não registra nomes, posições, fichas, tokens de acesso ou conteúdo de mapas. Os contadores de recursos descrevem os objetos pertencentes à vista e os relatados por Three.js. Um processo encerrado não consegue exportar esse histórico.

## Resultados locais

Windows 11 Home 10.0.26300, Node 24.23.0, Chromium 159.0.8154.6 sem interface, 1440 × 960 em DPR 1. WebGL 2 com ANGLE e Direct3D 11 na Intel UHD Graphics 0x9A60. O navegador reportou aceleração por hardware. Os replays abaixo usaram a compilação de produção e uma segunda janela de apresentação. O caso de interrupção também passou em desenvolvimento.

| Replay | Válidos | Recusados | Cancelados | Duração total | Verificação |
| --- | ---: | ---: | ---: | ---: | --- |
| soak 731 | 714 | 102 | 204 | 1.807,74 s | 1.800,01 s contínuos de ações |
| switch 409 | 14 | 2 | 4 | 65,96 s | 50 trocas de encontro |
| packets 191 | 14 | 2 | 4 | 15,32 s | Atraso, duplicação, desconexão, retomada, DPR 1,5 e recarga da projeção |
| lit 731 | 14 | 2 | 4 | 14,99 s | Perda e restauração forçadas do contexto e duas trocas |
| control 239 | 28 | 4 | 8 | 67,34 s | 30 s parado e 30 s em movimento |
| control 238 | 28 | 4 | 8 | 69,89 s | Mesmo controle com outras janelas e testes em execução |

Cada tentativa da sequência consulta a posição nas duas janelas, a gravação local, a liberação do arrasto e o número de solicitações de movimento e de gravação. As canceladas e recusadas geraram zero solicitações e zero gravações. No ensaio longo, a recontagem das 1.020 ações alternando entre as colunas 5 e 6 somente nas válidas terminou em (5,6), igual à projeção e ao registro final. Não houve falha, expiração, fechamento inesperado ou travamento persistente nesses replays. A comparação da projeção usa os marcadores do DOM. Não é uma comparação de pixels.

### Tempos em milissegundos

Cada grupo mostra p95, p99 e máximo. A prévia mede da última amostra de entrada ao envio do desenho. O intervalo usa dois envios sucessivos no mapa animado. Nenhum dos dois mede o instante da exibição física.

| Condição | Prévia | Intervalo de quadros |
| --- | --- | --- |
| Controle isolado em movimento | 32,4 / 42,8 / 53,5 | 19,4 / 53,9 / 84,6 |
| Movimento nos 30 minutos | 37,0 / 63,0 / 141,8 | 20,0 / 45,2 / 255,4 |
| Controle com carga concorrente | 79,3 / 127,1 / 129,0 | 56,4 / 94,5 / 236,0 |
| Cena com recuperação forçada e trocas | 34,2 / 51,8 / 51,8 | 48,5 / 125,1 / 827,1 |

No controle isolado, o tempo de tarefas da página do mestre medido pelo CDP foi de 5,71 s em repouso e 9,69 s em movimento. A amostra de quadros em repouso inclui inicialização e registrou 20,9 / 33,9 / 781,3 ms. O controle em movimento cumpriu os dois p95. No ensaio longo o intervalo p95 ficou no limite de 20 ms e um intervalo chegou a 255,4 ms sem causa determinada. Nenhuma prévia medida durou tanto. Sob concorrência os dois p95 excederam o alvo. A medição com perda voluntária de contexto inclui a suspensão do desenho.

Entre o aquecimento e o fim dos 30 minutos, cada janela manteve um canvas, um contexto, um observador, 12 ouvintes instrumentados, um quadro agendado e três alvos de renderização. A mesa manteve 11 geometrias e 14 programas, com 68 texturas no início e 67 no fim. A apresentação manteve 9 geometrias, 11 programas e 67 texturas. Os uploads da mesa ficaram em 69 e os da apresentação em 54. A estimativa de heap da mesa passou de 113,94 para 114,53 MB. Não há evidência de crescimento contínuo nesses contadores. Não houve leitura direta de tempo da GPU ou VRAM.

### Cobertura e limites

Passaram 82 testes de integração, 43 testes focados, lint, tipos e build. Os seis testes de recuperação em navegador cobrem clique e arrasto, custo e desfazer, recarga, restauração de cópia anterior, duas entradas de toque, interrupções, falha de desenho, ponte, escada, chuva, tocha e gravações simuladas. A segunda gravação espera a anterior, e o teste de erro HTTP 503 verifica o reenvio com a mesma chave e revisão antes da próxima. Nove testes da mesa Three.js passaram na rodada inicial. A comparação de luz em desenvolvimento excedeu 150 s. As 72 variantes passaram em 10,1 s com o worker de produção. A suíte ampla também tem 22 falhas reproduzíveis em `tests/marionette.test.ts` sobre o pulso em poses de duas mãos. Não houve mudança na arte.

O foco, a visibilidade e a troca de densidade foram simulados. Não houve teste em telefone físico, troca real de monitor, servidor remoto ou encerramento espontâneo pelo driver. Não se esgotaram as combinações de voo, obstáculos, pontos de seleção do corpo, bloqueio de cenário, efeitos individuais, exclusão e diálogos durante o arrasto. O fechamento informado pelo mestre continua sem diagnóstico conclusivo.
