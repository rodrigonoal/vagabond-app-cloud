# Mesa ao Vivo · assistência tática

A revisão usa o branch `vtt`. O mapa, as rolagens e o registro tático compartilham os componentes e as regras da Mesa do Mestre.

## Linha de base

O primeiro roteiro de navegador foi executado antes das alterações, em um encontro isolado com um Mestre e dois jogadores. As capturas usam 1280 × 900 no desktop e 390 × 844 no celular. A seleção direta, o gasto parcial, a recarga e a publicação explícita já funcionavam. O mapa informava a autorização e o saldo, mas o alcance exigia ativar um controle separado. Os tipos de movimento, ataques, prévias de área e dados ficavam fora da Mesa.

- [Abertura](ui-review/live-table-hillclimb/baseline/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/abertura.png) · [Desktop](ui-review/live-table-hillclimb/baseline/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/jogador.png) · [Celular](ui-review/live-table-hillclimb/baseline/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/jogador-mobile.png) · [Gasto parcial](ui-review/live-table-hillclimb/baseline/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/movimento-primeiro-trecho.png)
- Área de tabuleiro desenhado, aproximadamente 930 × 698 px no desktop e 352 × 264 px no celular. No celular, o espaço restante do mapa aparecia principalmente como margem vertical.
- Uma medida de cada evento registrou 105 ms da ação até o HTTP, 1.911 ms da confirmação até o segundo jogador, 2.158 ms até o Mestre após reconciliação e 3.365 ms do movimento do Mestre até ambos os jogadores.

## Comparação de layouts

Executamos o mesmo roteiro para cada candidato. Ele cobre abertura e publicação, seleção direta, gasto parcial, troca de modalidade, criatura autorizada, alcance de ataque, Esfera e Aura, rolagem real, toque e reconexão. Cada cenário usa as mesmas contas de teste e o mesmo tabuleiro. Os juízes avaliaram o que foi renderizado e os registros do navegador. As notas abaixo seguem os pesos de 25% para velocidade, 25% para descoberta, 20% para consistência visual, 20% para clareza mecânica e 10% para espaço.

| Perspectiva | A · Painel lateral | B · Painel inferior em colunas | C · Barra sobreposta com abas |
|---|---:|---:|---:|
| Jogador iniciante | 7,95 | 7,25 | 5,75 |
| Jogador experiente | 8,25 | 7,25 | 6,00 |
| Mestre com vários participantes | 8,17 | 7,51 | 6,31 |
| UI/UX no desktop | 7,95 | 7,05 | 6,45 |
| Uso no celular | 6,55 | 6,55 | 5,95 · bloqueio no roteiro |
| Mecânica e arquitetura | 8,23 | 7,43 | 6,25 |

- **A.** Mostra movimento, ataques e formas de área sem sobrepor o mapa. Cerca de 60% do espaço de trabalho era o tabuleiro desenhado em desktop. [Movimento](ui-review/live-table-hillclimb/aside/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/tatico-desktop.png) · [Ataque](ui-review/live-table-hillclimb/aside/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/ataque.png) · [Celular](ui-review/live-table-hillclimb/aside/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/jogador-mobile.png)
- **B.** Reduz o tabuleiro a aproximadamente 25% da área de trabalho do desktop. As três colunas fazem sentido na leitura, mas deixam grandes margens laterais no mapa. [Movimento](ui-review/live-table-hillclimb/bottom/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/tatico-desktop.png) · [Ataque](ui-review/live-table-hillclimb/bottom/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/ataque.png) · [Celular](ui-review/live-table-hillclimb/bottom/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/jogador-mobile.png)
- **C.** Tem maior tabuleiro nominal e custo adicional de navegação. O rastro do Playwright verificou que o inspetor interceptava o clique na Lia. Recolher o painel permitiu continuar o roteiro até o teste móvel. Nesse ponto, a mesma sobreposição interceptou a área normal da pinça. O layout foi reprovado pelos dois casos. [Bloqueio no desktop](ui-review/live-table-hillclimb/toolbar-recovery/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/peao-obstruido.png) · [Bloqueio no celular](ui-review/live-table-hillclimb/toolbar-recovery/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/mobile-toolbar-aberto.png) [Movimento](ui-review/live-table-hillclimb/toolbar/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/tatico-desktop.png) · [Ataque](ui-review/live-table-hillclimb/toolbar/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/ataque.png) · [Esfera](ui-review/live-table-hillclimb/toolbar/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/esfera.png)

## Iterações

