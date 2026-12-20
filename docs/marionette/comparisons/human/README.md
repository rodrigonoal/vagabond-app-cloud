# Human proportion study

Run `node scripts/marionette/compare.mjs human` against the local Vite server to repeat the study. Use `--write` for a new set after preserving the previous result. The script reads frozen catalog images. All poses use the same scale, camera, head size, prop, phase and floor across the three columns. Each key records the source sheet, row, rig values, facing, hand positions and constraint failures. An empty failure list describes reach only.

## Blind review

First compare [female west](feminine-west-blind.png), [female east](feminine-east-blind.png), [male west](masculine-west-blind.png) and [male east](masculine-east-blind.png). The six rows show rest, sword guard, sword contact, axe, punch and bow draw. All 72 poses were reachable.

Then compare the [female](feminine-west-reference.png) and [male](masculine-west-reference.png) vest overlays. The registered illustration below each row is the unarmed original. The source has no matching attack frames.

The art director chose the first female column and the third male column before opening the keys. The narrower chests merged the support arm with the torso on the axe. The wider options allowed more bow clearance but made the guard look too square. The differences were small at native resolution. Keep the candidate shoulder spans of 0.88 for [slender](feminine-key.json) and 1.00 for [standard](masculine-key.json). Each alternate differs by 0.08. This is a relative choice for these human references only.

The arrow clearance update after b237db22 changed the second male column in the bow row only, 21 pixels in the west image. The selected human column and its registration are unchanged.

## Rest guard

All three female poses placed the hands about 4.5 pixels below the vest reference. The horizontal difference stayed below one pixel. In the [west](feminine-west-guard.png) and [east](feminine-east-guard.png) studies the wrist targets rise by 4.5, 0, 2.25 and 3.75 native pixels. The shoulders and limb lengths stay fixed. From top to bottom the rows are bare controls, scarf, vest, court and coat.

The first three candidates had mean absolute vertical errors of approximately 0.82, 3.81 and 1.56 pixels across eight hand centers in the review. The fourth, added after that review, puts both palm centers at y 68.59 to 68.63, within 1.1 px of the measured 67.54 to 69.57 range. Open [the fourth study](feminine-lift-3.75.json) via Import, Solo, Slender, Rest. Release targets before playing other motions. The comparison script imports this file in a clean browser context and verifies the saved study. No game defaults changed.

## Remeasuring the scarf

The initial far-hand region started at x=63 and excluded 13 of the scarf hand's 26 pixels. The [isolated source](scarf-source.png), [registered masks](scarf-native.png), [enlargement](scarf-enlarged.png) and [measurements](scarf-report.json) show the complete hand. Its west center is (63.04,69.35), with mirror (32.96,69.35). No palm pixels were lost in any of the four composites. All eight final frames matched the frozen archive. The scarf crop includes trailing fabric, which also changes its fit to the original 57 by 47 frame. The hand was already closer to the torso in the illustration. Keep a common guard across clothes. The fourth alternative has mean vertical error 0.68 px on the eight hands. The horizontal difference of 6.47 px on scarf remains an illustrated pose difference.

## Contact corrections after b4a72839

The original blind review has its [own archive](b4a72839/). The current boards reflect revised contacts. Reproduce the contact checks with `node scripts/marionette/contacts.mjs` on a running development server. Compare [west before](before-contact-west-1x.png) with [west after](contact-west-1x.png) and [east before](before-contact-east-1x.png) with [east after](contact-east-1x.png). The enlarged boards are [west](contact-west-3x.png) and [east](contact-east-3x.png). The fourth column samples the departure at 0.682 in the new version and 0.69 in the previous one.

- The original axe support forearm ended abruptly against the ribs. It now wraps the elbow and wrist on the near side of the torso. Human review found continuous contact in 404 native frames, 101 per facing and body. The two grips remain 12 pixels apart.
- Originally the nock advanced, the string crossed the jaw and the shaft missed the shelf. The hand now draws toward the cheek, the head leans back, and the bow follows the arm's available reach. The string halves keep their lengths. The first corrected curve still stretched by 26.9% on standard and 22.6% on slender. The current two limbs each measure 26.5 px on those profiles. A vertical central riser leads into two curves whose rendered lengths are solved at every sample. String clearance, projected link lengths and seating are exercised at 201 phases in both facings across 11 skeletons. The arrow remains on the string through the power stroke and has a short ballistic departure in the editor. Target travel and hit resolution belong to the world effects pass.
- The earlier staff hit the head. It now clears the skull by at least 2.5 px and the soles or hooves by at least 2.65 px in the 101-phase sweep of 11 skeletons. Final artwork and in-game motion reviews are pending.

