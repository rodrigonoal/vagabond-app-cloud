# Grapple and Bully review

The approved pair is an Orc holding a Goblin. Both directions use the same poses across the character catalog. All captures use the live GM table. Captions and condition badges are hidden for comparison.

## Current poses

Bully places the captive at the registered center of the greatshield, at 90% of the captive’s normal scale. Upright figures rotate 62° in mirrored directions. Long creature plates rotate 28° from horizontal. No hand is drawn across the captive.

An ordinary adjacent grapple keeps the captive upright against the holder’s chest. The complete player figure is drawn behind the captive with empty hands. A previously equipped weapon or offhand shield could change the contact point or remain visible. Rendering the empty hands directly removes this dependency and avoids a second canvas over the pair. Bestiary attackers retain their anatomy. Distant grips keep their original spacing.

| Captures | Grapple | Bully |
| --- | --- | --- |
| Masculine, heavy armor and two-handed axe | [Standing](grapple-masculine.png) | [Shield position](wield-masculine.png) |
| Feminine, light armor and sword with shield | [Standing](grapple-feminine.png) | [Shield position](wield-feminine.png) |
| Creature and player silhouettes | [Standing](grapple-mixed.png) | [Shield position](wield-mixed.png) |

The two catalog sheets for each pose follow the order of `collections` in `packages/domain/src/appearance.ts`. The top three rows face west and the bottom three face east. Tall hats can obscure part of a short holder’s face at the approved overlap.

## Verification

Run `npm run test:e2e -- gm-grapple-catalog.spec.ts gm-bully-gallery.spec.ts gm-grapple-orc.spec.ts gm-bully.spec.ts gm-grapple.spec.ts`. The catalog also pairs each origin with another player portrait so that each serves as both holder and captive. The Orc comparison uses the approved 65% overlap in its middle column. The two-window tests cover movement, selection, damage and release.

The source is the existing portrait compositor in `apps/web/src/art/Sprite.tsx`, its greatshield and bare hand registrations in `carry.ts`, and the bestiary sprites selected by `CreatureSprite.tsx`. The GM and public maps share `sheet/gm-attachments.ts`. No new illustrations or generation prompts were used.

## Earlier studies

The matching mixed gallery previously used a [smaller diagonal pose](club-default.png) and a [foreground hand](hand.png). Earlier experiments compared [scales](scale.png), [grips](grip.png), [proximity](standing.png) and [opposing tilts](lean.png).
