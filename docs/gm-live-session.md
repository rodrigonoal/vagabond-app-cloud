# GM Table live session

## Running a session

- Open **Exibir aos jogadores** in the GM browser profile. Move that display to the audience screen. The dot on the GM button turns green on acknowledgement, amber during retry and grey when disconnected. Hover for the status text.
- A populated map opens with **Cenário bloqueado**. Use the padlock to edit scenery and lock again when done. A blank board starts in edit mode. Doors have an explicit action in the inspector. Use the map inspector for discoveries, lights and ground details.
- Click a miniature, its label or health bar. Drag to move. A small ring marks a heavily covered one-cell figure. **Marcadores no quadrado** switches between overlapping occupants.
- Choose an area tool and click to place it. With **Cone** or **Linha**, set the origin and then the direction. **Muro** uses the actual endpoint. Aim at a figure with **Aura** and save the overlay to follow it. Move the overlay separately to detach it. Right-click or press Escape to cancel aiming. Touch controls also offer cancellation.
- For **Despertar os mortos**, select the spell, click eligible remains, review Hit Dice and the resulting ally, then confirm. Player rolls stay with the players. For exceptional rulings, **Resolver manualmente** commits the casting cost only. Apply any additional effects explicitly.
- **Modo livre do Mestre** is a local browser preference. It skips repeated movement exceptions. A manual reposition changes position and facing without consuming movement or triggering effects along an invented route. The GM still confirms spells and attacks. Use **Desfazer** in the header to undo an encounter change.
- When there is one eligible attack target, the inspector selects it and the map highlights it. See [Lyria’s dagger targeting Lobo 2](gm-live-session/dagger.png). Report the player’s roll and confirm the attack.
- Open **+ NPC** to create a civilian or populate a rectangle. See the [crowd guide and encounter gallery](gm-live-session/crowds/README.md).

## Validation on 17 December 2026

The [fixture](../tests/fixtures/gm-live.ts) has five heroes and 16 enemies, including overlapping combatants, a corpse and a private sentinel. The map includes a tree, table, cottage, raised ground, water, door, wall and atmospheric lighting.

The [browser scenarios](../tests/e2e/gm-live-session.spec.ts) exercise the real GM Desk and player display with local test accounts. The encounter ran at 1550 × 1010 and 1024 × 640 with different zoom settings. The walkthrough covers repeated drags, foreground fading, a cone, occupied and empty cloud placements, two attacks, range override, death, reanimation, undo, conditions and scenery editing. Additional cases check touch, weather, the lock in both views, equipment, moving auras and a blocked destination.

See the [short-screen Raise Dead confirmation](gm-live-session/raise.png), [player display after undo](gm-live-session/player.png) and [covered creature selected in the snow](gm-live-session/selection.png).

A separate Chromium run on the production preview checked **171 movement iterations over 904.288 seconds**. The browser reported distinct window IDs. The test switched foreground windows, entered fullscreen, minimized and restored the GM window, reloaded both pages separately and dropped outbound GM messages for 15 seconds. The display recovered the latest public position without reopening. Each iteration checked the public marker and absence of the hidden sentinel. Subsequent interface refinements were checked in the shorter walkthroughs.

The transport uses the browser's same-origin BroadcastChannel and a per-tab session key. Recovery sends a current public snapshot without replaying combat impacts. A fully suspended browser can catch up on resume. This test did not physically move a tab between monitors or use a television, a second device or a different browser profile.

## Repeat with Node 24

Run these commands from the repository root in PowerShell with Playwright Chromium installed. The long test runs only when GM_SOAK is set.

```powershell
npm run test:integration
node node_modules/vitest/vitest.mjs run tests/gm-live.test.ts tests/gm-support.test.ts tests/gm-offense.test.ts tests/gm-spell-use.test.ts
npm run build --workspace @vagabond/web
$env:VAGABOND_TEST_PREVIEW = '1'
$env:GM_RECORD = '1'
node node_modules/@playwright/test/cli.js test gm-live-session.spec --workers=1 --output=test-results-live
Remove-Item Env:GM_RECORD
$env:GM_SOAK = '1'
node node_modules/@playwright/test/cli.js test gm-live-session.spec -g 'long session' --workers=1 --output=test-results-soak
Remove-Item Env:GM_SOAK
Remove-Item Env:VAGABOND_TEST_PREVIEW
```