## Vest registration trial

Import [the trial](vest-trial.json) in Solo and choose standard or slender. Both have a shield drop of 24 px. The trial keeps the shared library untouched. The male uses the [bare vest measurement](masculine-source.json). The [female curls](feminine-source.json) cover the anatomical crown in all six cuts. The test places the crown at Y 11 with an uncertainty of 3 px and the width at 39 with an uncertainty of 4 px. It uses the iris at (44.5,36) and the chin edge at (42.5,51). Compare the [female](feminine-source-clean.png) and [male](masculine-source-clean.png) head isolations before locking the proportions.

The [female controls](feminine-source-controls.json) compare the parent, lifted wrists, altered head and fitted targets. The mean absolute vertical error across the eight civilian palms falls from 3.68 to 0.68 px in the original 3.75 px lift trial. The trial above combines these rest targets with the candidate head. Raising wrist geometry also alters depth and the shield trajectory. Keep the rest targets separate. The [female feet](feminine-source-feet.png) are centered at X 29 and 62.5. The rear foot ends one row higher than ground in the civilian references. This trial grounds both. The [male controls](masculine-source-controls.json) retain the original stance.

The [female](feminine-source-equipment-overlap.json) and [male](masculine-source-equipment-overlap.json) checks compare both directions in 756 combinations. The [female rim](feminine-source-shield.png) reaches the floor. The [male rim](masculine-source-shield.png) crosses by four pixels in each of 54 shield cases. Using the full drop in the trial, the lowest rim during a block clears the floor by 1.84 and 1.48 px respectively. Sampling 201 phases across 19 actions returned no solver failures in 3,819 poses per body. Both trial studies round-tripped through the studio without field changes. Rest, shield, sword, bow and staff were opened in both directions at phase 0.54. The measured head alternatives still need visual comparison and the new shapes need their own guide and costume review.

## Registered guides

The [female study](feminine-study.json) uses slender with an 81 px height and a 27.28 px shoulder span. Her forearms keep their full length. The 3.75 px guard lift is a rest target only. The male [study](masculine-study.json) uses standard with an 87 px height, a 31 px span and the measured eye at (41.625, 35.625). Both fits use a 24 px shield drop. Compare the [female](feminine-fit.json) and [male](masculine-fit.json) reports, the female [west](feminine-fit-west.png) and [east](feminine-fit-east.png) views, and the male [west](masculine-fit-west.png) and [east](masculine-fit-east.png) views. The [equipment test](equipment.json) and [40 s reel](sequence.webm) cover the fitted controls.

All six female cuts hide the crown. The width and height studies hold the eyes, chin, shoulders, palms, stance and camera fixed. Each blind board shows the proxy, an overlay at 48%, the shell and a mask against curls. The other boards show crop, curls, braids, tied, pixie and puffs. Green covers skin, cyan covers iris, orange marks missed skin and red marks shell beyond the head.

| Study | Blind west / east | Masks west / east | Order and data | Chosen column |
| --- | --- | --- | --- | --- |
| Width | [W](feminine-skull-width-west-blind.png) / [E](feminine-skull-width-east-blind.png) | [W](feminine-skull-width-west-alternatives.png) / [E](feminine-skull-width-east-alternatives.png) | [43, 39, 35](feminine-skull-width-key.json) and [counts](feminine-skull-width-metrics.json) | 2 in both |
| Crown Y | [W](feminine-skull-height-west-blind.png) / [E](feminine-skull-height-east-blind.png) | [W](feminine-skull-height-west-alternatives.png) / [E](feminine-skull-height-east-alternatives.png) | [11, 8, 14](feminine-skull-height-key.json) and [counts](feminine-skull-height-metrics.json) | 1 in both |

Width 35 misses an ear pixel on curls and braids. Width 39 covers every visible skin and iris pixel. For pixie it leaves 73 and 72 excess shell pixels against 110 and 108 at width 43. At Y 8 only one hair pixel remains above the shell at the center on tied. At Y 11 there are four. Y 14 shortens the forehead. Y 11 also gives the same eye-to-chin proportion as the bare male. The selected 39 by 40 shell is an estimate with an uncertainty of 4 px in width and 3 px at the crown. Preserve the illustrated jaw and hair contours.

## Illustrated vest

