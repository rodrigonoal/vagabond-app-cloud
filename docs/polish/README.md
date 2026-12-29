# Polish review on develop

The baseline was ac2ecc4f. All writes used disposable browser contexts, seeded test tables and mocked cloud responses. The machine was a Windows laptop with an i7-11800H, 16 GB RAM, Intel UHD Graphics via ANGLE D3D11, Node 24.24.0, Chromium 159.0.8154.6 and Playwright WebKit 27.2. Browser emulation is separate from physical device testing.

Local evidence paths below start in node_modules/.cache/polish. That directory is disposable and excluded from production and Git. The review used interaction logs, live windows, frame measurements and PNGs. No review video was produced. The fixture for ordinary combat is tests/fixtures/gm-cast.ts, with 25 HP enemies and a 20 Mana caster for the repeated session. The table contains two heroes, five bats with overlapping names, conditions, one private enemy and a tiled map.

## Findings and retests

| State and task | Reproduction and severity | Baseline evidence | Correction and retest |
|---|---|---|---|
| GM group selection | P1. Start a Shift box around the group, blur the tab, then release over the board. The late release still selected six actors. | base-drag-1280/blur.png and drag.log | 90a6303b. Use the existing drag owner and clear the pending frame and rectangle on interruption. gm-recovery covers cancellation, the next selection and the next move. |
| GM action target | P1. With only one legal target, start a weapon or creature attack. Starting map selection cleared the legal target. | base-gm.log, gm-attack-flow | a1c28dce. Preselect only an unambiguous target and keep explicit target selection and exceptions. Seven attack tests include combo defense, reach, undo and a defeated enemy. |
| GM reported spell damage | P1. Report a hit, type 1.5, -1 or 10001. Deriving the display from the invalid review removed the correction field. | fraction.log | fa900546. Separate the display estimate from committed roll validation. gm-cast enters each invalid number, checks that HP stays 12 and submits 5 once for 7 HP. |
| GM phone targeting | P0. At 360 × 740 and 740 × 360 choose Lightning, tap Bat 1 and report damage. The toolbar crowded out the map and intercepted taps. | narrow-360/hit.png and narrow-740/fail.png | fa900546. Bound the cast strip, use two columns on short screens and return the turn and marker tools on exit. The new phone tests tap through the whole flow with a map taller than 150 px. |
| GM touch selection | P1. Tap the centre of prone Vera. Chromium dispatched the tap to the adjacent condition even outside its hit area. | camera.log, cameratrue.png | fa900546. Use the actual hit area for condition taps and preserve keyboard activation. gm-desk covers HP minus, undo, rotation, pan and ruler. |
| GM laptop camera | P2. Select Vera and open and close Environment at 1024 × 640. Orientation controls made the toolbar grow 3.2 px. | camera.log | fa900546. Reserve the orientation row height. gm-desk confirms stable bounds. |
| Player projection | P2. Open the public window from an English table. Nested legend controls still used Portuguese. | miniature/chromium-player.png | 8ce59d27. Provide the public language to the child controls. gm-presentation tests both languages in the same popup. |
| Keyboard navigation | P1. Open About with Enter from the mobile drawer on a cold route. The focus call ran before the lazy page mounted. The legacy GM guide skip link also targeted an absent id. | player.log and base-chromium/routes.jsonl | d8790503. Wait for the destination and preserve newer focus. The skip link targets the visible main landmark without changing the address. |
| Language and labels | P2. Reload the sheet after choosing EN, or select Portuguese from an English local URL. Some English editor options displayed raw internal identifiers. | App language initializer and miniature/webkit-trail.png | d8790503 and 9c20f953. Retain tab language and synchronize the explicit local parameter. Break compound English option names into words without changing saved values. |
| Player in-session offline reading | P1. Enter Play, disconnect, then follow About and Guide. Lazy loading could leave a blank page. On the first fix, delivery diagrams still had a natural width of zero. | player.log and remaining.log | d8790503. Load the two pages with the app and warm the nine existing images at low priority when playing on the web. player-reference verifies both languages, all images and unchanged second export. |
| Startup and disconnected player | P2. Open the English local player URL without a table ID. The instruction stayed in Portuguese. | post-chromium route check | bb9313cd. Reuse the initial language in startup and standalone states. gm-presentation verifies English guidance before connecting. |
| Shared controls | P2. Inspect segmented states, changing numbers and invalid rolls across themes. Color carried much of the emphasis. | Laptop and phone pairs below | 9c20f953 and fa900546. Tabular figures, selected underline, invalid field styling and textual correction. Tested with keyboard input and touch. |

