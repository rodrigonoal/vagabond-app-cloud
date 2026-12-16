# Equipment lighting

Open [Light in hand](index.html) for the comparison at equal zoom. Each plate is an unmodified screenshot from Chromium. Use GM Desk and Player view to compare both windows. The ancestry menu shows both bases, both facings, single lamps, equipment in the other hand and two simultaneous lights.

## Reference and diagnosis

The baseline is the runtime from `44783c61`, also present in `168502fa` and integrated locally in `7bd6e1b9`. Its scenery already used a native cutout for luminous pixels. The hero received a single exposure for the entire occupied cell and the handheld palette had no matching cutout. The floor aperture used a 98% foot position in a projection that places the feet at 91%. Visibility rays used a facing approximation even with precise hand locations available. A tilted Kobold torch bypassed the warm and cold palettes.

The approved [C illustration](../../v2/assets/C-art.png), [Harpy master](../illustrated/harpy-roost.png), [grip sheet](../polish/harpy/hands.png), and existing Dwarf and Orc sheets supplied the visual references. This is a lighting pass on the existing plates. It required no new artwork or generation prompt.

## Registration

Coordinates below measure from the top left of each original plate in pixels. The final equipment placement accounts for the crop, local mirror, sleeve socket, fitted dimensions, final facing, ink registration, ground support and map pitch. The carrier receives reflected light on visible material. Later layers erase occluded emission pixels.

| Original | x | y |
| --- | ---: | ---: |
| Upright torch | 8 | 12.5 |
| Angled torch | 6.5 | 11.5 |
| Lantern | 8.5 | 17.5 |
| Fireplace | 44.5 | 55 |
| Campfire | 30.5 | 26 |
| Altar candle | 45.5 | 5.5 |
| Pier lantern | 20 | 23 |
| Street lamp | 40 | 35.5 |

The subsequent equipment updates from `3495ef31` and `572d24c9` preserve automatic activation from held items. An explicit off switch still wins. The gallery retains the original equal-scale GM comparisons. The added controls reduced the fitted GM viewport in a repeat run. The matching player captures were byte-identical across the integration. The light field still owns all distances, beams, walls and coverage. The projected source feeds the light film and cast direction. Both moving and stationary light masks use the environmental glow filter. The optical effect on glass is tighter. The partition cases use the same items in separate rooms and a raised tile that shades the barrel on the right. The renderer can turn off without changing the list of illuminated cells.

## Verification

Run the following with a local preview using the project's Playwright configuration. The optional environment variable expands the equipment sweep to all companion props and the browser pass to the entire ancestry catalog.

```powershell
$env:VAGABOND_LIGHTS = 'all'
node_modules/.bin/vitest run tests/held-emission.test.ts tests/gm-emission.test.ts tests/gm-natural-light.test.ts tests/gm-relief.test.ts
node_modules/.bin/playwright test equipment-light.spec.ts gm-relief.spec.ts
```

The catalog includes 21 ancestries, 40 carriers per board and 48 active hand sources per board. Each board also has four stationary portable items. Four characters move and turn during each comparison. The browser checks that the projected source falls within 1.8 native pixels of visible luminous ink, that hand masks register on the same canvas bounds and that the GM and public results agree. Numeric film comparisons use equal positions in open space, at a wall and behind a ridge. The additional grip checks include a source index reserved for unrelated illumination, all 20 companion states and both facings.

The art director reviewed both map scales in two passes, first comparing the Harpy and angled Kobold torch with the baseline, then checking separate rooms, dual equipment, occlusion and opposite-side shading. The newer movement-facing changes already resolved the earlier arrow overlap.
