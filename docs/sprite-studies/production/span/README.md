# Harpy flight scale

In each trio of the [matched plates](matches.png), read left to right from flight at `fe6bff07` to the revised flight and then the same equipped character. All three are centered on the same cell at 2× native resolution. Rows follow the nine outfits in catalog order. The [head sheet](heads.png) compares all twelve cuts at native resolution in both directions.

## Cause and correction

The [original sheet](../source/harpy.png), [two-pose master](../illustrated/harpy-bank-robe.png) and [banked Laurewind drawing](../illustrated/harpy-soar.png) already have spread wing-arms. The packer reduced each airborne drawing to a span of 90–93 pixels. This reduced the robe to 38 pixels from collar to extended talon beside a 47 pixel standing figure. The flight chin was two pixels higher while the talons were nine pixels higher, losing seven pixels between chin and toes. The marker was already based on one square.

The [reduction recipe](../illustrated/harpy-poses.json) uses the heights measured on the illustrated masters. Both poses measure 46–47 pixels from collar to extended talon. The original masters, [head plates](../illustrated/harpy-headwind.png), markings, equipment, palettes and planted bodies remain intact. No additional generation or prompt was needed. Review the [original brief](../illustrated/harpy-bank-robe.md) for the tucked rear leg and bank angle.

Both postures register a 33 × 34 masculine skull or a 32 × 33 feminine skull. Hair follows the direction of the flight pose. The chin and talons lift together by nine native pixels, preserving the 39 pixel difference. The horizontal shoulder span stays at 22. Measure the outstretched wrists from the fist pigments in each reduction. Keep the unoccupied arm and hand on the grounded plate unchanged.

A 120 × 120 flight canvas adds twelve pixels on either side of the central 96 × 120 frame. Use the same pixel scale throughout. Actual wing spans follow the illustrations. The map marker, shadow, hit area, sorting and rule data remain tied to the ground cell. Keep a margin for the final contour. The full portrait includes the complete tips. Clothing swatches focus on collar, garment and talons and allow the outer primaries to extend beyond the swatch.

## Acceptance

- Compare [desktop flight](editor-0-0.png) and [standing](editor-0-1.png), the [390 px](editor-1-0.png) and [320 px](editor-2-0.png) layouts and [airborne](outfits-0.png) and [grounded](outfits-1.png) outfit previews.
- Check the [GM grid](tactical-gm.png), [audience grid](tactical-audience.png), [GM Diorama](diorama-gm.png) and [audience Diorama](diorama-audience.png) at reset zoom. The flier sits between a goblin and an equipped version of the same Harpy. Both neighbors can be selected at their inner edges. Compare wing clearance, center line, shadow and depth in both directions.
- Review [attachment checks](audit.json), [the equipment matrix](full.json) and [measured proportions](../proportions/harpy/survey.json). Each direction covers 53,676 combinations. All 1,386 previously registered equipped examples matched their earlier pixels. The 240 registered unarmed examples now include the full width. The compressed deltas in this folder preserve the historical map comparisons inside their original central window.
- From the root replay `node scripts/player-art/harpy-poses.mjs --check`, `node scripts/player-art/consolidation.mjs harpy full`, `node scripts/player-art/banking.mjs`, and `npm --prefix scripts/player-art test`. Run the Harpy flight Playwright spec for both windows. Run the marking review with `VAGABOND_MARK_REVIEW=harpy` and repeat with `VAGABOND_PERCH=1`.
