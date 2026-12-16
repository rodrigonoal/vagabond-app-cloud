# Static pose review

Choose an ancestry in the [gallery](../gallery.html#human). Start with **Poses · retratos no editor**, then compare the same eight saved characters in **Poses · mapa nas duas direções**. The browser captures use the live portrait editor and GM Desk. The gallery also includes the previous appearance, individual fittings, marks, beards, hair and environment checks. Select 1× to see the source pixels of a sheet.

## Evidence

- [Human](human/fitting.png), [Dwarf](dwarf/fitting.png), [Centaur](centaur/fitting.png) and [Harpy](harpy/fitting.png) established the four initial fits. Compare [illustrated gestures](../illustrated/human-gestures.png), [paired hands](../illustrated/traveler-carry.png) and [individual items](../illustrated/traveler-ready.png) with their assembled poses. The adjacent Markdown files preserve the production briefs.
- [Harpy and Air Kindled](harpy/glide.png) compares the head pass on the same airborne body. See the [review](harpy/README.md) for collar placement, matching pigments and all 56 fits.
- [Fiend](fiend/horns/README.md) compares the tied and cropped cuts with identical horn settings. The editor and map show all three corrected roots beside a working control.
- [Acid and Water](acid-kindled/pilot.png) records the first two Slime concepts. See the [full wardrobe](acid-kindled/suits.png), [marks](acid-kindled/marks.png) and [saved characters](acid-kindled/gm.png). The four illustrated masters are resin, facets, alchemists and crucible.
- [Kobold](kobold/pair.png) alternates original and revised rows. The male heads serve as controls for the four new [female portraits](../illustrated/kobold-dart.png). Inspect [snout and iris](kobold/after.png) and [tail clearance](kobold/tail.png) separately.

## Pose coverage

The 337 loadouts across 299 garments and suits produced 100,763 composites per direction. The two final catalog passes each covered 1,194 examples at revision `dd419317`. These visual samples complement the full automated pose matrix. Each ancestry has a separate decision and digest in `review.json`.

The left member of each pair in west and east is revision `207aad1`. Its neighbor uses the same appearance, equipment and facing. The fitting sheet has one row per garment, beginning with resting hands. The editor montage uses actual browser screenshots. The GM grid shows the same characters in both directions. The three environments use the local Diorama build with the same art module.

Use `ART_REVIEW=test-results-art/poses` and extract the original `apps/web/src/art` and `packages/domain/src/appearance.ts` from that revision under `test-results-art/poses/baseline/`. Run `node scripts/player-art/poses.mjs human` and repeat per ancestry. The matrix includes the empty pose, each side individually, every ordered pair of the 17 prop families, and the 13 shared grip views. It deliberately covers more combinations than a starting inventory permits. In the paired sheets the first 18 samples of each base are empty and individual items. The next 13 have two hands on one object. The last 14 show contrasting dual grips. The catalog test also equips each real item with every allowed grip.

For a read-only replay on the accepted revision, run `node scripts/player-art/poses.mjs human --verify` without extracting the baseline. This compares the two rendered directions and their combined digest with the accepted record. Both verification commands replay the [starting choices at the time of the pose review](looks.json). Normal generation uses the current player defaults. When approving new pose and inspection digests, store their input appearances in this file. The [live catalog](../gallery.html#west) tracks subsequent changes to the starting looks.

Run `node scripts/player-art/gestures.mjs --check` to validate the sheets against the original illustrations. Run `node scripts/registration-review.mjs human` with `EXPANDED_REVIEW=1` for current hairstyles and gear. Clear that variable to replay the frozen cases. Run `tests/e2e/pose-review.spec.ts` with `VAGABOND_POSE_REVIEW=human` to compare saved portraits and both map facings. Verify the silhouettes visually before refreshing any record.

## Final pixel inspection

Set `ART_REVIEW` to `test-results-art/final`. Substitute one ancestry ID at a time for `human` in the following commands.

1. Run `node scripts/player-art/inspection.mjs human --verify` to replay the accepted pixels in both directions. Omit `--verify` to build the inspection sheets in the scratch directory. The cross product of head, horn shape, beard, mark and outfit covers 10,460 combinations across the collection. Each is rendered at rest and with one of four rotating loadouts, for 20,920 composites per direction.
2. In `details.png` compare the plain face with each marked face on the same head and jaw. In `joins.png` follow each cut through every collar, alternating resting and raised arms. These two sheets per ancestry show 1,473 facial variations and 1,492 garment fits across the collection. The Dwarf forked beard and one Fiend braid cross an outlined knuckle. The inspection pins the exact foreground pixels for these fits. See each `inspection.json` for the decision.
3. Set `ART_CHECK_MARKS=1` and run `node scripts/composition-colors.mjs human` to compare each color change with the visible source pigment. Run `node scripts/player-art/precision.mjs human` for independent cloth and accent masks. The two checks covered 364,842 palette renders and 131,880 fabric and trim combinations.
4. For the optional spots, extract `apps/web/src/art` and `packages/domain/src/appearance.ts` from `f815b9b7` under `test-results-art/final/before-mark/`. After generating the inspection sheets, run `node scripts/player-art/swatches.mjs kobold` and repeat for `grimalkin` and `acid-kindled`. Each horizontal pair shows the same marking before and after the contrast adjustment. The mask must cover exactly the same pixels. Compare [stone fur](grimalkin/swatches.png), [bronze and rose scales](kobold/swatches.png) and [gel under the hood](acid-kindled/swatches.png).
