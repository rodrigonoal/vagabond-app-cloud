# Heavy armor · Dwarf pilot

The [commission](master.md) uses the masculine heavy armor in [the upper right of the original sheet](../../../illustrated/dwarf.png). The pilot keeps the existing masculine starter with sand skin, copper braids, forked beard, moss eyes and crimson fabric and trim. The test addresses the old sleeve replacement at the wrist, where a generated cuff and the beard could obscure the connection from hand to shoulder.

The [illustration](master.png) contains eight complete upper bodies. Read the top row as resting, offhand grip, dual grip and long diagonal hold. The bottom row contains the extended strike, casting palm, brace and single grip. The last two use the opposite facing of the entire torso to put the active hand on the correct side. No limb is reused between poses.

The packer registers the buckle at (45, 74) and keeps the lower armor from slot 8 of `armored.txt`. The two connected shoulder plates take the original accent color. The breastplate and bracers stay silver. The diagonal guide in the master sits behind the approved beard. Only the forearms and knuckles pass in front. The 32.8 pixel grip spacing corresponds to the painted hand centers.

Run `node docs/sprite-studies/production/review/pose-pilot/dwarf/pack.mjs --check` from the repository root with Node 24. Use `--write` to rebuild, `--raw` for the indexed drawing or `--inspect both` to show the two-handed pose. The packer checks both source hashes, every index, the hand masks and the planted boot rows.

I inspected the pilot page on both facings. The initial reduction buried the plate sleeves beneath the beard and let the palm touch the nose. A common reduction at the width of the existing resting armor restores the forearms. The axe now passes in front of the side locks while clearing the eye. This evidence covers the selected Dwarf only. The pilot has no effect on a saved character.

[Native size](../proof/dwarf-native.png) · [Enlarged](../proof/dwarf-large.png) · [Facing east](../proof/dwarf-east.png) · [Body poses](../proof/dwarf-poses.png)
