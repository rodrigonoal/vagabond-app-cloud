# Navegação, Mesa e Liga Ruinosa

## Padrões para manutenção

- Mantenha Ficha, Mesa e Liga descoberta em primeiro plano. Respeite as permissões e o acesso a Heróis e campanhas. Use o mesmo `SiteHeader` na Liga, que pode abrir offline. O atalho de retorno da sessão nunca concede acesso à Mesa.
- Use Biblioteca para guias, referências e Sobre. No menu compacto, mostre os links de cada grupo sem um segundo menu. Marque o destino com `aria-current`. Teste Tab, Escape, clique externo e retorno do foco ao controle de origem. Preserve idioma, tema e os modos da ficha.
- Na Mesa, deixe a lista, o mapa e o inspetor redimensionáveis. Confira a seleção no mapa e no cartão, o nome, os PV e a visibilidade de cada instância. Mantenha PV, movimento e estados no Tático. Isole remoções dos botões de jogo.
- Coloque Contar turno junto de Rodada. Use Ambiente para luz e elevação e mantenha a fonte de luz nas ferramentas. Na tela compacta abra Ferramentas do mapa. Exibir aos jogadores abre a janela pública. Visibilidade ajusta o que ela recebe.
- Abra Gerar encontro diretamente ou por Ferramentas da mesa. Agrupe filtros, geometria e semente. Preserve as escolhas entre modos e ao voltar da prévia. Exija confirmação para criar.
- Na Liga, mostre fase, herói ativo e recursos juntos. Ofereça o seletor de herói somente quando houver escolha. Vincule mensagens aos controles indisponíveis e separe o fim de turno dos comandos de ação.
- Ao revisar a interface, compare o mesmo encontro, tamanho de janela e idioma. Meça a área visível da grade antes e depois de selecionar, ajustar PV, deslocar a vista e usar a régua. Em telas pequenas confira a área coberta pelo inspetor e os alvos de toque.

## Mesa e miniaturas no celular

