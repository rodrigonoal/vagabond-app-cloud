# Miniature inspection log

The [input looks](references.json) reproduce the seven editor examples and five related earring cases in reading order on the [initial sheet](references-before.png). Baseline commit `e32ad35`. Run `node scripts/composition-review.mjs` to recreate them. The diagnostic sheets show hair in purple, skin in yellow, fabric in blue, eyes in green and scales in cyan. Each row uses catalog order with masculine then feminine heads. Below the masks, the same characters use contrasting swatches. The exact inputs for all additional checks are saved by ancestry in [registration cases](../registration/cases).

| Case and affected assets | Cause and correction | Regression evidence | Status |
| --- | --- | --- | --- |
| 1 · Changeling, both bases, all heads and exposed legs | Highlight indices covered virtually the whole face and some legs used gold. Restored a skin midtone, shadows and glints, isolated trim. | [Before](changeling-before.png) · [After](changeling-after.png) · mask and face replay | Verified |
| 3 · Dwarf, both bases, all heads, especially masculine tied | Hair and skin indices crossed at the ear, nose, jaw, bangs and braid tips. Reassigned the pixels and moved the braided cheek mark onto exposed skin. | [Before](dwarf-before.png) · [After](dwarf-after.png) · mask, beard and mark replay | Verified |
| Halfling, both bases, ear and mouth edges, feminine braid ties | Light hair left white flecks on dark skin. Removed dye from the face and skin from the braid tie and hair shine. | [Before](halfling-before.png) · [After](halfling-after.png) · mask and face replay | Verified |
