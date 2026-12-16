# Public diorama review

Run `npx playwright test tests/e2e/gm-public-diorama.spec.ts` to reproduce these captures in two windows.

- Compare the [GM Desk](desk.png) and the [player view](players.png). The cabinet and the creature marked GM_SECRET are hidden from players. The archer stays visible behind the counter. Esqueleto 1 has a proportional bar, while Nim keeps numerical PV. The test damages and heals the skeleton and checks the public inspector.
- Compare Nim facing [north](players.png) and [south](south.png). The test measures visible pixels against the midpoint of the two occupied cells in both windows and checks the canvas proportions.
- Compare the horse, serpent and dragon [before](creatures.png) and [after a quarter turn](rotated.png). The serpent's existing horizontal art fits a narrow vertical base at a small scale. Its name and bar stay beside the sprite.
- The [woodland](woodland.png) test compares the projected terrain paths and scenery assets in both views.

With the background enabled, unlabelled scenery on a rendered diorama floor is visible by default. Explicitly hiding a piece overrides this default. Only revealed discoveries appear in the public view.