1. **Hierarquia e linguagem visual.** O Avatar da ficha e os botões canônicos ficaram visíveis na rota do jogador. As fichas táticas usam PV e Armadura na mesma linha, informam Dano e separam o alcance do título do ataque. A área local ganhou cor distinta da área publicada. O diálogo explica olho e coração no topo. Os juízes confirmaram a melhora e observaram que os controles de área ainda ficavam abaixo da primeira tela no celular. [Ataque](ui-review/live-table-hillclimb/round-1/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/ataque.png) · [Esfera](ui-review/live-table-hillclimb/round-1/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/esfera.png) · [Abertura](ui-review/live-table-hillclimb/round-1/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/abertura.png)
2. **Celular.** Uma faixa fixa deixa Movimento, Ataques, Áreas e o Rolador visíveis. O painel recolhe sem se sobrepor ao mapa. A parte útil do mapa cresceu de 50% para 62% da área de trabalho móvel medida. O botão de limpar a área ainda ficava fora da vista após ajustar o raio. [Movimento no celular](ui-review/live-table-hillclimb/round-2/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/jogador-mobile.png) · [Ataque no celular](ui-review/live-table-hillclimb/round-2/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/ataque-mobile.png) · [Esfera no celular](ui-review/live-table-hillclimb/round-2/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/area-mobile.png)
3. **Clareza de regras e sincronização.** A ação de limpar a área passou para o cabeçalho fixo do celular. O ataque agora informa a perícia sugerida, o crítico e a restrição de alcance à vista quando aplicáveis. A sessão do Mestre mostra os jogadores pelos nomes dos heróis. O autosave do encontro ao vivo foi de 1.400 ms para 350 ms de inatividade, mantendo a transação e a reconciliação de revisões. A última checagem de 320 px também reorganizou os dados do peão em duas linhas para evitar corte. [Desktop, inglês e tema escuro](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/desktop-en-dark.png) · [320 px, inglês e tema escuro](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/mobile-en-dark.png)

| Perspectiva | Rodada 1 | Rodada 2 | Rodada 3 final |
|---|---:|---:|---:|
| Jogador iniciante | 8,75 | 9,08 | 9,33 |
| Jogador experiente | 8,90 | 9,23 | 9,38 |
| Mestre com vários participantes | 8,78 | 9,11 | 9,34 |
| UI/UX no desktop | 8,80 | 9,00 | 9,00 |
| Uso no celular | 7,85 | 8,80 | 9,00 |
| Mecânica e arquitetura | 8,82 | 9,18 | 9,43 |

## Interações e capturas finais

A versão escolhida mantém o inspetor lateral no desktop e reordena as mesmas ferramentas num painel recolhível no celular. No tamanho de teste, o mapa ocupa 72% da área de trabalho no desktop e 62% no celular. O tabuleiro calibrado desenhado ocupa 60% e 33%, respectivamente. A diferença é espaço de navegação para preservar a proporção do mapa.

| Ação | Antes | Desktop | Celular |
|---|---:|---:|---:|
| Selecionar peão ou destino | 1 cada | 1 cada | 1 cada |
| Ativar acompanhamento e ver alcance | 2 | 1 | 1 |
| Trocar modalidade após selecionar peão | Fora da Mesa do jogador | 1 | 1 |
| Inspecionar ataque após selecionar peão | Fora da Mesa | 1 | 2 |
| Escolher forma, partindo do painel de movimento | Indisponível | 1 | 2 |
| Posicionar a prévia ou mudar uma dimensão | Indisponível | 1 cada | 1 cada |
| Restaurar deslocamento ou abrir Rolador | 1 / fora da Mesa | 1 cada | 1 cada |

No roteiro do Mestre, a abertura continua com 15 interações para publicar fundo, uma área e cinco peões, atribuir três controles e confirmar. O movimento abre pausado e pode ser liberado com mais uma interação. Compartilhar PV e Armadura de uma criatura é uma decisão adicional de um clique.

- [Abertura](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/abertura.png) · [Sessão ativa](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/mestre.png) · [Desktop](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/jogador.png) · [Celular](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/jogador-mobile.png)
- [8 m restantes](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/movimento-primeiro-trecho.png) · [4 m restantes](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/movimento-segundo-trecho.png) · [Bruma em voo](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/criatura-voo.png)
- [Alcance de ataque](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/ataque.png) · [Ataque à vista](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/ataque-mobile.png) · [Esfera livre](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/esfera.png) · [Aura de um feitiço conhecido](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/area-de-feitico.png) · [Área no celular](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/area-mobile.png) · [Rolador canônico](ui-review/live-table-hillclimb/final/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/dados.png)

## Autorização e reutilização

