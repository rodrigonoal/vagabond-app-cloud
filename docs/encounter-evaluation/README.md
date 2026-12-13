# Preparação tática e leitura do mapa

Os resultados numéricos históricos abaixo antecedem a troca para TL e descrevem o antigo corpus de PV. Consulte o [relatório de combate e TL](../combat-ux/README.md) para a validação atual.

Na **Mesa do Mestre → Encontros → Gerar encontro tático**, escolha o ambiente e informe um orçamento máximo de ameaça (TL) ou selecione criaturas do Bestiário. A semente e os parâmetros reproduzem a proposta. O orçamento soma o TL impresso das variantes escolhidas. Arquétipo, família, habitat, criatura obrigatória, exclusões e quantidade restringem a composição.

A prévia usa o mapa da Mesa do Mestre. Você pode criar a planta, acrescentar só uma lista de inimigos a uma cópia do mapa atual ou gerar o encontro completo. **Regenerar** troca uma camada por vez. No inspetor da prévia, **Preservar na geração** mantém o elemento selecionado. **Criar novo encontro** salva uma preparação restaurável em um encontro editável.

**Inspecionar mapa** habilita a consulta de células, regiões, peões e áreas marcadas. Em **Elementos nesta posição**, escolha o terreno sob uma criatura ou um marcador. Para comparar custos, selecione um participante no mapa e depois inspecione o terreno. **Esc** ou o botão de fechar retorna à movimentação normal. A legenda usa os mesmos ícones e padrões do mapa. Uma parede, barreira e obstáculo sólido compartilham o bloqueio implementado pelo motor e têm representações distintas. Bandeiras marcam a preparação.

Na projeção local e na Mesa ao Vivo, a inspeção usa somente os dados publicados. Na Mesa ao Vivo, o Mestre aprova a presença do elemento na sala e, separadamente, pode marcar **Publicar propriedades do terreno** no editor do objeto. O inspetor usa o modo conhecido da criatura controlada. A mesa arbitra a aplicação durante o jogo. [Preparação tática](../../apps/web/src/sheet/GmEncounterGenerator.tsx) · [Inspetor compartilhado](../../apps/web/src/sheet/GmMapInspector.tsx)

## Auditoria da revisão de referência

A revisão local `45abefb` já possuía cálculo de abertura ofensiva, terrenos registrados, colisão, corpos, movimento dividido, Correr, modos especiais, alcance, Zonas e salvamento de preparações. O gerador antigo usava quatro opções de terreno, composição manual, um worker e uma prévia própria. O Bestiário fornecia PV, espécies, tipos, variantes, Threat e ações. A geração por orçamento, os padrões geométricos, a legenda semântica e a inspeção sobreposta foram acrescentados. O cálculo de terreno utilizado pela assistência foi exposto como função de consulta para o inspetor. [Regras Alpha 5 auditadas](../gm-movement-generation.md) · [Endpoint de geração](../../packages/server/src/tactical-generation.ts)

O endpoint gera o rascunho a partir de dados validados. O comprimento de referência continua em 1,35, 2,25, 3,25 ou 4,5 movimentos da mediana dos protagonistas. A composição e a geometria usam fluxos derivados da semente. A busca compara até sete plantas e aplica o juiz nativo de abertura a até três candidatas, ou duas quando há mais de doze participantes. O limite de entrada é oito protagonistas, 24 inimigos e 30 × 30 células. A seleção e o inspetor usam o mapa já carregado. [Sementes e mutações](../../packages/domain/src/gm-tactical-draft.ts) · [Composição](../../packages/domain/src/gm-enemy-composition.ts) · [Presets](../../packages/domain/src/gm-encounter-layout.ts)

## Ciclos de avaliação

