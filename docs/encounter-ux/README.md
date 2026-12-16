# Refinamento do gerador tático

Abra **Gerar encontro** na Mesa. Em telas largas, a configuração distribui os grupos em duas colunas. Em telas estreitas, os grupos seguem em uma coluna. O modo escolhido determina quais opções aparecem. Ao usar um mapa existente, preserve o filtro de habitat e oculte as opções de criação da planta. Consulte a [comparação atual](../navigation-ux/README.md). Os controles segmentados mantêm os valores ao alternar de modo. Filtros, geometria e semente abrem em grupos independentes. O rodapé oferece **Gerar prévia** durante toda a configuração.

A prévia abre em uma etapa própria. **Ajustar configuração** mantém os valores e permite voltar à última prévia. O mapa começa enquadrado, com controles de zoom e navegação. O resumo reúne inimigos, PV, camadas de regeneração e nome do encontro. A ação de criar fica no rodapé.

## Comparação visual

A linha de base foi capturada no commit `fa9e215`, com a semente 63, orçamento de 36 PV e três protagonistas. A primeira versão reorganizou os campos e usou uma altura proporcional à janela para o mapa. A captura em notebook ainda cortava parte da grade. A iteração seguinte limitou a altura em telas baixas e comparou uma coluna com mapa e resumo lado a lado. Em desktop e notebook, a disposição lado a lado mostrou ambos na abertura. Em tablet e celular, o resumo ficou abaixo do mapa.

| Janela | Rolagem da prévia antes → depois | Mapa inteiro visível ao abrir | Clique até o mapa antes → depois |
| --- | ---: | :---: | ---: |
| Desktop 1440 × 940 | 476 → 0 px | Sim | 196 → 181 ms |
| Notebook 1024 × 640 | 522 → 22 px | Sim | 182 → 192 ms |
| Tablet 820 × 1024 | 421 → 235 px | Sim | 177 → 181 ms |
| Celular 390 × 740 | 399 → 363 px | Sim | 179 → 181 ms |

A variante de uma coluna exigiu 336 px de rolagem da prévia em desktop e 424 px em notebook. Antes, a ação de gerar começava abaixo da área visível no celular. Agora, gerar e criar ficam disponíveis em suas respectivas etapas nas quatro resoluções, com zero transbordamento horizontal e sem rolagem interna do mapa no zoom inicial. Em notebook e celular, a configuração completa ainda requer rolagem para chegar aos grupos inferiores.

Os tempos são amostras locais de uma execução por resolução. As duas versões retornaram 36 PV, grade de 14 × 10 e 16 elementos. As capturas e os JSON brutos estão no diretório local `test-results-tactical-ux-comparison`. A galeria `comparacao.html` inclui configuração, controles avançados, prévia e a variante de uma coluna. Com a Mesa local na porta 5191, `npx tsx scripts/gm-encounter-ux-comparison.ts after` reproduz as capturas finais. Use `before` na revisão de referência e `stacked` para a variante de uma coluna.

Uma repetição posterior no servidor de desenvolvimento levou de 1,47 a 1,50 s do clique ao mapa. Para separar a variação do navegador e do servidor do custo do gerador, foram executadas 12 chamadas alternadas por revisão em cada cenário no mesmo processo Node. A mediana ficou em 229 → 221 ms na sala e 493 → 468 ms na planta inundada. Composição, posicionamento e métricas foram idênticos ao desconsiderar a nova orientação. Os dados estão em `after-repeat.json` e `engine.json`.

## Validação

As simulações automatizadas no Chromium cobriram orçamento padrão, seleção manual, sala vazia, inimigos em mapa existente, terreno aquático, criatura obrigatória e excluída, inspeção, regeneração, preservação e criação. Também verificaram foco, teclado, Escape, retorno à configuração e mensagens de conflito e incompatibilidade aquática. As quatro suítes de navegador relacionadas passaram com 36 cenários na revisão da interface. A suíte do gerador foi repetida com a orientação final e passou com 7 cenários, incluindo a associação entre a frente exibida e a frente salva. O relatório dessa execução está em `playwright-generator.json` no pacote de capturas. O build de produção passou e os 3.317 testes Vitest passaram em 42 arquivos.

## Orientação e deslocamento

Cada participante recém-posicionado se volta para o centro do grupo adversário na direção cardinal mais próxima. A frente muda sem alterar as células ocupadas. Pinos preservados e participantes reaproveitados mantêm sua orientação. O modo **Só inimigos** prepara a lista e não posiciona peças.

A prévia e o avaliador usam a mesma busca de movimento. Água, escalada e terreno difícil ou mágico podem aumentar o custo de travessia conforme o modo de movimento e os talentos da ficha. Um teste reproduz o mesmo mapa inundado com e sem água e confirma que a inundação reduz o alcance a pé, mantém o custo do nado e produz, no avaliador, as mesmas células exibidas na sobreposição.