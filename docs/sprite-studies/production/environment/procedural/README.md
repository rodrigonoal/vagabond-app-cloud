# Procedural dioramas

[Open the illustrated review](index.html) · [Laurewind sources and interpretation](../laurewind.md) · [Production pipeline](../expedition/pipeline.md)

## Generate a map

1. Open **Mesa → Encontros → Gerar encontro tático**. Select **Só mapa** for an empty board or **Encontro completo** for an encounter.
2. **Cenário** starts on **Fantasia**. Choose **Laurewind** for the campaign locations. Select **Ambiente**, then **Tradição** for a temple or shrine. The Seer is a proposal. The Lost survives here in abandoned memorials. The Seeker and Servant have no assigned symbols or customs.
3. Choose **Tamanho**. Under **Geometria e terreno**, furnished recipes and the tavern allow explicit **Colunas**, **Linhas** and **Densidade**. Leave dimensions blank for a seeded plan. The minimum size keeps essential areas usable. Basic geometries keep the existing shape, section, obstacle and terrain controls.
4. Under **Semente e reprodução**, enter a seed or choose **Nova semente**. Use **Gerar prévia**, then **Ajustar configuração** to try another seed. Keep the same party, creatures, settings and recipe version for a repeatable encounter.
5. Choose **Criar novo encontro**, then **Diorama**. Use a marker’s context menu or Shift+F10 to change it. Changes use ordinary table saves. A backup preserves actual placements across recipe revisions.

For comparison try the One and Hearth temples at seed 32. Follow the tributaries through the stone hall, then look for the timber kitchen, garden and shared tables. Try the station at seed 7 and the warehouse with a large creature at seed 106.

## Prepare for offline play

Use the production build on HTTPS or localhost in a browser with service workers and available storage. From the generator click **Instalar mesa offline** once while online. Wait for **Abrir mesa local offline**, open it and bookmark `/mesa-local/` on that origin. Reopen this link in the same browser profile. The development server omits installation.

Local play uses this browser’s GM table. Export a backup before importing another campaign or clearing site storage. Cloud synchronization, account operations and live sharing require the connected app. The scoped worker caches the local entry, its build dependencies, miniatures and environment art. The installed page runs the shared tactical generator locally.

## Composition and review

The catalog covers 22 basic geometries, the furnished tavern and 49 registered recipes. There are also two material or vessel variants, the snowy camp and fishing boat. Twelve new fantasy recipes share the catalog with ten earlier recipes. The optional profile contributes fourteen sacred sites and thirteen other locations.

- The structural seed sets rooms, boundaries and approaches. Furnishing draws control groups of objects in functional areas. The planner reserves approaches, checks footprints and can remove optional scenery to reconnect dry floor. The tactical draft evaluates placement on the result. Water, difficult terrain and solid cover use the existing rules.
- The four illustrated sheets [Thresholds](../illustrated/thresholds.md), [Confluence](../illustrated/confluence.md), [Bayline](../illustrated/bayline.md) and [Showground](../illustrated/showground.md) supply the original 64 new packed images. [Stray Guardian](../illustrated/strayGuardian.md) replaces the wolf in the fourth cell of Confluence. The editor uses registered scenery and the wall renderer selects directional plates.
- The gallery contains 25 comparisons at 900 × 520. **Sem personagens** hides actors on the exact same board. **Primeira revisão** shows an earlier development pass where available. Generation in map-only mode is also exercised separately. View at native size for orientation and depth.

| Review | Correction |
| --- | --- |
| Stray shrine 32 and temple 19 | The original silhouette resembled a single horn. Compare the [original](before-strayShrine-32-empty.jpg) and [revised shrine](strayShrine-32-empty.jpg). The wolf keeps its raised muzzle and howls with its ear swept back behind the eye. |
| Hearth temple 32 and public shrine 32 | Removed tavern sign and rug spillover. Varied shrine surroundings by tradition. |
| Railway station 7 and travelling circus 32 | Continued rails beneath the engine, cleared platform edges and separated spectators from the performance area. |
| Wealthy district 32 and cave 97 | Kept rooflines, gates and rock edges visible. Sized repeating rock faces by their share of a run. |
| Warehouse 106 and Hearth shrine 49 | Opened storage aisles for large footprints. Rechecked sight after placement changes. |
| Narrow, tall and dense plans | Moved partitions away from access lanes. Tested both sides of each passable door. |

## Repeat the checks

Run from the repository root with dependencies and Playwright Chromium installed.

```sh
npm run build
node scripts/player-art/environment.mjs --check
node scripts/player-art/environment-catalog.mjs --check
node scripts/player-art/environment-review.mjs
node --import tsx scripts/player-art/environment-offline.mjs
npx vitest run tests/gm-architecture.test.ts tests/gm-expedition.test.ts
```

The render study uses an isolated offline Chromium context, installed assets and a test harness mounting the real map. It writes JSON and paired images under `test-results-art/offline`. Set `STUDY=verify` to preserve the first pass. Both scripts accept an optional environment ID regular expression.

Reviewed seeds 32, 7, 19, 49, 81, 106, 13, 42, 64 and 97 across four size settings. Seed 106 includes a young dragon. The final survey covered 740 pairs. Every encounter reached ready status and each actor had a move. The production UI check uses a disposable account fixture to install, disables networking, and exercises publishing, editing a marker, saving and reloading for all 74 choices. It rejects calls to the API while offline. The domain suites also check 160 seeded layouts per recipe and another 60 dimension and density cases per recipe.
