# Combate tático e orçamento por TL

A Mesa do Mestre usa **Orçamento máximo de ameaça (TL)** para composição automática. O campo aceita ponto ou vírgula e a soma é feita em décimos inteiros. A prévia mostra TL efetivo, teto solicitado, saldo e quantidade de criaturas. As linhas da composição mostram PV e TL individuais. A seleção de criaturas mostra o TL da variante e, quando consta no perfil, a quantidade encontrada. A soma dos níveis conhecidos é apresentada junto à seleção dos protagonistas.

## Fonte e persistência

A implementação usa o valor impresso nos dados do Bestiário Alpha 5. Entre os 315 registros auditados, nenhum traz zero como TL numérico. O cão traz 0,2 e 0,5 conforme a variante. Nove perfis de Icemark e o Ceifador não trazem TL. O Ceifador também tem PV condicionados aos PV de quem o invoca. A ausência permanece distinta de zero. O número de criaturas e a largura da busca continuam limitados. Os registros de criaturas personalizadas na Mesa não trazem dano médio por rodada como dado estruturado, portanto o gerador não estima TL a partir da descrição livre dos ataques.

O novo campo da API é `composition.budgetTl`. Um pedido antigo com `composition.budget` recebe instrução para escolher um novo teto de TL. As configurações do modal vivem na sessão do gerador. A preparação persistida contém o encontro, seus participantes e seu mapa. A mudança dispensa reinterpretação dos mapas, posições, orientações, históricos e PV salvos. Na regeneração, os TL dos inimigos preservados entram no teto. O modo manual continua disponível para situações nas quais um TL não está registrado.

## Fluxo e iterações

- As abas Tático, Perfil e Gerenciar usam a faixa superior do inspetor. A identidade do participante permanece acessível no topo do conteúdo e o movimento aparece antes da ação atual. O resumo exibe o modo em uso e o saldo quando o movimento está sendo acompanhado.
- O ataque comum recebe o resultado declarado em um toque ou a face física do d20. O valor da defesa vem do cálculo de resolução. O campo de dano e a expressão dos dados aparecem quando o procedimento exige rolagem. Efeitos, dificuldade e demais exceções usam as regras e os controles existentes. Os ajustes ativos são identificados no resumo e podem ser restaurados.
- A confirmação mostra alvo, dano, estado e outros efeitos propostos. Continua explícita. Os testes verificam sucesso sem dano, falha com Armadura e estado, descarte, troca de criatura, recarga, Moral, alvo no mapa, magia e terreno.
- A primeira versão da faixa fixa interferia no acesso ao campo de dano em uma janela baixa. A revisão concentrou a entrada de dano, média e dados em uma linha e fixou a confirmação só quando a resolução está pronta. O teste de 1366 × 768 verifica o fluxo comum com rolagem inicial zero.
- O mapa do Mestre usa o retrato em nuvem quando o peão tem uma ficha vinculada e a conta pode lê-la. O nome fica na parte inferior da imagem. O símbolo anterior permanece como alternativa quando não há acesso à imagem. Os dados privados do retrato são consultados pela rota de compartilhamento da ficha.

## Resultados

O corpus de TL percorreu 150 sementes de desenvolvimento e 80 de validação, 22 ambientes e dez grupos. Houve 225 encontros prontos, cinco para revisão e zero violações nas verificações de geometria, mobilidade e teto dos encontros prontos. Na validação separada, a etapa de composição teve mediana de 0,48 ms e p95 de 7,40 ms. A geração total teve mediana de 68,13 ms e p95 de 345,54 ms. Os testes de composição exercitam frações, variantes, solitários, mistos, hordas, obrigatórios, exclusões, valores ausentes e restrições impossíveis.

As comparações de navegador usam Chromium e a revisão `0289b4e` como linha de base. A Mordida com consequência secundária passa de oito para sete cliques após selecionar a criatura, com uma entrada numérica e zero expansões obrigatórias nos dois fluxos. As medições de interface individuais incluem a automação do navegador e variam entre execuções. As larguras verificadas do inspetor são 320, 360, 420 e 480 px. O pacote de evidências contém as capturas, resultados do Playwright e casos dos dois corpus.

| Medida no navegador | Antes | Depois |
| --- | ---: | ---: |
| Da ação até a proposta da Mordida | 1.882 ms | 1.575 ms |
| Ver a ação em recarga | 243 ms | 136 ms |
| Adicionar e retirar Em Chamas | 1.514 ms | 1.486 ms |
| Abrir os ajustes de resolução | 328 ms | 337 ms |
| Rolagem total do inspetor a 320 px | 171 px | 154 px |
| Rolagem total a 360, 420 e 480 px | 160 px | 143 px |
| Transbordamento horizontal nas quatro larguras | 0 px | 0 px |

A seleção inicial levou 4.949 ms antes e 5.243 ms depois, incluindo a montagem fria da Mesa no servidor de desenvolvimento. As medições da tabela começam com o participante aberto e não chamam a API de composição. O ganho de interação medido foi a seleção direta do resultado. As variações pequenas de tempo são observações, sem inferência estatística.

Os 58 cenários automáticos dos dois corpus ficaram dentro de seus tetos, inclusive os retornos para revisão. Os outros cenários usam composições manuais para confirmar posicionamento e mobilidade com ocupações variadas.

A rodada de regressão passou com 41 casos do Playwright. A rodada focada exerceu o retrato autorizado e a alternativa de símbolo, defesa bem-sucedida, defesa falha, dano com Armadura, d20 físico, movimentação antes e depois do ataque, adjudicação manual e descarte. A suíte Vitest completa passou com 3.319 testes em 42 arquivos. A compilação de produção também passou.

Os alvos destacados no mapa representam o alcance geométrico. O Mestre continua confirmando visibilidade, cobertura e os requisitos específicos de cada Ação. Áreas e combos mantêm as rotas atuais de consulta e adjudicação. Consequências de diferentes alvos seguem a confirmação individual do painel. O retrato é carregado no mapa da Mesa do Mestre conforme as permissões da ficha.

## Reprodução local

```powershell
$env:VAGABOND_E2E_PORT = '5229'
npx playwright test tests/e2e/gm-combat-ux.spec.ts tests/e2e/gm-tactical-assistance.spec.ts tests/e2e/gm-encounter-generation.spec.ts
npx tsx scripts/gm-tactical-corpus.ts 150 test-results-tl-corpus
$env:VAGABOND_TACTICAL_VALIDATION_ONLY = '1'
npx tsx scripts/gm-tactical-corpus.ts 80 test-results-tl-validation
```
