
# Mesa ao Vivo · abertura e movimento acompanhado

A revisão fica no worktree do branch `vtt`. O piloto continua usando o mesmo aplicativo, as permissões existentes, a projeção restrita e a consulta HTTP condicional.

## Uso

Na Mesa do Mestre, a abertura reúne publicação e atribuição na mesma linha. Fundo e áreas têm controles de visibilidade próprios. Tudo começa oculto para revisão. Ocultar um peão retira sua concessão. A sala abre com movimento pausado.

Na Mesa dos jogadores, clique ou toque no próprio peão e depois na célula de destino. **Livre** preserva a exploração sem gastar deslocamento. **Acompanhar** mostra o restante e habilita o alcance geométrico e **Novo turno**. O reset afeta somente o movimento daquele peão. No teclado, ative o peão com Enter, use as setas no mapa e confirme a célula com Enter. No celular, arrastar o mapa apenas desloca a vista, e a pinça altera o zoom do mapa.

## Registro compartilhado

Cada peão usa o `GmMovementLog` que a Mesa do Mestre já mantinha. A velocidade vem da ficha, do perfil da criatura, da forma ativa ou do ajuste configurado no peão. O cálculo usa `gmParticipantMovement`, `gmTraceMovement` e a mesma conversão de grade da Mesa. O servidor soma os trechos antes de arredondar a apresentação. A troca para Livre desativa o consumo, mantendo o gasto do turno para quando Acompanhar voltar. [Domínio de movimento](../packages/domain/src/gm-movement.ts) · [Geometria](../packages/domain/src/gm-path.ts)

O comando confirma posição e registro tático na mesma gravação. Os controles `tracking` e `new-turn` usam as mesmas concessões, revisões e chaves de idempotência dos movimentos. Os contadores só chegam ao controlador. A publicação das outras peças inclui apenas o que a projeção já autorizava. Um salvamento atrasado por mudança de aparência pode incorporar a nova posição e o gasto. Se a posição ou o próprio registro tiver sido alterado ao mesmo tempo de forma incompatível, a Mesa pede uma versão atualizada. [API](../packages/server/src/live-table.ts) · [Transação e recibos](../supabase/migrations/202612130017_live_table.sql) · [Reconciliação](../packages/domain/src/gm-live-rebase.ts)

O registro iniciado pelo jogador deixa as ações do Mestre classificadas como **Reposicionamento**, que conserva o gasto. Um registro já configurado pelo Mestre conserva sua classificação. O Mestre pode alterar a classificação no inspetor para declarar um deslocamento tático ou corrigir o orçamento. [Inspetor do Mestre](../apps/web/src/sheet/GmTacticalMovement.tsx)

## Capturas

- Abertura da sessão. [Antes](ui-review/live-table-refinement/abertura-antes.png) · [Depois](ui-review/live-table-refinement/abertura-depois.png)
- Mesa do jogador no desktop. [Antes](ui-review/live-table-refinement/jogador-antes.png) · [Depois](ui-review/live-table-refinement/jogador-depois.png)
- Mesa do jogador no celular. [Celular](ui-review/live-table-refinement/jogador-mobile.png)
- Gasto parcial de Lia, com máximo de 16 m. [8 m após o primeiro trecho](ui-review/live-table-refinement/movimento-primeiro-trecho.png) · [4 m após o segundo](ui-review/live-table-refinement/movimento-segundo-trecho.png)

## Validação

O build passou. `npm test` registrou 3.294 testes em 41 arquivos, e a integração de movimento também passou após acrescentar um segundo trecho diagonal. Passaram 29 verificações de regressão no navegador e, em execução separada, o ensaio da Mesa ao Vivo com um Mestre, dois jogadores e uma tela móvel. O ensaio verificou gasto acumulado, alcance, reajuste após recarga, reposicionamento pelo Mestre, edição concorrente, gestos no mapa e remoção de acesso.

## Limites e piloto

O alcance do jogador usa distância e encaixe do corpo na grade quadrada. Obstáculos, ocupação e terreno ficam para arbitragem do Mestre. Sem uma velocidade definida, o peão pode usar o modo Livre. O acompanhamento é opcional para cada peão, e o jogador pode voltar ao modo Livre. O modo acompanhado não muda iniciativa, relógios ou outros recursos.

O piloto foi reiniciado com o encontro **Pátio das Marés** aberto. As três contas entraram em perfis separados. O Mestre e os jogadores Lia e Nilo apareceram conectados, com Lia e Bruma sob a mesma conta. O movimento foi liberado pelo Mestre após a abertura para facilitar o teste. [Mestre](http://127.0.0.1:5173/#gm) · [Lia e Bruma](http://127.0.0.1:5174/#mesa) · [Nilo](http://127.0.0.1:5175/#mesa)

Reiniciar o serviço local recria os dados temporários e as credenciais. Para uma sessão nova, use `npm run dev:live` e os três endereços do guia anterior. A configuração existente de implantação permanece separada do piloto. [Guia do piloto local](live-table-local.md)
