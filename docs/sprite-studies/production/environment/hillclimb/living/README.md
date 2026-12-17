# Living dioramas

> The area and impact examples here document earlier trials. [Review the illustrated replacement](../../../combat/vfx/index.html) with the same combat and targeting rules.

[Play the comparisons](../index.html#motion) · [Equipment sequence](hands.jpg) · [Area sequence](fields.jpg) · [GM controls](area-desk.webm) · [Player window](sphere.webm)

## Run an effect

On a square GM map, choose an area tool and place its origin. Give a cone or line a direction. Select the material and use **Exibir área** or **Ocultar área** for the public guide. **Reproduzir efeito** plays the effect even in an empty space. A line can have a continuous wall crest. With tactical assistance and a hero selected, **Resolver efeito** opens the normal damage review with occupants filled from the footprint. Review the targets and amounts before confirming. Replaying a visual never confirms that form.

An active action with an area also has playback in its inspector. The range tool supplies the cell list. The presentation computes its own coverage with the disclosed geometry, so private cover cannot leave a revealing hole. A hidden caster cancels an attributed public effect. The message carries a scene revision and increasing sequence number. It contains no spellbook, inventory, rolled values or participant names. A fresh connection receives current state without replaying prior impacts.

## Archived area trials

[Compare the edges side by side](wave-comparison.jpg) or watch [the earlier cast](square-wave.webm) and [the new cast](sphere.webm). The optional gold guide shows targeting. The same list of affected squares still controls resolution.

Each affected cell contributes a soft patch at the projected height of its floor. Neighbors merge into a single rolling wave. An omitted center on level ground receives no contribution from adjacent patches. Flame tips and sparks can drift over the edges, and chilled ground and acid break into fading streaks. These are visual cues only. The animation uses a canvas of at most 384 pixels on its longest side, with fewer samples at phone fit. It updates roughly 30 times per second through the crest and early decay, then the browser completes the fade. Directional waves travel down the selected axis. A wall also has a connected crest. Target feedback is separate, so the immune elemental in [the paired action](pulse.webm) keeps its barred ring inside the fire. A moving source carries the brief aura along the committed route. Its footprint is sampled at cast time. The pulse does not retarget during the fade. Touch uses a compact hit and remote materializes at the target. Frost and acid leave a short static trace. No effect adds mechanical illumination or changes vision, movement or targeting.

## Weapons

[Miss with a torch](torch.webm) · [Two daggers, reload, undo and expiry](dual.webm) · [Returning weapon](return.webm) · [Retained bow](bow.webm)

Use the throw entry for an equipped weapon. The action resolves the exact hand and inventory copy. The throw leaves that hand empty on a hit or miss. It keeps ownership in the GM inventory and marks the copy for explicit re-equipping. Selecting another copy still requires a deliberate equip. The other hand, including a torch or shield, is independent. A bound Athame or automatic Loyalty returns to its owner. A voluntary return has a recall choice. The League uses its own throw, loss and recovery rules and its existing legality checks. This work adds presentation to those receipts. Enemy attacks based solely on printed text have no identifiable equipped copy. Old ambiguous snapshots likewise keep their equipment. The renderer does not invent an inventory or remove an unidentified prop.

A continual record uses the sheet's Enspell or Nimbus feature and selected copy. A focused preparation uses the current concentration list, delivery and target copy. The League supplies its own active record and suppresses its light in antimagic. A copy can stay imbued while stowed. Only held weapons emit. Ending a recorded imbuement, losing concentration on the source sheet or replacing a snapshot removes its corresponding light on the next state update. The desk also has an explicit per-copy end control. This does not invent a spell duration or trigger a prepared spell automatically. Current state survives a local backup and cloud split and restore. The browser checks use disposable local data and simulated campaign responses.

The mask selects blade, head, point, facet or fitting in the original carry plate. The tracing brush accounts for occluded pixels, bracing, facing and which hand painted the prop. The projectile uses that same illustration. [Mask tests](../../../../../../tests/weapon-light.test.ts) exercise the painted areas. Intensities vary by token and hand. One facet catches a glint inside the silhouette. Reduced motion retains the static tint and committed equipment.

### Rulebook audit

All 60 spell IDs are grouped by their printed damage base. These are rendering choices only. The casting and preparation rules still determine which entries can be used. Non-damaging magic has a neutral violet glint. Its appearance confers no damage.

| Response | IDs |
|---|---|
| Acid, yellow-green | adhere, enflesh, goop, rust |
| Fire, amber | burn, erupt, light |
| Shock, violet-white | disintegrate, zap |
| Cold, cyan | fog, freeze, frostburn, moon |
| Poison, green | gas, leech |
| Blunt, ochre | kinesis, sprout, terraform, hand |
| Magic, orchid | missile |
| Utility, violet | amplify, animate, apoplex, aqua, babble, beast, bless, blink, charm, color, confuse, cure, dispel, enchant, fade, fear, forge, guide, gust, hold, hymn, junk, knock, levitate, life, mend, mirage, morph, mute, polymorph, portal, raise, shade, shrink, sleep, speak, tempo, truth, ward, doom |

## Timing decisions

The recordings run at their captured speed. A, B and C use 0.76, 1 and 1.26 times the proposed durations in separate runs. B is installed. The area and aura recordings for B show the revised edge treatment. A and C preserve the earlier timing trials. No camera movement, attack poses or audio were added.

| Family | Short | Selected | Long | Decision |
|---|---|---|---|---|
| Travel | [A](walk-a.webm) | [B](walk-b.webm) | [C](walk-c.webm) | A cuts through the entering ripple. C trails the pointer after a drag. B gives 135 ms per dry step, 162 in material and 110 in flight, with acceleration along long routes. |
| Release and return | [A](return-a.webm) | [B](return.webm) | [C](return-c.webm) | A compresses the brief separation of hand and blade. C hangs over the target. B holds 126 ms for release, then 180–500 ms by travel distance and 88 ms to reverse. The final alignment follows the painted facing. |
| Area and residue | [A](area-a.webm) | [B](sphere.webm) | [C](area-c.webm) | A makes the lightning direction hard to follow. C hides too much ground through the next aim. B expands in 302–456 ms, peaks for 222 and decays for 473–725. The remaining frost or acid fades within 2.4 s of the cast. |
| Hover, pulse and wake | [A](swim-a.webm) | [B](pulse.webm) | [C](swim-c.webm) | Use 3.35 s for hover and 3.8 s for the weapon. A makes the wings bob repeatedly during a short review. C makes the glint easy to miss. The ripple lasts 670 ms and the snow print 1.72 s. |
| Damage and defenses | [A](hit-a.webm) | [B](hit-b.webm) | [C](hit-c.webm) | Compare the wolf and skeleton after setup. A compresses the narrow thrust and the miss. C leaves the opaque crystal and acid on the miniature too long. B allows the electrical branches and inward absorption to resolve. |

The impact reel starts with slash 460 ms, blunt 520, piercing 410, fire 810, acid 870, shock 660, cold 805, poison 770 and magic 740. The second group shows damage, an offset miss at 385 ms, shielded resistance at 655, a broken weakness ring with 85 extra ms, barred immunity at 655 and contracting absorption at 915. The silhouette stays through the impact before [confirmed remains](../death.webm). Compare the [original combat](../combat-before.webm) and [original crossing](cross-before.webm) with the [revised crossing](cross-after.webm). The two crossing recordings use the same positions, torch and clicks.

For fresh recordings set GM_RECORD to 1 and GM_TEMPO to the chosen factor. Run the Playwright specs gm-living, gm-travel and gm-combat-effects with one worker. GM_MOBILE_REVIEW sets the public browser to 390 × 690 and 4× CPU throttling. Leave GM_RECORD unset for ordinary regression runs. The crossing uses the separate environment-motion script in recording mode against each build.