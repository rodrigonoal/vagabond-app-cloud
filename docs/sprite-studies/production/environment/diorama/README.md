# The Copper Cup

Open **Mesa → Encontros → Criar taverna**, then choose **Diorama** above the map or in the footer on narrow screens. The tavern is a new, undoable encounter. It takes up to four eligible heroes from the current encounter, falling back to the roster. A completely empty desk offers **Criar taverna e 3 protagonistas de exemplo**. That option also adds the sample heroes to the roster. [Sample party in dark mode](sample.png)

**Tática** is the initial view. The camera preference stays local to the mounted map. Both views use the same encounter, targets, footprints and movement rules. The experiment is available on square GM maps with sized participants. The only new layout is this 14 × 11 tavern.

## Visual review

[GM Desk](final-desk.png) · [Tactical](final-flat.png) · [Diorama](final-angled.png)

The [first render](initial-angled.png) clipped the books and mantel, left a gap in the bar and drew names over boots. [The original desk capture](initial-desk.png) shows how the scene fitted the panel. Compare the early [65%](65-angled.png), [70%](70-angled.png) and [75%](75-angled.png) ground heights at the same horizontal scale. At 65% the counter hid more of the archer. At 75% the rear and front ranks looked closer to the flat grid. At 70% the counter crosses the archer at waist height and leaves room for labels in the aisle.

The final view gives the rear wall space above the floor, brings chairs closer to tables and joins the two counter sections. Shadows sit at the figures’ feet. The floor, grid and tactical shapes use shorter rows. Character canvases stay upright at the original scale.

- [Behind the table](v2-table.png) and [behind the counter](v2-bar.png) show the selected figure, fading furniture and movement previews.
- [Adjacent opponents](v2-adjacent.png) show the bandit closing in and the raised caption over the hero.
- [Spell area](spell.png) shows the projected circle centered on the target square.
- [Early phone layout](mobile.png) and [final fit](final-mobile.png) show the switch moving into the footer. Portrait fit leaves space above and below the map and hides names at small cell sizes. Use **Deslocar vista** and [pinch to zoom](pinch.png) for detail.

## Sources and checks

The [environment catalog](../README.md) and [production workflow](../../workflow.md) document the original illustrations. This pass reused the registered environment PNGs, customized hero canvases and the existing bandit, thug and archer profiles from `f96b47d`. All captures came from the running app. No new artwork or image prompts were needed.

Run `npm test -- gm-diorama` for layout, large footprints, visibility and collision checks. Run `npx playwright test gm-diorama --workers=1` for the desk captures, unchanged sprite pixels and dimensions, view switching, targeting, ruler, spell persistence, mouse and touch checks. The browser fixtures use a local test desk.
