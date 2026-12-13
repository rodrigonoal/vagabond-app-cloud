# Mesa ao Vivo · arraste de peões

Segure um peão autorizado e arraste com o mouse ou o dedo. O gesto seleciona o peão, preserva a casa pela qual ele foi agarrado e mostra uma silhueta translúcida encaixada na grade. A peça original continua visível até a confirmação. O indicador mostra a distância e, no modo **Acompanhar**, o saldo projetado ou quanto falta. Um toque ou clique curto seleciona o peão. Clique no destino ou use Enter e as setas no mapa como alternativas ao arraste.

**Acompanhar** é o padrão para peões com velocidade definida e sem escolha registrada. O primeiro movimento aceito grava o acompanhamento no registro tático existente. Uma opção explícita por **Livre** fica registrada ao recarregar e pode ser revertida pelo jogador. As correções feitas pelo Mestre continuam classificadas como reposicionamento para registros de acompanhamento iniciados pelo jogador. Ajustes táticos explícitos do Mestre mantêm sua classificação.

Arrastar pelo fundo continua fazendo pan. A entrada de um segundo dedo cancela o arraste e permite a pinça. Esc, perda da captura do ponteiro e perda de foco também cancelam. Quando uma prévia de Ataques ou Áreas está ativa, ela tem prioridade sobre a movimentação dos peões. Mudar para Movimento volta a habilitar o arraste.

## Implementação

- O mapa público reaproveita o limiar do arraste do Mestre e as funções de conversão, translação, ocupação e alcance da própria grade. A peça e a prévia usam a mesma silhueta, cor e orientação. O componente de prévia atualiza apenas quando a casa muda.
- A prévia de movimento usa o mesmo cálculo de deslocamento direto e orçamento usado pelo servidor. A posição e o orçamento só mudam depois que o servidor confirma a soltura. Uma soltura válida usa um único comando HTTP. Arrastar, cancelar e soltar num destino inválido não enviam comandos de movimento.
- O gesto guarda as revisões do peão e do tabuleiro. Uma mudança autoritativa conhecida cancela a prévia. O servidor continua validando permissão, tamanho, movimento disponível, revisão e idempotência se a mudança ainda não chegou ao navegador.

## Capturas

- [Primeiro arraste no desktop](ui-review/live-table-drag/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/arraste-desktop.png) · [Depois do primeiro trecho, 8 m](ui-review/live-table-drag/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/movimento-primeiro-trecho.png)
- [Segundo arraste](ui-review/live-table-drag/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/arraste-segundo-trecho.png) · [Depois do segundo trecho, 4 m](ui-review/live-table-drag/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/movimento-segundo-trecho.png) · [Destino acima do saldo](ui-review/live-table-drag/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/arraste-sem-saldo.png)
- [Arraste por toque](ui-review/live-table-drag/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/arraste-mobile.png) · [Silhueta de Bruma com orientação](ui-review/live-table-drag/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/arraste-criatura.png) · [Personagem transformado](ui-review/live-table-drag/live-table-GM-and-two-auth-0551b-ns-retain-edits-and-recover/arraste-transformado.png)

## Verificação e desempenho

O build passou. O Vitest executou 3.302 testes em 41 arquivos. Passaram dez cenários de regressão do Mestre, do mapa e das transformações, além do ensaio com três contas em desktop e celular.

O ensaio verificou seleção direta começando pelo arraste, toque curto, duas solturas consecutivas de Lia (16 → 8 → 4 m), movimento diagonal e independente de Bruma, movimento Livre através do mapa, perda de acesso durante o arraste, reposicionamento concorrente, retorno por Escape, destinos fora da grade ou do alcance, pan, pinça durante um arraste já iniciado e a interação com a prévia de área. A forma de lagarto gigante preservou quatro células e a orientação durante o arraste por toque. A reconexão manteve o registro. A integração também verificou rejeições e replay idempotente.

No ensaio final, a primeira prévia apareceu no quadro seguinte em 24 ms a partir do evento de ponteiro medido. O primeiro arraste fez zero requisições de movimento antes da soltura e um comando ao soltar. O HTTP levou 61 ms até a confirmação. O segundo jogador recebeu a posição 940 ms depois, conforme a fase da consulta periódica. Durante o salvamento concorrente mantido aberto pelo teste, o Mestre atualizou a posição 2.132 ms após a confirmação e preservou a edição da cor.

## Limites

O alcance do jogador usa a grade quadrada e a distância direta entre origem e destino. O gasto depende da soltura aceita, mesmo se o ponteiro fez curvas no caminho. Passagem, terreno oculto e obstáculos continuam sob arbitragem do Mestre. Em zoom alto, use pan ou ajuste o zoom para trazer o destino à vista.

O piloto foi reiniciado com o Mestre e os dois jogadores autenticados no **Pátio das Marés**, com o movimento liberado. O estado temporário anterior foi arquivado localmente antes do reinício. As alterações estão no worktree do branch `vtt`. [Mestre](http://127.0.0.1:5173/#gm) · [Lia e Bruma](http://127.0.0.1:5174/#mesa) · [Nilo](http://127.0.0.1:5175/#mesa)
