# Miniature integration review

**Revise the foreground around occupied cells.** The most visible remaining issue in the reviewed frames is Nim standing on the ship railing. The party retains its registered proportions. Wading, snow contact and the two held flames read more clearly than in the [baseline](actor-baseline.md).

## What was compared

I inspected the actual paired GM and public captures under `test-results-art/hill-gate` and `test-results-art/hill-final`. File names take the form `<environment>-<seed>.jpg`. I checked the wider frame as well for woods 32, sailingShip 49, shoals 106 and cave 106. The two panes use different fit scales. I compared each pane to itself across revisions and enlarged the original pixels to check feet, hooves and light anchors. Coordinates below are zero-based token origins from the paired scene records. The same [three authored miniatures](../../../../../tests/fixtures/gm-expedition.ts) and [tavern scale control](../perspective/scale-after.jpg) apply throughout.

Seed 32 uses daylight, 49 uses dim light and 106 uses darkness. Each seed changes the layout. The torchlight study forces darkness for all three seeds. In the first paired run, before any further refinement, the following findings held in both panes.

## Foreground and ground contact

| Scene and figure | Evidence | Review decision |
| --- | --- | --- |
| [sailingShip](hill-final-45.jpg) — Nim (3,10) at 32, (2,9) at 49 and (4,10) at 106 | His white hooves overlap the rail and the upper hull stripe in all three views. The light stays at his hand in the latter two. At wide zoom the contact looks like a perch. Fia at (1,8) in daylight stands convincingly on the raised deck. | For generated starts, prefer a whole clear strip of decking under long bodies near the hull. Check manual placement independently. Keep the existing body registration and the occupied cells. |
| [woods](hill-final-75.jpg) — Bran (11,3) and Nim (10,8) at 32 | The old ghosted trees are gone. Multiple overlapping crowns are still visible right under Bran's soles and Nim's hooves. The effect persists at wide zoom. In dim light Nim (3,11) has a much clearer outline between two crowns. | Preserve the trunks and open the local cutaway enough to expose ground immediately beneath the feet across overlapping plates. |
| [cave](hill-final-0.jpg) — Nim (10,8) at 32 and (11,7) at 106 | The new bare stone has a much closer ink weight to the party. Bran's beard and weapon read distinctly against the far wall. Nim's hooves meet the foreground lip directly. The dark blue under his hooves can read as either floor or rim. | A short visible patch of floor like that at (4,11) in seed 49 would separate the two. |
| [snowStreet](hill-final-60.jpg) — Bran (4,5) at 32 | His tied hair and sword still intersect the barrel trolley. In darkness at (3,5) on seed 106 there is space between the cart and the dwarf. | Prefer the adjacent cell approach when the deployment rules allow it. |

## Immersion and light

- [Flooded and crossing](hill-final-15.jpg) — At 32 Bran (10,3) and Fia (11,6) in flooded now have a waterline above their boots. Their hands, belt colors and head scale remain intact. Nim (11,8) retains his torso, tail and bow over two wet cells. At crossing 32 the waterline now meets Bran (10,3) at the curved bank. Fia (11,5) and Nim (11,7) remain dry on the sand.
- [Shoals](hill-final-45.jpg) — Bran at (11,3) in darkness carries a blue flame beside his head while partially immersed. Fia at (11,5) has a distinct waterline beneath the same blue light. At 49 Nim (3,12) appears just below the front face of the stone pad. At 106 his hooves at (11,7) appear dry beyond the depressed stone. In both stress fixtures the temporary pad ends on the first row of his two-row base. This leaves the other row over water. Extend the test pad under the full footprint for a dry control and retain a separate mixed-support case.
- [Snow and ice](hill-final-30.jpg) — Fia at (4,7) on iceCave 32 keeps visible boot tips on the frozen tarn. In snowStreet 106 a thin pale edge covers Bran's boot bottoms and Fia's cobbles remain dry. The two materials are distinguishable without losing a silhouette.
- [Torchlight](hill-final-60.jpg) — At 32 Bran (3,11) and Nim (4,13) hold clearly separated blue and amber flames. Warm spill passes through the open doorway beside Nim. At 49 and 106 the barred wall receives the cool light while both faces and the hand grips stay legible. In forest 106 the party remains distinguishable under overlapping tree shadows. These still frames establish static registration only. They do not verify a light during motion or an equipment change.

The findings concern the scene renderer, generation and review fixtures. No player illustration, fitted component, palette or saved appearance needs replacement on this evidence.

## Reassessment after the placement and canopy revisions

**The ordinary generated examples pass the miniature integration check.** I rechecked the paired `hill-final` images and their scene records. The contact sheets above now show the revised daylight scenes. The earlier coordinates in the first table describe the original review run.

- **Ship** — Nim now starts at (5,9), (2,8) and (4,6) for seeds 32, 49 and 106 respectively. The daylight view shows a clear strip of planking below his hooves. In dim light he stands forward of the raised deck and in darkness beside the helm. He clears the gunwale in both panes at all three starts.
- **Woods** — At seed 32 the ground now shows beneath Bran's boots and Nim's hooves. Leaf edges and roots remain visible around the opening. The opening is conspicuous in the densest cluster around Bran, but its edge no longer crosses his feet. The torch and forelegs remain visible between the two oaks at 49.
- **Outdoor contact** — In the daylight forest, clearing and crossing, a short shadow starts under the visible hooves on dirt, grass and sand. At crossing 32 the bank catches Bran's waterline while the other two heroes remain dry. The flooded party at 32 still wades at a readable depth.
- **Cave and snowy street** — Nim remains very close to the foreground lip at 32 and 106. Bran's sword still meets the trolley at snowStreet 32. Both are minor tangencies. Faces, equipment and occupied positions remain distinguishable.
- **Shoals stress fixture** — The new stone pad covers both rows of Nim's base. Seed 49 puts his hooves on the front course. At 106 the downward projection of the sunken floor still leaves a narrow strip of water under his dry hooves at (11,7). Both views show the overhang. This limits the use of this particular frame as a dry support comparison. The same issue did not appear on the revised ship.

I also inspected `hill-phone` pairs at 390 × 690 per pane. The sample included crossing 32 at 50%, woods 49 and snowStreet 32 at 65%, woods 32, ship 32 and 106, shoals 49 and 106, clearing 32 and cave 32 at 100%, and cave 106 at 175%. At 100% the public ship view keeps the three figures clear of the rail. At 50–65% several public captions compete with nearby figures. At high zoom the centered crop excludes some starting positions and requires panning. For example, at 100% the seed 32 ship grid measures 680 CSS pixels on the GM side and 346 on the public side. These captures test the two renderers at phone dimensions and do not measure device performance.
