# Winter environment production review

[GM guide and archive](README.md) · [Recipe contract](../expedition/pipeline.md) · [Approved tavern](../refinement/seed-32.png)

See the [current furnishing and terrain review](../furnishing/README.md) for updated recipes, props, comparison sheets and verification.

## Revisão da quarta edição

Os 32 encontros são plantas fixas e editáveis. O guia em português traz os mapas da [igreja](map-2-8.png), da [taverna dos pescadores](map-2-7.png) e do [cais](map-2-9.png). A composição do cais usa a planta regional da p. 3, com os três píeres voltados a oeste e duas passagens sobre o rio. As fachadas de inverno, o sino, os peixes, os caixotes e o mobiliário vêm do catálogo. A igreja usa o templo genérico com um corredor central entre os bancos. A taverna usa a receita aprovada com entrada oeste, balcão ao norte e uma mesa reservada a leste. O cais recebeu duas pontes de madeira e iluminação nas pontas dos píeres após a primeira revisão. As plantas internas são interpretações. A ilustração da válvula existente representa a alavanca da bomba.

Em [Fonte dos Desejos na edição anterior](map-1-11.png), a água cobria o piso inteiro. Na [quarta edição](v4-fonte.png) o mestre pode secar as oficinas e restaurar a água. A grade mantém trechos secos sobre as tábuas e terreno difícil no restante do piso alagado. Na [vista pública alagada](v4-jogadores-fonte.png) e na [vista pública drenada](v4-jogadores-fonte-seca.png), a armadilha continua oculta. O navio, a festa e a passagem norte são abrigos visíveis nas duas vistas gerais da área 17. O controle da parede oeste preserva os participantes e só posiciona Rodolpho se houver nove células aquáticas livres em uma base de 3 × 3. Se a parede foi editada manualmente, o mapa independente de abertura serve como referência.

Foram inspecionadas as receitas existentes de taverna, templo e porto congelado nas sementes 32, 7, 19, 49, 81, 106, 113, 122, 137, 156 e 207, alternando os quatro tamanhos. A revisão usou a mesma câmera ajustada para cada par, com os seis participantes visíveis e depois ocultos. As cozinhas e os altares permanecem legíveis nas salas menores. Os píeres estreitos concentram a ocupação junto aos postes e pedem atenção ao posicionar bases grandes. A coleção usa os mapas fixos para preservar as rotas da aventura. O gerador e a arte da taverna aprovada permanecem intactos.

| Referência de composição | Sem participantes | Com participantes |
| --- | --- | --- |
| Taverna, semente 32 | [Vazia](v4-taverna-empty.png) | [Grupo](v4-taverna-full.png) |
| Templo, semente 32 | [Vazio](v4-templo-empty.png) | [Grupo](v4-templo-full.png) |
| Porto, semente 32 | [Vazio](v4-porto-empty.png) | [Grupo](v4-porto-full.png) |

O teste de instalação abriu os mapas sem conexão, espelhou o armário no Marinheiro Salgado, recarregou a mesa, drenou as oficinas e confirmou a privacidade da armadilha em uma segunda janela. A verificação a 390 × 844 cobre o [menu de sessões](v4-celular.png). A suíte de importação percorre as três sessões em Diorama. O avanço dos relógios, a decisão de abrir a parede após a explosão e o tempo de inundação permanecem sob controle do mestre.

## Seeded environments

The shared [registry](../../../../../packages/domain/src/gm-environment-recipes.ts) supplies the five v2 presets to **Gerar encontro tático**. Each row opens the benchmark followed by five variations in the 1720 × 1180 desktop viewport at fit zoom. The party faces a bandit, archer and thug. A young dragon takes the last slot for seed 106.