Start with the [source review](../../../sprite-studies/production/illustrated/marionette/human/review.md). The [50 s reel](vest.webm) shows the control, bare hands and gloves at 24 fps. Each row below points to decoded frame samples. Only the first phase uses the walk and sword sequence.

| Action | West | East |
| --- | --- | --- |
| Sequence | [136](vest-136.png) | [316](vest-316.png) |
| Punch | [391](vest-391.png) | [811](vest-811.png) |
| Reach | [451](vest-451.png) | [871](vest-871.png) |
| Shield | [511](vest-511.png) | [931](vest-931.png) |
| Axe | [571](vest-571.png) | [991](vest-991.png) |
| Spear | [631](vest-631.png) | [1051](vest-1051.png) |
| Staff | [691](vest-691.png) | [1111](vest-1111.png) |
| Cast | [751](vest-751.png) | [1171](vest-1171.png) |

Run `node scripts/marionette/verify-families.mjs human` against Vite. Its [contact check](vest-contacts.json) samples the actual UV coordinates, triangle transforms and atlas alpha at 8 by 8 points per native pixel. It checks 101 phases each for rest, breathing, crouch, walk, stop, reach, sword, axe, spear, staff, shield, dual, restraint, punch, cast and brace, plus 451 sequence phases, twice with different hands. Reflection preserves overlap area. The 4,134 samples use one orientation before reflection. The smallest checked overlap is 22.0625 square native pixels between the gloved fist and forearm during punch. The hidden support hand behind the shield is excluded. These checks cover sleeve, forearm, hand, thigh and boot continuity, open hands against face and legs, selected tool obstructions and grip separation. They do not measure every legal item, contact after minification or visual quality.

The previous [lighting](gm-light-before.png) left the skin too dark. The [intermediate preview](gm-grid-before.png) matched the actor's colors but put the forehead under a vertical grid line. The final preview follows the actor's cell registration and shares its sampled material colors. Compare neutral [GM west](gm-vest-west.png), [GM east](gm-vest-east.png), [player west](player-vest-west.png), [player east](player-vest-east.png) and axe [GM west](gm-axe-west.png), [GM east](gm-axe-east.png), [player west](player-axe-west.png), [player east](player-axe-east.png). The left actor uses the saved appearance. The right figure is a development preview. The grid remains a shared overlay.

## Waiting sword and return

The first playback ran for 50.012 s at normal speed with no dropped frames in Chromium. A separate inspection of sampled frames found the unsupported sword and early contact. At frame 75 the idle fist overlapped the pommel by 46.6 square native pixels without gloves and 51.8 with gloves at four samples per axis.

| Moment | First pass | Revised |
| --- | --- | --- |
| Rest | [0](rack-before-0.png) | [0](rack-after-0.png) |
| Braking | [58](rack-before-58.png) | [58](rack-after-58.png) |
| Waiting | [75](rack-before-75.png) | [75](rack-after-75.png) |
| Taking the grip | [102](rack-before-102.png) | [102](rack-after-102.png) |
| Waiting facing east | [255](rack-before-255.png) | [255](rack-after-255.png) |

Moving the rack by arm rotation alone brought the blade too close to the head during the swing. With an allowance of 6.2 px the waiting sword still touched the forearm. The selected [pickup](pickup.png) allows 11 px behind the grip and transfers four pixels of body weight over the leading foot. In the fixed west coordinate system the grip moves from (16.16, 70.82) to (7.15, 66.31). The stand follows the guard contact at pickup and stays grounded during the strike. The contact suite rejects overlap with the resting fist and forearm outside the pickup and release. A separate Chromium test checks 16 opaque ground pixels at five phases in both facings.

The first version moved the crown 1.301 px between adjacent 120 Hz samples during release. The revised curve accelerates and decelerates during the first and last tenth of withdrawal. The largest displacement is now 0.999 px at the right grip. This is a joint speed check. It measures neither frame rate nor grip slip.

The [revised playback](vest-playback.json) took 50.005 s at normal speed with zero dropped frames in Chromium. This measures video playback only. Separate visual inspection of frame series in both facings found roughly 1.8 recorded pixels of clearance between glove and pommel at frames 58 and 238 at 2.4 times native scale. At frames 75 and 255 the gap was 4.7 recorded pixels. The guard crosses in front of the rack tip at 139 through 143 and 319 through 323. There is briefly no background between those contours, but the stand never cuts the blade. Keep that overlap in the next visual review. The GM and player images confirm the vertical grid line no longer crosses the forehead.

