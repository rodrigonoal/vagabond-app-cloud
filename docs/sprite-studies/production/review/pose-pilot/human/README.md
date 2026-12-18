# Human traveler pose study

[Illustrated master](master.png) · [Commission and references](master.md) · [Approved C traveler](../../../../v2/assets/C-art.png) · [Original human bodies](../../../source/human.png)

The traveler uses the masculine `crop` head with a visible jade eye and an umber forelock. His short teal jacket, dark bracers, square buckle and crimson scarf reference the original human traveler. His costume belongs to `scarf`, slot 8 of `human.txt`. The standing legs and tunic hem use that plate's existing fit. The seven gestures and a grip in the opposite hand share the same buckle and foot registration.

The [packer](pack.mjs) verifies the two source hashes before packing. It reduces each upper body by the same factor. The key colors are peach for skin, teal for fabric and red for the scarf accent. Gold and leather stay fixed. Only the hand pigment and its adjacent dark contour go over a weapon handle. The separate bracer and gold stud keep their own colors when a knuckle guard is worn.

| Pose | Screen left | Screen right |
| --- | --- | --- |
| Relax | 25, 76 | 65, 76 |
| Single | 23, 57 | 65, 76 |
| Dual | 22, 64 | 65, 64 |
| Two-handed | 22, 56 | 43, 71 |
| Strike | 12, 53 | 61, 72 |
| Cast | 21, 39 | 65, 78 |
| Brace | 44, 60 | 65, 75 |
| Offhand | 23, 76 | 75, 47 |

## Findings

The original traveler in the comparison uses a tiny wrist for a large weapon. The hand can lose its cuff when the resting arm is replaced. Here the entire jacket sleeve, bracer, elbow and fist come from the same illustrated action. The torso turns into the punch with both boots still in the original stance.

The first assembly let the chin conceal nearly all the red fabric over the chest. The scarf is now registered separately in the offline packer, six pixels lower. Its original contour and painted folds tuck behind the turning arms. The existing head, belt, feet and all sixteen grip anchors stayed fixed. The casting palm passes in front of the hair.

Compare the [isolated upper bodies and stance](isolated.png), [native poses](native.png) and [3× poses](enlarged.png). The shared proof page shows twelve side-by-side cases at [native scale](pilot.png), [2×](pilot-2x.png) and [table scale facing east](table-east.png). The sword guard clears the hand, the fingers enclose the axe shaft, and the bow is carried upright in the lead hand.

This pilot covers one Human outfit. The review used the production drawing functions in the isolated comparison page. Full catalog, editor and GM scene checks remain outside this checkpoint.

Run from the root with Node 24. Use `--write` in place of `--check` to rebuild only `apps/web/src/art/atlas/pose-human.json`.

```sh
node docs/sprite-studies/production/review/pose-pilot/human/pack.mjs --check --inspect
node docs/sprite-studies/production/review/pose-pilot/human/inspect.mjs
```
