# Infernal mannequin study

## Proportions and source measurements

The [female width](feminine-west-blind.png) and [male width](masculine-west-blind.png) trials both favored the second column. The preferred parents were column 2 and column 1, respectively. The [female key](feminine-key.json) gives slender at 0.88 of standard width, the [male key](masculine-key.json) standard at 0.92. Registering the original shoulders and palms narrowed those estimates to 26 and 28 native pixels.

| Control | [Female source](feminine-source.json) | [Male source](masculine-source.json) |
|---|---|---|
| Reference | curls with ram horns | sweep with upright horns |
| Height to crown | 75 | 73 |
| Skull width | 34 | 36 |
| Shoulders | (31,55) and (57,55) | (31,58) and (59,58) |
| Sole centers | (31.5,92) and (50,90) | (30.5,92) and (60,92) |
| Iris center | (42.42,37.67) | (39.61,39.83) |

Coordinates use the top left of the original tile and the floor at Y 92. The [female source stance](feminine-reference-stance.json) keeps the raised boot. The guards in the [female](feminine-study.json) and [male](masculine-study.json) projects ground both. Compare the [female west](feminine-fit-west.png) and [east](feminine-fit-east.png), then the [male west](masculine-fit-west.png) and [east](masculine-fit-east.png).

## Head registration

The source review checked 36 combinations of hair and horns. All retain a primary iris but its position varies by up to 4.41 px horizontally among the female heads and 4 px vertically among the male heads. The two source reports retain individual measurements in `hairRegistration`. The [female](feminine-source-registration.png) and [male](masculine-source-registration.png) boards show why a single registration per family would drift. The six horn projects below use the measured iris of each corresponding tile. The same check now covers the [Draken projects](../draken/README.md).

| Slot | Alternate imports | Three shapes, both facings | Mask checks |
|---|---|---|---|
| Slender | [Upright](feminine-horns-upright.json), [swept](feminine-horns-swept.json) | [Female](feminine-horns.png) | [Results](feminine-horns.json) |
| Standard | [Ram](masculine-horns-ram.json), [swept](masculine-horns-swept.json) | [Male](masculine-horns.png) | [Results](masculine-horns.json) |

Across the six projects, 201 phases per action leave at least 3.14 px from the gem, 6.53 px from the shaft and 5.86 px from the bowstring to the translated face and horn pigments. The full head includes locks and outlines. Weapons cross some female locks. Confirm the foreground order against the illustrated hand bindings. Compare [west](equipment-west.png) and [east](equipment-east.png) for the loaded and bare gloves. The supporting hand is 13 px from the primary grip for both spear and axe.

## Motion review

The [first film](before-sequence.webm) and [revision](sequence.webm) each show 696 frames over 29 seconds. Both references have a nine-link tail with an arrowhead. The original taper left a round disk at the base that concealed the point. The last two links now pivot together about the narrow neck. The tip has a flat base and a sharp end. Its measured peak speed over 900 intervals dropped from 24.02 to 22.72 native pixels per second on the male walk and strike. During casting the exposed curl swings clear of the supporting palm. The female rear knee originally dropped 0.23 px below the ankle. A revised bend guide keeps it above the planted boot.

At frame 129 the female rear knee now sits 3.39 px above the ankle. Across the sequence the minimum is 1.55 px at 153 and 333. The reviewer found 3.47 px between the tail tip and palm and 1.50 px to the shaft in the closest male ram case. The tail reappears after the turn without a visible jump.

| Motion | First pass | Revision |
|---|---|---|
| Arrowhead | [0](before-0.png), [180](before-180.png) | [0](after-0.png), [180](after-180.png) |
| First step | [22](before-22.png), [202](before-202.png) | [22](after-22.png), [202](after-202.png) |
| Rear knee | [129](before-129.png), [309](before-309.png) | [129](after-129.png), [309](after-309.png) |
| Return | [153](before-153.png), [333](before-333.png) | [153](after-153.png), [333](after-333.png) |
| Two phases of the turn | [382](before-382.png), [432](before-432.png) | [382](after-382.png), [432](after-432.png) |
| Staff and male tail | [486](before-486.png), [606](before-606.png) | [486](after-486.png), [606](after-606.png) |
| Staff and female tail | [490](before-490.png), [610](before-610.png) | [490](after-490.png), [610](after-610.png) |
| Draw | [537](before-537.png), [657](before-657.png) | [537](after-537.png), [657](after-657.png) |
| Release | [554](before-554.png), [674](before-674.png) | [554](after-554.png), [674](after-674.png) |

With Vite running, reproduce the measurements using `node scripts/marionette/verify-families.mjs draken fiend` and check playback with `node scripts/marionette/verify-reels.mjs`. These studies cover unpainted controls. Final art, costume cuts and the weapon overlays still require review.