## Where controls live

- The selected actor inspector keeps the attack target, removal and optional adjustments. The map is still an alternative input. An unresolved single target no longer has a second row repeating the name. The range preview and explicit GM exception remain available.
- Current Mana and the projected balance share the strike header. The cast strip retains delivery, mode, steps, target count, outcome and the adjustments button. Preview, cancellation and commit remain distinct.
- The desktop GM dice launcher occupies reserved masthead space, leaving the bottom of the inspector clear. The compact launcher stays in the existing bottom corner. On small phones Inspect is in map tools. Pan and ruler shortcuts yield space to zoom controls when narrow, with the full tools menu retained.
- The player view shares language and approved public data only. Private controls stay on the GM side. No sprite, content, rules, storage format, permission, engine or API changes were intended.

## Same-table task comparison

The timings cover the initial hillclimb recorded in 7bbeb6c1, before the button size follow-up. Three runs per production build in Chromium at 1280 × 720, alternating baseline first, candidate first, baseline first. The comparison used the same saved fixture with the actor already selected. Selecting the actor took one click on each build. Time is median automation wall time in ms for the action sequence, excluding screenshot capture and human deliberation. It includes Playwright actionability waits. Local logs are run1 through run3 on ports 4291 and 4297. With three observations the small differences are noisy.

| Task | Clicks before → after | Required page scroll before → after | Dialogs before → after | ms before → after |
|---|---|---|---|---|
| Decrease HP once | 1 → 1 | 0 → 0 | 0 → 0 | 86 → 95 |
| Undo HP | 1 → 1 | 0 → 0 | 0 → 0 | untimed |
| Cast Lightning, Bat 1, report miss | 4 → 4 | 0 → 0 | 0 → 0 | 665 → 751 |
| Same cast, hit, enter 5 and press Enter | 4 → 4 plus one entry and Enter each | 0 → 0 | 0 → 0 | 436 → 462 |
| Sword, sole legal Bat 4, report miss, confirm | 4 → 3 | 0 → 0 | 0 → 0 | 351 → 311 |
| Advance round | 1 → 1 | 0 → 0 | 0 → 0 | 123 → 72 |

The user needed no manual scroll on these laptop paths. The attack inspector automatically scrolled by 167 → 149 px in the current screenshots. The attack form shrank from 249 to 219 px. The option to retarget on the map uses 52 px of vertical space. Longer details, rosters and short landscape phone inspectors still have internal scrolling. An illegal path through furniture still requires an explicit override. No general speedup is inferred. The main measurable wins are removing one decision and restoring the usable map.

| Evidence | Before | After | Observable difference |
|---|---|---|---|
| Laptop hit | [1280 × 720](laptop-before.png) | [1280 × 720](laptop-after.png) | Cast strip 125 → 93 px, map 209 → 241 px. Body height 735 → 711 px. |
| Laptop attack | [Manual target](attack-before.png) | [Preselected target](attack-after.png) | Report controls and confirmation stay above the fold, dice clear of the inspector. |
| Phone hit | [360 × 740](phone-before.png) | [360 × 740](phone-after.png) | Map 20 → 200 px. The earlier narrow layout could still submit via automated scrolling. |
| Landscape phone | [Blocked target](landscape-before.png) | [Hit ready](landscape-after.png) | Map 2 → 191 px. The earlier attempt stopped before selecting Bat 1. Body height 459 → 360 px. |
| Interrupted box | [Late selection](interrupted-selection.png) | [Regression](../../tests/e2e/gm-recovery.spec.ts) | Late release discarded. A new gesture works. |

The after images include the button size follow-up. The first pass at 1280 × 720 left the spell stepper at 28 × 34 px and attack actions at 32 px tall. Moving Mana below the spell name leaves room for 36 × 40 px step buttons and 40 px actions. The laptop casting map gives up 8 px compared with the first pass. The phone map height is unchanged. In [portrait](phone-attack.png) and [landscape](landscape-attack.png) the target picker grew from 31 to 44 px to match its neighbors. The full confirmation button is visible in both views. The gm-cast tests check dimensions, alignment and visibility.

