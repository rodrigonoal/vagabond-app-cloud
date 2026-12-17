# Vertical geometry

[Open the comparison](index.html) locally. Choose GM, player or both. The viewer switches between 50%, 65% and 100% and toggles the grid. It uses 72 unaltered paired captures. Every frame links to both full-resolution panes. See [shaded stairs](selected/heights-49-100-bare.jpg), [torch in the cut](selected/heights-106-100-bare.jpg) and [material crossings](selected/trenches-32-100-bare.jpg).

Fia 0 stands at grade. Moving right, Fia 1 is at the head of the stone steps, Fia 2 and Fia 3 are on higher caps. Fia 6 stands just behind the second bank, Fia 7 below it and Fia 8 on the stair between wooden decks. Below the three caps the same footprint contains a shallow floor with a torch, a deep walkable cut and an open shaft with a flying harpy. The separate trench fixture tests earth, timber, a diagonal of corner-touching broken rock, a sand elbow, a branching stone cut, crossing ice fissures and a narrow turf breach. Diagonal corners retain ground between cells.

| Projected rows | −2 | −1 | Grade | +1 | +2 | +3 |
|---|---:|---:|---:|---:|---:|---:|
| [A](a/heights-32-100-bare.jpg) | −.72 | −.36 | 0 | .36 | .72 | .96 |
| [B](b/heights-32-100-bare.jpg) | −1.08 | −.54 | 0 | .54 | 1.08 | 1.44 |
| [C](c/heights-32-100-bare.jpg) | −1.44 | −.72 | 0 | .72 | 1.44 | 1.92 |
| [Selected](selected/heights-32-100-bare.jpg) | −.69 | −.42 | 0 | .54 | .86 | 1.18 |

A leaves too little face under the first cap at half size. B makes the stairs legible and gives the first terrace good weight. Its deep occupant extends below the foreground rim. C has the most substantial masonry, but the actor behind the middle terrace intersects the cap and the last front row of a pit no longer fits beneath its lip. The selected profile borrows B's first step, compresses higher steps and keeps the lower actor's shoulders readable. These offsets are visual only. Ground picking uses the same profile as rendering. The rules still measure whole levels.

Read the lighter fractured edge, illustrated stratum and sunken base in sequence. The exposed wall consumes at most 59% of a walkable single row and 68% over a void. A second review brightened root and rock strata and widened the return along vertical cuts. At 50% the darkest slot still has very little room for detail. The wall is clearest in [the grid-free 100% view](selected/trenches-32-100-bare.jpg). The narrow cuts are diagnostic shapes on a common meadow so the viewer can compare the faces. Ordinary presets select their own supporting material.

For a matching capture run the following from the root after building. The study changes displacement only inside the review bundle. Use 1, 1.5 or 2 for earlier alternatives at seed 32. The installed projection also runs the penumbra and darkness checks.

```powershell
$env:GM_HILL='1'
$env:GM_MATRIX='desktop'
$env:GM_HEIGHT='selected'
$env:STUDY='height-selected'
node scripts/player-art/environment-review.mjs '^(heights|trenches)$' 3
```