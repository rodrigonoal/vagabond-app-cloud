# Bare hands for the male human vest

The [source](hands-v1.png) and [prompt](hands-v1.txt) supply each of the nine poses. They belong to the same male vest as the [gloved pieces](vest-packing.md). The atlas is separate so the overlapping hand names can be selected by costume.

| Row | First | Second | Third |
| --- | --- | --- | --- |
| 1 | rightFist 12×10 | leftFist 12×10 | punch 13×11 |
| 2 | rightGrip 13×13 | leftGrip 13×13 | pinch 12×11 |
| 3 | rightOpen 16×16 | leftOpen 16×16 | reach 14×13 |

Use Node 24 with the player artwork dependencies from the repository root. The first command builds the hands and proofs. The next two verify the hands and the separate vest against the files on disk.

```sh
node scripts/player-art/marionette-human.mjs --hands --write
node scripts/player-art/marionette-human.mjs --hands
node scripts/player-art/marionette-human.mjs
```

The [measurements](hands-index.json) record source and output dimensions, key counts and hashes. The player packer separates connected components at alpha 110. Each cell retains just the fixed outline at key 0, the skin shadow and midtone at keys 55 and 56 and transparency at 255. A simple majority vote erased the lines between curled digits in the punching hand and one grip. The hands use the extractor's shade pass to retain those thin lines and the partial shadow along a folded thumb.

The [native](hands-native.png) and [eightfold](hands-enlarged.png) proofs show sand above ebony. The painter checks every cell in both directions. The resting fists have short curved thumb folds. The punch points left in the west view, with three curled finger bands below the raised thumb. The two grips close from opposite sides and each open palm has four illustrated digits. The thumb and forefinger of the pinch form a dark inward notch. Check the string against that notch in the assembled pose. These sheets cover the isolated hand shapes and pigment assignments.
