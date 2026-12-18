# Illustrated combat effects

[Open the interactive review](index.html) · [Native atlas](library.png) · [Three studies per effect](studies.png) · [Source studies](masters/directions.png)

In GM Desk choose an area tool, place it on a square map and select an effect. **Exibir área** shares the guide. **Reproduzir efeito** plays the cast, even over empty ground. **Resolver efeito** still requires the separate confirmation that changes HP. The guide returns after playback if still selected. A line can also play as a wall.

## Art direction

I used the [C party](../../../v2/assets/C-art.png) for the width of ink edges, color grouping and relative scale. The [fire elemental](../../../../../apps/web/public/miniatures/elemental-fire.webp) sets the dark outer edge, orange curl and yellow center. Original transparent illustrations and the prompts and reference paths used to generate them are paired in [masters](masters). The offline packer separates each study at the gutters, fixes its registration, reduces coverage to a hard alpha edge and maps the pigment to a small palette. No artwork from other games enters the atlas.

I used these references to ask specific design questions. The answers and timing below are choices for Vagabond.

| Reference | Question and decision |
| --- | --- |
| [Chrono Trigger techs](https://ggame.wiki/chrono-trigger/en/techs/) | Can one tell a line from a radial cast without a guide? Lead a discharge down its path and start the explosion from a point. |
| [Final Fantasy VI magic](https://ggame.wiki/ff6/en/magic/) | Will a single pose distinguish the elements? Give each material a separate silhouette even when reduced to two values. |
| [Golden Sun battle commands](https://www.nintendo.com/eu/media/downloads/games_8/emanuals/game_boy_advance_8/Manual_GameBoyAdvance_GoldenSunTheLostAge_EN_DE_FR_ES_IT.pdf#page=20) | Where does selection end? Let a precise range guide yield to the actual strike. |
| [Sea of Stars](https://sabotagestudio.com/presskits/sea-of-stars/) | How much light can the surrounding masonry catch before the painted shapes lose definition? Keep reflected light separate and verify each impact with it off. |
| [Chained Echoes](https://www.chainedechoes.com/) | Can one still read a group of small combatants? Keep open space, place broad eruptions behind nearby figures and move the response to the shoulder. |
| [Octopath Traveler II](https://www.square-enix-games.com/en_US/news/octopath-traveler-ii) | How can a short hold distinguish the decisive frame? Keep the glint brief on a cut, sustain the heaviest crystal pose, and allow a weak target an extra 85 ms. |

## Benchmark review

The [study board](studies.png) uses an unscaled crop from a live GM encounter for each of the fifteen alternatives. Read each row from left to right. I reviewed these five families on an empty field and beside the party before making the remaining six sheets.

| Family | Left | Middle | Right | Selection and revision |
| --- | --- | --- | --- | --- |
| Fire | Wide bloom | Tall tongue | Split crown | Crown with the low bloom at ignition. Isolated secondary roots made a cross in the first table test. Moving their bases into the central flame joined the silhouette. Raising the layer just above the back wall preserved its tip. |
| Lightning | Broad wedge | Branching tree | Contact burst | A tree for the main fork, with a leader and separate terminals. A narrow, bright return stroke wins over holding the widest branch for the entire cast. |
| Ice | Single spear | Crystal fan | Flying chips | The fan at peak, alternating with spears and outward chips. Let the frost stay flat while the shards rise. |
| Acid | Crown splash | Leaning crest | Bubbles | Start with the splash. Let side jets lean away, break into drops and collapse into uneven patches. The first independent jets repeated visibly. |
| Slash | Single arc | Triple rake | Horizontal swipe | The single curve leaves the most room for the face. The small gold catch on the tip marks contact. |

### Individual frames and recordings

Each row of the [runtime sheet](library.png) has nine 96 × 96 cells. The first six poses advance in steps. The other three supply accents. Times below are the start of poses two to six, then the end of one local sequence in milliseconds. Arrival at outer clusters is additional. The gallery links every individual transparent PNG. The recordings show an area, then an isolated hit. Slow playback runs the same clock at one-third speed.

| Family | Timing | Evidence |
| --- | --- | --- |
| [fire](masters/fire.png) | 75, 155, 255, 410, 590, 810 | [Frames](frames/fire) · [Normal](review/fire-normal.webm) · [Slow](review/fire-slow.webm) · [Previous](before/fire-lit-100.jpg) · [Current](review/fire-lit-100.jpg) · [Unlit](review/fire-off-100.jpg) |
| [shock](masters/shock.png) | 66, 112, 185, 267, 395, 660 | [Frames](frames/shock) · [Normal](review/shock-normal.webm) · [Slow](review/shock-slow.webm) · [Previous](before/shock-lit-100.jpg) · [Current](review/shock-lit-100.jpg) · [Unlit](review/shock-off-100.jpg) |
| [cold](masters/cold.png) | 80, 160, 287, 493, 645, 805 | [Frames](frames/cold) · [Normal](review/cold-normal.webm) · [Slow](review/cold-slow.webm) · [Previous](before/cold-lit-100.jpg) · [Current](review/cold-lit-100.jpg) · [Unlit](review/cold-off-100.jpg) |
| [acid](masters/acid.png) | 112, 200, 320, 468, 638, 870 | [Frames](frames/acid) · [Normal](review/acid-normal.webm) · [Slow](review/acid-slow.webm) · [Previous](before/acid-lit-100.jpg) · [Current](review/acid-lit-100.jpg) · [Unlit](review/acid-off-100.jpg) |
| [slash](masters/slash.png) | 46, 93, 135, 205, 296, 460 | [Frames](frames/slash) · [Normal](review/slash-normal.webm) · [Slow](review/slash-slow.webm) · [Previous](before/slash-lit-100.jpg) · [Current](review/slash-lit-100.jpg) · [Unlit](review/slash-off-100.jpg) |

I checked all 45 benchmark cells for palette, gaps, silhouette continuity and edge clipping. The split after the fourth fire pose, space between lightning forks, exposed gaps between ice planes, holes below liquid crests and broken tip of the fading slash are intentional. The final slash slivers and the outermost bolt filaments are the first details to fall away at 50%. The main arc, forks and material colors remain legible. The large elemental can obscure part of the ice tip or flame behind it. The direct hit remains on top.

[Blunt](masters/blunt.png) displaces angular chips, [pierce](masters/pierce.png) drives a white point through a copper strike, [poison](masters/poison.png) leaves paired fangs, [magic](masters/magic.png) breaks a faceted star and [untyped](masters/untyped.png) gives a neutral spark. The [response sheet](masters/feedback.png) adds a missed sweep, braced shield, broken shield, lock and inward heart. Contact without confirmed damage uses the ordinary material without a defense badge.

## Rendering and validation

The game still supplies a separate validated field for each audience. Combat resolution and projection retain every cell. The drawing plan groups those cells in projected space and uses their heights. A sphere starts centrally. A cone widens down its axis. Gaps interrupt line segments. A wall adds secondary crests. An aura leaves room for its source, echoes with smaller shapes and follows movement without changing the initial targets. Small details can extend past a cell. Use the guide for exact boundaries.

Direct hits and most fields skip redraws between authored poses. The falling drop and settling residue retain a short continuous pass. The transient canvas samples the atlas with smoothing disabled. The longest side is limited to 1200 pixels and the pixel budget is approximately 600,000. A separate quarter-resolution light pass briefly brightens nearby surfaces for fire, cold and shock. It changes no sight rules. Reduced motion skips the entire cast, including the guide transition. Nothing is written to the encounter. Throws, equipment light and confirmed remains use their existing paths.

The [gallery](index.html) contains 50 pairs from the public map. Every benchmark is shown with daylight, penumbra and darkness at 50%, 65% and 100%, plus 100% with lighting disabled. Each pair uses a 600 × 396 empty pane and the same view with a player, fire elemental and goblin. Recorded fields have 21 cells for each sphere, six for the line, seven for the cone and one for the slash. The script runs the actual map component in a fixture with the installed app styles. It checks the SHA-256 of the cached atlas against the repository PNG after disconnecting. Before images are archived captures of the superseded renderer. The separate [earlier trials](../../environment/hillclimb/living/wave-comparison.jpg) show the two rejected area treatments.

## Two-window performance

In Chromium on Windows, the same GM clicked sphere, cone, aura, line and wall in a 23-participant scene. The phone model is the player viewport at 390 × 690 with 4× CPU throttling. The controller used desktop dimensions. This is emulation without GPU throttling. The click measurement ends at the public DOM insertion and excludes the next paint. Frame intervals come from requestAnimationFrame while a cast is present. The animation intentionally holds individual poses over multiple display frames.

| Production build | Five clicks to public view, median and range | Frame interval p50 / p95 | Intervals |
| --- | --- | --- | --- |
| Desktop | 17 ms (10–24) | 16.7 / 16.8 ms | 319 |
| Phone | 110 ms (108–254) | 16.7 / 66.7 ms | 234 |
| Phone with screen capture | 127 ms (106–158) | 16.7 / 66.7 ms | 236 |

[Empty fire](review/phone-sphere.png) · [Crowded cone](review/phone-cone.png) · [Moving aura](review/phone-moving.png) · [Immunity](review/phone-immune.png)

The worst intervals remain visible as hitches. Names and large bodies can cover some ice and aura detail on a crowded phone. On the development server, the first desktop recording during a build was 49.9 / 83.3 ms. A later recording was 33.3 / 66.7 ms. The throttled development recordings were 33.3 / 183.3 and 33.3 / 150 ms. In both, a scripted movement arrived after the transient aura expired. The second version gives the aura a smaller follow-up pulse, caps the canvas by the local display size and skips redundant redraws. The production version passed movement and immunity checks at normal speed with and without screen capture. A move after expiry cannot carry an earlier pulse. Different loads and small samples limit speed comparisons.

## Reproduce

Use the repository's Node 24 installation and Playwright Chromium from the workspace root.

```powershell
node scripts/player-art/combat-vfx.mjs --check
npm.cmd run build
node scripts/player-art/combat-review.mjs
node scripts/player-art/combat-review.mjs --record
node scripts/player-art/combat-review.mjs --extras
npm.cmd test -- --maxWorkers=1 tests/gm-wave tests/gm-living tests/gm-combat-effect tests/gm-map-geometry tests/gm-offense tests/gm-travel
npm.cmd run test:e2e -- gm-living gm-combat-effects gm-offense gm-travel --workers=1
```

Use `node scripts/player-art/combat-vfx.mjs --install` after changing an illustrated master or a palette. The atlas has 99 transparent cells in 235,739 bytes. Masters, individual frames and review media stay out of the web build. To measure a recorded session set `GM_RECORD=1` in the environment and run the gm-living tests matching "empty fire|moving pulse" with `--trace off`. For the smaller viewport add `GM_MOBILE_REVIEW=1`. Set `VAGABOND_TEST_PREVIEW=1` for the production preview. Set `GM_MEASURE=1` instead of `GM_RECORD` to collect timing samples without recording.