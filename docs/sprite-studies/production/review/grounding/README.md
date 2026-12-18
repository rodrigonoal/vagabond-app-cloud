# Contato e leitura dos combatentes

## Comparação na neve

O mesmo tabuleiro de 14 × 10 contém três heróis, dois ogros, dois trolls, um gigante, um goblin, um rato, um urso, um lobo, um morcego, uma gosma, uma cobra e um dragão jovem.

- [Antes](before.png) mostra um herói quase coberto por um troll e o rato completamente escondido atrás do gigante. O ogro parece menor que o goblin. O contato usa a largura do marcador.
- A [primeira revisão](first.png) e a [tentativa de revelar o fundo](rejected.png) deixavam um recorte visível na cabeça do troll e no peito do gigante. As duas foram descartadas.
- No [resultado](after.png) os corpos permanecem inteiros, em ordem de profundidade. A neve encobre apenas a base dos pés. O rato atrás do gigante fica inteiramente oculto.

O ensaio confere o mestre e os jogadores a 50%, 65%, 100% e 150%. Exemplos sem nomes na [mesa a 50%](desk-50.png) e [a 100%](desk-100.png), com nomes e barras na [apresentação a 65%](player-65.png) e [a 150%](player-150.png).

Na [seleção do mestre](desk-inspect.png) e na [inspeção do jogador](player-inspect.png), a opacidade do gigante inteiro cai para 24% enquanto o rato estiver em foco. A seleção do próprio gigante ou o fim da inspeção restaura sua opacidade. O ponteiro sobre uma célula não altera a composição. O mesmo teste seleciona um herói atrás do primeiro troll sem alterar o segundo. Os desenhos mantêm a ordem de profundidade e cada participante preserva suas células de interação.

Mesmo no caso de ocultação total do rato, a apresentação já oferece nome e barra de vida, conforme a configuração da mesa. Um retrato extra ocuparia espaço ao lado do rosto do gigante. Mantivemos os indicadores já configurados e o acesso por célula.

## Registro

O contorno inferior do desenho fornece os apoios e uma pequena máscara de ocupação permite medir a sobreposição. O cálculo usa o canvas final em cada orientação. As duas janelas trabalham separadamente com os atores disponíveis naquela cena. O contorno fica em cache até a próxima pintura. Uma mudança de escala ou de disposição dispara nova medição, sem ciclo contínuo de desenho.

A sombra de contato fica dentro das células com apoio na altura do personagem. Mantivemos os registros longitudinais e os pontos de montaria de [monster-directions](../../monster-directions/README.md). As formas gelatinosas e as serpentes recebem bases extensas. Seres em voo, aquáticos e espectrais recebem projeções mais suaves. Corpos derrotados usam o contorno dos restos. Um personagem erguido pelo Bully não projeta uma segunda sombra. A sombra direcional da iluminação recebe um recorte próprio nas mudanças de plano, paredes, fossos e bordas de pontes. A oclusão ambiente das estruturas permanece separada.

## Escala

O [catálogo](catalog.csv) inclui 325 perfis e 326 variantes. Medimos as quatro orientações em células de 28 e 48 pixels, nas duas janelas. Cada linha resume a vista oeste a 48 pixels e a menor razão entre áreas pintadas nas quatro orientações de cada zoom. O menor resultado da coleção foi de 76,84%. Os arquivos de arte permanecem intactos.

| Perfil | Células | Altura pintada anterior | Altura atual |
| --- | --- | --- | --- |
| Goblin | 1 × 1 | 52,06 | 52,06 |
| Ogro | 1 × 1 | 42,88 | 56,15 |
| Troll | 2 × 2 | 95,43 | 95,43 |
| Gigante | 3 × 3 | 140,21 | 140,21 |
| Urso | 1 × 1 | 40,82 | 47,50 |
| Lobo | 1 × 1 | 38,94 | 40,36 |

O ogro e o goblin ainda reservam um quadrado cada. A silhueta mais larga do ogro continua menor que a do troll. Os números anteriores vêm da [medição histórica](../../monster-directions/validation.csv).

## Reprodução

Use Node 24 e o servidor local do aplicativo. O roteiro de catálogo usa o mesmo contexto de teste do GM que os testes do navegador. Os resultados intermediários ficam em `test-results-directions`. As medições descontam o deslocamento dos pixels imersos em neve ou lama.

```powershell
node --import tsx scripts/bestiary/review-directions.ts '^roster-'
npm run test:e2e -- gm-grounding.spec.ts gm-public-diorama.spec.ts gm-relief.spec.ts -g "grounding and crowded|public diorama syncs|a moving lamp|a torch crosses|registered high ground" --workers=1
npm test -- tests/gm-support.test.ts tests/gm-contact.test.ts tests/gm-monster-render.test.ts tests/gm-footprint.test.ts tests/gm-travel.test.ts
```
