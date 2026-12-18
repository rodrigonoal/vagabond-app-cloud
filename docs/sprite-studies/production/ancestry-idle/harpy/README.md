# Harpy airborne wing poses

Read each row in the [masculine gallery](five/masculine.png) and [feminine gallery](five/feminine.png) as a five-pose cycle facing west followed by the same cycle facing east. Each row changes clothing. Each panel occupies the same native 120 × 120 pixels. The [enlarged examples](five/proof.png) double that scale.

| Stroke | Visible action | Source |
| --- | --- | --- |
| 0 | Partly folded wings lift above the crest | [Wingbeat](../../illustrated/harpy-wingbeat.png), upper left |
| 1 | Primaries spread toward the sides | Wingbeat, upper right |
| 2 | Fully extended wings push down | Wingbeat, middle left |
| 3 | Tips trail below the tunic | Wingbeat, middle right |
| 4 | Wrists rise and the outer feathers curl upward | [Recovery](../../illustrated/harpy-recovery.png), right |

The first recovery stayed too close to the downstroke. Compare [the first pass](five/first-recovery.png) with [the selected final pass](five/proof.png). The original lower-right cell supplies a pair of golden shins with relaxed talons. Their position varies by at most two pixels while the wing roots remain behind the collar.

## Original artwork and prompts

The [approved miniature style](../../../v2/assets/C-art.png) and [Harpy source](../../source/harpy.png) accompanied each commission. The [wingbeat brief](../../illustrated/harpy-wingbeat.md) and [recovery brief](../../illustrated/harpy-recovery.md) specify a complete illustrated pair at each position. The [masculine wardrobe](../../illustrated/harpy-hover-masculine.png) and [feminine wardrobe](../../illustrated/harpy-hover-feminine.png) each supply nine sleeveless airborne costumes, including all three armor weights. See the [masculine brief](../../illustrated/harpy-hover-masculine.md) and [feminine brief](../../illustrated/harpy-hover-feminine.md).

The original flying bodies combined hands, sleeves and feathers on one plate. The [new indexed atlas](../../../../../apps/web/src/art/atlas/harpy-beats.json) separates the wings, talons and costume. The [compositor](../../../../../apps/web/src/art/harpy-beats.ts) reads the visible pigment of each moving part, including its ink, before drawing the next illustrated silhouette behind the original head and the selected costume. The canvas keeps its native scale in every position. The landed wardrobe, heads, facial details, dyes and equipment slots retain their existing identifiers.

## Table controls

Select a Harpy marker and open **Tático**. [Voar](five/takeoff.png) works with the movement section folded, including for a sheet that lists only walking. If both hands are free the marker takes off immediately. **Guardar equipamentos e voar** stows held items on the table copy in the same undoable change. Cancel leaves both the pose and loadout intact. A GM can explicitly override occupied hands. The airborne portrait always uses wings in place of arms. [Pousar](five/landing.png) restores walking and permits manual re-equipping.

The GM controls the encounter marker independently of the player's Focus. On the Play Sheet, start **Voo de Harpia** under **Concentrar**. The sheet checks the half-load limit after any proposed stow and requires free hands until Focus ends.

## Playback review

Watch [normal speed](five/rhythm.mp4) and [quarter speed](five/slow.mp4). The upper row divides the cycle equally across five poses. The lower row uses the selected timing. Both show three west-facing Harpies at 781, 976 and 1,166 ms followed by three east-facing Harpies at 809, 988 and 1,159 ms. The clips show separate captures with independent starting phases.

The even version rushed through the folded return. Holding the broad pose longer than the opening makes the push readable at map scale. The selected sequence spends 17%, 11%, 17%, 24% and 31% of each cycle on the five illustrated positions. Lift follows the push by up to two native pixels. The middle pair carried the most convincing weight. The fastest pair looks busier and the slowest pair holds the curl longer. Marker-specific timing keeps groups from flapping in lockstep.

Compare the [GM map](five/desk.png) and [player window](five/player.png). In a local Chromium run with six airborne and six grounded markers, each flyer produced five distinct raster images in each window. After one second of warmup, both windows averaged 60 animation callbacks per second with a 17 ms 95th-percentile interval across 10.5 seconds without recording. This measures the local browser and scene. Video recording adds overhead. Playback of the 25 fps comparison clips decoded 180 and 719 frames with zero reported drops.

Run `tests/e2e/harpy-flight.spec.ts` with `HARPY_BENCH=1` for the longer sample. Set `HARPY_STUDY=even` to capture the uniform timing control or `HARPY_STUDY=1` for the selected cycle. The test saves the GM recording as `cycles.webm`.

## Verification

Run the following PowerShell commands with Node 24 from the repository root.

```powershell
$env:ART_REVIEW = 'docs/sprite-studies/production/ancestry-idle/harpy/five'
node "$env:ART_REVIEW/pack.mjs"
node "$env:ART_REVIEW/proof.mjs"
$env:ART_REVIEW = 'test-results-art/harpy-five-matrix'
node scripts/player-art/harpy-flight.mjs --audit
```

[Pack](five/pack.mjs) validates the plate symbols before byte decoding. [Proof](five/proof.mjs) checks all five positions on 3,220 portraits, covering two body types, nine outfits, six hairstyles and ten wing dyes in both facings, 256 seeded looks per body type and the gallery examples. Checks include exact reflection, visible plumage tones, immobile foreground colors, unchanged original, empty canvas borders and absence of equipment. The [equipment audit](five/audit.csv) exercised 18,844 landed and airborne cases across all 447 hand combinations, additional hairstyles and seeded appearances. Every airborne loadout produced the free-flight portrait. All landed sleeves met their sockets.

## Earlier three-pose comparison

The following plates preserve the earlier design with exposed hands for comparison. [Masculine](masculine.png) · [Feminine](feminine.png) · [2×](proof.png) · [GM Desk](gm.png) · [Player window](audience.png)