The narrow captures were made while isolating the compact layout, before its fix. These are separate from the paired baseline timings. In the corrected touch sweep the actor, spell, target and outcome were operable, with a miss followed by a five-point hit taking Bat 1 from 25 to 20 HP. The attack form opened on the sole target. At 360, 390, 430 portrait, 740, 844, 932 landscape and 820 tablet widths, hit-state map heights were 200, 296, 384, 191, 221, 261 and 782 px. No page scroll was needed. Short landscape uses a scrollable controls column alongside the board.

## Live session

[GM preview](gm-preview.png) and [player window](player-preview.png) show the same spell. [Session log](session.jsonl) records the 1,800,178 ms run. Each move row contains the zero-based move number and milliseconds until local and player coordinates matched. Each sample has the GM trace followed by browser counters for both pages. Frame and latency arrays contain count, median and p95 in ms.

The 1366 × 768 session used a production snapshot with the GM drag, targeting, dice placement and validation work. Later compact, navigation, localization and offline refinements were checked separately. It ran alongside other builds and tests. Starting in Diorama, the hero alternated between adjacent columns 4 and 5 for 60 pointer drags and 40 arrow moves. Each move checked the projected position and absence of private token 6. Every tenth move included a public Lightning preview, an alternating hit or miss, an attack reported as a miss, and a round increment. Five hits for one each left Bat 1 at 20 HP. This default delivery cost zero Mana. Paid effects were covered separately in gm-spell-use and offline League tests.

The run switched camera four times, switched encounters and returned twice, reloaded the player twice and closed and reopened the popup once. All 100 moves, ten spells, ten attacks and ten round increments finished. No observed lockup, page error, stuck selection or unintended page scroll. An indefinite movement freeze was not reproduced. Blur during selection was reproducible.

- Final GM trace had one canvas, context and observer, 12 tracked listeners, zero scheduled frames and previews, 12 geometries, 18 textures, 18 programs and one render target. It counted 51,161 draws and 206 long tasks. Frame intervals were 16.0 / 66.7 ms over 749 samples. Input feedback was 28.5 / 63.5 ms over 322 samples.
- After forced collection the GM heap rose from 58.4 MB at startup to 64.2 at move 10, 73.3 at 50 and 74.6 at 100. DOM listeners rose from 807 to 967 and settled near 965–968. Browser process counters can overlap between windows. This sample cannot exclude slow leaks.
- A separate short comparison on the same laptop with ten moves, one encounter round trip, cast, attack and round took 13.873 → 10.769 s. Frame median / p95 was 16.2 / 137 → 15.1 / 70 ms. Input feedback was 28.1 / 44.8 → 28 / 48.2 ms. Heap at end was 63.79 → 63.82 MB. These single runs include cold resources and different system load.

## Screen and state inventory

Each entry combines a direct load or fallback with the deeper checks listed. Spec names refer to [tests/e2e](../../tests/e2e). Route checks sampled the local app under /mesa-local where supported, with separate web guest, mock account and local privileged contexts. The web guide and local GM guide have different audiences.

