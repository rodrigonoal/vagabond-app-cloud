# Grapple and Bully review

The gallery uses the live GM table at gameplay zoom. Each two-row group repeats facing the other way. The rows pair Human with Goblin, Orc with Human, Dwarf with Goblin, Human with Human, Draken with Skeleton and Orc with Green Slime. The second row pairs Human with Wolf, Orc with Knight, Human with Cobra, Dwarf with Harpy, Halfling with Imp and Fiend with Bat.

## Wielding

[Scale trials](scale.png) and [grip trials](grip.png) compare the earlier compositions. The [final grip](club-default.png) keeps the diagonal at 70% with the rear arm hidden. The wolf uses 80% with its body brought back to the fist. The cobra turns sideways. The three winged captives move outwards at 65% to leave the faces visible. The same living sprite stays selectable throughout. Only the foreground hand crosses the carried sprite.

## Standing

[Proximity](standing.png) kept weapon silhouettes between the faces. [Opposing tilts](lean.png) softened the pixel edges and crowded the shorter figures. The [selected grip](hand.png) leaves both feet grounded and brings the free hand forward. Bestiary attackers keep their own anatomy. The 240 ms movement uses the painted bounds, with 18% overlap of the narrower silhouette. Distant grips retain the original spacing.

Run `npm run test:e2e -- gm-bully-gallery.spec.ts` against the development server for all comparisons. The tests temporarily change the grip in the browser for the alternate studies. The render uses the existing portrait compositor in `apps/web/src/art` and the creature plates selected by `CreatureSprite.tsx`. No newly generated illustrations or prompts were used.
