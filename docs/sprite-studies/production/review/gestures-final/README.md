# Gestos de combate

[Assistir à gravação da projeção pública](mesa.webm) · [Quadros dos gestos](steps.png) · [Antes e depois](comparison.png) · [Punho do Golem](golem.png)

## Reprodução no Chromium

A gravação de 1120 × 720 usa a janela de jogadores e o ritmo normal da aplicação. Os dados fictícios chegam pelo mesmo canal de transmissão da Mesa. O vídeo reúne cartas e varinha, socos, golpes e bloqueio, disparos, arremessos e magia, Agarrão e Bully. As duas linhas de combatentes atacam em direções opostas. Na última cena, a linha superior segura os Goblins e a inferior os empunha.

A prancha [Quadros](steps.png) isola a miniatura. Da esquerda para a direita estão repouso, preparação, ação aos 100 ms, contato aos 155 ms, último quadro aos 259 ms e retorno aos 260 ms. O gesto é discreto e repete a pose enquanto dura o contato. Projéteis, terreno e iluminação da Mesa aparecem no vídeo. As linhas mostram cartas, varinha, adaga, soco com capa, machado a duas mãos, arco, besta, arma de fogo, bloqueio e cajado. O estudo da adaga isola o braço em uma pose de teste que conserva a arma ao final. A gravação mostra a recuperação quando o inventário já consumiu o arremesso.

## Achados e decisões

Os pares em [Antes e depois](comparison.png) mostram o oeste nas duas primeiras colunas e o leste nas duas últimas. A primeira captura usa os acessórios luminosos apagados. A segunda também verifica o encaixe inclinado da tocha e as chamas acesas. Cada pixel nativo ocupa dois por dois pixels.

- A lâmina da Raijin girava com um recorte do cabelo na ponta. O compositor agora recupera os pixels do equipamento que o rosto escondia em repouso. A camada em movimento mantém a cor e a iluminação da parte visível.
- A Cartomancia removia o acessório para simular uma mão vazia. As duas linhas seguintes mostram os dois lados do lançamento. O baralho permanece na mão que lançou a carta. A adaga fica no outro punho. O foco de cartas e a varinha também indicam o ponto de saída de uma magia.
- A capa da Elfa, da Silph e do elemental de gelo escondia o punho esquerdo. O golpe recorria ao direito quando livre e desaparecia quando ocupado. A manga ilustrada da própria ancestralidade aparece apenas no contato se o punho natural estiver totalmente oculto. O braço livre ou a tocha do outro lado permanecem no lugar.
- O [Golem em armadura média](golem.png) deixava 23 pixels de contorno atrás do soco esquerdo. A máscara da própria manopla inclui os nós dos dedos que ultrapassam o limite das mangas menores. Repeti os 2.080 casos dessa ancestralidade depois da correção.
- A troca de camadas ocultava a emissão dos objetos. Agora a máscara luminosa da arma acompanha a empunhadura. A fonte da outra mão permanece na posição original.

As correções usam os [braços ilustrados](../arms/README.md), as placas existentes de equipamento, os [focos](../focus/README.md) e os [novos acessórios](../arms-final/). Esta revisão de movimentos não gerou novas ilustrações.

## Pranchas por ancestralidade

Cada personagem ocupa quatro linhas de treze poses em [ordem de leitura](cases.json). A variante feminina precede a masculina. As pranchas usam o tamanho nativo com espaço lateral para as asas.

| Grupo | Oeste | Leste |
| --- | --- | --- |
| Orc, Goblin, Elfo | [Ver](west-0.png) | [Ver](east-0.png) |
| Humano, Anão, Harpia | [Ver](west-1.png) | [Ver](east-1.png) |
| Centauro, Hobbit, Lepus | [Ver](west-2.png) | [Ver](east-2.png) |
| Grimalkin, Infernal, Draconato | [Ver](west-3.png) | [Ver](east-3.png) |
| Kobold, ar, ácido | [Ver](west-4.png) | [Ver](east-4.png) |
| Raijin, gelo, fogo | [Ver](west-5.png) | [Ver](east-5.png) |
| Água, Changeling, Golem | [Ver](west-6.png) | [Ver](east-6.png) |

## Alcance e limites

A [matriz](matrix.csv) registra 44.200 execuções, com 52 casos por linha. São 383 combinações de corpo e roupa mais 42 aparências iniciais, vistas em duas direções. Os casos incluem poses de diagnóstico, como segurar um foco e uma adaga em lados alternados. A avaliação usa o catálogo de roupas da aplicação, as identidades iniciais e as cores padrão. As pranchas das 42 aparências iniciais foram refeitas com a tocha inclinada. Depois do último ajuste da tocha e do brilho nas cartas, repeti os sete gestos afetados em todas as 850 linhas. As [5.950 execuções](finishes.csv) passaram. A gravação usa a versão compilada com os ajustes finais. As variações de paleta pertencem à revisão de equipamento. A matriz não enumera cada item de inventário que compartilha a mesma imagem.

O script compara os pixels do repouso com a recomposição das camadas, o punho equipado com a mão natural, a presença de movimento, a posição numérica do contato e a remoção das camadas temporárias. Procura também fragmentos de mais de 14 pixels que aparecem durante o gesto. Faíscas e adornos exigem inspeção visual. A revisão direta cobre as pranchas dos dois lados, exemplos ampliados, o filme da projeção e os casos sinalizados. A aprovação das demais combinações de roupa nesta matriz é automatizada.

Para reproduzir com o servidor Vite local na porta 5192, execute no diretório do projeto com Node 24.

```sh
node scripts/player-art/review-gestures.mjs test-results/gestures . --all
npm test -- tests/gm-gesture-cue.test.ts tests/gm-visual-status.test.ts
npx playwright test gm-gesture-reel.spec.ts gm-gestures.spec.ts --workers=1
```

A variável `STUDY_URL` permite outra origem do Vite. O gerador salva as pranchas de cada traje na pasta de saída e os seis quadros de cada gesto nas aparências iniciais. Para repetir a última verificação, defina `GESTURE_FILTER` como `torch|cards` e use outra pasta de saída com `--all`. Para gravar a sequência, habilite a opção de vídeo do Playwright no teste `gm-gesture-reel.spec.ts`.
