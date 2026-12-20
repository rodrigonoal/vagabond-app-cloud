# Ratman mannequin study

## Shoulder width and proportions

The homebrew entry Ratazana uses the two IDs ratman/feminine and ratman/masculine. All measurements use native pixels. The scarf is row zero in the archive. For the [female](feminine-west-blind.png) and [male](masculine-west-blind.png) the preferred columns were 3 and 2, both at the original 1.00 span. Both were still too wide. Comparing the [female parents](feminine-west-parents.png) and [male parents](masculine-west-parents.png) in both directions favored the first column for each. The order differs in the [female key](feminine-key.json) and [male key](masculine-key.json).

| Control | [Feminine](feminine-source.json) | [Masculine](masculine-source.json) |
|---|---|---|
| Parent | short slender | short standard |
| Hair and ears | tied, pierced | bare, asymmetric |
| Height to skull | 69 | 66 |
| Skull width | 38 | 39 |
| Shoulders | 16 | 22 |
| Chin including incisor, screen Y | 57 | 59 |
| Shoulder line, screen Y | 59 | 61 |
| Left and right edges of stance by sole center X | 40.5 and 51 | 37 and 59.5 |

The male crown uses the isolated contour estimate at Y 26. The legacy head landmark was Y 24. The [female reference stance](feminine-reference-stance.json) retains the two-pixel rise of the rear boot. The fitted [female](feminine-study.json) and [male](masculine-study.json) guards plant both feet. Compare [west](feminine-fit-west.png) and [east](feminine-fit-east.png) for the female and [west](masculine-fit-west.png) and [east](masculine-fit-east.png) for the male. The male source shield leaves three pixels below the floor. The proxy shield clears the floor and its boss fits inside the palm.

## Ear sets and contacts

The [female](feminine-source-ear-sets.png) and [male](masculine-source-ear-sets.png) sheets isolate both ears. The reference pairs use the midpoint of the highest ink row. The seven other shapes on each body use the center of the ear width at that height for a circular clearance estimate. Centering the entire envelope on the pointed tip had put the staff beyond the female arm's reach. In the studio these are two fitted projects. The other fourteen cases are offline clearance trials. The circles do not represent the illustrated ear silhouettes.

| Ear trials | West | East | Axes and minimum gaps |
|---|---|---|---|
| Female | [Board](feminine-ear-sets-west.png) | [Board](feminine-ear-sets-east.png) | [Measurements](feminine-ear-sets.json) |
| Male | [Board](masculine-ear-sets-west.png) | [Board](masculine-ear-sets-east.png) | [Measurements](masculine-ear-sets.json) |

Each trial samples crouch, sword, shield and staff at 201 phases. The ten-link tail begins at the pelvis and preserves each length through the crouch. Distance checks translate the original isolated head and both ear masks with the skull. The blade leaves at least 1.75 px between its edge and the nearest ink center in the sword and shield actions. The guard clears the same masks by at least 1.19 px, and the glove by 3.97 px. The gem leaves at least 2.31 px. The shaft crosses in front of the ear. The [female bow](feminine-bow.json) and [male bow](masculine-bow.json) clear the whole reference head by at least 1.83 px. Draw goes from 9 to 17.85 px. The [equipment boards west](equipment-west.png) and [east](equipment-east.png) compare armor at fixed joints. Axe and spear give the gloves [at least 3.12 px](equipment.json) between envelopes.

## Motion review

The [first recording](before-sequence.webm) and the [revision](sequence.webm) run 30 seconds each at 24 fps. Walk and sword occupy 180 frames per facing. Crouch, staff and bow follow in groups of 60 frames. The original female knees reversed through the squat, the blade crossed the front ear, the free hand overlapped the whiskers and the male bow reached into the boot. The first correction cleared the ear but still covered six whisker pixels. Testing the blade alone then missed up to three pixels under the crossguard. The current blade angle includes the lower edge of the whiskers. A lower arm through the windup gives the guard and palm room against narrow shoulders. Revised bend guides also keep the knees clear of the ankles during the strike. A lower casting arc keeps the palm below the muzzle. Raising the minimum bow grip helps both feet clear the lower limb of the bow.

| Motion | First pass | Revision |
|---|---|---|
| First step | [12](before-12.png), [192](before-192.png) | [12](after-12.png), [192](after-192.png) |
| Blade and guard | [128](before-128.png), [308](before-308.png) | [128](after-128.png), [308](after-308.png) |
| Strike | [137](before-137.png), [317](before-317.png) | [137](after-137.png), [317](after-317.png) |
| Crouch | [389](before-389.png), [569](before-569.png) | [389](after-389.png), [569](after-569.png) |
| Staff | [450](before-450.png), [630](before-630.png) | [450](after-450.png), [630](after-630.png) |
| Bow at full draw | [518](before-518.png), [698](before-698.png) | [518](after-518.png), [698](after-698.png) |
| Bow recovery | [538](before-538.png), [718](before-718.png) | [538](after-538.png), [718](after-718.png) |

In the final film, the minimum knee height above the ankle during the strike increased from 0.81 to 1.60 px for the female and from 0.98 to 1.55 px for the male. In frames 128 and 308, the blade is at 52.6 degrees for the female and 82 degrees for the male. Both read clearly against the original head envelope. Check the narrow gap between the male glove and the boot at frames 12 and 192 again with the illustrated outlines.

With the studio running, use `node scripts/marionette/verify-families.mjs ratman` to reproduce the measurements and boards. Use `node scripts/marionette/verify-reels.mjs` to check playback. These are construction and motion studies. Illustrated outlines, clothing and final hand contact still require review.
