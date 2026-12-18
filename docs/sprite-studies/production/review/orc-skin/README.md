# Orc skin palette

[GM Desk at rest](gm.png) shows all nine choices in editor order. The first two rows show the masculine base facing west and east. The next two show the feminine base in the same directions.

The original Jade, Moss, Stone, Rose and Umber swatches retain their positions. Honey, Sand, Bronze and Ebony complete the human palette. Umber already occupied slot five. Both player defaults remain Moss.

| Editor | Honey, west | Ebony, east |
| --- | --- | --- |
| Masculine | [Preview](masculine-west.png) | [Preview](masculine-east.png) |
| Feminine | [Preview](feminine-west.png) | [Preview](feminine-east.png) |

The change is confined to the Orc skin choices in [appearance.ts](../../../../../packages/domain/src/appearance.ts). The [original](../../source/orc.png) and [clan master](../../illustrated/orc-clan.png) remain unchanged. The skin pigment covers the jaw, ears and hands while the tusks, eyebrows, hair and costumes retain their colors.

The Orc miniature review passed. A second browser run selected every swatch on both bases, checked each inverted preview, and compared the native pixels with all 36 GM tokens. The three appearance and pixel suites passed 136 tests, including backup validation for each human skin tone on both bases.
