# Winter scenes in GM Desk

[Compare the six GM views at matching scale](winter-three.jpg). The columns show the same camera and grid on each board. The market pair uses an equipped torch. For the other pairs, the later captures also exercise a held torch on Bran where present. Weather and fire particles vary between frames.

| Board | What to check |
| --- | --- |
| Fishing port | The sea continues past the grid. The skiff meets the water at the lower planks. The two fallen goblins share a profile. Only the one in deep water has bubbles. |
| Christmas market | The torch follows the hand in both projections. The tree stars and ornaments remain distinct. |
| Snow camp | The pot hangs above the fire. The adjacent campfire retains its stone ring. |
| Great hangar | The central ladders meet the upper platform. The side exits are level. |
| Lighthouse | A single flight joins the two adjacent stair edges. |
| Winter tavern | The cutaway casts a soft shadow beyond the walls. |

Use the winter adventure in an isolated local table. Set the GM viewport to 1540 × 960 and use the fitted diorama. On the port board, place two fallen enemies at zero-based cells (10, 11) and (16, 11). Open the player window and check water continuity, visible remains, light placement and relief against the GM window. Moving a corpse onto the dock restores the original remains artwork. Undoing death restores the living miniature.

The automated checks in `gm-contact.test.ts` cover water and support materials. The GM class controls, combat, tactical assistance and relief browser tests exercise aiming, cancellation, confirmation and projected movement.
