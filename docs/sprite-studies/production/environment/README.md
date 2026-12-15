# GM Desk environment production

Work on `gm-table-assets` from 0724b5b. Use [the production workflow](../workflow.md), the approved [C illustration](../../v2/assets/C-art.png), [Goblin](../source/goblin.png), Dwarf and Orc illustrated masters and [travelers](../review/travelers/travelers.png). Preserve the ongoing miniature and shadow work in the shared checkout.

## Checklist

- [x] Foundation. Register illustrated surface swatches, check repeat seams, custom maps, anchors, grid and tactical overlay order.
- [ ] Forest. Inspect the transparent sheet, staged plates and contact edges. Check depth, selection, movement and labels with Vera, a wolf and a young dragon at the scale of [the original grid](review/before.png).
- [ ] Dungeon. Inspect stone, walls, connections, open and closed doors, barrels, pillars and treasure. Check a large creature, sight lines and corridor movement.
- [ ] Editing and persistence. Search, preview, placement, inspection, duplication, mirroring, deletion, tactical roles, local saves, backups, copies, shared presentation and Live Table.
- [ ] Expansion. Register remaining floors, wilderness, ruins, interior and settlement batches after both benchmarks. Review each in GM Desk.
- [ ] Generation. Compare deterministic maps with their tactical originals, including occupied spaces, passages and empty rooms. Check themes, zoom and mobile, full build and regression suites.
- [ ] Release. Inspect west and east in two consecutive clean reviews. Record accepted evidence here.

## Foundation review

[Grass in GM Desk](review/foundation.png) at the same 666 × 444 as the baseline. The first grid at 54% dominated the green swatch. Reduced the default to 38%, preserving custom opacity. The four-cell repeat keeps the small tufts clear of the figures. Player stance and 2 × 2 dragon remain intact. Checked the staged PNGs, exact packer output, typecheck, domain tests and Playwright movement through reload. This checkout also contains separate miniature fit and contact edits.

Each master and its exact integrated ImageGen brief belong together in illustrated/. Review before staging. Use `node scripts/player-art/environment.mjs`, inspect test-results-art/candidates/environment, then repeat with `--install` or `--check`. The app serves only packed local PNGs. Keep movement and sight rules in the existing domain engine.