| Ciclo | Evidência | Alteração avaliada |
| --- | --- | --- |
| Referência | [32 casos anteriores](baseline.json) | Medida anterior às mudanças de composição, servidor, geometria e apresentação. |
| Primeira implementação | [Primeiro corpus](iteration-1.json) | O principal gargalo estava na movimentação. As margens aquáticas falhavam com alguns corpos grandes. A galeria mostrou legendas repetidas em grandes regiões de água e paredes segmentadas. |
| Subida a partir da melhor candidata | [Segundo corpus](iteration-2.json) | As mutações passaram a se orientar pela candidata corrente. Aproximações perto de passagens foram testadas, a largura da margem passou a considerar o corpo, e a triagem descartou trajetos irrelevantes à abertura. No mesmo corpus, os resultados aceitos subiram de 969 para 973. A maior latência caiu de 5,95 s para 2,36 s. Rótulos automáticos de regiões foram reduzidos e o padrão de água foi uniformizado. |
| Ajuste de salas simples | [Terceira amostra](iteration-3.json) | A frequência de plantas vazias em sala simples e campo aberto motivou o ajuste de que a ausência de obstáculos, com superfície automática, pode oferecer piso completamente livre. |
| Validação reservada | [Resumo final](final-summary.json) · [32 comparações pareadas](paired-benchmark.json) | 200 seeds de desenvolvimento e outras 800 reservadas, com os mesmos critérios. |

Na validação final, 966 de 1.000 seeds foram aceitas, incluindo 771 das 800 reservadas. Houve 7.000 candidatas avaliadas, 373 composições distintas, dez grupos de protagonistas e zero violações nas verificações dos aceitos. Das plantas aceitas com ambiente de sala simples ou campo aberto, 30 de 91 ficaram totalmente livres. O tempo de geração completo ficou em 72 ms na mediana e 447 ms no percentil 95. Nos 32 casos pareados, a mediana anterior de 142 ms passou a 96 ms e o percentil 95 passou de 488 ms para 260 ms.

O corpus registra a diversidade de formas, proporções, áreas limpas, densidade, geometrias e formações. O juiz de ambiente mede conexão do piso, água e bloqueios. O juiz de movimento usa o orçamento de Ação e deslocamento da assistência. A validação dos aceitos verifica o formato persistível, o teto de PV, colisão, ocupação aquática, abertura do grupo e mobilidade de corpos grandes. Casos que falham aparecem como prévias para revisão ou como composições inviáveis.

A galeria reúne 100 capturas do mapa real, 50 em cada tema, com e sem imagem existente, diferentes níveis de zoom e sobreposições de movimento e magia. A amostra inclui resultados de pontuação baixa e alta em cada ambiente. O cenário de inspeção começa com um peão sobre água. Em três interações, o usuário abre o modo, escolhe a posição do peão e seleciona a região subjacente. O teste também consulta uma barreira e uma bandeira, fecha o inspetor e volta a mover por teclado. As medições de navegador incluem troca de encontro, seleção, atualização do inspetor e resposta do overlay, com a espera da interação incluída. [Resumo de navegador](browser-summary.json) [Testes de domínio e API](../../tests/gm-tactical-draft.test.ts) · [Testes de navegador](../../tests/e2e/gm-encounter-generation.spec.ts)

## Reproduzir a avaliação

Com o app rodando em modo local, execute na raiz:

```powershell
$env:VAGABOND_TACTICAL_SUMMARY = 'docs/encounter-evaluation/final-summary.json'
npx tsx scripts/gm-tactical-corpus.ts 1000 test-results-tactical-validation
$env:VAGABOND_TACTICAL_URL = 'http://127.0.0.1:5191'
npx tsx scripts/gm-tactical-gallery.ts test-results-tactical-validation
```

O corpus gera `cases.jsonl`, o resumo e a amostra de renderização. A galeria escreve `gallery/index.html`, pranchas em PNG e `browser-results.json`. Para incluir fundos, `VAGABOND_TACTICAL_UNDERLAY` pode apontar para um PNG existente. A imagem padrão de teste é o pátio que já integra o piloto da Mesa ao Vivo.

## Limites conhecidos

A geração tática é quadrada. O tamanho, as restrições de composição e a disponibilidade dos perfis podem tornar certas combinações inviáveis. A coerência usa tipos e famílias do catálogo e tags editoriais explícitas de habitat. Perfis com PV variáveis que exigem um invocador ficam fora do cálculo automático. A composição reduz a busca a grupos compatíveis dentro do orçamento e informa o total efetivo.

A avaliação de abertura considera dois turnos por participante para ordenar as candidatas, com as demais posições iniciais fixas. A passagem por paredes, o custo de superfícies e as exceções de Fase, voo, escalada e natação vêm do domínio. Cobertura, profundidade narrativa, clima e sentidos situacionais ficam sob arbitragem da mesa. A estrutura de parede é editável em regiões retangulares, inclusive quando várias regiões representam uma borda irregular.
