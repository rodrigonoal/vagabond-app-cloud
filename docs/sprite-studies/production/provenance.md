# Why the new hair and costumes looked different

The first player sheets were illustrated with integrated ImageGen. The later armor, supplemental braid, beard shapes and five local traveler prototypes were built with drawing code. The different silhouettes are visible in the isolated plates before any character, equipment, zoom or game canvas is involved. A separate indexing bug made holes in some armor. Replacing the compositor would leave both source defects intact.

[Inspect the original and recent components side by side](source-comparison.html) by opening the file locally. This is a fixed pre-repair snapshot of the working tree at `1ce387f` plus the uncommitted travelers. It uses a common diagnostic palette, nearest-neighbor magnification and no game code. The right comparison for a new design is a piece of the same anatomy and role. A new hairstyle has no historical version of its own.

## Chain of evidence

1. [The study briefs](../v2/prompts.md) document how the approved [C illustration](../v2/assets/C-art.png) was produced. [The production briefs](prompts.md) reference C and describe isolated illustrated heads and complete clothed bodies. The old PNGs beside this file are presentation sheets. The actual transparent inputs are now in [source](source/manifest.json), including [Raijin](source/spark-kindled.png) and [Goblin](source/goblin.png).
2. The 21 ancestry PNGs recovered from the ignored art workspace match the local Codex image-generation outputs byte for byte by SHA-256. Their embedded provenance records identify ChatGPT, gpt-image, trainedAlgorithmicMedia and OpenAI Media Service. This is metadata inspection, without independent signature verification. The local historical packer was recovered from `test-results-art/pack.cjs`. Its deterministic conversion independently links the input PNGs to the shipped game.
3. At `14b30c2` the 21 initial atlases contain eight heads and eight complete bodies each. Reprocessing all 336 parts matches the first Git blobs exactly, down to pigment indices and LF separators. The same check covers props, extras and the four shipped creature examples in the last row of the C study. The PNG and indexed file hashes are separate.
4. Later fitting and mask work, including `fdd68ce` and `a9d661d`, changed many indices. Comparing the first 16 plates in each file through `1ce387f`, only 6 are byte-identical, yet 329 of 336 retain every opaque pixel position. All 80 original parts for the five travelers retain their original masks. The seven changed masks are fiend 7, flame-kindled 5 and harpy 7 and 12 through 15, using zero-based slots. A changed index can be a valuable recoloring fix. A matching outline alone cannot establish that the internal colors are correct.
5. The additional plates in `1ce387f` and the local traveler drafts show a different process. The following file names refer to ignored local development scripts inspected during recovery. They were never required to run the game. The archived comparison and indexed patterns allow verification without re-running those scripts.

| Input or step | Evidence before composition | Visual consequence |
| --- | --- | --- |
| `poses.mjs` lines 35–49 and `forge2.mjs` lines 108–145, 249–272 and 329–334 | Captured bodies, reused lower-body pixels, interpolated widths, symmetric stamps and repeated trim | One identical seven-pixel-wide buckle occurs in 120 of 126 armor plates and none of the 168 original outfits. Shoulders, hems and waist repeat across different anatomies. |
| `braid.mjs` lines 30–41 and `beards.mjs` | Repeated braid segments over Orc head 1 and beard drawing routines | The appended Orc braid and jaw shapes have mechanically repeated edges. |
| `journey-heads.mjs` lines 73–90 and 130–133 | The earlier draft assembled Raijin hair from 17 circular curls and the hood from nested ovals | Hair inflated around the face. The hood read as a helmet. |
| `journey.mjs` lines 32–39, 51–68 and 74–309 | The revised local draft uses copied layers and polygonal contours, sleeves and belts | Abrupt, regular hair edges remain. All five outfits share a nine-pixel-wide buckle absent from every original civilian outfit. |
| `forge2.mjs` lines 111 and 127–128 | 246 minus and 1,030 equals characters escaped the temporary color conversion in 27 heavy suits | 1,276 pixels became transparent around the lower body. The comparison marks those positions in magenta. |

The old byte decoder in `apps/web/src/art/miniature.ts` converts an unknown index of −1 to unsigned 255, the transparency sentinel. Tests that inspect decoded colors alone miss this corruption. Validate raw text before decoding. Fitting and occlusion can expose additional localized issues, especially around overlapping sleeves and hair, but neither explains the repeated shapes or invalid indices already present in the input.

## Reproduce

Follow the [production workflow](workflow.md). Run `node scripts/player-art/audit.mjs` for current measurements and a fresh comparison under `test-results-art/provenance`. The current numbers should change as replacements are accepted. The fixed HTML retains the pre-repair evidence including the local drafts. Never overwrite the archive or roll back the corrected masks, fitting tables, grips, saved options or tactical behavior to reproduce a historical build.
