# Human proportion study

Run `node scripts/marionette/compare.mjs human` against the local Vite server to repeat the study. Use `--write` for a new set after preserving the previous result. The script reads frozen catalog images. All poses use the same scale, camera, head size, prop, phase and floor across the three columns. Each key records the source sheet, row, rig values, facing, hand positions and constraint failures. An empty failure list describes reach only.

## Blind review

First compare [female west](feminine-west-blind.png), [female east](feminine-east-blind.png), [male west](masculine-west-blind.png) and [male east](masculine-east-blind.png). The six rows show rest, sword guard, sword contact, axe, punch and bow draw. All 72 poses were reachable.

Then compare the [female](feminine-west-reference.png) and [male](masculine-west-reference.png) vest overlays. The registered illustration below each row is the unarmed original. The source has no matching attack frames.

The art director chose the first female column and the third male column before opening the keys. The narrower chests merged the support arm with the torso on the axe. The wider options allowed more bow clearance but made the guard look too square. The differences were small at native resolution. Keep the candidate shoulder spans of 0.88 for [slender](feminine-key.json) and 1.00 for [standard](masculine-key.json). Each alternate differs by 0.08. This is a relative choice for these human references only.

## Rest guard

All three female poses placed the hands about 4.5 pixels below the vest reference. The horizontal difference stayed below one pixel. In the [west](feminine-west-guard.png) and [east](feminine-east-guard.png) studies the wrist targets rise by 4.5, 0, 2.25 and 3.75 native pixels. The shoulders and limb lengths stay fixed. From top to bottom the rows are bare controls, scarf, vest, court and coat.

The first three candidates had mean absolute vertical errors of approximately 0.82, 3.81 and 1.56 pixels across eight hand centers in the review. The fourth, added after that review, puts both palm centers at y 68.59 to 68.63, within 1.1 px of the measured 67.54 to 69.57 range. Open [the fourth study](feminine-lift-3.75.json) via Import, Solo, Slender, Rest. Release targets before playing other motions. The comparison script imports this file in a clean browser context and verifies the saved study. No game defaults changed.

The far palm in scarf remains roughly five pixels outboard of the visible skin. Check the hidden sleeve before treating that fragment as the hand center. Other open issues are the string grazing the chin and the support elbow becoming hard to follow during the axe swing. The earlier staff hit the head. The revision clears the skull by at least 2.5 px and the soles or hooves by at least 2.65 px in the 101-phase sweep of 11 skeletons. A complete visual pass of the revised motion is still open.