| Environment | Key | Minimum | Gameplay captures |
| --- | --- | --- | --- |
| Costa Congelada | `frozenCoast` | 20 × 16 | [32](frozenCoast-32.png) · [7](frozenCoast-7.png) · [19](frozenCoast-19.png) · [49](frozenCoast-49.png) · [81](frozenCoast-81.png) · [106](frozenCoast-106.png) |
| Gruta Marinha | `seaCave` | 20 × 16 | [32](seaCave-32.png) · [7](seaCave-7.png) · [19](seaCave-19.png) · [49](seaCave-49.png) · [81](seaCave-81.png) · [106](seaCave-106.png) |
| Farol Nevado | `snowyLight` | 18 × 15 | [32](snowyLight-32.png) · [7](snowyLight-7.png) · [19](snowyLight-19.png) · [49](snowyLight-49.png) · [81](snowyLight-81.png) · [106](snowyLight-106.png) |
| Interior do Farol | `lightRoom` | 16 × 13 | [32](lightRoom-32.png) · [7](lightRoom-7.png) · [19](lightRoom-19.png) · [49](lightRoom-49.png) · [81](lightRoom-81.png) · [106](lightRoom-106.png) |
| Oficina do Doce | `sweetWorkshop` | 17 × 13 | [32](sweetWorkshop-32.png) · [7](sweetWorkshop-7.png) · [19](sweetWorkshop-19.png) · [49](sweetWorkshop-49.png) · [81](sweetWorkshop-81.png) · [106](sweetWorkshop-106.png) |

The two inlets share a seeded shoreline. The high bank has snowy crags outdoors and an ice ceiling in the cave. A four-cell strip along the southern edge remains navigable even on the minimum board. In the first geometry sweep, one-row cliffs trapped a strip of floor to the north. Filling the back two ranks and absorbing short end pieces into the final span restored dry connectivity. The seeded lighthouse leaves circulation behind and in front of the lantern house. The polygonal shell also encloses the sleigh cabin. The workshop recipe uses dry boards for general play. Its adventure counterpart uses the shallow water in area 12.

The [authored maps](../../../../../tests/fixtures/gm-titio.ts) preserve the adventure's cast and connections. The two versions of the last room follow the detailed text of area 17. The market, harbour, workboat, snowy camp, dark cavern and inn use editable seasonal variations. The [composition review](../composition/README.md) records the v2 layouts. Existing saves retain their objects. The [illustrated bestiary](../../../../bestiary/titio/README.md) supplies the adventure profiles.

The supplied PDF establishes the four chain anchors, opposing ladders, large grates, descent and deck geometry. The Markdown governs the encounters, weather limits and submersion sequence. Read the ship pages as printed because the embedded images are mirrored. The compact arrival and breach boards retain the 18-square separation. The four detailed deck views follow the printed bow orientation. The first 17A deployment put a character behind presents. The final pass moves all three starts to the open side of the table.

## Art sources

The catalog held 104 illustrated plates before the winter additions. Reuse includes the rowboat, catch and net, ice shelf, frozen pools, drift, stairs, cargo, deck fittings, trees, furniture, lamps and masonry. Three original transparent masters made with built-in ImageGen supply 27 missing pieces. Each prompt used [taproom](../illustrated/taproom.png), [crossroads](../illustrated/crossroads.png) and the [approved C illustration](../../../v2/assets/C-art.png) in that order. The existing offline packer isolates and indexes the pieces for the [local asset directory](../../../../../apps/web/public/environment/).

| Master | Exact prompt | Reusable parts |
| --- | --- | --- |
| [Lanternhouse](../illustrated/lanternhouse.png) | [Brief](../illustrated/lanternhouse.md) | Lantern house, beacon, bell, modular walls, window, door, steps, winch and chain |
| [Sugarworks](../illustrated/sugarworks.png) | [Brief](../illustrated/sugarworks.md) | Evergreen, gifts, sweets, bench, kettle, shelves, garland, fountain and coat |
| [Brineworks](../illustrated/brineworks.png) | [Brief](../illustrated/brineworks.md) | Cliff, shoreline, rocks, creel, drain, boiler, eddy, bunks and straw goat |