| Area | States and evidence |
|---|---|
| / and /ficha, masthead, drawer, footer | Guest and mock account, fresh build, Edit and Play, back, reload, keyboard skip, phone drawer focus containment and dismissal, theme and language persistence. site-navigation, theme, player-reference. |
| Creation and editor | Ability selection, ancestry, class, skills, perks, equipment, choices, point spending, local draft recovery, save/load, export and import. Player scenarios in player.log and integration. |
| Portrait dialog | Lepus feminine in both facings, hood, armor, color, confirm, reload and both GM cameras. Chromium and WebKit editor, Chromium GM and player. Also sampled Draken dyes and tabs, Dwarf keyboard navigation, Ratman hood and ears. miniature/report.md and portrait.log. |
| Play sheet, cards and popovers | Resource adjustments, spells and calculator, shapeshift, leveling, companion, familiar and summons, equipment, crafting, charges, scrolls and wand. Small screens and long reference content in player.log, native.log and consult.log. |
| Dice | Manual input, 3D rolls, idle and disposal, GM launcher placement, controlled random rolls for independent reference table and resistance checks. Player and reference tests. |
| /sobre, /guia | Cold navigation, direct access, offline lookup from an active sheet, all nine delivery diagrams, PT and EN, back to saved play state. player-reference and site-navigation. |
| /mesa-local/guia, /gm-guia, /gm-guia/aventuras | Local and legacy guide entry, main landmark, section navigation and table links. Route sweep and gm-library. |
| /referencia | Spells, filters, cards and delivery help. Search, open, close, return and offline checks in player-reference. |
| /referencia-ancestralidades, /referencia-classes, /referencia-talentos, /referencia-alquimia | Populated and filtered reference lists, compendium names, details, bilingual navigation at 320 px and ancestry roll in compendium and player-reference. |
| /referencia-bestiario, /referencia-bestiario-invocador, /referencia-bestiario-companheiro, /referencia-bestiario-familiar | Category loads, filtered creature references and related sheet choices. Route sweep, compendium and player-reference. |
| /gm-referencia, /gm-referencia-bestiario, /gm-referencia-tabelas, /gm-referencia-itens-magicos | Private references, profile detail, return with search, order and filters, table lookup and result dialog. gm-library. |
| /herois, account dialogs | Logged-out redirect to sheet. Mocked identity, sign-out, archive, conflicting drafts, recovery and private map in a second browser. cloud-library and player.log. |
| /gm, /mesa-local/gm | Guest redirected, seeded account and local tables, empty session, add participants, roster, inspector, session and encounter controls, generation preview, preservation and separate creation. gm-desk and gm-encounter-generation. |
| GM tactical and diorama boards | Select and multi-select, pointer cancellation, arrow movement, blocked path override, pan, fit, ruler, area, rotation, weather, indicators, simulated WebGL loss and delayed saves. gm-diorama, gm-map-tools, gm-indicators, gm-recovery. |
| Combat and spell panels | Reach, exception, combos, defense, attack, status, manual result, invalid roll correction, temporary effects, aura, focus, glyph, imbue, missile allocation, ward, Portal, Blink, undo. gm-attack-flow, gm-combat-ux, gm-cast and gm-spell-use. |
| /gm-apresentacao and connected window | Missing ID, initial connection, visibility, private underlay, hidden enemies, cast preview, language, reload, reconnect, second window and scene changes. gm-presentation and sustained run. |
| /liga-ruinosa/ and installed entry | Preparation and resume on desktop and phone, solo/party, doors, trade, defeat, invalid local combat, spell costs, resistance, cube overlay, projections and hidden tokens. Installed League tests with connection disabled. |
| Startup, failure and recovery | Installed offline app, reload, local backup, delayed cloud retry, context loss and absent presentation. Startup load-error copy was inspected and typechecked. No induced corrupt production bundle. |

## Responsive and interaction checks

- 23 route entries × 13 viewports in Chromium. Desktop 1280 × 720, 1366 × 768, 1440 × 900 and 1920 × 1080. Phones 360 × 740, 390 × 844 and 430 × 932 in both orientations. Tablet 820 × 1180. Also 1024 × 576 and 640 × 360. WebKit repeated the 23 at 1280 and 360 widths. The sample alternated PT/EN and light/dark. The 345 viewport samples showed no root overflow over 1 px, visible broken images, HTTP errors or uncaught page errors. This check covers visible route entry states. It cannot certify every conditional overlay.
- Real Chromium tab zoom at 100%, 125% and 200% in a disposable local browser gave widths 1280, 1024 and 640. Sheet, GM, spell reference and guide reflowed without horizontal page scroll. GM map heights were 354, 366 and 193 px.
- Sampled minimum contrast ratios against paper across the theme tokens were 10.09 for text, 6.04 muted, 6.04 accent, 5.97 focus and 5.60 error. Action ink on action was 6.91 and text on selection 7.83. These are token pairs. They exclude composited art, every hover combination and system high contrast.
- Reviewed pressed and selected controls, icon labels, primary and secondary action placement, cancel and confirm, disabled states, numeric focus and invalid messages. Observed 44 px compact HP controls, tabs and header buttons. Some inline help triggers are smaller. Keyboard-only checks included Tab, Enter, Escape, arrow movement, drawer focus and skip links. Touch emulation exercised taps and pan. The WebKit portrait save returned focus to the sheet main area while Chromium returned to the trigger.

## How to repeat the checks

Use Node 24, the installed workspace dependencies and Playwright's Chromium. From the repository root, run `npm run build` then `npm run preview -- --host 127.0.0.1 --port 4297 --strictPort`. In another shell run `node --import tsx docs/polish/session.mjs 4297`. Add `--quick` for one combat cycle. The [replay](session.mjs) writes only to a new ignored review directory. It restates the original workload with explicit HP and page-error assertions. A quick replay against bb9313cd took 12.785 seconds. The committed log is from the earlier sustained session.

