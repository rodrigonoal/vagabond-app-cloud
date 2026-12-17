# Gestos de combate na Mesa

[Comparar repouso, preparo e golpe](index.html) · [Matriz de execução](pairs/matrix.csv) · [61 casos](cases.json) · [Estudo de empunhadura](../wide-comparison/index.html)

## Comparação

Em `62dadd84`, o gesto aplicava o mesmo giro às duas mãos. Com dois machados, o da mão esquerda avançava sobre o rosto. Na versão D, cada mão descreve um arco para fora. A arma de fogo e a besta na mão esquerda se voltam para o alvo durante o disparo. A mão mantém o ponto de pega.

Na Orc feminina, compare o [martelo anterior](before/west-gm-action.png) com o [golpe revisado](after/west-gm-action.png) e a [projeção do mesmo golpe](after/west-player-action.png). O tronco encobre a manga de apoio e os dedos seguram a haste. Na separação das camadas em `art/gesture.ts`, o trecho oculto da arma pode reaparecer no golpe. O trecho da manga coberto pelo tronco permanece escondido. A franja e o queixo conservam a ordem da composição em repouso.

Ao arremessar a última lança, a ficha já pode ter voltado à largura desarmada. A camada temporária da arma usa a largura da pose equipada. Em `sheet/gm-gesture.ts`, a diferença entre as margens desloca a origem do giro. A escala, a posição dos pés e a área tática permanecem as mesmas.

## Evidência e alcance

- As capturas da Orc mostram o ataque pelo inspetor e a janela vinculada dos jogadores. O teste desacelera o gesto e compara os pixels das duas janelas antes, durante e depois do ataque. Cada mapa preserva seu próprio zoom.
- O [quadro de doze ações](after/east-action.png) usa a projeção pública com o relógio parado aos 120 ms. Os pares por ancestralidade usam a composição nativa aos 100 ms. Cada quadro tem 160 × 152 px, com margem para o movimento. A galeria copia os pixels sem redimensionar.
- A matriz cobre as 21 ancestralidades nos dois sentidos, com as duas bases, trajes de catálogo, aparências padrão e a Harpia também em voo. Os casos incluem as duas mãos, equipamento compartilhado, punhos, escudo, magia e arremesso. A seleção de gestos é fixa e não esgota todas as combinações possíveis de itens e aparência.
- A verificação automática compara o repouso reunido com a imagem original, o contato, o sentido do disparo, o retorno ao repouso e os limites do quadro. Também procura sobreposição no olho, nariz e boca e partes soltas maiores que 14 pixels ou que o maior fragmento isolado em repouso. As imagens permitem conferir o contorno, a manga e a empunhadura além desses pontos.

## Resultado

Recomendo a versão D para os gestos avaliados. As 383 combinações de corpo e traje, as 42 bases padrão e as 20 variações adicionais da Harpia em voo formaram 890 vistas com as duas direções. Os 54.290 casos passaram nas verificações da matriz. A inspeção visual cobriu os seis pares das 22 pranchas e as capturas da Mesa. O disparo da mão esquerda é a pose mais compacta, com a arma na frente da cintura e o cano apontado na direção do alvo.

Os quatro testes de janela e escala passaram, assim como os cinco testes de animação em `gm-gestures.spec.ts` e `gm-gesture-reel.spec.ts` e os nove testes de `gm-gesture-cue.test.ts` e `weapon-light.test.ts`.

## Referências

[Estudo C](../../../v2/assets/C-art.png) · [Originais](../../source/manifest.json) · [Equipamento](../../source/props.png) · [Orcs](../../illustrated/orc-clan.png) · [Anões](../../illustrated/dwarf-clans.png) · [Braços](../../illustrated/arms-1.png) · [Galeria](../../gallery.html)

As alterações usam as peças ilustradas existentes. Não houve geração de arte, alteração das placas indexadas ou mudança nas fichas salvas para os gestos.

## Reprodução

Use Node 24, Chromium do Playwright e o Vite local em `http://127.0.0.1:5192` ou defina `STUDY_URL`. A partir da raiz, com as dependências do projeto instaladas, execute em PowerShell.

```powershell
npm ci --prefix scripts/player-art
node scripts/player-art/review-gestures.mjs test-results/wide-candidate . --all
node scripts/player-art/review-gestures.mjs test-results/wide-candidate . --pairs
npm exec -- playwright test tests/e2e/gm-gesture-width.spec.ts --workers=1
```

O [script](../../../../../scripts/player-art/review-gestures.mjs) grava a matriz, as pranchas completas e os pares em `test-results/wide-candidate`. A variável `ART_REVIEW` permite escolher a pasta dos pares. O [teste das janelas](../../../../../tests/e2e/gm-gesture-width.spec.ts) gera as capturas na pasta de saída do Playwright. Para obter o controle anterior, use as mesmas cenas em `62dadd84` e omita as duas asserções novas sobre a largura do braço e o sinal do giro.