- O servidor projeta `movement`, `participant` e a referência do Rolador apenas ao controlador atual autorizado. Caminhada, voo e demais modos vêm da mesma resolução de perfil, forma e ajustes da Mesa. O voo ativo de Harpia e as modalidades concedidas por Relíquias seguem as mesmas condições da ficha. O orçamento, a modalidade e a posição permanecem no encontro único, versionado. A troca de modalidade preserva o gasto. Os conflitos de posição, registro ou modalidade do mesmo peão exigem uma versão atualizada.
- A ficha própria fornece ancestralidade, classe, nível, PV, Armadura, ataques, perícia e dados mínimos de Conjuração. Criaturas usam ações, tipos e habilidades do perfil de regras. O coração da janela do Mestre autoriza os PV e Armadura reais da criatura apenas para aquele controlador. O servidor exclui notas administrativas, ataques de texto livre do Mestre, estados privados, relógios e mapas originais. A revogação retira a projeção e o direito de movimento.
- `gmActionField`, `gmActionCellDistance`, `gmAreaBounds` e `GmMapArea` servem às duas Mesas. A prévia de área é local. Seu posicionamento, rotação e tamanho não fazem gravações. A escolha de fonte distingue medida livre da entrega de um feitiço conhecido. O preço da entrega usa a mesma função da Calculadora de Magia. Aura, Cone e Linha de um feitiço conhecido partem do conjurador.
- O Rolador de Dados é `QuickDiceRoller`, com sua própria sincronização e política de visibilidade. Uma rolagem feita na Mesa usa o herói autorizado quando há um selecionado ou um único herói disponível para aquela conta. A seleção por teclado e os gestos de toque continuam no `PublicMap`.


## Verificação e desempenho

O roteiro de navegador cobre os três perfis autenticados, a abertura pausada, o movimento livre, o gasto parcial, o modo de voo, a manutenção do orçamento ao mudar modalidade ou recarregar e o reset individual. Ele também exercita ataque, forma, raio, fonte de feitiço, Rolador e registro da rolagem para o Mestre. No celular, verifica a pinça, o arraste, a seleção e os controles no toque. O roteiro revoga controle enquanto uma prévia de ataque está ativa e observa a retirada das informações e do desenho. O teste de integração inspeciona a projeção de cada conta, a API de modos, a autorização dos PV, a idempotência e a regravação concorrente. Os seis formatos de área têm testes de paridade de preço e dimensões com a Calculadora de Magia.

Em uma rodada com regressões rodando em paralelo, da ação ao próximo quadro, os tempos locais foram 33 ms para seleção, 31 ms para alcance do ataque, 37 ms para abrir área, 36 ms para ajustar raio e 26 ms para abrir dados. A confirmação de movimento via HTTP levou 157 ms. Após a confirmação, o segundo jogador recebeu a posição em 1.373 ms e o Mestre em 2.493 ms no caso que manteve um salvamento concorrente aberto. O deslocamento originado pelo Mestre chegou aos dois jogadores em 1.612 ms nessa rodada e em 2.072 ms no ensaio final, frente aos 3.365 ms da linha de base. O ensaio final mediu 215 ms até a confirmação e 919 ms da confirmação até o segundo jogador. A espera remota varia com a fase da consulta HTTP condicional de dois segundos. Os perfis, ataques e prévias não introduziram requisições de escrita durante a inspeção. Fora da Mesa, a consulta Live encerrou.

O build passou. O Vitest executou 3.301 testes em 41 arquivos. O Playwright passou 33 verificações da Mesa ao Vivo, do Tático do Mestre, do mapa e da navegação, e 76 verificações da ficha de jogo, Calculadora de Magia e Rolador. O último ensaio da Mesa ao Vivo voltou a passar com a checagem de 320 px e o posicionamento de prévia sobre um peão controlado.

## Limites e piloto

O alcance indicado combina grade quadrada, ocupação do corpo do peão e distâncias das regras. Terreno, obstáculos, passagem, visibilidade e efeitos continuam sob arbitragem. As dimensões da Linha incluem a altura na interface. O desenho mostra a projeção no piso. A estimativa de Mana cobre a entrega do efeito e usa os recursos registrados na Mesa. Registros antigos ou manuais podem não ter perfil de ataque ou limite de Conjuração. Conjurar, ajustar outras formas de pagamento e atualizar a ficha ficam na ficha do personagem.

O piloto foi reiniciado com o Mestre e dois jogadores autenticados, no encontro **Pátio das Marés**. O movimento foi liberado para o ensaio ao vivo. O registro do piloto anterior está na pasta local ignorada `node_modules/.cache/live-table-pilot`. [Mestre](http://127.0.0.1:5173/#gm) · [Lia e Bruma](http://127.0.0.1:5174/#mesa) · [Nilo](http://127.0.0.1:5175/#mesa)

As alterações estão locais em `vtt`. Nenhum commit, push, merge ou deploy foi feito.