Use the repository's development server for Playwright checks that inspect the live actor textures, carrier lights and geometry. These checks depend on development diagnostics. The encounter generator also requires the local API. The following example uses the normal Playwright config with recording flags unset.

```sh
npx playwright test gm-recovery.spec.ts gm-attack-flow.spec.ts gm-cast.spec.ts gm-presentation.spec.ts gm-combat-effects.spec.ts --workers=1
```

[Route observations](routes.csv) record the requested language and theme, resolved path, page width excess and broken image count. Each engine navigated once per route, waited for the content and fonts, then resized the same page. Controls under 24 px in either dimension are flagged for inspection. This count includes inline links and text explanations and does not assess spacing exceptions. The snapshot precedes the final disconnected English copy fix.

## Regression results and limits

| Check | Result and scope |
|---|---|
| npm test | 4,853 tests in 111 files passed on both baseline and corrected builds. A first pass under load exceeded 20 s for a pixel test. The 63-test file and then the full default suite passed without changing the limit. |
| npm run lint, npm run typecheck, npm run build | Passed. Lint scanned 587 modules. Existing large chunk warnings remain. Main App gzip size rose from 208.78 to 214.79 kB. Offline reading prefetch adds up to 321,642 bytes for the nine existing diagrams in web Play. |
| npm run test:integration | Passed all 83 checks in 13 files, including table state, backup, presentation, draft and surface tests. |
| npm run test:offline | Passed installed sheet, GM tools, player presentation and solo play without an account. |
| Playwright, GM | All seven attack flow and nine recovery scenarios passed. All eight compact desk sizes passed. Both cast windows were exercised with mouse and touch. Combat UX, encounter generation, map tools and spell use passed in a 16-scenario batch. The 1366 × 768 attack test missed the transient effects attribute once under load and passed unchanged on rerun, including the zero-scroll assertions. |
| Playwright, state | Verified torch and aura movement with the player window, independent turns with reload, tactical assistance off, same-name actor isolation and encounter-scoped undo. Backups survived a browser restart and simulated quota failure. The Nina import rejected invalid JSON, preserved the original draft and restored a separate table in 5.665 s. Replacing a backup mid-decode kept the newer validation error. |
| Playwright, player and accounts | The 90-case player batch first had 80 passes, two optional visual skips and eight failures. Affected cases passed on targeted reruns after the corrections. Tracking across attempts is by scenario. Runs overlap and their totals should not be added. |
| Playwright, installed League | Fifteen scenarios passed in the installed batch. The resumed attack also passed twice offline after waiting for the actors to render. The gesture belonged to the hero, 4 HP came off once, 8 remained, and the attack was disabled on reload. |
| Playwright, graphics | The baseline and candidate both failed the old Rage and remains checks for per-token canvases. 84665ddc checks rendered pixels, public privacy, the native effects frame and delivered targets. The corrected checks passed, including 96 remains under lights, 8 recipients and 24 samples across 3 zoom levels. Time from dispatch to the next active effects draw was 8.9 ms median and 20.6 ms p95. The draw marker records a renderer update. GPU presentation time is unknown. Torch attachment, saved aura movement, explicit override, undo, both animated camera widths and the empty tavern generation check passed. |

A separate opt-in Lepus portrait check initially relied on individual map canvases and catalog ordering for armor. In e7064819 it selects armor by name and compares the actor textures to the editor previews in both facings. All 28 matched exactly. [Lepus diorama sample](lepus.png). Other ancestries were outside that exact comparison.

The initial broad GM run on static preview stopped after 12 failures with 36 passes and 98 unrun. Targeted reruns used the appropriate server, fixed selectors for the native renderer and exercised corrected application behavior. The full end-to-end catalog was not rerun as one suite. The remaining coverage limits include physical phones and their virtual keyboards, assistive technology, Firefox, real hosted credentials and production network conditions, every possible build, procedural encounter, dialog combination and art variant. The review does not certify publication or WCAG conformance.

No gameplay feature, rule change, content, new image asset in the application, sprite redesign or engine change was introduced. The graphical fixes cover tap targeting, clipping, controls obscuring the map, and offline diagram availability. No sprite pixels, masks, anchors or poses changed. No deployment, push, migration or release number.