A meta desta rodada foi reduzir o número de toques na Mesa e manter a prévia da miniatura, as abas e Salvar ao alcance durante a edição. Adotamos 44 × 44 pixels CSS para os controles frequentes de toque, uma adaptação das orientações da Apple para [controles de jogos](https://developer.apple.com/design/human-interface-guidelines/game-controls) e [barras de ferramentas](https://developer.apple.com/design/human-interface-guidelines/toolbars).

Comparação com `ddab6469` no Chromium com toque simulado.

| Tarefa ou medida | Antes | Depois |
| --- | --- | --- |
| Desfazer uma alteração de PV em 390 × 844 | 2 toques | 1 toque |
| Ativar a régua ou deslocar a vista em 390 × 844 | 2 toques | 1 toque |
| Abrir o gerador no mapa vazio em 390 × 844 | 2 toques | 1 toque |
| Altura da grade vazia em 568 × 320, em inglês | 62 px | 153 px |
| Altura da grade vazia em 844 × 390, em inglês | 179 px | 223 px |
| Amostras redesenhadas ao mudar a barba do humano em 390 × 844 | 16 | 0 |

Para repetir a medição da grade, abra a Mesa vazia em inglês e consulte `clientHeight` de `.gm-map-scroll` após girar a tela. Na horizontal, procure a escala e a legenda em Ferramentas do mapa. Em larguras menores os atalhos que não cabem continuam disponíveis nesse menu.

Para repetir a medição das amostras, abra a miniatura de um humano masculino com as escolhas iniciais e conte as chamadas de `clearRect` em `.look-sample canvas` ao trocar Bigode por Sem barba. A prévia principal muda nos dois casos. A contagem mede trabalho de renderização e não estima o tempo de resposta em um aparelho real.

O histórico guarda até 50 alterações enquanto o editor estiver aberto. Inverter prévia muda somente a visualização. Em telas pequenas, role as opções para alcançar as últimas cores. Os testes em `gm-desk.spec.ts` e `pixel-art.spec.ts` verificam a seleção, os controles de toque, o histórico e o resultado salvo.

## Comparação com `96e2d806`

Capturas do Chromium em português, com Liga descoberta e conta de mestre simulada na Mesa. A amostra usa `presentationFixture()` sem imagem de fundo e `savedCombatFixture()` na Liga. Na configuração padrão, o conteúdo da prévia varia com a semente. Os valores em pixels CSS medem a janela visível do mapa, limitada pela tela, e o excesso vertical do conteúdo da configuração sobre o espaço disponível.

| Janela | Mapa antes | Mapa depois | Rolagem da configuração antes → depois |
| --- | ---: | ---: | ---: |
| 1440 × 940 | 732 × 300 | 800 × 576 | 413 → 0 |
| 1366 × 768 | 658 × 130 | 726 × 404 | 583 → 0 |
| 1024 × 640 | 712 × 30 | 409 × 182 | 703 → 100 |
| 390 × 844 | 372 × 475 | 372 × 525 | 797 → 663 |

A 1024 px, as três colunas reduzem a largura do mapa e deixam o inspetor ao lado dele. **Focar mapa** libera as laterais. No celular, o inspetor aberto cobre parte da grade e preserva as dimensões da câmera. A área descoberta depende da altura do painel.

1. Em 1366 px, o cabeçalho com a conta de mestre passou de 103 para 61 px. Ficha → Mesa e Mesa → Liga continuam a um clique cada. Liga → Mesa passou de dois cliques via Ficha para um ao chegar pela Mesa. Em tela compacta, abrir o menu e tocar no destino requer dois toques.
2. Compactar as barras ainda deixava pouco espaço para o mapa. A largura ajustável, os controles de ambiente agrupados e o espaço reservado à seleção mantiveram a altura em 404 px com e sem seleção a 1366 px. A 390 px, selecionar uma criatura antes encolhia a janela do mapa de 475 para 384 px. A janela agora permanece em 525 px.
3. Na Mesa aberta em tela larga, gerar a prévia padrão passou de três para dois cliques. A criação continua exigindo outro clique. A configuração em duas colunas eliminou a rolagem em 1366 px e a revisão dos campos reduziu o excesso de 176 para 100 px no notebook. Nos controles de Ambiente há um clique de abertura. Reduzir 1 PV no inspetor aberto e abrir a apresentação continuam a um clique.
4. Na Liga em 1024 × 640, o mapa inicia em y=264 em vez de 408. O fim de turno passou de y=658–698 para 475–515. Em 390 px, Atacar subiu de y=1088 para 818 e o fim de turno de 1184 para 920. Ainda é necessário rolar no celular.

Para medir a prévia, use 1366 × 768 e semente 63, abra o gerador, descarte a primeira execução e alterne as versões. Cronometre do clique em Gerar prévia ao primeiro quadro com a grade no diálogo. Em cinco repetições por versão no servidor de desenvolvimento, os tempos foram 463, 507, 496, 550 e 569 ms antes e 575, 482, 541, 492 e 560 ms depois. As medianas foram 507 e 541 ms. Uma segunda série, sem outros testes do projeto em paralelo nesta sessão, deu 467, 435, 240, 486, 289, 510, 274, 425, 378 e 464 ms antes e 357, 304, 392, 304, 561, 467, 420, 300, 435 e 308 ms depois. Nesta série a mediana passou de 430 para 374,5 ms. A variação entre as execuções impede concluir que houve mudança de velocidade. O ganho comprovado está na navegação e na rolagem.

## Verificações de fluxo

| Fluxo | Resultado observado |
| --- | --- |
| Adicionar e posicionar | Duas cópias de Goblin mantêm PV independentes. Selecionar pelo cartão e tocar na célula posiciona a instância escolhida. |
| Jogar a rodada | Contar turno conserva o saldo ao trocar de participante e recarregar a Mesa. Reduzir PV atualiza a lista e o inspetor. |
| Mover a câmera | A 1024 × 640, seleção, redução de PV, elevação, deslocamento e régua preservam posição, zoom e retângulo da grade. A 1366 px, Focar mapa leva a largura a 1305 px e Ampliar mapa abre 1334 × 592 px. |
| Apresentar | A segunda janela recebe mudanças de visibilidade e de encontro e retoma a apresentação ao recarregar. Os marcadores privados ficam fora da apresentação. |
| Controlar o grupo | O cenário de cinco heróis testa troca pelo cartão e pelo mapa, ações individuais, resolução da rodada e retorno à exploração. A linha de visão da proteção exige mover Lia para fora do alinhamento com o barril. |
| Usar o teclado e o toque | A navegação foi exercitada de 320 a 1920 px, nos dois idiomas. Abertura, contenção e retorno do foco foram verificados no menu compacto. O toque foi simulado no Chromium. |

O servidor de desenvolvimento na interface de loopback permite testar a Mesa com `VITE_GM_LOCAL_PREVIEW=1`. Os testes de permissão usam respostas de conta simuladas. A comparação não inclui uma campanha real na nuvem.

## Capturas

Abra a [galeria local](index.html) no navegador para alternar as versões ou compará-las lado a lado. Clique em uma imagem para vê-la no tamanho original.

| Fluxo | Original | Revisão |
| --- | --- | --- |
| Ficha e navegação | [Antes](before-1366-sheet.png) | [Depois](after-1366-sheet.png) |
| Menu do celular | [Antes](before-390-drawer.png) | [Depois](after-390-drawer.png) |
| Mesa com protagonista selecionada | [Antes](before-1366-selected.png) | [Depois](after-1366-selected.png) |
| Mesa no notebook | [Antes](before-1024-gm.png) | [Depois](after-1024-gm.png) |
| Inspetor por toque | [Antes](before-390-selected.png) | [Depois](after-390-selected.png) |
| Configuração do encontro | [Antes](before-1366-config.png) | [Depois](after-1366-config.png) |
| Prévia e resumo | [Antes](before-1024-preview.png) | [Depois](after-1024-preview.png) |
| Turno na Liga | [Antes](before-league-1024.png) | [Depois](after-league-1024.png) |
| Combate no celular | [Antes](before-league-390.png) | [Depois](after-league-390.png) |
| Após Correr | [Antes](before-league-spent.png) | [Depois](after-league-spent.png) |
