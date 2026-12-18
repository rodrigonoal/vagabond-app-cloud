# Held weapons and release

[Normal-speed comparison](facing.webm) · [Paused with reduced motion](paused.png) · [Isolated weapons](plates.png)

The first row shows Fia without an active spell. Each row repeats the same six poses and sizes. The last two columns shade the carrier to 58% brightness. The center pair deliberately shares a timing offset for the facing comparison. The weapon effects stay attached to the anatomical hand when Fia turns. The cold dagger has a separate mask from the warm torch.

| Cycle | Relative intensity | Observation |
| --- | --- | --- |
| 5 s | 0.55 | The sword retains its hue, but the dagger is hard to distinguish from its ordinary blue steel next to the torch. |
| 3.8 s | 1 | Selected. The dagger reads cold beside the flame. The staff crystal stays luminous in shade and the shield retains its own blue and gold. |
| 2.5 s | 1.35 | The axe and hammer spend more time near peak brightness. Their interior facets lose contrast. |

The diorama pulses the transparent cutout and catches a highlight once per 6.46 s at the default setting. Reduced motion keeps a static luminous edge. Other views keep the material tint. The portrait renders only when inputs change. The effect adds no visibility source or tactical state.

## Registration

The framing references were [v2 C](../../../../v2/assets/C-art.png), [Human](../../../source/human.png), [Dwarf](../../../illustrated/dwarf-clans.png) and [Orc](../../../illustrated/orc-clan.png). The equipment references were [props](../../../source/props.png), [extras](../../../source/extras.png) and the existing indexed plates under `apps/web/src/art/atlas/`. The source and packing recipe are unchanged. No new illustration or generation prompt was needed.

The missing information was in the final composition. Metal on armor, blades and studs can share a palette entry. The painter now records a visible weapon's hand and its source coordinates while sampling the fitted tile. Subsequent fingers, sleeves and overlapping equipment clear the covered pixels. Glints use the same facing as the visible ink. Release uses the upright plate with its full handle and contour.

- `gestures.txt` slots 16–25 supply the braced poses and 28–35 the upright weapons and shield. The first mask caught the small stud at row 65 of spear slot 33. The correction restricts emission to its head. Both hands can hide the pouch on sling slot 25, so the braced version catches light on the exposed cord.
- `props.txt` slots 6, 10, 11 and 12 supply the bow, crossbow, gun and fist. `extras.txt` slots 2 and 3 supply the bottle and whip. The paired isolated cutouts are shown at equal magnification within each pair.
- The renderer accepts all nine damage hues. Acid uses yellow-green, poison uses mint, magic uses orchid, shock uses violet, cold uses cyan and fire uses orange-gold. Blunt uses bronze, pierce uses cool steel and slash uses silver. The comparisons exercise renderer inputs independently of spell and loadout eligibility.

## Reproduction and limits

From the repository root with Node 24, run `node docs/sprite-studies/production/environment/hillclimb/weapons/review.mjs`. The harness bundles the production React sprite and GM marker styles directly. It validates 24 visible mask registrations against the corresponding canvas boxes, 15 isolated projectile silhouettes and mirrors, animation suppression and byte-identical restoration after expiration. It records at wall-clock speed in Chromium. This is a controlled comparison of the renderer. Combat and synchronization require separate gameplay captures.

Two runs with 24 portraits and active video recording sampled 373 and 339 animation-frame intervals over about 8.75 seconds each. Median intervals were 16.7 ms and 33.2 ms, with a 33.4 ms 95th percentile in both runs. Chromium reported a rounded JavaScript heap of 54 MiB at both endpoints. These desktop measurements include recording overhead and concurrent work. The heap counter excludes GPU allocations and is too coarse to diagnose small leaks.

Run `npm test -- tests/weapon-light.test.ts tests/appearance-masks.test.ts tests/pixel-art.test.ts tests/pixel-art-render.test.ts --maxWorkers=1`. The mask checks exercise 15 props in either hand and 10 braced poses on both default bases of every ancestry, plus mirrored ownership, torch and empty-hand isolation, glint containment and all nine hues. `VAGABOND_FACE_REVIEW=human` with `tests/e2e/miniature-review.spec.ts` also checked both default Human editor bases against both facings in GM Desk. The visual comparison here focuses on Fia. A complete visual release review of every ancestry, outfit and equipment combination was outside this study.
