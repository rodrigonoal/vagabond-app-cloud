# Adding a GM Desk environment

Ask Codex to create a preset and describe the setting. For example, “Create a haunted cemetery preset for the encounter generator, including any necessary environmental assets.” The repository's [entry point](../../../../../AGENTS.md) routes that task to the [environment builder](../../../../../.codex/agents/diorama_environment_builder.toml).

## Choose the smallest useful change

Compare the [empty and inhabited plans](../composition/index.html) before drafting. Follow the eight stages in the environment agent. Keep separate decisions for the illustrations, the place and the tactical checks.

1. Read the [art standard](../../../../../.agents/skills/diorama-art-direction/SKILL.md) and open the [tavern](../refinement/seed-32.png) and the [benchmark gallery](README.md).
2. Search the inventory. Use [asset production](../../../../../.agents/skills/environment-asset-production/SKILL.md) only for missing views or objects.
3. Define a [recipe](../../../../../.agents/skills/environment-preset-generation/SKILL.md). The single registry supplies the server allowlist, editor labels, available environments and test cases.
4. Follow [QA](../../../../../.agents/skills/diorama-quality-assurance/SKILL.md) at gameplay zoom. Keep equal-scale evidence and the seed for a failure before changing the recipe.

## Inventory

Run these commands from the root with Node 24. The offline PNG dependency has its own lockfile.

```sh
npm ci --prefix scripts/player-art --no-fund --no-audit --ignore-scripts
node scripts/player-art/environment-catalog.mjs barrel --json
node scripts/player-art/environment-catalog.mjs dock
node scripts/player-art/environment-catalog.mjs campsite
node scripts/player-art/environment-catalog.mjs --check
node scripts/player-art/environment.mjs --check
```

The catalog joins the installed manifest, [manual scenery definitions](../../../../../packages/domain/src/gm-scenery.ts) and [family metadata](../../../../../scripts/player-art/environment-catalog.mjs). With no filters, `--json` emits the entire inventory. Native dimensions are pixels. Visual width and height are grid units before projection. A host-dependent plate inherits its parent's box or wall span. The contact anchor is a fraction of the plate. A manually placed prop starts as decoration. The editor or recipe assigns the terrain that controls movement and sight.

A barrel uses a single square in the tavern, warehouse, ship, marketplace and docks. A snow stall has its own seasonal plate. An upright mast can exceed its socket, while a hatch, drift or pool appears beneath actors. Archive prompts and transparent masters under [illustrated](../illustrated/). Stage with `node scripts/player-art/environment.mjs`, inspect isolated results, then run the same command with `--install` and verify with `--check`. The app uses local PNGs only.

## Recipe contract

See the [builder](../../../../../packages/domain/src/gm-environment-builder.ts) and [registry](../../../../../packages/domain/src/gm-environment-recipes.ts). Each key is stable. Supply localized names, a version, a benchmark seed, minimum width and height, aspect, habitat, base ground and essential scenery. The maximum grid is 30 × 30 and the total token budget is 200 including actors. Larger parties and distance settings influence dimensions. All plans keep the world axes fixed. Arrival orients the two deployment bands and preserves the far edge for tall objects.

| Key | Minimum | Materials and placement | Access |
| --- | --- | --- | --- |
| snowStreet | 16 × 12 | Frost paving, joined façades, garden walls, drift and stall variants | Lane between the market and gardens, alley through rear buildings |
| frozenDocks | 18 × 15 | Planks, sea, shoreline ice, timber edges, weighted fish and cargo dressing | Wide dry crossing and branching fingers, swimmers in water |
| sailingShip | 20 × 14 | Wood, sea, tapered hull, socket obstacles and low rails | Clear deck between mast and cargo, near gangway, water outside hull |
| iceCave | 18 × 14 | Snow, rock, ice faces, difficult pools and crystal banks | Two chambers with a seeded throat at least three squares wide |
| woodlandCamp | 14 × 11 | Grass, tents, campfire, trees and supplies | Central trail and a crossing wide enough for a dragon |

Use `fixtures` for ordered anchor rules. Negative coordinates count from the far edge. A weighted pool uses relative positive weights. A chance is a probability. A solid sets wall terrain and obstacle role. A free prop leaves the square traversable. A difficult area uses the existing movement cost. The plan rejects clipped and overlapping rectangles. Keep required objects outside optional groups.

For geometry-dependent layouts, `compose` runs before fixtures. The seeded shape stream controls dimensions of passages and boundaries. The separate detail stream selects furnishings. Use `row` for connected sections and `region` for a material mask with optional edge plates. Install the edges of a region after reserving the working lanes. Inspect both the visible plate bounds and the mechanical cells. Edge joins derive from the materials present after edits. Use existing material pairs before adding a new one.

[Layout](../../../../../packages/domain/src/gm-encounter-layout.ts) and [draft generation](../../../../../packages/domain/src/gm-tactical-draft.ts) share the recipe version and seeded streams. Ordinary editable map tokens are the saved result. Loading a board never regenerates it. For exact reproduction keep the seed, roster, settings, recipe and generator revision fixed. Bump the recipe version when changing an established layout.

The generator tries up to seven candidates with varied dimensions, details and spacing. It rejects missing required assets, disconnected routes, overlapping actors and out-of-bounds placements. Water layouts also require connected dry floors. The existing mobility judge ranks the shortlist. A draft can request review or return no layout if constraints prevent placement. A supplied map or preserved layer retains user geometry. The three generation modes remain available. On a furnished board, reroll positions or composition independently and use a new seed to change the whole plan.

## Verification

```sh
npm test -- gm- --maxWorkers=2
npx playwright test gm-expedition gm-diorama gm-tavern gm-environment --workers=1 --trace off
npm run build
```

The [domain checks](../../../../../tests/gm-expedition.test.ts) exercise geometry, normalized requests, arrival directions, position regeneration, deployment, actual movement cells, line of sight, targeting, spell coverage and the [playable backup](northern-route.json). The [browser fixture](../../../../../tests/e2e/gm-expedition.spec.ts) loads a customized party and real opponents, inspects six boards, moves a hero, targets that hero, edits a prop, saves a spell area and reloads. A second check publishes a TL-budgeted preview through the application. Review screenshots before accepting a change.
