# Spritework handoff for GitHub Copilot

This branch is a development snapshot from `full-stack` at `e640e655b6cc980c62b939e1e5612a0573c0b78b`. Stay on `spritework`. Keep the React, DOM, CSS and Canvas implementation. PixiJS migration work is independent. There is no approval to roll out experimental bodies, merge this branch or deploy it.

## Start here

Use Git and **Node 24** with npm. From a new checkout run the following commands. The root lockfile covers the application workspaces. The two offline tool directories have separate lockfiles for PNG processing (`pngjs`) and bestiary work (`sharp`).

```sh
git clone --branch spritework --single-branch https://github.com/rodrigonoal/vagabond-app-cloud.git
cd vagabond-app-cloud
node -v
npm ci
npm ci --prefix scripts/player-art
npm ci --prefix scripts/bestiary
npm start -- --host 127.0.0.1 --port 4382 --strictPort
```

Sign in to GitHub with an account that can read the repository if prompted. Local play and the comparison page work without a cloud account or an environment file. A fresh clone has no previous browser saves. Run scripts from the repository root in a second terminal.

- Open [the sheet](http://127.0.0.1:4382/ficha) or [the local GM Desk](http://127.0.0.1:4382/mesa-local/gm). Both use the current game compositor.
- Open [the compact Orc comparison](http://127.0.0.1:4382/pose-review.html?actor=orc&scale=1&speed=0) from the Vite development server. Select All or A, B, C individually. Native and 2× control display scale. Face east mirrors the composite. Contact, Play and Slow control the gestures. Each pair puts the original on the left. Only Orc has a compact atlas. Requesting a missing actor falls back to the first available actor.
- Open the downloaded HTML files directly for the [accepted gallery](docs/sprite-studies/production/gallery.html), [source comparison](docs/sprite-studies/production/source-comparison.html), [before](docs/sprite-studies/production/ancestry-idle/before/index.html), [after](docs/sprite-studies/production/ancestry-idle/after/index.html) and [Ratman](docs/sprite-studies/production/ancestry-idle/ratman/index.html) sheets. Keep the adjacent image directories intact.

## What was in progress

Read the [artist's checkpoint brief](docs/sprite-studies/production/review/compact/brief.md) before editing. The priority is anatomy, equipment handling and minimal combat gestures. There are two separate rounds of experiments. Neither changes the selected body in normal gameplay.

| Subject | First round, original beside proposal | Compact follow-up at transfer |
| --- | --- | --- |
| Human | [Native](docs/sprite-studies/production/review/pose-pilot/proof/human-native.png) · [2×](docs/sprite-studies/production/review/pose-pilot/proof/human-large.png) | Strongest attack gestures. Keep as reference. No compact master or atlas yet. |
| Orc | [Native](docs/sprite-studies/production/review/pose-pilot/proof/orc-native.png) · [2×](docs/sprite-studies/production/review/pose-pilot/proof/orc-large.png) | Rejected high grips. [Latest A/B/C](docs/sprite-studies/production/review/compact/orc/proof.png) · [East](docs/sprite-studies/production/review/compact/orc/proof-rest-east.png) · [Isolated parts](docs/sprite-studies/production/review/compact/orc/isolated.png). Packed and viewable, awaiting review. |
| Dwarf | [Native](docs/sprite-studies/production/review/pose-pilot/proof/dwarf-native.png) · [2×](docs/sprite-studies/production/review/pose-pilot/proof/dwarf-large.png) | Rejected oversized fists. [New master](docs/sprite-studies/production/review/compact/dwarf/master.png) and [partial packer](docs/sprite-studies/production/review/compact/dwarf/pack.mjs) exist. Extraction and measurement only, no compact atlas. |
| Harpy | [Native](docs/sprite-studies/production/review/pose-pilot/proof/harpy-native.png) · [2×](docs/sprite-studies/production/review/pose-pilot/proof/harpy-large.png) | Landed wing and arm anatomy still needs work. No compact master or atlas yet. Keep flight separate. |

The [first pilot notes](docs/sprite-studies/production/review/pose-pilot/README.md), [gesture clip](docs/sprite-studies/production/review/pose-pilot/gestures.mp4), GM [current](docs/sprite-studies/production/review/pose-pilot/proof/gm-current.png) and [pilot](docs/sprite-studies/production/review/pose-pilot/proof/gm-pilot.png) captures, and player [current](docs/sprite-studies/production/review/pose-pilot/proof/public-current.png) and [pilot](docs/sprite-studies/production/review/pose-pilot/proof/public-pilot.png) captures document the earlier viewer. Its controls and equipment matrix have since been replaced. The earlier picture sets, master PNGs, prompts, individual packers and four indexed pose files remain available.

## Active drawing path

Paths in this section are relative to the repository root. Art module names below are under [apps/web/src/art/](apps/web/src/art/).

1. [packages/domain/src/sprite.ts](packages/domain/src/sprite.ts) maps decisions and gear to a portrait, including prop identities and handedness. [packages/domain/src/appearance.ts](packages/domain/src/appearance.ts) and [ancestry-appearance.ts](packages/domain/src/ancestry-appearance.ts) define appearance choices and normalization. Keep saved IDs stable. `AppearanceEditor.tsx` controls customization.
2. `Sprite.tsx` allocates the canvas and brush, draws through `adventurer.ts` (an alias of `miniature`), handles lighting and registers motion. `pixels.ts` draws on an integer grid and mirrors on finish. Keep the 96-pixel local cell and 24 rows of headroom. Selected equipment uses width 128 and airborne Harpies use 120. Keep feet fixed as gear extends beyond the body. See `map-fit.ts`, `sample-fit.ts` and `sprites.css` for display fitting.
3. `miniature.ts` decodes indexed plates with `plate`, selects a face, clothing or armor and uses `registration.ts` and `fitting.ts` for landmarks. The painter maps indices to colors, placing trailing locks, clothing, head, facial details and equipment in depth order. `garment-accents.ts` and `markings.ts` handle additional material details. Read the actual plate and its masks before changing registration or color mapping.
4. `carry.ts` defines stances and the equipment wardrobe. The active renderer masks portions of the original resting hands with `hideHand`, fits replacement sleeves to weapon sockets and layers the grip, fingers and gear. See `atlas/arms.json`, `atlas/gestures.txt` and `atlas/armored.txt`. Brawl weapons should preserve natural hands at rest. The ordinary resting path removes the fist prop while punch, bestiary and grapple passes have special handling.
5. `gesture.ts` separates parts of the composite. [gm-gesture.ts](apps/web/src/sheet/gm-gesture.ts) moves those parts during combat. [GmCombatEffects.tsx](apps/web/src/sheet/GmCombatEffects.tsx) coordinates effects. `idle.ts` schedules movement, with treatment D selected by default. `idle-profile.ts` and `idle-frames.ts` determine timing and frames. See [idle comparisons and recordings](docs/sprite-studies/production/ancestry-idle/README.md). Grapple and other interaction states interrupt idle motion.
6. Preserve the [approved Grapple and Bully compositions](docs/sprite-studies/production/review/bully/README.md). See [gm-grapple.ts](packages/domain/src/gm-grapple.ts) for rules and [GmGrapple.tsx](apps/web/src/sheet/GmGrapple.tsx), [GmContact.tsx](apps/web/src/sheet/GmContact.tsx), [gm-contact.ts](apps/web/src/sheet/gm-contact.ts) and [gm-contact.css](apps/web/src/sheet/gm-contact.css) for controls and placement. Bully anchors the captive at the greatshield center. Keep the existing overlap and facing.

## Artwork and special cases

Follow [AGENTS.md](AGENTS.md), the [art director instructions](.codex/agents/vagabond_art_director.toml), [workflow](docs/sprite-studies/production/workflow.md) and [provenance](docs/sprite-studies/production/provenance.md). Start with [approved C](docs/sprite-studies/v2/assets/C-art.png), the matching [original master](docs/sprite-studies/production/source/manifest.json), [Dwarf heads](docs/sprite-studies/production/illustrated/dwarf-clans.png) and [Orc silhouettes](docs/sprite-studies/production/illustrated/orc-clan.png).

- Original PNGs and briefs live in `docs/sprite-studies/production/source/`. Later commissions live in `illustrated/` or the individual study directories under `review/` in that same production folder. Keep the intact master, prompt, references, packer and before/after evidence together. The game consumes indexed text and JSON in `apps/web/src/art/atlas/`. The offline tools in `scripts/player-art/` extract cells, reduce colors to material keys and validate indices. See `index-atlas.mjs`, `indices.mjs` and `arms.mjs`. [scripts/sprite-render.mjs](scripts/sprite-render.mjs) bundles the actual TypeScript renderer for offline comparisons. Avoid procedural replacement anatomy.
- [Harpy flight](docs/sprite-studies/production/ancestry-idle/harpy/README.md) uses grounded art when landed and five wingbeat poses when flying. See `harpy.ts`, `harpy-beats.ts`, `wing-poses.ts`, `atlas/harpy-poses.json` and `atlas/harpy-beats.json`. [GmTacticalMovement.tsx](apps/web/src/sheet/GmTacticalMovement.tsx) exposes Voar/Pousar. Both hands must be free for normal takeoff. The UI offers stowing and a separate explicit GM override. See [gm-movement.ts](packages/domain/src/gm-movement.ts). The [wing packer](docs/sprite-studies/production/ancestry-idle/harpy/five/pack.mjs) writes its output when run.
- [Ratman / Ratazana](docs/sprite-studies/production/review/ratman/README.md) retains the `ratman` key. The source and illustrations include faces, ears, arms, clothing and tails. See `atlas/ratman.txt`, `atlas/ratman-ears.json`, `atlas/additions.json`, `atlas/laurewind.json` and [ratman.mjs](scripts/player-art/ratman.mjs). The [fixed harbor portraits](docs/sprite-studies/production/harbor/README.md) are separate from configurable player art.

## Experimental implementation and next checkpoint

[apps/web/pose-review.html](apps/web/pose-review.html) loads [pose-review.ts](apps/web/src/art/pose-review.ts). It discovers `atlas/pose-*.json` and `atlas/compact-*.json` through Vite. [body-poses.ts](apps/web/src/art/body-poses.ts) uses the optional `BodyPose` pass in `miniature.ts` between trailing hair and the face, bypassing normal sleeve replacement. Frames contain indexed rows, offsets, two grip anchors and finger or foreground masks. The 208 × 120 comparison area allows overhang. A keeps original height and much of the original body. B and C lower the intact head by two and four pixels. The two-hand axe uses a separate illustrated hold. Strike and punch share a pilot strike frame. Casting uses its own frame. Preparation uses earlier poses.

The pilot sometimes removes shoulders or body mass. Sleeves can look attached to the chest. The Orc still switches from vest to the earlier shirt and wraps during an action. Large circular hands and raised resting grips obscure the silhouette. Fully rebuilding the original body frequently weakens the unequipped sprite.

1. Work on one ancestry at a time, exclusively Human, Orc, Dwarf and Harpy. Keep approved heads, hairstyles, facial controls, shoulder widths, clothes and foot registration. Prefer the original body with selective hand and forearm changes. Try compact torsos, short limbs and smaller grips suggested with just a few pixels. Conceal wrists or arms where that improves the silhouette.
2. Hold resting weapons at waist or lower chest, with elbows down. Angle swords upward from a low grip, place shields and axes beside the torso, and run a two-handed shaft diagonally across the lower torso. Let gear extend outside the silhouette. Keep action drawings separate. Use the Human attack as the guide for simple, discrete early Final Fantasy style gestures. Avoid elaborate skeletal animation.
3. Compare only unarmed rest, sword rest, sword and shield, two-handed axe, sword strike, punch and spellcasting. Show the original beside each of three alternatives at native and enlarged size with identical framing and feet. Check both facings. **Wait for the user's artistic approval before expanding to other ancestries or integrating a replacement.**

## Validation and known limitations

Run these targeted commands from the repository root. The five pose checks compare packed data without rewriting it. The Ratman script checks its saved outputs by default. Use `--write` only when intentionally replacing an atlas.

```sh
npm run typecheck
npx vitest run tests/gm-grapple.test.ts tests/gm-bully.test.ts tests/harpy-flight.test.ts tests/gm-contact.test.ts tests/appearance-compatibility.test.ts --maxWorkers=1
node scripts/player-art/ratman.mjs
node docs/sprite-studies/production/review/pose-pilot/human/pack.mjs --check
node docs/sprite-studies/production/review/pose-pilot/orc/pack.mjs --check
node docs/sprite-studies/production/review/pose-pilot/dwarf/pack.mjs --check
node docs/sprite-studies/production/review/pose-pilot/harpy/pack.mjs --check
node docs/sprite-studies/production/review/compact/orc/pack.mjs --check
```

For browser checks install Chromium with `npx playwright install chromium`. Relevant specs include `tests/e2e/harpy-flight.spec.ts`, `tests/e2e/ratman.spec.ts`, `tests/e2e/gm-idle.spec.ts`, `tests/e2e/gm-grapple.spec.ts` and `tests/e2e/gm-bully.spec.ts`. For example, run `npx playwright test tests/e2e/harpy-flight.spec.ts --workers=1`. See [workflow.md](docs/sprite-studies/production/workflow.md) for broader offline validation.

[tests/pose-review.test.ts](tests/pose-review.test.ts) and [tests/e2e/pose-review.spec.ts](tests/e2e/pose-review.spec.ts) are preserved from the previous pilot. They depend on removed exports and the old gallery layout. They need adaptation to the seven-row viewer before they can validate it. Application typechecking excludes tests. The Dwarf compact packer cannot produce a complete atlas yet. No Human or Harpy compact files were available at transfer.

A clean export of the staged source installed from all three lockfiles on Node 24, passed application typechecking and 24 targeted assertions across five test files, reproduced the five completed study atlases and passed the Ratman check. The local GM route and the 21-pair Orc page loaded in Chromium without local environment files. This was a portability check only. No new artwork, broad visual review or release was performed.
