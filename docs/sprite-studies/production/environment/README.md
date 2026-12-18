# GM Desk environment production

[Open the diorama atlas and gameplay recordings](hillclimb/index.html) · [Read the production notes and checks](hillclimb/README.md)

[Generate and install offline maps](procedural/README.md) · [Compare 25 rendered dioramas](procedural/index.html) · [Laurewind reference](laurewind.md)

[Titio do Doce · mapas de inverno e arquivo da Mesa](titio/README.md)

[Explore the northern route and woodland campsite](expedition/README.md) · [Add an environment](expedition/pipeline.md)

[Review the furnished tavern, three camera studies and five populated layouts](refinement/README.md).

The original environment work began on `gm-table-assets` at 0724b5b. Use [the production workflow](../workflow.md), the approved [C illustration](../../v2/assets/C-art.png), [Goblin](../source/goblin.png), Dwarf and Orc illustrated masters and [travelers](../review/travelers/travelers.png). Preserve the ongoing miniature and shadow work in the shared checkout.

## Checklist

- [x] Foundation. Register illustrated surface swatches, check repeat seams, custom maps, anchors, grid and tactical overlay order.
- [x] Forest. Inspect the transparent sheet, staged plates and contact edges. Check depth, selection, movement and labels with Vera, a wolf and a young dragon at the scale of [the original grid](review/before.png).
- [x] Dungeon. Inspect stone, walls, connections, open and closed doors, barrels, pillars and treasure. Check a large creature, sight lines and corridor movement.
- [x] Editing and persistence. Search, preview, placement, inspection, duplication, mirroring, deletion, tactical roles, local saves, backups, copies, shared presentation and Live Table.
- [x] Expansion. Register remaining floors, wilderness, ruins, interior and settlement batches after both benchmarks. Review each in GM Desk.
- [ ] Generation. Compare deterministic maps with their tactical originals, including occupied spaces, passages and empty rooms. Check themes, zoom and mobile, full build and regression suites.
- [ ] Release. Inspect west and east in two consecutive clean reviews. Record accepted evidence here.

## Foundation review

[Grass in GM Desk](review/foundation.png) at the same 666 × 444 as the baseline. The first grid at 54% dominated the green swatch. Reduced the default to 38%, preserving custom opacity. The four-cell repeat keeps the small tufts clear of the figures. Player stance and 2 × 2 dragon remain intact. Checked the staged PNGs, exact packer output, typecheck, domain tests and Playwright movement through reload. This checkout also contains separate miniature fit and contact edits.

Each master and its exact integrated ImageGen brief belong together in illustrated/. Review before staging. Use `node scripts/player-art/environment.mjs`, inspect test-results-art/candidates/environment, then repeat with `--install` or `--check`. The app serves only packed local PNGs. Keep movement and sight rules in the existing domain engine.

## Woodland review

The illustrated oak was clean before palette reduction. Nearest pigments caused [flecks in the oak](review/oak-before.png) and [tan pine tips](review/pine-before.png). Classifying the greens before edge averaging restored the [oak](../../../../apps/web/public/environment/oak.png) and [pine](../../../../apps/web/public/environment/pine.png). The six transparent plates passed art direction review. Compare [behind](review/woodland.png), [selected](review/selected.png) and [in front](review/front.png) at the same scale. The soil markers no longer add stack badges. The GM Desk test walks Vera around the tree, checks both depth orders and reloads. The domain test compares a decorative tree with the same trunk marked as a wall.

## Vault review

The illustrated vault provides cap, face, broken block, pillar, barrel, chest, closed arch, open arch and crate. Checked each indexed plate against its isolated source before installation. [The chamber](review/vault.png) and [the threshold](review/passage.png) show the same grid at 60 px. The art review identified a decorative broken wall touching a solid partition. The fixture now assigns that block the existing wall terrain. Openings use an empty transparent arch. The browser test moves the hero through the arch. The domain test verifies that closing a door blocks sight and movement, and widening the passage admits a larger footprint.

## Editing and persistence

[Desktop catalog](review/catalog.png) and [mobile search](review/mobile-catalog.png) use the existing marker placement and inspector. The decorative default, wall configuration, mirroring, movement, duplication, deletion, uploaded underlay and zoom were exercised with Playwright. Verified player display updates through the existing BroadcastChannel in a second browser window, including reload and unpublished props. This branch has no separate network Live Table client. Backup restore and the cloud snapshot split and merge preserve the prepared and current state. No external account or deployment was used.

## Generator amendment

- [ ] Extend the existing Mapa inputs, preserving current settings, advanced overrides, TL and manual selection, seeds and preview confirmation. Add Ambientação (Nenhuma, Discreta, Normal, Densa).
- [ ] Define ground, geometry, entrances, structural rules, circulation, suitable props and density for Sala simples, Câmara de masmorra, Cripta, Cavernas, Clareira, Floresta, Estrada, Acampamento, Taverna, Armazém, Ruínas, Mercado and Travessia de rio.
- [ ] Keep decorative selection independent of the validated geometry, enemy and deployment streams. Verify density invariance and reproduction including orientations. Explain deterministic fallbacks.
- [ ] Verify Encontro completo, Só mapa, Só inimigos and Copiar mapa atual, preservation options, saved props and editability.
- [ ] For every preset review actual GM Desk renders of small, medium and large layouts across seeds. Retest the same seeds after improvements. Include mixed sizes, sight, deployment, entrances, diagonal paths, distances, overlap checks and broad seeded regression tests.

## Guildhall and surfaces

Used the woodland and vault masters with the three canonical references. The 12 guildhall plates retain the chair slats, table openings, books, hearth and separate altar flame. The wood and stone sides of [the room](review/guildhall.png) show the same actor scale and an open passage. Tested moving both the hero and the table. [Floor swatches](review/floors.png) show the eight painted surfaces on the combat grid. The packer compares opposite edges pixel by pixel after registration.

## Crossroads

[Settlement](review/crossroads.png) and [mobile crossing](review/bridge-mobile.png) show the nine plates in dark mode. Corrected [tent flecks](review/tent-before.png) in palette assignment and checked transparency on the indexed assets. Verified walking onto the deck. The hero and stack indicator share a small space there.

- [x] Refine silhouettes, line weight, surface perspective and relative scale. Check connected walls, fences and bridges with mounted artwork and actual figures.

## Scale and connections

The art director flagged oversized mugs, a 43 px barrel beside a 48 px hero, the bed facing the wrong way, double posts, an arch crossing the hair and a badge over the bridge. Compared the isolated source plates and replaced the furniture, wall, cap and doorway with [joinery](illustrated/joinery.md) and [threshold](illustrated/threshold.md). Kept the superseded masters. Reclassified barrel pigments and reduced its height to 33 px at 60 px per cell. A long wall now shows a continuous coursed stone top. The doorway leaves the full side passage open. Added a vertical fence, vertical span and connecting deck. Joins follow neighboring markers even across separate tokens.

Compare [hall](review/guildhall.png) with [revised hall](review/guildhall-joined.png), [arch](review/passage.png) with [side passage](review/passage-joined.png), [posts](review/crossroads.png) with [joined fence](review/crossroads-joined.png), and [mobile deck](review/bridge-mobile.png) with [unobscured crossing](review/bridge-mobile-joined.png). Typecheck, nine GM Desk scenarios and three focused reruns passed.
