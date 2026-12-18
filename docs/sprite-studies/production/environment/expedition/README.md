# A rota do norte

[Four playable benchmark encounters](northern-route.json) · [Current furnishings and terrain](../furnishing/README.md) · [Approved tavern](../refinement/README.md) · [Production guide](pipeline.md)

Use the backup in a separate test desk. Restoring a GM Desk backup can replace the current desk. To keep your current roster, open **Mesa → Encontros → Gerar encontro tático**. Select **Ambiente**, choose a preset and enter a number in **Semente e reprodução**. Choose **Gerar prévia → Criar novo encontro → Diorama**. The initial view is **Tática**. The two views share movement, footprints and save data.

| Rua Nevada | Porto Congelado |
| --- | --- |
| [![A última feira](snowStreet-32.png)](snowStreet-32.png) | [![Maré baixa](frozenDocks-32.png)](frozenDocks-32.png) |
| **Navio** | **Caverna de Gelo** |
| [![O estandarte vermelho](sailingShip-32.png)](sailingShip-32.png) | [![O estreito de cristal](iceCave-32.png)](iceCave-32.png) |

[Compare the v1 layouts and the v2 revision with or without the party](../composition/index.html). The generator offers **Acampamento nevado** and **Barco de pesca** when their parent environments are selected.

## Review at gameplay scale

Each link opens an actual GM Desk capture. The first is the curated encounter in the backup. The other five vary terrain, props or deployment. All four v3 benchmarks use seed 32, medium size, standard distance and automatic arrival. Bran, Fia and Nim have appearance seeds 84, 85 and 86. Fia uses the feminine human sprite. Each group faces a bandit, archer and thug. Seed 106 replaces the thug with a young dragon occupying four squares.

| Environment | Encounter | Benchmark and five variations |
| --- | --- | --- |
| Rua Nevada | A última feira | [32](snowStreet-32.png) · [7](snowStreet-7.png) · [19](snowStreet-19.png) · [49](snowStreet-49.png) · [81](snowStreet-81.png) · [106](snowStreet-106.png) |
| Porto Congelado | Maré baixa | [32](frozenDocks-32.png) · [7](frozenDocks-7.png) · [19](frozenDocks-19.png) · [49](frozenDocks-49.png) · [81](frozenDocks-81.png) · [106](frozenDocks-106.png) |
| Navio | O estandarte vermelho | [32](sailingShip-32.png) · [7](sailingShip-7.png) · [19](sailingShip-19.png) · [49](sailingShip-49.png) · [81](sailingShip-81.png) · [106](sailingShip-106.png) |
| Caverna de Gelo | O estreito de cristal | [32](iceCave-32.png) · [7](iceCave-7.png) · [19](iceCave-19.png) · [49](iceCave-49.png) · [81](iceCave-81.png) · [106](iceCave-106.png) |

### Rua Nevada

[First street](initial-snowStreet-32.png) → [Market crossing](snowStreet-32.png). The high contrast between stones competed with feet, and the well obscured a figure. Reducing the middle values in the floor swatch kept the snow bright. The draft now considers the visible height of foreground props when choosing starts. The façade rows leave an alley at the back. A wider lane runs between the market and the garden walls.

### Porto Congelado

[First piers](initial-frozenDocks-32.png) → [Working quay](frozenDocks-32.png). Plain rectangular water patches lost their depth. Timber edges now meet the exposed sides of the platforms, and the darker boards separate snow from cargo. Warehouses, lamps, drifts, carts and barrels came from the inventory. The new quay faces, ropes, moorings, net, ice, skiff and cargo complete the working areas. Both opposing groups can reach the shore by the pier landings. Water retains the game's swimming rules.

### Navio

[First deck](initial-sailingShip-32.png) → [Cutaway rail](sailingShip-32.png). The rail hid supplies, and in the layout sweep seed 20 stranded two squares between cargo and the bow. Moving the stacks one rank inboard and lowering the front rail restored circulation. A single tapered deck holds both masts. Only their sockets occupy squares. The hatch, stairs and gangway lie underfoot. Cargo and the gangway carry over from the dock.

### Caverna de Gelo

[First cavern](initial-iceCave-32.png) → [Linked chambers](iceCave-32.png). The original lower rock bank repeated at even intervals and captions faded into the snow. Unequal cliff widths, low ledges, exposed rock, distinct shoulders and a darker floor separate the two chambers. A common route crosses the narrow section. Pools are difficult terrain. Their frozen surfaces use the existing area and movement rules.

## Independent campsite test

A fresh session in an isolated checkout started with the repository instructions and one request, “Create a small woodland campsite preset for the encounter generator using existing assets.” It followed the project agent file directly because the running client had loaded its agent list before the new role existed. The four skills and the catalog were available in that checkout.

[Acampamento na floresta](woodlandCamp.md) needed one recipe and no changes to the renderer or asset pack. The first captures exposed a hidden fire and a bush behind a creature’s head. The final placements keep both silhouettes clear. The clean checkout also revealed that Git could convert the pack manifest to CRLF on Windows. The repository now keeps that generated file in LF for byte comparisons.

[Compare all twelve ground materials](floors.png) in the editor.

## Production sources

All five new masters were generated with the built-in ImageGen tool and packed offline. The linked text files contain the prompts. The transparent sheets reference [taproom](../illustrated/taproom.png), [crossroads](../illustrated/crossroads.png) and the [approved C study](../../../v2/assets/C-art.png). The opaque surface atlas references [surfaces](../illustrated/surfaces.png) and taproom.

| Master | Prompt | Use |
| --- | --- | --- |
| [Frostfair](../illustrated/frostfair.png) | [Brief](../illustrated/frostfair.md) | Façades, winter variants, lamp and ground dressing |
| [Northgrounds](../illustrated/northgrounds.png) | [Brief](../illustrated/northgrounds.md) | Winter paving, sea, planking and ice |
| [Harbour](../illustrated/harbour.png) | [Brief](../illustrated/harbour.md) | Piers, rope, cargo, fishing and ice |
| [Clipper](../illustrated/clipper.png) | [Brief](../illustrated/clipper.md) | Masts, rigging, helm, bow, stern, rail and deck fittings |
| [Glacier](../illustrated/glacier.png) | [Brief](../illustrated/glacier.md) | Ice walls, formations, rock, frozen pool and ledge |

The gallery uses the same 1720 × 1180 desktop viewport and fit command throughout. The camera compresses the ground to 58% of its original height with zero yaw. No character or creature artwork changed.

## Verification of version 1

The [verification commands](pipeline.md#verification) passed 251 GM tests and 28 focused browser tests. The geometry sweep covered 160 seeds per preset, 800 layouts in all. The archived encounters matched freshly generated data and survived a second export and restore. The offline checks verified 104 plates, including all 64 originals. Type checking and the production build passed with a warning about bundle sizes.

The combined browser run used one worker with extended timeouts. Its process loaded the campsite before the last bush adjustment. A fresh process repeated both campsite tests with standard timeouts and reproduced all six independent captures byte for byte. All 24 main captures also matched their reviewed versions. A second visual inspection checked figure scale, captions and the two tent occlusion views. The raised labels now clear Nim’s hair. Pixel comparisons with the approved tavern found zero differences across all five furnished layouts.
