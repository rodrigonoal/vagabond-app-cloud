# Harpia em terra e em voo

Em `62dadd84`, a função `planted` em `apps/web/src/art/harpy.ts` consultava os itens nas mãos. A Harpia desarmada abria as asas mesmo parada e aterrissava ao equipar uma arma. As duas linhas de cada base em [antes](before.png) reproduzem esse problema. Em [depois](after.png), as linhas ímpares mostram a Harpia pousada e as pares em voo, com as mesmas armas e na mesma escala.

## Quando abrir as asas

O editor e o retrato inicial mostram a Harpia pousada. Em Jogar, o voo começa com a concentração em Voo de Harpia ou a ativação das Botas Aladas. A regra de mãos livres e carga de até metade da capacidade continua valendo para iniciar a concentração. Trocar a arma depois de decolar preserva o voo até encerrar a concentração.

Na mesa, o marcador abre as asas em voo ou planeio. A pose acompanha o movimento tanto no mapa do mestre quanto no dos jogadores, inclusive durante um ataque. Aterrissar preserva as mãos e o visual. A pose pertence ao marcador e não altera as escolhas salvas da ficha.

## Registro das ilustrações

Conferimos o [estudo C](../../../v2/assets/C-art.png), a [fonte da Harpia](../../source/harpy.png), a [galeria aprovada](../../gallery.html#harpy), os [componentes](../../refinement/harpy/plates.png) e o [voo original](../../refinement/harpy/flight-test.png). As ilustrações de [asas](../../illustrated/harpy-aerie.png), [penas](../../illustrated/harpy-coverts.png), [voo](../../illustrated/harpy-updraft.png) e [armaduras](../../illustrated/harpy-aegis.png) permanecem as mesmas. A mudança é de composição e usa as pranchas existentes em `atlas/harpy-poses.json`.

No chão, cada mão livre recebe o braço recolhido correspondente, nos índices 16 e 17. No ar, o punho já vem pintado no corpo. Uma máscara por roupa, base e lado libera somente o punho que segura um item. Os encaixes de ombro, a pena aberta e o outro punho continuam na posição original. A elevação de nove pixels usa a mesma referência dos pés nas duas poses.

| Comparação | Oeste | Leste |
| --- | --- | --- |
| Base feminina | [Nove roupas](feminine-west.png) | [Nove roupas](feminine-east.png) |
| Base masculina | [Nove roupas](masculine-west.png) | [Nove roupas](masculine-east.png) |
| Editor | [Dois machados](editor-west.png) | [Dois machados](editor-east.png) |

As [empunhaduras individuais](wrists.png) incluem machado nas duas mãos em separado, cajado, escudo, lanterna e punho. Na terceira coluna, o cristal do cajado encosta no contorno externo de alguns penteados. A bochecha e os olhos permanecem visíveis.

## Verificação em jogo

- Na ficha, compare [em voo](air.png) e [após pousar](ground.png) com os dois machados.
- Os doze marcadores da [mesa](gm.png) e da [projeção](audience.png) têm os mesmos pixels nativos. O teste também troca de movimento, desequipa os dois machados em voo e pousa.
- Compare [repouso](idle.png) e [ataque](contact.png) na escala da mesa. A primeira fila está no chão e a segunda no ar. O teste confere se a imagem de cada marcador volta ao estado inicial.

O [registro automático](audit.csv) cobre 18.844 composições em duas direções, totalizando 37.688 imagens. São 447 combinações de equipamento por roupa, seis penteados com oito configurações de mãos e 256 aparências por base e pose com sementes fixas. A verificação encontrou zero pinturas de mangas e itens fora da tela e zero mangas soltas. O menor contato entre manga e corpo foi de 31 pixels. A inspeção visual cobre as pranchas acima, e a conferência de espelhamento cobre a matriz inteira.

Para repetir com Node 24 a partir da raiz, use PowerShell.

```powershell
$env:ART_REVIEW='test-results-art/harpy-flight'
node scripts/player-art/harpy-flight.mjs --audit
$env:VAGABOND_FACE_REVIEW='harpy'
node node_modules/@playwright/test/cli.js test harpy-flight.spec.ts miniature-review.spec.ts session-play.spec.ts -g '[hH]arp'
```

Para reproduzir o histórico, aponte `ART_SOURCE` para a pasta de arte de `62dadd84` e `ART_APPEARANCE` para o arquivo `appearance.ts` da mesma revisão antes de rodar o script com `--before`.
