# Relevo e luz direcional

Reproduza com `npm run build` e `npm run review:surfaces -- test-results/surfaces 32`. O roteiro usa os mesmos dados nas duas janelas em Chromium com viewport de 1440 × 980. O ponto anterior inclui a entrada offline compartilhada e precede a mudança de relevo. Cada par conserva o SHA-256 do arquivo de jogo, o tamanho da célula, os marcadores e a configuração de luz. A escala pode diferir entre a mesa e a tela pública.

| Cena | Janela | Célula em px | Antes | Depois |
|---|---|---:|---|---|
| castle | gm | 35.08 | [Antes](before/castle-gm.png) | [Depois](after/castle-gm.png) |
| castle | player | 87.25 | [Antes](before/castle-player.png) | [Depois](after/castle-player.png) |
| pit | gm | 35.08 | [Antes](before/pit-gm.png) | [Depois](after/pit-gm.png) |
| pit | player | 87.25 | [Antes](before/pit-player.png) | [Depois](after/pit-player.png) |
| woodlandCamp | gm | 35.08 | [Antes](before/woodlandCamp-gm.png) | [Depois](after/woodlandCamp-gm.png) |
| woodlandCamp | player | 87.25 | [Antes](before/woodlandCamp-player.png) | [Depois](after/woodlandCamp-player.png) |
| tavern | gm | 34.00 | [Antes](before/tavern-gm.png) | [Depois](after/tavern-gm.png) |
| tavern | player | 87.25 | [Antes](before/tavern-player.png) | [Depois](after/tavern-player.png) |
| cave | gm | 35.08 | [Antes](before/cave-gm.png) | [Depois](after/cave-gm.png) |
| cave | player | 99.71 | [Antes](before/cave-player.png) | [Depois](after/cave-player.png) |

- **Castelo e fosso** usam plantas fixas. Os três patamares mostram 2, 4 e 6 m, com escada, escada de mão e rampa. A câmara a 4 m abaixo da superfície expõe a face traseira, as laterais e o chão. A abertura selada não permite passagem. Observe a base das criaturas em ambos os níveis e a tocha junto à árvore.
- **Acampamento, taverna e caverna** usam a semente 32. Compare a copa e o tronco, os lados dos barris e das colunas, o tampo da mesa e a sombra sob os móveis. A lareira, a lanterna e a tocha mantêm emissão própria. As duas luzes coloridas atingem lados diferentes de uma superfície.
- **Limites**. A captura segue o retângulo da grade e corta parte da arte que ultrapassa sua margem. Os rótulos podem se sobrepor a objetos próximos. O modelo óptico preserva o contorno dos pixels e usa metadados de altura. Não há geometria tridimensional por folha ou pedra.

Os [dados da comparação](scenes.json) registram o hash e as contagens no cliente. O campo `lights` conta os filtros de superfície de cada janela, não a quantidade de fontes.
