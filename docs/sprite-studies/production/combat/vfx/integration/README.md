# Combat in the diorama

Open [the comparison viewer](index.html) locally. The controls work without a server. Select a study and a zoom, then open a still for its full 1200 × 396 capture. The playback tab has manual controls for normal and one-third speed. Nothing plays automatically.

## Reading the comparisons

Combat and Impacts pair the renderer at `764ea75c` on the left with the new rendering on the right. Both use the same offline atlas. All 99 cells and the PNG digest are unchanged. Each view is a real public map with a deterministic fixture. The captures use a shared clock setting. The videos document the visual selection pass before the final optimizations to edge lights and public delivery timing. Browser frame scheduling can shift the exact cel by one beat.

- **Fire.** In the goblin, troll and cluster studies the broad wave sits behind the figures. Different flame tips, rising embers and splashes cross each figure at its own depth. The face remains visible even at half scale. Empty ground still gets the eruption. Ground light and the small contact detail serve different purposes on a flying target.
- **Lightning.** Compare the east and west launches with the staff, sword, eye and breath views. A registered item supplies the painted tip or staff head. An ordinary caster launches at shoulder height, 70% above the bottom of the visible ink. Several nonhuman silhouettes have their own mirrored sockets. Other creatures use an estimate from their visible bounds. The illustration can pass above a square while the rules retain the original set of affected cells.
- **Opacity.** At 58% the bolt loses its white center. Fully opaque acid and poison obscure the cluster. The selected ink keeps the fire and lightning cores opaque, with 79% outer fire and 77% secondary electricity. Ice uses 93%, acid 85% with 55% residue, poison 55%, magic 83% and physical contact 100%. The runtime changes alpha once on a shared copy.
- **Materials.** The [inventory](inventory.md) links all 326 registrations to five plates. Of these, 285 keep their original finish. Only visible flames, molten bodies and the wisp illuminate the map. A fire mage and a dragon have no standing glow. The elemental travels through darkness without a second lamp. Watch the waterline at the end. Slime fill transmits 16% of the ground, with protected outlines, strong internal marks and bright highlights. Spectral fill is 74% opaque and water 91%. Ice and crystal receive a small highlight. The eel glints once on entry.
- **Flanking.** The two halves show different footprints, a goblin threatened by two opponents and a troll threatened by three. Compare all three rows on stone, grass, snow, shallow water and timber at 50%, 65% and 100%. I chose inward chevrons. The bracket arms merge at half scale and the triangles look like movement arrows. A dark keyline keeps amber legible over snow. Each chevron stays at least 12 CSS pixels wide.

## Reading the table

The positioning entry on pages 12–13 in [the player guide](../../../../../../packages/rulebook/src/player-guide.ts) requires two allies within Close of one enemy. The target may be at most one size larger than each qualifying ally. Adjacent diagonals count on the square map. Both allies can be on the same side. A long weapon does not extend Close. The calculation uses occupied cells, elevation, allegiance, current forms and surviving participants. It follows existing square tactical geometry. Hex travel has no automatic flank.

The target becomes Vulnerable and takes two additional damage per attack. The Vulnerable entry in `status.ts` governs Favor and Hinder on attacks and saves against attacks. Situational Awareness prevents Vulnerable from flanking. Bravado applies only to the owner's attack on an isolated Close enemy. Cleave lets the wielder ignore their own flank during the attack. See `people.ts` and `gear.ts`. Manual final damage still wins. The player supplies their own roll.

Select or hover a flanked token to underline the responsible combatants. The activation pulse lasts 420 ms. Dashed markers preview gaining, breaking or walking into a flank. Cancelling leaves the board unchanged. The public projection computes pairs from disclosed tokens and respects condition sharing. The GM can therefore see a flank the audience cannot. Reduced motion keeps confirmed chevrons static and disables transient playback and flicker.

## Performance and limits

The floor light uses the existing lamp and occlusion model. The tactical light inspector retains its original field. A moving source updates the low-resolution film at intervals of at least 72 ms. For units under 38 pixels tall and crowded groups, a one-pixel silhouette highlight avoids reading the displayed canvas. The actor tint and cast shadows settle at the destination. Crowds over twelve actors can use a cheaper warm tint for illumination from creatures alone. A wave draws at most 24 body contacts and 16 nearby highlights. Crowds use four edge highlights on unstruck neighbors and the contact art on the struck bodies. Larger groups retain the area effect and full damage resolution. Thin branches and foreground details can overlap a neighboring body or label in tight formations.

I replayed sphere, cone, aura, line and wall in a production build of the 23-participant fixture in `tests/e2e/gm-living.spec.ts`. The GM used a desktop window. The player used desktop Chromium or a 390 × 690 viewport with 4× CPU throttling. The first metric measures GM click to public DOM insertion and excludes paint. Subsequent columns sample animation frame intervals while an effect is mounted. Lower times are better.

| Run | Median delivery | Median frame | 95th percentile frame | Samples |
|---|---:|---:|---:|---:|
| Desktop, 764ea75c | 20 ms | 16.7 ms | 33.4 ms | 312 |
| Desktop, final | 20 ms | 16.7 ms | 50.0 ms | 219 |
| Phone, 764ea75c | 257 ms | 50.0 ms | 216.7 ms | 88 |
| Phone, final | 140 ms | 16.7 ms | 116.7 ms | 190 |

These consecutive runs on a shared Windows machine have substantial variation. An earlier phone baseline gave 142 ms delivery and 16.7 / 83.3 ms frames. The first integration trial gave 497 ms and 16.7 / 183.3 ms. The final implementation sends the public event first, reuses the atlas texture, excludes effect canvases from label measurement and limits extra lights in crowds. Typical delivery recovered. Long frames still occur, especially on the emulated phone. The results cannot establish a speedup or predict physical phone performance. In a separate two-window test with 96 remains, eight simultaneous targets and 24 samples across three zooms, the observed median time through the next paint was 133 ms and the 95th percentile was 193 ms.

## Reproduction

Use Node 24, the installed Chromium browser and a checkout with the comparison commit available. Run from the repository root. The viewer assets are review files only and are outside the web bundle.

```sh
npm run build
node scripts/player-art/combat-vfx.mjs --check
node scripts/player-art/material-catalog.mjs
node scripts/player-art/combat-integration.mjs
node scripts/player-art/combat-integration.mjs --quick --variant=opaque --cases=crowd,east,acid,poison
node scripts/player-art/combat-integration.mjs --quick --variant=thin --cases=crowd,east,acid,poison
node scripts/player-art/combat-integration.mjs --flanks
node scripts/player-art/combat-integration.mjs --record --cases=single,large,crowd,east,west,staff,blade,empty,flight,cold,acid,poison,magic,ember,slime,lit,dim,dark,slash-hit,blunt-hit,pierce-hit,shock-hit
```
