# Dados 3D na ficha de jogo

Código na branch `feature/dados-3d`, a partir de `37976fcd`. A alteração não inclui a branch de correção da mesa. Nenhuma publicação ou migração de dados foi feita.

## Como experimentar

Entre em **Jogar**, abra **Rolador de dados**, selecione **Dados 3D** e use a mesma seleção de dados. **Rolar** aceita um novo lançamento mesmo se a animação anterior ainda estiver em movimento. **Pular animação** revela os valores já confirmados. As rolagens são silenciosas, inclusive em dispositivos com a antiga preferência de som ativada. A escolha entre Rápida e Dados 3D fica no dispositivo, fora do JSON da ficha.

[Vídeo da ficha em velocidade normal](demo.webm) · [Janela do mestre](gm.webm)

| Etapa | Ficha | Consulta manual do mestre |
| --- | --- | --- |
| [Rápida](quick.png) e [Dados 3D](mobile-0.png) | d6 · 4, d6 · 2, d8 · 7 | 4, 2, 7 na demonstração autenticada |
| [Pular animação](mobile-1.png) | d6 · 1, d6 · 1, d8 · 6 | 1, 1, 6 |
| [Perda simulada de WebGL](mobile-2.png) | d6 · 3, d6 · 6, d8 · 8 | 3, 6, 8 |

A demonstração usa a aplicação compilada, duas páginas reais e respostas HTTP controladas pelo Playwright. O teste reproduz a consulta explícita do mestre sem gravar dados em um servidor real.

## Contrato de resultado

- `App.tsx` mantém o último resultado em memória no escopo da conta e da ficha atual, inclusive enquanto o painel está fechado. `QuickDiceRoller.tsx` continua responsável pela seleção, quantidades, limpeza, configurações de explosão e callbacks de ações. O resultado local vem de `rollQuickDice` em `packages/domain/src/quick-roll.ts` e usa a fonte de aleatoriedade existente.
- A conta conectada usa `/dice/roll`, UUID da operação e a resposta de `packages/server/src/dice.ts`. O servidor usa `randomInt` e devolve o resultado registrado por `record_dice_roll`. Em caso de resposta incerta, **Conferir rolagem** repete a mesma configuração com a mesma chave. Uma tentativa explicitamente descartada ainda pode ter sido aceita pelo servidor. A janela de retenção continua em 24 horas. O painel do mestre preserva a atualização manual.
- A projeção em `dice/ordered.ts` lê as cadeias na ordem recebida. Favor e Desvantagem usam o d6 já retornado. Explosões mantêm a sequência de faces e os modificadores permanecem explícitos. A visualização 3D não soma os dados. A rápida continua usando `DiceResults`, inclusive a ordem que prioriza o d20 e os totais contextuais já existentes.
- O limite é 20 dados por tamanho, com até 20 explosões por dado. Acima de seis objetos físicos a bandeja usa a [lista numérica](large.png) com todos os valores. A visualização nunca reduz o conjunto rolado.

## Forma e movimento

[Primeiro d6](d6.png) · [Todas as faces e comparação de acabamentos](faces.png)

Os polígonos coplanares são reconstruídos a partir dos triângulos do Three.js. Cada face tem normal, centro, orientação do numeral e vértices. O d3 é um cubo com cada valor repetido em faces opostas. O d4 usa o vértice superior, com o mesmo algarismo nas três faces incidentes. O d10 é um trapezoedro pentagonal com 1 a 10. O d66 usa dois d6 para dezena e unidade. Os algarismos 6 e 9 recebem um traço inferior.

A bandeja usa trajetórias determinísticas com 97 amostras limitadas por dado. A rotação termina na orientação calculada para o resultado. O vértice mais baixo limita a queda e os ressaltos perdem altura. Cada dado tem uma área reservada para evitar sobreposição. Não há simulação livre de colisões entre corpos. A cena usa materiais compartilhados, um atlas de algarismos e sombras de contato. O módulo gráfico carrega sob demanda. A resolução é limitada a DPR 2 e o agendador para ao pousar.

A comparação usou o mesmo lançamento com inclinações de câmera de aproximadamente 18 e 33 graus. A vista mais alta facilitou a leitura do d20. O [tema claro](light.png) usa dados azul-ardósia com números claros sobre uma bandeja cinza-azulada. O [tema escuro](dark.png) usa dados azul-gelo com números em azul-noite. A bandeja, a borda e os números seguem a paleta da ficha. Mudar o tema em outra aba atualiza as cores dos dados já pousados sem refazer a rolagem.

| Movimento | Duração observada | Intervalo p95 entre callbacks |
| --- | ---: | ---: |
| Contido, escolhido | 803 ms | 26,6 ms |
| Pesado e mais elástico | 957 ms | 16,8 ms |
| Rápido | 661 ms | 16,8 ms |

O primeiro caso também incluiu a inspeção anterior de todos os sólidos no mesmo renderizador. O tempo intermediário preservou a leitura do movimento, com menos espera que o pesado. As duas medições frias até a bandeja estar pronta foram de 251 e 164 ms incluindo a espera do Playwright. Em 20, 40 e 60 reproduções havia 13 geometrias, 3 texturas, 3 programas e zero quadros pendentes ao final. O contador de ouvintes de perda de foco voltou ao valor inicial. Esses contadores não medem VRAM.

## Verificação

No Windows 11 com Node 24, Chromium e perfil móvel emulado de 360 × 780, os dez testes do recurso passaram, incluindo 100 ativações autenticadas com 100 identidades e uma repetição de chave por perda de resposta. A verificação numérica inferiu a face superior ou a ponta do d4 sem consultar o valor solicitado para decidir qual face estava para cima. Todas as faces, 1.200 trajetórias com sementes e o conjunto máximo de 160 dados lógicos passaram sem divergência. Os testes cobrem teclado, redução de movimento, redimensionamento, fechamento, resposta demorada, retomada, recusa de WebGL e perda de contexto. O teste de rede usa substitutos HTTP. O teste do d6 verifica que uma preferência antiga de som não abre um contexto de áudio. Não houve ensaio em telefone físico.

Lint, verificação de tipos, build de produção e os 15 testes focados passaram. O teste de troca de ficha reproduziu uma perda do resultado ao voltar para Hazel depois de abrir Bran. O último resultado agora fica por herói em memória até a troca de conta ou recarga. Em produção, a resposta atrasada de Hazel (4) permaneceu separada da de Bran (2), com uma operação por herói. A demonstração de três lançamentos também passou novamente em produção. A suíte ampla anterior a esse ajuste teve 4.783 aprovações e 22 falhas em `tests/marionette.test.ts:63` sobre o pulso em poses de duas mãos. As mesmas 22 falharam na árvore sem a funcionalidade de dados. O teste e a arte ficaram intactos.

```powershell
npm test -- --maxWorkers=1 tests/dice-geometry.test.ts tests/quick-roll.test.ts
npx playwright test tests/e2e/dados-3d.spec.ts --workers=1
npm run build
$env:VAGABOND_TEST_PREVIEW='1'
$env:DICE_DEMO='1'
npx playwright test tests/e2e/dados-3d.spec.ts --grep 'mixed roll, skip' --workers=1
```