## Local portrait

The [sheet](sheet-vest.png) and the [editor west](editor-vest-west.png) have byte-identical native images. The [editor east](editor-vest-east.png) reflects that image exactly. Rendering the opposite view separately in an earlier experiment changed 12 edge pixels at 96 by 120. The static portrait now uses the same cached image for both directions. The original upper 71 rows match byte for byte. The occupied rows run from 29 to 115 inclusive.

The first enlargement softened the fingers, buckle and scalp. Compare the earlier [west](soft-editor-vest-west.png) and [east](soft-editor-vest-east.png) captures at the same size. Nearest sampling is scoped to the painted editor preview. The [phone view](editor-vest-phone.png) fits the 390 by 850 CSS pixel viewport. The regular sheet keeps the original smoothing when fitting the smaller box. The western screenshot includes a slight overall tint during the dialog transition. Native pixel comparisons use the canvas independently of the dialog.

Playwright creates a local wizard and verifies one shared WebGL context across the editor and sheet. It changes fabric, switches outfits, restores the vest, saves, downloads JSON, reloads, randomizes with a fixed seed, cancels and imports the downloaded file into a fresh browser context. The editor fits when the display changes from desktop to phone with the dialog open. The underlying play board defers changing layout until dismissal in both the original and the preview. At that intermediate point the document measures 474 px wide. Opening directly from the phone layout measures 390 px.

## Formal shirt and heavy armor

The male human catalog has no plain shirt ID. This pilot uses the existing Gala shirt (`court`) and `heavy-armor`. The [original registrations](male-bindings.json) identify the clothing tiles, source crops, wrists and palette indices. The [illustration master](../../../sprite-studies/production/illustrated/marionette/human/court-heavy-v1.png) and the [packer notes](../../../sprite-studies/production/illustrated/marionette/human/court-heavy-packing.md) cover ten independently bound parts per costume.

The [four registration trials](clothes-order.png) use identical joints. The first vest belt hid the second button and shortened the breastplate. Drawing the split hem before the torso preserves both details. In the 34 by 30 torso frame the final sternum pivots are (17,14) for the shirt and (17,11) for the armor. The vest retains its original (17,12) and front belt. None of these adjustments change the wrists, reach or ground.

- The [first shirt](before-court-head.png) inherited a one-pixel shift from the old collar. All 1,840 painted face pixels matched the vest after translating left by one pixel. The isolated head now uses the vest registration for all three outfits. The archive is unchanged.
- The [first armor](before-heavy-bracer.png) showed only about 5.3 and 6.1 square native pixels of silver on the right and left forearms at rest. The bracers now sit above the sleeves and under the fists. At four samples per axis, the review found 34.3 and 36.4 visible, with less than 0.4 lost from either shoulder. The spear can cover the metal when crossing the wrists.
- [Contact measurements](vest-contacts.json) now include the torso, belt and both thighs. The test samples eight points per pixel per axis. The metal checks count exposed silver after later layers at rest, walk 0.30 and cast 0.52. Their 16 square pixel floor is a regression threshold for these samples only.

| View | Gala | Heavy armor |
|---|---|---|
| Twelve poses | [West](court-poses-west.png) and [east](court-poses-east.png) | [West](heavy-armor-poses-west.png) and [east](heavy-armor-poses-east.png) |
| Portrait editor | [West](editor-court-west.png) and [east](editor-court-east.png) | [West](editor-heavy-armor-west.png) and [east](editor-heavy-armor-east.png) |
| GM | [West](gm-court-west.png) and [east](gm-court-east.png) | [West](gm-heavy-armor-west.png) and [east](gm-heavy-armor-east.png) |
| Player | [West](player-court-west.png) and [east](player-court-east.png) | [West](player-heavy-armor-west.png) and [east](player-heavy-armor-east.png) |

[Play all three outfits](outfits.webm) at 24 fps. The 50-second reel repeats the walk and sword sequence, punch, reach, shield, axe, spear, staff and cast in both directions. The review sampled 35 frames from this final recording. The motion test checks 48 regions across the three bodies. Neither check is a sustained interactive frame rate measurement.

The portrait editor test checks exact reflected pixels and counts two separated gold fasteners on the shirt and one on the plate. The atlas test checks a common face, unchanged armor metal and separate fabric and accent masks. The two table windows compare the same measured skeleton beside the original actor. The screenshots use a fixed unarmed reference. They do not prove equipment changes in play.
