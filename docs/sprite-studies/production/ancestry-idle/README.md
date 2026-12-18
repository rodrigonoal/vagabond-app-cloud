# Ancestry and idle review

## Artwork

The [static review](audit.md) covers the original 21 ancestries before motion was added. It includes the [before](before/index.html) and [after](after/index.html) galleries, body and equipment comparisons and the two changed registrations. The later [Ratman review](../review/ratman/README.md) adds [18 body and garment combinations](ratman/index.html) and brings the playable total to 22. Its separate registration and equipment proof also reconciled the legacy cards inventory. All 53 packer checks subsequently passed.

The [five-pose Harpy review](harpy/README.md) supersedes the earlier three-pose Harpy examples. It includes both facings, equipment checks and [playback at normal and quarter speed](harpy/README.md#playback-review). [Other winged creatures](wings.png) and [directional views](flight.png) use local pixel offsets within the existing wing artwork. Read each triplet as raised, extended and lowered. The Harpy has its own sheet. An early rigid cut around the flatter bestiary illustrations clipped the feather edges and crossed the horns of older dragons. The final movement tapers at each joint and keeps the silhouette connected. Unknown shapes stay still. Magical flight has no added wings.

## Battlefield recordings

The clips are Chromium recordings of the local GM Desk at 1550 × 940 with the separate player view open. Each run samples 32.1 seconds after setup. I compared the final 31 seconds per clip using frame differences across the full sequence and native-size samples from the battlefield. The first trial put the dragon in front of the goblin. Wider row spacing in the retained clips separates the two figures.

| Treatment | Observations at normal scale | Mean change |
| --- | --- | ---: |
| [A · Static](A.webm) | Equipment and all silhouettes stay in place. The airborne figures look suspended. | 0.07 |
| [B · Breathing](B.webm) | The slight rise reads well on the armed hero. It gives the ghost and airborne bodies an unconvincing common rhythm. | 0.13 |
| [C · Breathing and blinking](C.webm) | Blinking is visible only on a close look at readable eyes. The hero’s sword and shield track the shoulders. | 0.13 |
| [D · Anatomy and flight](D.webm) | The Harpy, bat, imp and dragon sustain flight at different rates. The ghost floats. The golem stays still. The slime settles without moving its base. | 0.40 |

Mean change is the average absolute luma difference between adjacent encoded frames in the 550 × 374 battle crop at (420, 438). The 774 comparisons per file include compression noise. This is a relative motion check. It cannot measure image quality. Treatment D retains the restrained C behavior for supported faces and the B behavior for other humanoids.

## Timing

In the final Chromium run I sampled requestAnimationFrame callbacks in both windows together for 10.6 seconds per count. The animation scheduler itself uses a timeout for the next visible pose change. These measurements reflect this local machine and browser.

| Participants | GM fps | Player fps | GM p95 frame interval | Player p95 frame interval |
| ---: | ---: | ---: | ---: | ---: |
| 6 | 60 | 60 | 17 ms | 17 ms |
| 30 | 60 | 60 | 17 ms | 21 ms |
| 60 | 59 | 59 | 17 ms | 22 ms |

The largest encounter included 49 goblins, plus the hero and ten other creatures. 59 participants changed pose in each window. The iron golem stayed still. The [civilian gallery](../../../gm-live-session/crowds/README.md) is a separate set of populated encounters.

## Repeat

Run on Node 24 with the repository Playwright installation. Leave the environment variable unset for the ordinary preference and attack checks. Static image comparisons switch off only the idle layer.

```powershell
$env:IDLE_STUDY = '1'
node node_modules/@playwright/test/cli.js test gm-idle.spec --workers=1 --output=test-results-idle
Remove-Item Env:IDLE_STUDY
```
