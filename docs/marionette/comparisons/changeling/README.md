# Changeling mannequin study

## Source measurements

The Dúplice catalog uses court as its first civilian outfit. The [female](feminine-west-blind.png) and [male](masculine-west-blind.png) blind comparisons both favored the second width column. The preferred parents were column 2 and column 1, respectively. Their [female](feminine-key.json) and [male](masculine-key.json) keys identify slender at 0.88 of standard span and standard at 0.92. The original palms and shoulder line increase those spans to 28 and 31 px.

| Control | [Feminine](feminine-source.json) | [Masculine](masculine-source.json) |
|---|---|---|
| Hair | tied | sweep |
| Height to crown | 80 | 81 |
| Skull width | 34 | 36 |
| Shoulders | (34,53) and (62,53) | (32,56) and (63,56) |
| Source sole centers | (32.5,92) and (61,90) | (31.5,92) and (64,92) |
| Primary iris | (46.96,33.65) | (48.5,34) |

All positions use native pixels from the top left. The source floor is Y 92. The [female reference stance](feminine-reference-stance.json) retains the raised boot. The fitted [female](feminine-study.json) and [male](masculine-study.json) projects ground both. Compare the [female west](feminine-fit-west.png) and [east](feminine-fit-east.png), then the [male west](masculine-fit-west.png) and [east](masculine-fit-east.png). The twelve hair options preserve both eyes and mirroring across the [female](feminine-source-registration.png) and [male](masculine-source-registration.png) boards. Preserve the anatomical right sleeve when binding the shirt.

## Shape endpoints

The existing doppelgang trait has no separate physical alternate in the appearance list. Open Solo, select a Changeling project, expand Shape change and pick another guide. Swap shape exchanges whole studio models at the current phase and facing. It never writes an alternate identity or mixes incompatible bone graphs. The source and destination retain independent proportions and attachment edits. This is a developer comparison. Scene permissions, the rules trait and the eventual magical effect are separate.

| At 54% of the sword action | Source | Standard | Wing | Centaur | Fluid |
|---|---|---|---|---|---|
| West | [Female](shape-feminine.png) | [Biped](shape-feminine-as-standard.png) | [Harpy](shape-feminine-as-harpy-feminine.png) | [Centaur](shape-feminine-as-centaur-masculine.png) | [Water](shape-feminine-as-water.png) |
| East | [Male](shape-masculine.png) | [Biped](shape-masculine-as-standard.png) | [Harpy](shape-masculine-as-harpy-feminine.png) | [Centaur](shape-masculine-as-centaur-masculine.png) | [Water](shape-masculine-as-water.png) |

Chromium compares each of the eight swaps with selecting that guide directly, then verifies an identical stage image on return. The tests omit the roster text. The socket check exercises ground, pelvis, sternum, neck, skull, both palms and both grips against every published guide in both directions. Each target is posed using its own controls. It must leave the source transforms unchanged.

## Equipment and motion

The legacy [male shield](masculine-source-shield.png) draws four outline pixels a single row below the feet in each of nine outfits. The [measurements](masculine-source-shield.json) record the court pixels at X 66 through 69 in the west view. The [female controls](feminine-source-shield.png) do not show this defect. The original male court grip sits at Y 70. Its rim reaches the lower edge at 93. The [first guard](before-equipment-west.png) reserved only 15 px, leaving a projected overlap of 1.64 px at the original 23 px drop. Both bodies now use the same 23 px drop for the equipment, including the conservative female trial. Lifting the forearm keeps the rim at least 2.44 px above ground on the male and 4.65 px on the female over 201 phases. Check the illustrated binding again after the cuts are made. The [equipment boards west](equipment-west.png) and [east](equipment-east.png) keep the same joints under both armor envelopes.

The [first film](before-sequence.webm) contains 600 frames at 24 fps. Each direction has 180 frames of walking and sword work, then 240 frames show crouch and bow in both directions. The [revision](sequence.webm) adds 240 frames of shield and staff work at the same rate. The reference hair edge now inclines the staff with both feet planted. The tip remains outside the active reference hair by more than 1.5 px after reserving five pixels for the gem. Other hairstyles still need their own registration. The female sweep locks and bow cross in projection, particularly at 442 to 444 and 562 to 564. The review found no contact with eyes or face pigment. Check the layer order and the male glove above the boot at 21 and 201 in the art pass.

| Motion | West | East |
|---|---|---|
| Stance | [0](frame-0.png) | [180](frame-180.png) |
| First step | [22](frame-22.png) | [202](frame-202.png) |
| Guard | [128](frame-128.png) | [308](frame-308.png) |
| Strike | [136](frame-136.png) | [316](frame-316.png) |
| Return | [153](frame-153.png) | [333](frame-333.png) |
| Crouch | [389](frame-389.png) | [509](frame-509.png) |
| Draw | [458](frame-458.png) | [578](frame-578.png) |
| Shield | [632](frame-632.png) | [752](frame-752.png) |
| Projected boot overlap | [639](frame-639.png) | [759](frame-759.png) |
| Staff | [692](frame-692.png) | [812](frame-812.png) |

In the last review the gem kept 3.11 and 3.18 px from the reference hair pigment. On the male the shield projects over the outside upper corner of the boot in 22 of 60 samples per facing. The maximum projected width is 4.22 px at 639 and 759. The rim stays above ground and the sole remains readable. Keep the shield in front of the boot when fitting its illustrated outline.

With Vite running, use `node scripts/marionette/verify-families.mjs changeling`, `node scripts/marionette/verify-reels.mjs` and `npm run measure:marionette` to reproduce the measurements, playback and editor tests. Finished illustration and in-game acceptance remain open.