Native plate review caught pink flecks on the slate. The packer now maps the violet shadows on those two masters to the blue-grey range. Search with `node scripts/player-art/environment-catalog.mjs lighthouse --json`, `christmas` or `shore`.

## Visual corrections

| Scene | Before | Reviewed | Change |
| --- | --- | --- | --- |
| Lantern | [32](before-beacon.png) | [32](lightRoom-32.png) | Move the lens away from the back door. |
| Workshop | [32](before-workshop.png) | [32](sweetWorkshop-32.png) | Separate the tree and shelving. Close the last odd wall span. |
| Toy drain | [08](before-drain.png) | [08](map-1-9.png) | Paint the water below the drain and eddy, independent of insertion order. |
| Fountain | [10](before-fountain.png) | [10](map-1-11.png) | Clear the lower half of the floating figures with the label offset. |
| Hangar | [14](before-hangar.png) | [14](map-1-15.png) | Keep the 2 × 2 miniature clear of its own caption. |
| Great hall | [17](before-finale.png) | [Arrival](map-1-18.png) · [Opening](map-1-19.png) | Move the ship away from the shore, connect it via a gangway and clear the sightline to Titio. |

The archive was imported in a clean browser context. A second visual inspection of all 19 populated layouts confirmed clearance at the fountain, hangar and shoreline. Free GM placement remains available. The movement guide for an explicitly swim-only marker uses the union of reachable footprints. Each cell of a 3 × 3 base must fit within water even at tile seams.

## Reproduction

Run from the root with Node 24 and the dependencies described in the [guide](../expedition/pipeline.md).

```sh
node scripts/player-art/environment.mjs --check
node scripts/player-art/environment-catalog.mjs --check
npm test -- gm- bestiary-manifest pixel-art --maxWorkers=1
npx playwright test gm-diorama gm-environment gm-tavern gm-expedition gm-composition gm-titio --workers=1 --trace off --timeout=100000
npm run build
```

[Archive tests](../../../../../tests/gm-titio.test.ts) compare the saved JSON with `gmBackup(winterTable())`, check deployments, the closed wall, the open channel, the submerged bunks and actual movement. The [browser checks](../../../../../tests/e2e/gm-titio.spec.ts) drive the importer and the encounter selectors. No live campaign is needed.

## Fresh session routing

A new read-only Codex session received “Design a frozen sea cave preset for the encounter generator” with a request for a short inventory check, no edits and no role or skill names. It dispatched `diorama_environment_builder`, which followed the four skills, found the registered `seaCave` recipe and checked the 120 × 83 grotto plate with a 2 × 2 footprint. The CLI recorded both the spawn and the completed child task. An ephemeral run had selected the same role but could not load its temporary thread record and used the instructions directly. Use a standard fresh session to verify actual delegation.

## Previous winter pack before the furnishing pass

The current archive contains 19 main boards, six optional settings and four views of Promessas Cumpridas. The import review opened each board, moved a large swimmer, edited a cliff and checked the ten Portuguese profiles in the library and their miniatures in both directions. The print review compared the ten pages of selectable text against the profile entries. The corrected eight-arm Embrulhadora replaces the first illustration in the library, play view and printed bestiary.

The GM, art and catalog run passed 362 tests in 19 files with one worker. A repeat with simultaneous browser capture had exceeded the 20-second limit for the very large choke layout. The single-worker run kept the original timeout. Both offline environment checks passed with 134 plates. The production build passed with the existing chunk size warning. See the [composition checks](../composition/README.md) for seed comparisons and the tavern baseline.

## Original winter pack checks before the composition revision

The GM domain run passed 297 tests. The browser suite passed 39 tests. The two import checks then passed together in a fresh process, including the additional swimmer movement and cliff edit test. The browser reproduced all 24 reviewed boards, the 30 original northern and campsite views and the five tavern layouts. All 104 original asset entries matched the prior manifest. The offline checks verified 131 plates, and type checking and the production build passed with a bundle size warning.
