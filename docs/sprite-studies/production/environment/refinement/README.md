# The Copper Cup · furnished taverns

[GM Desk](desk.png) · [Tactical](flat.png) · [Diorama](angled.png) · [Phone](mobile.png) · [Zoomed phone](pinch.png)

## Review the room

Open **Mesa → Encontros → Criar taverna → Diorama** for the fixed 14 × 11 encounter. On an empty desk, **Criar taverna e 3 protagonistas de exemplo** adds a [sample party](sample.png) to the roster. The action can be undone. **Tática** opens by default. Diorama is available on square GM maps with sized participants.

For a new layout, open **Encontros → Gerar encontro tático**. Under **Ambiente**, select **Taverna mobiliada**. Choose the party and enemies, enter a seed under **Semente e reprodução**, then use **Gerar prévia → Criar novo encontro → Diorama**. On a narrow screen, the view buttons sit below the map. Use **Deslocar vista** for pinch and pan.

## Camera decision

We compared the same 14 × 11 scene at a common cell width in the running desk. The percentages describe projected row height relative to column width. All three are orthographic. Each miniature stays upright about its feet.

| Study | Observation |
| --- | --- |
| [70%](camera-70-0.png) | The original projection leaves more open space between ranks. The floor dominates the short walls. |
| [58%](camera-58-0.png) | The timber frames and counter read as upright. Movement lanes remain aligned with the screen. **Selected for play.** |
| [58% with 7° rotation](camera-58-7.png) | The skew adds depth on the side walls. It costs corner space and makes it harder to trace a row past the bar. |

The alternate cameras remain in the Playwright study. The selected view projects the ground, grid and range guides together. Figures use the same canvas pixels and aspect ratio as in Tactical, displayed about 10% larger. The human is the scale reference. Compare the [editor](human-feminine-editor.png), [second body](human-masculine-editor.png) and [GM Desk](human-gm.png) captures with both facings. Character layers, masks and mechanical footprints are unchanged.

## Visual changes

[Original prototype](../diorama/final-angled.png) → [upright walls](first-angled.png) → [rug and sign](second-angled.png) → [final room](angled.png). Compare the fixed encounter at the same viewport size.

* The original stone perimeter read as paving. Timber bays now stand on stone footings. Side rails follow the depth axis, the front sill exposes the aisle, and door leaves follow the opening. Wall cells determine joins, posts and gaps. Collision and sight still use the encounter geometry.
* A doubled beam above the [projecting book nook](four-seed-32.png) made two competing rooflines. The rear run now stops at the step and the post bridges the [inside corner](seed-32.png).
* Chairs face adjacent tables. End-on tables, bar returns and side chairs use their own illustrations. Contact shadows sit beneath the feet and furniture. Compare the selected figure behind the [bar](bar.png), [table](table.png) and [divider](screen.png) with the [adjacent position](adjacent.png).
* The rug breaks up the repeated floorboards and keeps the central aisle clear. Compare [early spell contrast](four-spell.png) with the [active grid and spell area](spell.png). Range guides sit above the floor dressing and below the figures.
* Dense mode hid architectural spans in the [early phone capture](early-mobile.png). At [91% fit](mobile.png) the walls and door are complete. Captions stay hidden at that density and return at [183%](pinch.png).

## Generated rooms

The v1 preset reserves an entrance approach before placing the bar, hearth, stock and dining groups. A rejected table takes its seats with it. Wall returns, book nooks and storage vary with available space. The shared generator checks circulation and deployments. To repeat a result, keep the generator version, seed, party, enemies and controls fixed.

These live captures use medium size, standard distance, automatic arrival and full generation. Bran, Fia and Nim have appearance seeds 84, 85 and 86. Fia uses the feminine human sprite. Each opposing group has one bandit, one archer and one thug. The fixture in `tests/e2e/gm-tavern.spec.ts` recreates the party and takes the screenshots at 1720 × 1180. The columns compare successive passes at the same viewport and fit setting.

| Seed | Early | Final | Detail to inspect |
| --- | --- | --- | --- |
| 7 | [Early](first-seed-7.png) | [Final](seed-7.png) | West entrance and rear step beside the shelves |
| 19 | [Early](first-seed-19.png) | [Final](seed-19.png) | Right-hand bar and two end-on tables |
| 32 | [Early](first-seed-32.png) | [Final](seed-32.png) | South entrance, projecting nook and L-shaped bar |
| 49 | [Early](first-seed-49.png) | [Final](seed-49.png) | Long cross-room approach through the central aisle |
| 81 | [Early](first-seed-81.png) | [Final](seed-81.png) | Deep serving area and fireside divider |

## Art and verification

Follow the [production workflow](../../workflow.md) and [reference gallery](../README.md). The three transparent masters and generation prompts are [taproom](../illustrated/taproom.png) ([prompt](../illustrated/taproom.md)), [sills](../illustrated/sills.png) ([prompt](../illustrated/sills.md)) and [inn](../illustrated/inn.png) ([prompt](../illustrated/inn.md)). The offline packer produces 17 additional plates. Run `node scripts/player-art/environment.mjs --check` to verify the installed PNGs and manifest.

The production build, pack check, 279 focused unit tests and nine Diorama and tavern browser tests passed. The layout tests cover 500 seeds, all arrival settings, clear approaches, connected floors, prop overlap, and repeat generation and movement on the five populated boards. Browser checks cover mouse and touch movement, zoom, occlusion, targeting, ruler, spell placement, save and reload, and creating a generated encounter through the preview.

Of 95 broader GM browser tests, 90 passed on the first run. Three bestiary checks passed on rerun. Two marker background color assertions in `gm-map-tools.spec.ts` and `gm-workspace.spec.ts` also fail on the original baseline. The human editor and desk review passed separately. The five rooms are ready for visual approval. Further environments remain on hold.
