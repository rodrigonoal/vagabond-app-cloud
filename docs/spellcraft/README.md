# Spellcraft: GM and public combat playback

[Catalog and activation inventory](../spellcraft-coverage.md) covers all 60 runtime IDs, 19 classes, 114 class features and 108 perks. Amplify, Babble, Speak and Truth still resolve in the calculator but produce no battlefield receipt. No sound or passive class trigger is attached to a cast. Missing activation signals are listed rather than inferred from a class name. The GM reports successful checks, Favor and healing totals; the controls do not roll for players or decide narrative consequences.

## Review

| View | Before (`b73b7059`) | Procedural effects |
| --- | --- | --- |
| GM | [Desk](before-desk.png) | [Desk](after-desk.png) |
| Public | [Player](before-player.png) | [Player](after-player.png) |

These are actual production canvases at tabletop size, sampled during the same workload, not frame-locked comparisons. Review stills, timed frame sheets and live playback only. The class sheet compares the same weapon before contact, with and without Favor, and a mark after refreshable state has settled. The outcome sheet isolates renderer inputs at 110 ms, not a claim that every outcome is valid for that actor.

![Ordinary attack, Sneak Attack and Hunter mark](classes.png)

![Native outcomes in a dense, dark scene](outcomes.png)

The first mark overlapped health labels. It now sits by the shoulder. Five simultaneous full fire plumes hid silhouettes; multi-target receipts now use fewer sparks and compact plumes. A small heal now has a rising cross, a save a chevron, a miss two offset streaks and absorption inward fragments. None require changing the source artwork.

## Reproduce

Use Node 24 from the repository root with dependencies and Playwright Chromium installed. In development, open `/mesa-local/gm?spellfx=3d`, enable Diorama, and open the player display. Preview controls stay local. Confirm actual actions in the GM inspector to exercise state changes.

```sh
node --import tsx scripts/spellcraft-coverage.ts --check
npm run test:integration
npm test -- --maxWorkers=4
VAGABOND_E2E_PORT=4836 SPELL_MATRIX=1 SPELL_CAPTURES=1 npx playwright test gm-spell-ink -g 'Portal never|committed GM|Hunter and Virtuoso|confirmed Sneak|dark battlefield|spatial spell|native spell' --workers=1 --trace off --output=/tmp/spellcraft-final
npm run build
node --import tsx scripts/measure-spellcraft.mjs /tmp/spellcraft-benchmark
```

The calculator and public transport test checks 1,620 estimates, 900 legal combinations across nine deliveries, 6,048 projected packets and 252 suppressed packets. The browser suite resolves 100 Remote spell/mode combinations (96 visible, four silent), samples all nine preview geometries, and replays the catalog in separate native views. It also exercises a private Portal, persistent marks, a reported performance, a normal vs qualifying hit, a real drag and keyboard return during a dense encounter, 10,000 requested missiles, reduced motion, local disablement and a phone viewport. The replay and outcome probes deliberately inject receipts; the Hunter and Virtuoso test uses the real UI and broadcast. This is not an end-to-end test of every calculator permutation.

## Performance

Apple M3 Pro, macOS, Chromium 159.0.8154.6 with Metal, 1490 x 1090 viewport, production Vite preview. Six combatants in a lit interior. Two windows each receive 30 alternating Burn/Zap casts at about 350 ms intervals, every third cast targeting five participants. Both windows saw all 30 active samples. Times are milliseconds. Input is synthetic pointer dispatch to next animation frame, not physical input-to-display latency. Heap samples are MiB before and after, without forced garbage collection.

| Build / window | Frames p50 / p95 / p99 | Frames >33.4 | Input p50 / p95 / p99 | Long tasks | Heap |
| --- | --- | --- | --- | --- | --- |
| Baseline GM | 16.7 / 16.7 / 16.8 | 1/627 | 8.5 / 13.1 / 26.5 | 1 | 91 to 104 |
| Candidate GM | 16.7 / 16.8 / 16.8 | 0/629 | 7.2 / 11.0 / 13.9 | 0 | 92 to 90 |
| Baseline player | 16.7 / 16.8 / 16.8 | 0/629 | 8.6 / 10.6 / 11.1 | 0 | 87 to 94 |
| Candidate player | 16.7 / 16.7 / 16.8 | 0/630 | 9.0 / 11.6 / 17.7 | 0 | 94 to 88 |

[Baseline samples](before-metrics.json) and [candidate samples](after-metrics.json) accompany the paired frames. A follow-up production run after cue refinement measured 16.7 ms p95 in each view, no long tasks, and input p95 of 10.7/9.7 ms. The player input tail varied across runs. These short samples do not establish leak freedom, low-end hardware performance or network latency. Long-session, outdoor and full rotation coverage, exhaustive item-specific activation and migration of older DOM-only browser assertions remain outside the verified set. The retired atlas is not rendered; historic offline art review tools still reference it.

## Authoring

1. Start with the rule ID and the exact committed transition. Add the visual ID in `gm-combat-effect.ts` and a `signatures` entry in `battlefield/spellcraft.ts`: `[palette, gather, release, strandCount, signedSpin]`. For example, `['grove','helix','rays',5,1]` winds five green strands inward and unwinds as rays. Choose a distinct silhouette as well as a color. Add a motif in `Spells3D.signature` only if existing geometry cannot express it.
2. Produce outcome facts in `planStrike` or the confirmed action planner. Keep each distinct target result separate. Do not derive healing, weakness, death or benefit activation from a spell name or a life bar. Use `stageArea` for one field plus recipient receipts. Keep glyph preparation separate from discharge.
3. Whitelist public evidence in `projectImpact` and check it in `acceptsImpact`. Do not serialize inventory IDs, private targets, rolls or undisclosed HP. Queue once against the exact committed snapshot. For ongoing state, project an authorized flag, rebuild it in `Effects.sync`, and anchor it from the current pose each frame. Never replay one-shots on hydration.
4. Compose geometry through `shape`, `ring`, `core` and the existing world light. Use elapsed phase and seeded noise, not a timer per particle. The non-pickable shared mesh caps at 2,048 instances. Keep low quality, reduced motion, off, interrupted casts and removed actors in the test cases. Do not paint onto character frames or change materials.
5. Update the coverage generator, regenerate with `node --import tsx scripts/spellcraft-coverage.ts`, then run the checks above. Compare a positive receipt to a normal control at the same timestamp in both windows.