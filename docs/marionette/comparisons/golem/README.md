# Golem mannequin study

## Shoulder sockets and plate volumes

The unlabeled choices were [column two](feminine-west-blind.png) and [column one](masculine-west-blind.png) in both directions. Each had a shoulder ratio of 1.30. The vest and gauntlet landmarks led to 36 and 40 px on the broad graph. The [feminine](feminine-source-plates-3x.png) and [masculine](masculine-source-plates-3x.png) isolated plates show why the shoulder pivot must sit below the outer shell. See the [feminine](feminine-source.json) and [masculine](masculine-source.json) measurements. The skull includes the solid crown. The side plates extend below the center of the female chin.

| Native measurement | Feminine crown | Masculine mask |
|---|---|---|
| Crown, chin, estimated width | 0, 47, 46 | −6, 50, 59 |
| Estimated skull and chin X | 49 and 41.5 | 49.5 and 38 |
| Iris center | 46.68, 29.18 | 48.11, 20.75 |
| Shoulder height from top | 54 | 56 |
| Palm centers | 21.67, 63.11 and 73.67, 63.36 | 19.03, 70.98 and 74.49, 70.45 |
| Pigmented hand bounds | 16 × 10 and 16 × 9 | 20 × 16 and 21 × 17 |
| Source sole contacts | 21.5, 92 and 66, 91 | 27.5, 92 and 65.5, 92 |

The first [female project](feminine-reference-stance.json) preserves the elevated far boot. Use the [planted guard](feminine-study.json) and [male guard](masculine-study.json) in the shared motion suite. The far female leg and the socket centers behind the plates are estimates. All four original civilian outfits matched the archive on both sides. The legacy male sword and shield put four shield pixels one row below the floor.

The [female west](feminine-plates-west.png), [female east](feminine-plates-east.png), [male west](masculine-plates-west.png) and [male east](masculine-plates-east.png) boards deliberately put the orc volumes on the solved golem skeleton. Read downward through orc volumes, bare stone and segmented stone. The orc row isolates volume differences and is unsuitable as an orc fit. The [measurements](plates.json) compare all 33 joint positions. Toggling the plates moves none of them. At phase 0.79 the loaded stop lowers the pelvis 1.65 px relative to the normal stop while preserving both sole positions.

## Movement and grip

Compare [the first pass](before-sequence.webm) and [the revision](sequence.webm). The 684 frames include pickup and recovery, punch and axe on both sides and a full turn. The arm hinges use a 30–162 degree range. The stone wrists lift independently of the unarmed stance. The near forearm comes forward and the elbow swings outward so the pin remains visible over the cuff.

| Problem | First pass | Revision |
|---|---|---|
| Near glove and boot at departure | [12](before-12.png) | [12](after-12.png) |
| Elbow hidden behind the glove | [21](before-21.png), [26](before-26.png) | [21](after-21.png), [26](after-26.png) |
| Sword hand against the stand | [144](before-144.png) | [144](after-144.png) |
| Gauntlets touching on the axe | [408](before-408.png), [636](before-636.png) | [408](after-408.png), [636](after-636.png) |
| Far glove drawn over chest | [488](before-488.png), [555](before-555.png) | [488](after-488.png), [555](after-555.png) |
| Turning into view | [483](before-483.png), [484](before-484.png) | [483](after-483.png), [484](after-484.png) |
| Turning out of view | [559](before-559.png), [560](before-560.png) | [559](after-559.png), [560](after-560.png) |

Using yaw alone to choose the nearer glove produced a visible jump of about 16 px. The layer change now follows the projected palm crossing, including the contact marker. Across all 132 turn frames the largest step of the visible palm is 2.09 px for the female model and 2.25 px for the male model, rounded upward.

The boot transfer now lifts 1.5 px under load. A raised withdrawal keeps the sword hand above the stand, with shorter acceleration and deceleration phases on return. The idle axe originally left a 0.05 px projected overlap between the male gauntlets. The revised 18.2 and 22.1 px grip separations leave at least one pixel between plate edges at the low guard. See [west](equipment-west.png) and [east](equipment-east.png). The far hand rotates behind the chest with its contact marker. The support grip comes forward when carrying a two-handed tool.

Use `node scripts/marionette/verify-families.mjs golem` with Vite running. The tests sample the actual joint angles and check contact, transfer and grip constraints. These are construction diagnostics. Confirm silhouettes and weight again with the illustrated plates.
