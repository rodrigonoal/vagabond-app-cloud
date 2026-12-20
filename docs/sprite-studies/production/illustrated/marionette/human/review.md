# Human vest binding review

This is a development study of human/masculine with vest, bare head, plain detail and no beard. The skin is sand, the eyes teal, the fabric teal and the trim jade. The original [human master](../../../source/human.png) contains the body at x 344, y 680, width 261 and height 212. The approved [C illustration](../../../../v2/assets/C-art.png), [Dwarf](../../dwarf.png) and [Orc](../../orc.png) supplied the art direction. The game still uses its existing sprites.

## Source and registration

The indexed source uses human.txt plate 9 and the vest accents. The old 62 by 44 body projected at (17,47) matches the [control](../../../../../marionette/evidence/approved-board-1.png). Of 180 exposed skin pixels, the hand windows contain 116. The rest are on the forearms. Cutting at the old visible outline leaves skin at the resting wrist when the arm lifts. The new illustrated torso continues under each sleeve. Separate cuffs cover the elbow and the hand covers the forearm.

- [Vest master and prompt](vest-packing.md) give 16 independent pieces, including six leather glove options. Inspect the [indexed result](vest-native.png) and [enlargement](vest-enlarged.png).
- [Bare hands and prompt](hands-packing.md) give nine independent poses. Compare the [native](hands-native.png) and [enlarged](hands-enlarged.png) colors. The unarmed control has bare hands. Gloves are an optional comparison in the posing room. The pinch remains unused until the bow is fitted.
- The [guide](../../../../../marionette/guides/human-masculine.svg) and [parts](../../../../../marionette/guides/human-masculine-parts.svg) use a 92 px floor line before the portrait inset. [HumanVest](../../../../../../apps/web/src/marionette/human-vest.ts) registers the isolated approved face, each new part and selected existing props. [CutoutMesh](../../../../../../apps/web/src/marionette/cutouts.ts) batches rigid textured quads using a 256 px sRGB atlas with transparent gutters.

## Review evidence

Compare the gloves [before](../../../../../marionette/comparisons/human/gloves-before.png) and [after](../../../../../marionette/comparisons/human/gloves-after.png) at the same scale. The earlier guard hit the forehead. The axe crossed the boot and the free casting hand could touch the cheek. The fitted grip angles, shoulder rotation and open palm approach keep those contours apart. The staff leans away from the temple. Check bare hands facing [west](../../../../../marionette/comparisons/human/poses-west.png) and [east](../../../../../marionette/comparisons/human/poses-east.png).

The first sequence omitted the rack from the illustrated view and let the pommel touch the fist during the stop. In the [revised pickup](../../../../../marionette/comparisons/human/pickup.png), the stand stays on the floor and the body shifts over the leading foot. [Comparisons and recordings](../../../../../marionette/comparisons/human/README.md#illustrated-vest) include the control, both hand treatments, GM and player windows. Check the original actor on the left against the preview on the right. The diagonal sash and silhouette still need review against the original single strap and wider wrists.

The neutral pigment check compares the original head to the isolated atlas. All differences on occupied texels are 29 dark outline pixels at the collar. The iris palette only reaches the head. Fabric stays on torso and sleeves. Trim also reaches the belt. Skin reaches the head, bare hands and exposed forearms. The GM and player checks compare the most frequent skin, trim and cloth colors with the original under the same light.

## Open work

This study has no release approval. The hair, alternative beard and detail layers, female costume, armor, equipped item variants, bow, brawl and turn still need bindings and individual review. The development comparison does not yet replace a portrait or a token. Review after those integrations at native size, with lighting and motion, before scoring. Two consecutive clean art reviews remain required.

## Portrait follow-up

The [sheet and editor](../../../../../marionette/comparisons/human/README.md#local-portrait) now support the unarmed neutral study behind a development query. The original upper face registered exactly. The first enlarged editor pass smoothed the fingers and buckle. The scoped pixelated rule restored the stepped scalp, iris and hand contours at desktop and 390 px phone widths. The sheet keeps its smaller, smoothed rendering. The belt and pouch remain identifiable on both sides, the feet share one baseline and the review found no visible separation in the neutral arms. This review covers the male vest only. The table still shows a diagnostic comparison beside the actor.

## Gala and heavy armor

Compare the [ten parts per costume](court-heavy-enlarged.png), [palette records](court-heavy-index.json) and [assembled views](../../../../../marionette/comparisons/human/README.md#formal-shirt-and-heavy-armor). The shirt uses a narrow bright edge on the collar and hem. Its original has a broader shaded trim. Recoloring leaves both gold buttons fixed. The plate retains the silver breastplate, clasp and shoulder caps. Drawing the bracers above the sleeve recovered the missing metal without moving the arms. The forearm remains behind the hand and weapon.

The first review caught an offset caused by sampling the face inside the old shirt frame. After correction the exact head atlas matched the vest. The agent compared editor and table views on both sides before the bracer fix, then both updated pose sheets, mask samples and 35 frames of the final reel. Hands stay distinct on the axe and spear. The shaft obscures much of the metal while crossing the chest. These are pilot observations for the male human. No collection approval has been recorded.

In the final six rest captures, each forearm recovered 83 to 86 silver screen pixels in the portrait editor, 18 to 23 in the GM view and 29 to 32 on the player display. The restored plates separate the sleeves and fists without opening the elbows. This check compares only the two directions of the resting armor.
