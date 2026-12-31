# Liga Ruinosa play journal

## Working agreement

Use the revised Liga-Ruinosa-Codex-Hillclimb (1).md and Design Atlas (1) pages 1–21 from Downloads, including the live decision protocol. This supersedes the older brief. Work locally in C:/Users/rodri/vc-presentation-release on develop, starting 7540fd05 (v1.6.0), Node 24.23.0, npm and Playwright Chromium. Keep changes local during development. The revised release instruction authorizes pushing to develop, QA verification and production deployment after completion. No real saves, video or audio. The live game uses the regular build, never league-test. Open each original screenshot, append the intent before acting through visible controls, open and evaluate the result. A previous screenshot can be the next decision frame. Keep scripted cases separate.

The local HTML journal is in ../liga-ruinosa-journal relative to the repository root, outside Git. Each folder contains original full-viewport captures and an append-only events.jsonl. The saved browser profiles are isolated. Preserve them between sessions.

## Baseline

- npm run preview -- --host 127.0.0.1 --port 4398 --strictPort serves the 1.6.0 production build. Baseline Chromium, 1366 × 768, light, PT-BR.
- Two early pilot starts had insufficient live screenshot coverage for the revised protocol. Neither counts. Bia returned alive after two rooms with four gold and 1 XP from a failed check. Dora used Open twice for zero Mana, saw three consecutive respite rooms and collected two caches. Pilot 02 frames 1–4 show the search, opening and pickup of the second cache. The timer is offscreen. The amount and recipient vanish after pickup.
- Run 01 started from the public route. Ivo, level one dwarf Vanguard, 0 XP. In the static preview, opening the creator loses the League navigation link and shows a cloud error. Back restored the adventure. Bought a dagger and equipped it. Check Knife Thrower storage and creator navigation. See the live journal for the next decision.

## Renderer checkpoint

LeagueMap.tsx adapts the party through league-diorama.ts and passes previewOnly to sheet/GmMap.tsx. useBattlefield in battlefield/Battlefield.tsx loads battlefield3d/world.ts. The live pilot reported three3d, diorama, WebGL and 3630 draws at inspection. GM reference uses tests/e2e/local-offline.spec.ts setup, tests/fixtures/legacy-tavern.ts and gm-expedition.ts. Local installation, network disconnected, independent desk and player windows. GM flat view drew actors 26–31, player diorama 26–29 and 31. Actor 30 was private. These are baseline references. Matched scenes and motion proof are still needed.

## Run ledger

| Run and build | Profile | Route and decisions | Resolution |
| --- | --- | --- | --- |
| 01 · 7540fd05 · 17:05–17:23 UTC · 1366 × 768 | run-01 · Ivo, Dwarf Vanguard 1 · 0 XP | First visit, pick and healing potion, fast 16 km. Two rooms, two fights. North door by sight. Threw dagger, used Luck, defeated one Potead, three surrendered. Searched the cache and took 5 gold. Left the dagger behind to avoid filling a clock sooner. Backtracking rolled 3 and 1. Two rust monsters blocked the stairs. | Tried to retreat at the wrong door. Critical punch for 8 cost the enemy 4 HP. Two failed saves and bites for 7 and 6 killed Ivo. Returned day 2 at dawn, 8 HP, 3 Luck, 5 gold 20 silver and 1 XP for a failed check. Retained potion and pick. No dagger. |

The full chronological record is in run-01/index.html. Key frames are 0029–0033 for the cropped opening and missed door handle, 0034–0046 for the throw and delayed Luck update, 0049–0055 for surrender and loot, 0057–0063 for the return and misunderstood withdrawal, 0069–0074 for a critical hit and 0075–0085 for defeat and recovery. Watching frames 0037–0040 did not resolve the movement midpoint. Frames 0071–0074 showed a centered impact and recovery. Further motion evidence is needed.

## Repair log

- Moved room actions, tracking and search ahead of secondary tools. Kept the clock and roster above the diorama. Added confirmed receipts for money and items. Compare probe-cache-before/0005 to probe-cache-after/0007 and probe-mobile/0004 to probe-mobile-replay/0002–0003. The second button can still clip before taking coins at 360 px.
- The entrance used for combat is the marked retreat route (exploration.ts and combat-round.ts). Added explicit route selection and pursuit cost, pending attack Luck, roll result and effective throw range with the Knife Juggler exception. Targeted rendered replay pending.
- Focused Playwright development run passed 10 scenarios including withdrawal, pursuit, room crossings, tracking, loot, thrown-weapon recovery and collapse. TypeScript passed. Vitest passed 105 tests in ruinous-league-hero-attack and ruinous-league-combat-round. These do not count as natural runs or as proof of offline installation.

- Room continuity checkpoint. One GmMap survives the switch from exploration to combat to loot. The shared scene receives a room identity and the loading state waits for the renderer's first frame. Compare probe-gpu-replay/0002 with probe-gpu-ready/0005. The same canvas was still connected in 0022, 56 draws on headed Chromium 159, ANGLE Intel UHD Graphics Direct3D 11. Carried dagger now uses the real hand and sprite for its flight. Frames 0015–0022 show aim, projectile, impact and loot at 125%. Open issues include scroll shifting by 42 px, movement snapping and victory being announced before contact. Development Playwright passed 12 focused cases in 3.7 min including the historical five-hero start, two room sizes and a thrown dagger. An earlier concurrent run timed out on the five-hero test (100 s). The rerun gave each case 240 s, that case took 1.8 min. TypeScript passed.
