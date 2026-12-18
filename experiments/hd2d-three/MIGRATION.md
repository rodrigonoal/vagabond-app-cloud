
# Migration readiness

**GO WITH CONDITIONS for Candidate B.** The renderer can keep the illustrated character and environmental silhouettes at the original camera pitch. The cave, forest, ship and tavern show enough range to justify a future pilot. Production adoption needs a physical phone test, a single shared scene adapter, and exact parity for player visibility and saved maps.

## What carries forward

| Treatment | Code or assets |
|---|---|
| Reuse directly | Rules and combat resolution, deterministic generation, movement and relief data, map save formats, public projection and diffs, indexed sprite composition, approved monster WebPs, environment plates, and effect frame artwork. |
| Adapt | Build one rendering snapshot from each authorized public or private scene. Convert grid relief to world support geometry, preserve sprite anchors and painted emission, handle depth-aware pointer picking and focus, and translate existing travel and combat events into renderer animations. Keep accessible controls, labels and inspectors in React. |
| Replace after parity | DOM composition for the diorama floor and cast faces, per-token visual positioning, duplicate GM and public map layers, and CSS filters and Canvas light films where a shared material or shadow pass does the equivalent job. Keep tactical and rules calculations that currently also serve those layers. |
| Budget artwork | Joinable stone, snow, and timber side textures; stair, hatch and pier returns; larger cliff faces; shoreline transitions; and any extra silhouette or emissive masks exposed by vertical cuts. The tests indicate that trees, furniture, heroes and most enemy plates can stay. |
| Keep fallbacks | The current renderer for hex and custom underlay modes until they have equivalent interaction and performance, and for devices where WebGL2 fails or loses context. Candidate A's art treatment can remain a reference or quality option in the same rendering code. |

One shared battlefield renderer can serve the GM Table, public presentation and Ruinous League. The League already uses the GM map component. Its adapter can consume the same authorized map and animation events as the GM Table. The public view must continue using the projected payload with hidden actors and private notes removed upstream. DOM overlays keep keyboard navigation, captions and map inspection available. Treat visual depth picking as an input to the existing tactical checks.

The current renderer still provides the softer interior wall joins and ship rail profiles. Candidate B's near edges can look abrupt where projected furniture, walls or terrain meet. Include those edge cases in the pilot art review before standardizing how every environment is converted.

Before release, verify sharp art and actor placement across grid sizes; selection over bridge decks, stairs and overhangs; party formations and large footprints; closed doors and hidden markers; camera follow and reconnect; attack sequencing and equipment updates; and offline startup after install and after a cache revision. On a shared GPU, test GM and player windows together. Compare physical Android and iOS, context loss and restoration, texture limits, fill rate at high pixel ratios, touch panning, thermal slowdown and background tab behavior. Keep the Three.js renderer and atlas loads behind the battlefield's lazy entry. Include that dependency graph in the existing installed-table and League cache manifests.

## Estimate with Astra 6.3 on High

These are elapsed engineering estimates for one developer directing the agent and reviewing the results. They assume the present prototype and tests as a starting point, with existing artwork preferred. Agent work can reduce implementation time. The figures include the developer's integration, device testing, art review and regression fixes. They are planning ranges, since this study did not measure Astra's throughput.

| Target | Usable behind a flag | Ready to become the default |
|---|---:|---:|
| A · Illustrated 2.5D treatment with a shared canvas and existing game rules | 2–3 weeks | 5–8 weeks |
| B · Illustrated Diorama Renderer for the four families studied | 3–5 weeks | 8–12 weeks |
| B · Broad existing catalog coverage across GM Table, presentation and Ruinous League | Start with the same pilot | 12–18 weeks total |

The main uncertainty for B is the long tail of production scenery, occlusion and mobile compatibility. Put the first week into the scene adapter and reuse tests. Use the remainder of the pilot for one GM battlefield, the corresponding public window, then League. Schedule device and visual review before extending to more environment families. The current experiment is a validation build. These estimates assume a separate decision to authorize production work.

For scope planning, an agent-assisted first wiring pass for one GM battlefield and its projected view is roughly 3–7 working days with review. This is the first milestone within the pilot range. It leaves out catalog conversion, mobile acceptance and production hardening.
