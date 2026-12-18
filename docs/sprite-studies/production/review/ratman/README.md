# Ratazana miniature review

Ratazana is a homebrew player ancestry. Its artwork is independent of Ricardo's fixed adventure portraits. The editor, party and generated civilians retain the saved `ratman` identity.

The [mobile ancestry picker](flask.png) identifies additional content with a 15 px flask. Tap it to read the explanation without opening or selecting a character option. The Portuguese label changed from Homem-Rato to Ratazana. Older table copies still resolve the saved name and English retains Ratman.

## Face and ear revision

The original [six faces on each body](before-faces.png) had similar eyes, muzzles and inseparable ears. In the first eight text plates and the first four additions, long snouts and the forward placement of some jaws made the head look detached from a narrow collar. The [replacement faces](after-faces.png) use the same clothes, fur, scale and saved identifiers. A complete new head drawing determines each jaw, snout and expression. Its collar, eye and temple landmarks locate the head and the two ears. The far ear sits behind the crown. The near ear overlaps the temple, including the hood opening.

The eight columns on the masculine body show the street thief, veteran, scoundrel, hunter, brute, young adventurer, merchant and hooded rogue. The feminine columns show the thief, adventurer, scoundrel, hunter, veteran, merchant, brute and hooded rogue. The two hoods take the fabric color. The lock under the feminine hood retains the hair dye. Older saves without a chosen pair of ears use the suggested pair for the face.

| Comparison at native scale | West | East |
| --- | --- | --- |
| Same fur and scarf, eight ears per face | [West](earShape-west.png) | [East](earShape-east.png) |
| Nine outfits per body | [West](outfit-west.png) | [East](outfit-east.png) |
| Gray, brown, black, cream and white fur | [West](skin-west.png) | [East](skin-east.png) |
| Hood dyes, openings and collar contact | [West](hood-west.png) | [East](hood-east.png) |
| Thirteen GM actions per body | [West](faces-action-west.png) | [East](faces-action-east.png) |

The [desktop editor](hood-editor.png) and [390 px editor](mobile.png) show the same hood and pierced ears. All eight ear choices produced distinct previews. The [Play Sheet](play.png) preserved the selected pixels after reloading. The [diorama](diorama.png) shows all sixteen expressions in both directions at normal zoom with names hidden for comparison.

## Sources and registration

[Approved C study](../../../v2/assets/C-art.png) · [Grimalkin layout](../../source/grimalkin.png) · [Halfling scale](../../source/halfling.png) · [Dwarf](../../illustrated/dwarf-clans.png) · [Orc](../../illustrated/orc-clan.png) · [Travelers](../travelers/travelers.png)

Each prompt sits beside its original transparent PNG. The [recipe](../../illustrated/ratman.json) pins inputs and extension sockets. The production manifest pins the arm master. The original 21-ancestry source archive remains frozen.

| Master | Use |
| --- | --- |
| [Faces](../../illustrated/ratman-faces.png) | Sixteen complete illustrated heads. The two final additions for each body follow the ponchos in the indexed wardrobe. |
| [Ears](../../illustrated/ratman-ears.png) | Eight far and near pairs in order of round, pointed, torn, notched, folded, pierced, asymmetric and scarred. See the [ear masks](ears-masks.png). |
| [Base](../../source/ratman.png) | Original heads for reference and the first three civilian outfits per body type. The original purse obscures the fourth male outfit's far hand. |
| [Wardrobe](../../illustrated/ratman.png) | Four historical cuts, three armor weights per body type, two sailor tunics and two Laurewind coats. This sheet's ponchos also hide a hand. |
| [Wharf](../../illustrated/ratman-wharf.png) | Left column, ponchos with both hands clear of the central purse. |
| [Tails](../../illustrated/ratman-tails.png) | Four full tails seated behind the garments. Removing the source's partial tail during offline packing keeps the base of the tail intact when the far hand moves. |
| [Arms](../../illustrated/ratman-arms.png) | Separate raised and lowered grips for each hand. |

The conventional source layout uses a green fur key and copper hair. The ivory muzzle, teeth, rose ears and tail retain fixed pigments. Two individually registered stances place the feet at the same baseline. The male waistcoat's dye mask covers the leather body and preserves its four brass buttons.

## Findings and checks

The male cropped haircut initially missed the high poncho collar in the registration audit. The neck socket now meets the garment. The feminine scarf and coat had just one contact pixel at the raised two-handed crossbow grip. Seating the weapon three pixels closer to the shoulder improved contact while keeping both grips attached and the weapon rigid. The adjustment changed only the 210 two-handed crossbow cases in the fixed set.

| Evidence | Result |
| --- | --- |
| [Editor, masculine](../../precision/ratman/masculine-editor.png) · [Editor, feminine](../../precision/ratman/feminine-editor.png) · [GM Desk](../../precision/ratman/gm.png) | Real editor and map checks passed on both body types and facings. |
| [Head masks](../../precision/ratman/heads-masks.png) · [Body and armor masks](../../precision/ratman/garments-masks.png) · [Tails](../../precision/ratman/accessories-masks.png) · [Additional cuts and ponchos](additions-masks.png) | Color keys remain separate from fixed features. Small transparent spaces lie around strands, whiskers and garment seams. |
| [Catalog](../../precision/ratman/all.png) · [Equipment](../../precision/ratman/compare.png) · [Color review](../../precision/ratman/contrast.png) | Two identical passes through 10,288 cases per facing, including all 144 face and outfit pairs and 256 seeds per body type. Also checked 7,560 fabric and trim renders. |
| [Arm matrix](matrix.csv) | 12,302 compositions, minimum 13 contact pixels, no missing grips or clipped pixels. |
| [West before](before-west.png) · [West after](action-west.png) · [East before](before-east.png) · [East after](action-east.png) | The seventh column shows the changed crossbow pose. Each row has 13 GM gestures at the same scale. |

Accept this ancestry for integration. The checks cover Ratman and the shared equipment used here. The historical collection review remains separate.

## Replay with Node 24

From the repository root, use `node scripts/player-art/ratman.mjs` to verify the text and wardrobe plates, or append `--write` to repack them. Run `node scripts/player-art/arms.mjs` for the grip sockets and `node --test scripts/player-art/verify.mjs` for the production ledger. The two shared magic implements now appear in the [precision inspection](../../precision/ratman/inspection.json) alongside the new Ratman text plates.

```powershell
$env:ART_REVIEW = 'test-results-art/ratman-review'
$env:ARM_REVIEW = 'test-results-art/ratman-arms'
$env:ARM_CASE = 'ratman'
$env:FAST_REVIEW = '1'
$env:EXPANDED_REVIEW = '1'
node scripts/player-art/ratman-review.mjs
node scripts/registration-review.mjs ratman
node scripts/player-art/precision.mjs ratman --cards --expanded
node scripts/player-art/arm-matrix.mjs ratman --audit
node scripts/player-art/check-arms.mjs http://127.0.0.1:5197/mesa-local/ficha --record
$env:VAGABOND_FACE_REVIEW = 'ratman'
$env:VAGABOND_ART_CASE = 'ratman'
node node_modules/@playwright/test/cli.js test miniature-review.spec pixel-art.spec -g 'fitted portrait review|ancestry art review|Ratazana keeps' --workers=1
```

The gesture command uses the running local Vite server. Substitute the current local port if necessary.
