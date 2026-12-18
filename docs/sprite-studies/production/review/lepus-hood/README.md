# Lepus ranger hood

Both body types gain a seventh choice under Ears and tufts. The saved hair key is `hood`. The cloth uses the outfit fabric color. The two ear openings have separate rolled rims, with a straight ear on the masculine head and a bent tip on the feminine one. The cheek, inner ears, iris and gold leaf clasp keep their own material assignments.

[Approved style](../../../v2/assets/C-art.png) · [Lepus original](../../source/lepus.png) · [Illustrated master](../../illustrated/lepus-ranger.png) · [Source prompt](../../illustrated/lepus-ranger.md)

[Enlarged comparison](proof.png) starts with each original default, followed by the new hood without markings, with an earring, with contrasting ears and with face paint. The nape rests on the original shoulder line. The new plates occupy slots 6 and 7 in the Lepus entry of [the extension atlas](../../../../../apps/web/src/art/atlas/additions.json). The only manual material correction restores one pixel of the masculine smile at column 20, row 57. The thin ink stroke occupied 40% of that cell and lost the initial vote to the muzzle.

| Body | Native wardrobe | Editor |
| --- | --- | --- |
| Masculine | [West](masculine-west.png) · [East](masculine-east.png) | [Original](browser/masculine-editor.png) · [West](browser/masculine-west.png) · [East](browser/masculine-east.png) |
| Feminine | [West](feminine-west.png) · [East](feminine-east.png) | [Original](browser/feminine-editor.png) · [West](browser/feminine-west.png) · [East](browser/feminine-east.png) |

[GM Desk](browser/gm.png) and [Diorama](browser/diorama.png) show the new hood in the last column. All 28 GM portraits matched the editor after accounting for facing. A separate [blue fabric test](browser/hood-editor.png) preserved the selected hood through [mobile editing](browser/mobile.png) at 390 pixels and [Play Sheet reload](browser/play.png).

The [matrix](checks.json) covers 14,606 complete looks in both directions. Each body type passed 3,024 combinations of six fur colors, fourteen fabrics, four markings and nine outfits, plus 447 equipment combinations per outfit and 256 seeded looks. The tests check mirrored pixels, clear canvas edges, visible markings and contact between sleeves and grips. Type checking and all 138 targeted rendering, appearance and mask tests passed.

From the repository root with Node 24, use the following PowerShell commands. The packer checks the existing indexed plates by default. Passing `--write` updates only the Lepus entry.

```powershell
$env:ART_REVIEW = 'docs/sprite-studies/production/review/lepus-hood'
node "$env:ART_REVIEW/pack.mjs"
node "$env:ART_REVIEW/proof.mjs"
$env:VAGABOND_FACE_REVIEW = 'lepus'
npx playwright test tests/e2e/miniature-review.spec.ts -g lepus
```
