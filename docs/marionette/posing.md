# Posing room

From develop on Node 24 run `npm start` and open [/marionette.html?pose](http://localhost:5173/marionette.html?pose). The Workshop link keeps version 1 skin projects available separately. Use `npm run measure:marionette` for the current automated checkpoint. The page and generated evidence are outside Vite's production inputs.

With the studio running, use `node scripts/marionette/verify-families.mjs` to reproduce the fitted boards. Use `node scripts/marionette/verify-reels.mjs` to decode the current controls, table and fitted recordings in Chromium. The video check samples two points per action outside the clock and labels, checks the last seek, duration and dimensions, and checks each table row separately. Inspect the motion at full speed as well. A moving image can still contain a broken grip or a clipped sleeve.

## Motion matrix

`node --import tsx scripts/marionette/verify-motion.mjs` checks the [current motion matrix](evidence/motion-matrix.json) against every published guide. Use the explicit `--write` option after regenerating the guides. Run the normal validation command to compare again.

Each action uses 121 equally spaced samples. Approach and sword use 901 samples over 7.5 seconds. Both orientations use the Three.js bone hierarchy. The report lists any flight exclusion by guide. The checks cover finite projected sockets, coordinate reflection, rigid lengths, the fixed ground origin, the lowest support during movement, stationary supporting feet and guide extents for socket centers, skull and measured construction volumes. The moving sword stand is outside the actor. During flight only the endpoints require support.

Maximum errors are rounded to nine decimal places after comparison to the native pixel tolerance. The test samples a finite number of poses. It cannot certify painted geometry, theme colors, z-order or the absence of collisions between samples.

## Inspect and edit

Cast opens the synchronized walk and sword sequence with a standard human, fitted female elf, fitted male orc and dwarf, plus the fitted female harpy and male centaur. Press Play to start or drag Phase. See the [approach](evidence/cast-0.19.png), [west strike](evidence/cast-0.76.png) and [east strike](evidence/cast-east.png). Click any name to isolate a mannequin. The Profile and Compare menus include both fitted variants of each measured family. Changes belong to that slot alone. Reset profile restores its original measurements and targets. Projects with just the eleven original slots still load. A family slot is written only once edited.

Select a mannequin below the common floor or use Pair to compare two at the same scale. The phase slider controls a normalized motion cycle. Previous and Next move one sixtieth of that cycle. Toggle Bones, Joints, Axes, Reach, Silhouette, Onion skin and Pixel grid. In Solo, the reference checkbox shows the measured human vest for shared profiles and the archived original for fitted slots. Reference body lets you keep any of the 44 archived variants on screen while changing proportions or profiles. Auto resumes following the current slot. The original follows the facing, scale and ground. It uses the unarmed vest where available, otherwise the first archived outfit. Hair and accessories in the archived outfit can differ from the isolated study.

Pose mode drags wrists, knee bend guides, planted contacts and the primary grip for two-handed tools. A red warning marks an unreachable target. Release targets before checking the unmodified clip. Anatomy mode drags the shoulder span. Sliders adjust rest proportions independently of a character's identity. Undo retains up to 40 previous studies. Save writes only to the local posing namespace. Export downloads the study as JSON including imported proxy markup. Reload recovers local data. Import restores exported JSON on another checkout. The editor does not write hero, campaign or encounter data.

The [human reference](evidence/landmarks.json) uses the approved bare head and vest. Native drawing coordinates start at canvas (0,24). Move to rig space by subtracting 48 from x and subtracting y from 92. A west-facing right hand is near the viewer. East reflects once around the center of the pose. Positions remain continuous. At default diorama scale one unit becomes 1.17/96 cells for a standing player. The [fit report](guides/human-fit.json) compares 25 points. Zero residual against the construction points establishes registration only. Hidden joints and true lengths remain estimates. The older skull marker sits nine pixels below the bare calotte before the outer outline.

## Fitting and transitions

The new controls separate skull width and height, iris height, horizontal iris shift in native pixels and neck length. The earlier version 1 projects retain unit ratios and zero horizontal shift when those fields are absent. New wrist and primary grip edits belong to the selected motion. Editing an arm in a different motion replaces the previous arm targets for this profile. Legacy projects with no motion tag keep their original unrestricted arm targets. Foot and knee targets are released for walk, stop, turn and flight. A knee guide controls the bend direction while preserving the planted contact.

Load either [elf study](comparisons/elf/README.md) to compare the fitted pose. **walk + sword** plays a 7.5 second sequence once. Use individual motions to edit pose targets, then replay the sequence. It uses alternating steps in and out of the walk, with the blade waiting on a fixed stand through pickup and return. The studio camera follows the mannequin. The world camera stays fixed and the mannequin moves by two full steps and half a step during braking. Switching clips manually is still a direct cut.

## Moving a project between checkouts

Start the usual local server in the source checkout. In a separate checkout of the same revision run `npm ci` on Node 24. Install the Playwright Chromium browser if the machine does not yet have it. Run the following in the source checkout, substituting the directory of the second checkout.

```powershell
$env:MARIONETTE_CLEAN_ROOT = 'C:\path\to\second-checkout'
node scripts/marionette/transfer.mjs
```

The script serves the second copy on loopback port 4227. It opens two isolated Chromium contexts and verifies that both start with empty storage. It imports the dwarf study and sleeve, glove and weapon polygons, changes the horizontal iris offset to 3.6 px, enables the beard and exports the study. A second export from the receiving checkout must preserve the project. The tool compares the two rendered stages at phase 0.52 of the axe swing in each facing. It checks equality between the two live captures on that machine. Font and GPU differences can change the hashes on a different machine.

At 023365e4 both runs produced SHA-256 `7983e54cc689012bf90f0bba4edcc1e1f840ddbba9690c834f39e4d557eec23a` for west and `e1d043254c21f127895afaa1af848718d56a28f9ee5bc56aa00979514fcbe7ea` for east.

## From rig to editable guide

The [index](guides/index.json) lists 57 guides with 481 poses. Thirteen shared combinations cover seven biped profiles, two upper body variants each for wings and centaurs, and two fluid controls. Forty-four fitted guides preserve the [human](comparisons/human/README.md), [elf](comparisons/elf/README.md), [dwarf](comparisons/dwarf/README.md), [orc](comparisons/orc/README.md), [harpy](comparisons/harpy/README.md), [centaur](comparisons/centaur/README.md), [halfling](comparisons/halfling/README.md), [goblin](comparisons/goblin/README.md), [kobold](comparisons/kobold/README.md), [golem](comparisons/golem/README.md), [Lepus](comparisons/lepus/README.md), [Grimalkin](comparisons/grimalkin/README.md), [Ratman](comparisons/ratman/README.md), [Draken](comparisons/draken/README.md), [Infernal](comparisons/fiend/README.md), [Changeling](comparisons/changeling/README.md), [Flame Kindled](comparisons/flame-kindled/README.md), [Air Kindled](comparisons/air-kindled/README.md), [Frost Kindled](comparisons/frost-kindled/README.md), [Spark Kindled](comparisons/spark-kindled/README.md), [Acid Kindled](comparisons/acid-kindled/README.md) and [Water Kindled](comparisons/water-kindled/README.md) study dimensions and stances separately. The fitted goblin projects store the two ear axes separately in fractions of skull width and height. Toggle ears under Attachment volumes. Import the [female reference stance](comparisons/goblin/feminine-reference-stance.json) into short-slender for the unplanted boot. The fitted guard uses two grounded soles. For kobolds, select short-standard to import the [female reference stance](comparisons/kobold/feminine-reference-stance.json). The fitted slots include the muzzle, tail links and independent shifts for the skull and chin. For golems, switch Plates and Pauldron on and off in Attachment volumes. The heavy stop and elbow limits remain with the body. The broad slot accepts the [female reference stance](comparisons/golem/feminine-reference-stance.json) with the raised boot. For Lepus, toggle Long ears to compare the crown with the visible height. The [female source](comparisons/lepus/feminine-reference-stance.json) imports into short-standard. The free hand stays above the boot through a staff cast. The Grimalkin projects use slender and standard after the four-profile comparison. Their templates include crouch and rise. Use the [female reference stance](comparisons/grimalkin/feminine-reference-stance.json) to compare the raised rear boot against the planted guard. A tail link may include a positive outer radius after its X and Y displacement. The original two-coordinate vectors still taper automatically. For Ratman, choose the short slender or short standard parent to import the female or male project. Ear radii are in source pixels. The sword and staff use the fitted envelope even when the overlay is hidden. For Draken, import any [horn project](comparisons/draken/README.md#horn-and-weapon-trials) into standard. Toggle the tail under Attachment volumes. The female opens without it. The chest and neck shifts use native pixels. Each horn branch uses skull-local X and Y fractions and a radius in native pixels. For Infernal choose slender for female imports and standard for male imports. Both tails use a rigid triangular tip. Alternate horn projects on both horned families carry their own iris centers. In Solo, open Shape change and select an alternate guide. Swap shape exchanges the two complete models at the current phase and facing. The [Changeling endpoints](comparisons/changeling/README.md#shape-endpoints) show the same sword position in time on four anatomies. For Flame Kindled, use Solo and select either flame-kindled profile. Toggle Crest under Attachment volumes. Scrub Turn backwards to see how each tip follows its base. The [raised female rear boot](comparisons/flame-kindled/feminine-reference-stance.json) imports into slender. For Air Kindled, use the very slender parent for a female import and slender for a male import. In Solo, select flight and drag Phase to compare takeoff and return. Toggle Wisp to inspect the locks and ribbons. The resting female guard keeps one sole raised. Turn opens this stance before the pivot and restores it afterwards. For Spark Kindled, import a [bolt project](comparisons/spark-kindled/README.md) into slender. Toggle Wisp. Compare punch at 0.345, 0.52 and 0.82. For Frost Kindled, import any [crystal project](comparisons/frost-kindled/README.md) into standard. Toggle Crystals, Collar and Cloak under Attachment volumes. Scrub stop to 0.58 and compare against the unfitted parent. All fitted parts carry a source axis for each polygon so a profile edit keeps the authored registration. Add a body by selecting an existing graph and defining independent ratios in body.ts. Declare the new origin in proportions.ts. Regenerate the catalog after reviewing the diff. Avoid using an implicit fallback for a new ID.

```sh
node --import tsx scripts/marionette/templates.mjs --write
node --import tsx scripts/marionette/reimport.mjs
```

Open [standard.svg](guides/standard.svg) at native size. Each artboard uses the same ground origin given in [standard.json](guides/standard.json). Coordinates in the JSON are relative to the artboard. Each named group has joint centers, parent links, short green attachment axes, guide cut lines, amber four-pixel overlap suggestions, a muted costume envelope, and purple prop axes. Swept bounds include joint padding sampled at 101 phases per implemented action. They do not predict the final costume silhouette. Keep near and far sleeves, palms, props, hidden underpaint and the unarmed torso separate. Leave the far elbow behind the body when the support hand crosses in front. Keep alternate drawings for extreme bends once art production begins.

Open [standard-parts.svg](guides/standard-parts.svg) and edit the sleeve, glove or weapon polygon directly. Retain the three IDs, anchor attributes and ground marker. Use simple convex polygons with transforms applied before saving. Fit SVG in Solo binds the grip artboard to the current profile. A point along the link uses fractional distance. Its transverse distance stays in native pixels. The projection uses the same named sockets after matrix updates in both facings. These are geometric controls only. They are never used as player illustrations.

The test includes the walk and sword sequence and compares the projected anchor witnesses of all three parts to the sampled joints. It excludes occupied grips during wing flight. The numerical result measures attachment continuity. It excludes style, silhouette quality and visual timing. Existing character parts remain on the baseline compositor.

## Current evidence

- [Lineup](evidence/proxy-lineup.png), [human overlay](evidence/proxy-human.png) and [short profiles](evidence/proxy-short.png).
- Reimported [standard](evidence/proxy-standard.png), [broad](evidence/proxy-broad.png), [short broad](evidence/proxy-short-broad.png), [very slender](evidence/proxy-very-slender.png) and [wing](evidence/proxy-wing-standard.png).
- The [first wing capture](evidence/wing-before.png) hid the far grip despite exact joint math. The revised tool retains its rear handle and brings the far forearm and glove forward at contact. The short broad axe used to slide from 12 to 14 pixels of separation. It now keeps a 14-pixel span throughout the clip.

The reimport check changes two off-axis vertices on one piece at a time using the same SVG importer as the studio. It compares all six points against the edited drawing in both directions and checks that the other pieces stayed unchanged. It then projects the original and modified controls through the same poses. Each vertex must reflect across the origin without changing hands. The two registration points of each polygon must remain on the published sockets.

## Fluid studies

In Solo select a fitted Acid or Water body, or import one of the alternate hair projects into standard. Compare Crouch at phases 0, 0.5 and 0.76, then Stop at 0.16 and 1. The fitted bodies have two separate contacts. Open the female reference stance to inspect the raised rear sole. The two shared fluid controls use a continuous base. The [Acid](comparisons/acid-kindled/README.md) and [Water](comparisons/water-kindled/README.md) boards show which head outlines constrain the sword return and the two staff hands.

## Motion review

With Vite running, use `node scripts/marionette/reel.mjs` to refresh the [30.5-second control reel](evidence/controls.webm). Set STUDIO_URL or FFMPEG if using a different server or encoder. The capture samples 732 frames at 24 fps. Its speed is authored for inspection and does not measure renderer throughput.

- Sword starts west, then repeats east with the skeleton. At 5 seconds the walk leads into a stop. The stop begins on the first frame of the walk cycle and ends at rest. The supporting foot moves backward in local space as the actor travels forward. The stage shows local motion only.
- Turn starts at 7 seconds. A single actor turns 180 degrees and back. One support pair stays planted while the other steps. The first version stepped too quickly. The revision uses six increments per half-turn for bipeds and twelve for the longer centaur chassis. Reach starts at 12.5 seconds. The first test missed eye height on every body. Shoulder rotation now lets the hand clear the eyes with unchanged link lengths.
- Axe, spear, bow and staff start at 14, 16, 17.5 and 19.5 seconds. The bow hand holds between phases 0.42 and 0.78. The string leaves the fingers at 0.63. The shaft continues against the string until 0.675, then travels freely and fades by 0.71. The preview stops at the end of the shot. Target impacts are outside this proof. The staff remains planted during the free-hand gesture.
- Flight starts at 21 seconds. The [harpy reel](comparisons/harpy/sequence.webm) shows both calibrated bodies from 15 seconds onward. Select harpy feminine or harpy masculine for a fitted project, then use its matching parts SVG. A shared wing study still accepts its own controls. In flight, adjust landing targets by returning to Rest. The old outer fan had a pale edge that read as a gap. The wing planes now overlap the arms continuously. Elbow, wrist, fan and tip follow the shoulder in sequence. At 23.14 seconds the wing control glides and all other forms stay grounded. Crouch and rise begin at 24 seconds. Punch, brawl with joints and the armored axe occupy the last five seconds.

Shield, dual, restrained, cast, brace and breathing are available from Motion. Restrained freezes secondary fluid movement too. Automated constraints and selected playback frames leave actual-size silhouette, grip clearance, swing timing, collision and family review open.

## Human volume pass

The art review of the unarmed human at c1da578e found narrow oval soles, small hands and a constant elbow angle during the punch. Keep the 87 px height and 31 px span. The revised boot ends on a horizontal sole. Changes to limb volume leave the anatomical points untouched. Use `node scripts/marionette/human-fit.mjs` with Vite running to compare the current controls against the saved counters. Pass `--write` to replace the current report after inspection. Raster samples use a 4x stage and one sample per native pixel. Edge counts can differ across GPUs.

[Before](evidence/human-areas-before.png) and [after](evidence/human-areas.png) show original, proxy, difference and overlay in both facings. Red is missing from the proxy, blue is outside the original. The [first counts](evidence/human-areas-before.json) and [revised counts](evidence/human-areas.json) include the approved costume. In the west view, full coverage rose from 3,378 to 3,612 pixels against 3,899 in the illustration. The sole row now matches all 32 pixels in both views. The central chest covers 671 of 682 pixels. The legs still lack 102 pixels and extend by 3. Assigning the whole costume to anatomy would distort the bare body.

At contact the human elbow reaches 158 degrees after loading at 71 degrees, compared with a fixed 117 degrees before. The knuckle now leads the palm. The staff axis moved outward to clear the boot, and the waiting sword has a stand. The [armor check](evidence/proxy-armor.png) combines six controls. All 17 options under Attachment volumes are unpainted diagnostics. A centaur already has its own tail and hind legs. Tail segments retain their lengths near the floor. The hock is only an envelope for comparison. No additional leg joint has been approved.

## Illustrated vest

In Solo select human/masculine, Solid and Rest, then turn on Vest art. Use Gloves for the second hand treatment. Switch facing, then scrub Reach, Shield, Axe, Staff and Cast. Sequence plays the approach, stop and sword action. Pair keeps the first model illustrated so the comparison stays visible. Bow, Brawl, Turn and Flight have no illustrated preview. The human body does not fly. The [human comparison](comparisons/human/README.md#illustrated-vest) lists the available clips and limits.

In an existing local session, append `?marionette=<tokenId>&vest` to the GM or presentation URL using the numeric ID of a visible actor. The bare male human with teal cloth and jade trim is a fixed reference for comparing the camera and lighting. It appears two cells to the right of that actor. This switch is local to the development window. It does not equip, save, publish or replace the actor. Remove the query to return to the ordinary view.

### Local sheet comparison

Open [the local sheet with the vest preview](http://localhost:5173/mesa-local/ficha?vest). In the portrait editor choose a male human, bare head, plain face, no beard and the vest. Remove armor and held gear. The preview accepts palette changes. Other combinations use their ordinary sprites. Uploaded portraits keep priority. Open [the ordinary sheet](http://localhost:5173/mesa-local/ficha) to compare against the original. The query stays local and is absent from exported characters.

## Camera comparison

Use `npx playwright test tests/e2e/marionette-projection.spec.ts --workers=1` on Node 24. A 15 by 8 board has one real human at the left. The other seven figures are local development meshes. They use the table renderer, camera, lights, shadow pass, frame scheduler and floor elevation. They cannot be selected as tokens or persisted. An earlier diagnostic used [GM](evidence/gm-scale.png) and [player](evidence/player-scale.png) image overlays. These remain as historical scale references.

In a local development window use `/mesa-local/gm?marionette=1` to play the sword sequence next to a visible standing hero with token ID 1. Substitute a visible token ID from the local encounter and leave twelve cells to its right. The reference actor supplies the ground origin and projected scale. The development command works independently in either window. For a paused bow study on that actor use the browser console.

```js
const grid = document.querySelector('.gm-grid')
const show = detail => grid.dispatchEvent(new CustomEvent('marionette-study', { detail }))
show({ token: 1, action: 'bow', phase: 0.61, east: true })
```

The [two-window recording](evidence/formation.webm) shows the whole approach and return in both directions. The original hero stays at the left. The six controls occupy the same row. The two cameras use their actual window sizes. The movie crops the board to the action and preserves one CSS pixel per video pixel. With the development server running, use `node --import tsx scripts/marionette/table-reel.mjs` to recreate the recording. The recorder seeks each phase locally, so this is not a timing benchmark.

For the six-body study use `show({ token: 1, cast: true, action: 'sequence', playing: true })` or append `&marionette=1&cast` to an existing query string with a visible actor 1. Compare [GM west](evidence/gm-cast-west.png), [GM east](evidence/gm-cast-east.png), [player west](evidence/player-cast-west.png) and [player east](evidence/player-cast-east.png). The far foot on the female elf starts two native pixels above the near contact, matching the source. Four hoof projections are measured for the centaur.

To approach the stand, strike and return the sword, run `show({ token: 1, action: 'sequence', playing: true })`. Compare the [GM](evidence/gm-sequence.png) and [player](evidence/player-sequence.png) at phase 0.76. Use `show(null)` to dispose the meshes. No request goes through a campaign channel. The production build checks for accidental inclusion of the event, report, stage and mesh names.

| Window | Native scale | Frames |
|---|---|---|
| GM, 1680 by 1080 | 68.93 CSS px per cell, 0.840125 per native pixel | [Rest](evidence/gm-world.png), [west](evidence/gm-world-west.png), [east](evidence/gm-world-east.png) |
| Presentation, 1320 by 900 | 85.07 CSS px per cell, 1.03675 per native pixel | [Rest](evidence/player-world.png), [west](evidence/player-world-west.png), [east](evidence/player-world-east.png) |
| GM tactical | 1.06 cells per 96 px | [Top view](evidence/gm-top.png) |

Both windows project each foot and crown through their own camera. The tests check mirrored hands, continuous playback, resize, independent activation, disposal and a single real token. The frontal planes stay camera-facing at pitch 0.58 and 1. The shadows are active in the diorama. The reference fixture is flat. Raised terrain, crossing props and lit illustration assets still need separate tests.
