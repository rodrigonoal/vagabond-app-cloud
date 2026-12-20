# Dwarf proportions and equipment clearance

The two fitted studies use the shared biped graph. These are geometric comparisons against the frozen catalog. No player skin has been replaced.

## Reference and choice

[Female measurements](feminine-source.json) and [male measurements](masculine-source.json) identify the source PNG, illustrated heads, packed slots, hashes and native masks. The two vest bodies are slots 14 and 10. The isolated heads use braids without a beard in slot 5 and bare without a beard in slot 1. Sixteen dressed controls matched the archive. West coordinates use pixel centers with a drawing origin of (0,24) on a 96 × 120 cell. The floor is y 92.

| Evidence | Female | Male |
|---|---|---|
| Source layers | [Native](feminine-source-native.png), [3×](feminine-source-3x.png) | [Native](masculine-source-native.png), [3×](masculine-source-3x.png) |
| Heads without beards | [Native](feminine-source-clean.png), [3×](feminine-source-clean-3x.png) | [Native](masculine-source-clean.png), [3×](masculine-source-clean-3x.png) |
| Blind width comparison | [West](feminine-west-blind.png), [east](feminine-east-blind.png) | [West](masculine-west-blind.png), [east](masculine-east-blind.png) |
| Vest overlay | [West](feminine-west-reference.png), [east](feminine-east-reference.png) | [West](masculine-west-reference.png), [east](masculine-east-reference.png) |
| Selection before reading keys | [Column 3](feminine-key.json), short standard | [Column 1](masculine-key.json), short broad |
| Independent changes | [West](feminine-fit-west.png), [east](feminine-fit-east.png), [key](feminine-fit.json) | [West](masculine-fit-west.png), [east](masculine-fit-east.png), [key](masculine-fit.json) |
| Posing room project | [Female](feminine-study.json) | [Male](masculine-study.json) |
| Guide and separate parts | [Guide](../../guides/dwarf-feminine.svg), [parts](../../guides/dwarf-feminine-parts.svg) | [Guide](../../guides/dwarf-masculine.svg), [parts](../../guides/dwarf-masculine-parts.svg) |

The blind review selected the normal female span in both directions. In the narrower version the far forearm disappears into the chest during the axe hold. The broader male kept the compact silhouette and weight. All 72 poses were reachable. Compare short standard directly with short slender in rows one and two of the [west](contacts-west.png) and [east](contacts-east.png) contact sheets. The next rows show both fitted bodies and the beard volume. The short slender control is useful for comparison only.

| Landmark | Female | Male |
|---|---|---|
| Height to crown | 74 px, 0.851 human | 76 px, 0.874 human |
| Shoulder span | 31 px, 1.00 human | 38.75 px, 1.25 human |
| Shoulder centers | 32 and 63 at y 62 | 28.125 and 66.875 at y 64 |
| Skull proxy | 41 × 38 | 45 × 44 |
| Iris center | 47.64, 41.79 | 45.92, 41.08 |
| Vest palms near and far | (21.87, 70.76) and (72.88, 70.62) | (19.23, 74.02) and (74.92, 74.14) |
| Foot centers | 29 and 68 at y 92 | 29.5 and 66.5 at y 92 |

The female crown is estimated at y 18 under the hair. The male bare crown starts at y 16 before the outline and 15 with the outline. Shoulder estimates from seams have 2–3 px uncertainty. The palms began roughly 9.5 and 7.4 px below their references. The projects fit the measured guard without pinning the arms during strikes. Placing the feet at the source centers with unchanged hips and legs made the rear ankle unreachable. Wider hips, a changed leg ratio and wider boots allow the stance. Leg ratios of 0.82 and 0.74 remain shorter than the human unit. No knee override was needed. The raised rear sole in the female mantle is specific to that outfit.

## Motion and layering

[Playback](sequence.webm) shows each parent beside the fitted model in both facings. Compare the earlier contacts [west](before-west.png) and [east](before-east.png) with the revised sheets above.

- Ankle caps extended through the soles by 0.89 and 1.33 px. Joint radii now stop at the sole plane.
- Before pickup the hand overlapped the waiting grip. The shoulder now reaches farther while retaining the elbow bend. The hand clears the handle by 1.65 and 1.66 px at rest. The [first recovery](return-before.png) dipped below the stand and appeared to put the weapon down early. In the [revised recovery](return-after.png), the center of the guard clears the stand by at least 3.36 and 4.53 px across frames 139–145 and 319–325. The lower edge still passes in front.
- The [male axe discontinuities](axe-before.json) include a 3.29 px tip jump at phase 0.279. Each row gives the sample index, support hand, elbow and tip displacement in pixels and the two angles in degrees. The solver now picks one reachable support position and angle correction for the clip. Across 1,001 samples, female spacing stays 13 px and male spacing stays 15 px with a 5 degree correction.
- The staff now considers the fitted rear boot. The narrower shoulders require a slight incline to reach a planted staff. Minimum shaft clearance above the boot is 1.19 and 2.40 px. The bow tip now extends at least 3 px past the palm at full draw.

The [seven beard rows](masculine-source-beards.png) are complete heads. The forked beard with bare hair occludes 14 of 75 near hand pixels in the original vest and 27 of 87 in the robe. The [overlap report](overlap.json) translates the measured head masks with the skull and compares them against projected grip discs. Painting the forked head over both hands would cover the entire support grip on the axe. Keep the terminal forearm, held shaft and support hand in front during the attack, with the elbow behind the ribs. Preserve intentional resting overlap, beard forks, braids and bands. This test predicts possible masking defects. Final painted layers still need review.

The browser fit test imports each project and its editable parts. The axe contact was captured in the posing room for [female west](import-feminine-west.png), [female east](import-feminine-east.png), [male west](import-masculine-west.png) and [male east](import-masculine-east.png). The male captures include the beard control.

## Reproduction

Run with Node 24 and a local development server. The first three commands compare the checked-in evidence. The last renders the movie.

```sh
node scripts/marionette/compare.mjs dwarf
node scripts/marionette/family-fit.mjs dwarf
node scripts/marionette/dwarf-contacts.mjs
node scripts/marionette/reel.mjs dwarf
```
