# Harbor character plates

[Original transparent illustration](master.png) · [Exact prompt](prompt.txt) · [Recipe and hashes](manifest.json) · [Game brush review](review.png)

The integrated image generator used the [C study](../../v2/assets/C-art.png) and the [human](../source/human.png), [elf](../source/elf.png) and [halfling](../source/halfling.png) masters, in that order. The four complete figures share one sheet. Their faces, clothing, hands and footwear belong to the same painted pose. They occupy a separate JSON atlas and keep the playable ancestry slots unchanged.

| Slot | Key | Indexed size | Visual check |
| --- | --- | --- | --- |
| 0 | captain | 69 × 93 | Pointed nose, curled moustache, front teeth, brass anchor, two rows of buttons |
| 1 | whiskers | 76 × 81 | Charcoal fur, large ears, curling whiskers, exposed incisors, rose tail, matching coat and hat |
| 2 | priest | 71 × 92 | Long ears, swept silver hair, blue robes, dolphin clasp, waves on both hems |
| 3 | host | 56 × 76 | Square cleft chin, grin, auburn curls, festive waistcoat, apron and bare feet |

The initial index kept warm highlights on the priest’s trim and a mauve cast in the dark fur. The final palette maps these source materials to silver and charcoal during packing. No shapes or facial features were redrawn. The artwork uses fixed colors for these named appearances. Procedural wardrobe, equipment and gender permutations belong to the separate customizable miniatures.

Run from the repository root with Node 24 and the offline player art dependencies installed.

```sh
node scripts/player-art/harbor.mjs --write
node scripts/player-art/harbor-review.mjs
```

The packer reuses the production extractor for alpha segmentation, proportional reduction and material voting. It checks all source indices before writing the atlas. The review script verifies the committed atlas against the input hashes and renders through the application brush. It checks margins, the final ground line at body coordinate 91 and a pixel-exact horizontal reflection of each complete figure. Each column in the review follows slot order. From top to bottom the rows show a half-size preview, native scale and double-size views facing west and east. The half-size preview uses nearest-neighbor sampling. Actual map zoom and publication are checked separately in the GM and player windows.
