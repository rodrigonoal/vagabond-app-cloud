# Pixel art in Vagabond Codex

[Review the 21 ancestries](composition/README.md) and [all 315 current bestiary profiles](bestiary/README.md). The [original production gallery](sprite-studies/production/index.html) records the first iteration. [The approved studies](sprite-studies/v2/index.html) document the three directions. The original art for direction C was generated offline using the supplied references. The game reads local indexed rasters and transparent WebP assets. It makes no image service calls.

## Character data

`Decisions.appearance` is optional. The catalog in `packages/domain/src/appearance.ts` resolves a missing ancestry to human and missing gender to masculine, in line with old drafts. The GM can also resolve older localized ancestry labels. Unknown cosmetic keys are discarded and invalid selections fall back individually. Merely viewing a legacy character leaves the field absent. Reset removes the override.

Choose an ancestry in Create/Edit Sheet, expand **Appearance**, then use the normal save flow. The sheet, GM inspector and map use the same portrait. The `characterSprite` resolver reads worn armor and `handLoadout`. A two-handed item is drawn once. There is no independent player helmet assignment. Helmeted enemies use a dedicated helmet layer. Cosmetic clothing survives equipment changes. No class data is consumed by the renderer.

Cloud saves carry the choices in the existing character JSON. Campaign sharing and GM copies carry just the identity, appearance and equipped visual IDs in `combat.sprite`. They follow the existing snapshot semantics. Re-share and refresh the GM context to pick up subsequent changes to a copied character. No background polling was added. Old GM snapshots use the ancestry default on the map. A cloud portrait stays on the sheet.

## Artwork

The 96×96 renderer in `apps/web/src/art/miniature.ts` assembles trimmed rasters from `atlas/*.txt`. A blank line separates tiles. Each dot is transparent. The first 50 digits and letters in the renderer’s alphabet are fixed colors. The remaining symbols select fabric, eyes, skin or fur, hair, Draken horns and tail scales. The last pass adds a one-pixel contour. [Production briefs](sprite-studies/production/prompts.md) document source designs.

Each ancestry sheet has four masculine heads, four feminine heads and the corresponding two rows of four clothed bodies. The row orders match `collections` in the domain catalog. Preserve saved keys when reordering artwork. Face anchors locate irises or details according to the shape of the fringe and jaw. The renderer masks the original arms for two-handed grips and places the sleeves, held items and hands in order. Special fittings keep wings, talons, horse bodies, tails and liquid bases visible. Armor and equipment share art across compatible body types. Culture-inspired motifs are cosmetic interpretations.

The bestiary loads separately on first use. `creature-catalog.ts` maps each profile to an indexed tile or equipped portrait. `creature-fit.json` supplies the lossless master when available and registers each footprint. The common and giant crocodiles have independent 745×201 and 982×374 drawings. The map falls back to the marker symbol for an unknown enemy profile. Unlinked custom markers retain the existing symbols.

The GM map always shows available miniatures over transparent footprints, including in browsers with an old disabled sprite preference. The canvas uses its visible bounds and a single proportional scale. Nothing in tactical geometry reads a canvas. Direction arrows, selection, movement and hit testing remain part of the existing map. East mirrors the completed canvas. West displays its original orientation. North and south retain the last horizontal direction while the encounter map is mounted. A token with no horizontal history starts facing visually west.

[Five heroes facing nine enemies](composition/encounter.png) · [Crowded encounter](bestiary/dark-1520.png) · [Mobile](bestiary/dark-mobile.png) · [Appearance editor](sprite-studies/production/editor.png)

The earlier [anatomy experiments](pixel-art-anatomy/README.md) and [GM review](pixel-art-review/README.md) document retired prototypes.

## Validation

[Sprite registration and comparison sheets](registration/README.md) cover the head, clothing, armor, marking and grip combinations. The individual landmarks are in `apps/web/src/art/registration.ts` and `fitting.ts`.

Run `npm test` and `npx playwright test pixel-art`. The latter captures the encounter, editor and mobile equipment views in the Playwright output directory. The cloud-library browser tests use simulated HTTP responses. The domain suite also exercises the server validator and campaign snapshot round trip.
