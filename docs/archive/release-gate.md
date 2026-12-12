# Vagabond Codex release gate

Reviewed on December 11, 2026 against `full-stack-preview` at `b42bd12` and the local verification changes. Vercel reports that both the current Preview and Production deployments were built from this commit. This gate keeps the provisionally accepted UI and game rules.

**Recommendation: GO for deployment of the verified working copy.** The one remaining browser-suite failure was a development-run timing flake. The full affected workflow passed on the compiled production build. Physical-device checks remain listed below.

## Verification runs

- The final unit and integration run passed all 3,674 tests in 37 files. An earlier concurrent run timed out during PGlite setup for the hero database suite. The controlled run completed the same assertions with two workers. TypeScript, the API bundle and the production web build passed.
- All 25 initially reproduced browser failures passed focused reruns. The fixes cover fixtures, obsolete locators, and changed UI or rule expectations. The 25 were reproducible on the original code.
- The first complete browser run passed 350 cases and failed one. The GM confirmation failure also reproduced on three focused reruns. After the fix, the case passed three focused repeats and passed against the final production build in both Chromium and WebKit.
- The complete browser rerun on the final working copy ran all 351 cases. It passed 350, including all 25 legacy cases and the new GM regression. One case timed out and zero were skipped. The raw report is `release-gate-final.json`.
- The final browser run encountered a timing flake in the ancestry-trait matrix. The case visits every preview ancestry and checks it at two widths with a shared 70-second limit. A repeat on the development server passed once and timed out waiting for the first Play heading once. The same complete trait matrix passed in 33.6 seconds against the compiled production app. The assertions and time limits stayed in place.
- Raw local evidence is under [the release audit directory](../ui-review/mobile/). It includes `release-gate-initial.json`, the targeted browser reports, `release-gate-full.json`, `release-gate-unit-final.json`, `release-gate-tactical-compiled.json`, `managed-staging.json`, `production-release-gate.json` and `legacy-local-deployed.json`.

## Legacy failures

All 25 cases reproduced on the released code in the initial targeted run. The table records the first failure and the independent expectations retained when exercising the current workflow.

| # | Case | Classification | Verification and correction |
| --- | --- | --- | --- |
| 1 | Campaign restore through browser, API, database and storage | Obsolete workflow | The trace reached the restored map and then waited for the old inline session notes. The rehearsal opens Notes in Session Tools and explicitly saves the edited cloud HP. The portrait expectation follows the current owner UI. Storage digests and access checks still run. |
| 2 | Metamorfose by Hit Dice | Obsolete assertion | “Cuspir Ácido” appears in both prose and the attack list. The locator now targets the attack term and retains the Hit Dice and marker checks. |
| 3 | Saved spell choices and swaps | Obsolete workflow | English is selected through the current mobile menu. Language, export, reload, and revision equality remain checked. |
| 4 | Bilingual Reference at 320 px | Obsolete assertion | The preview badge and ancestry icon remain required on the same card. The current ancestry search now has a positive and negative filter check. Menu keyboard, focus and route assertions remain. |
| 5 | Starting pack replacement | Obsolete assertion | Armor markers use the shipped light-theme palette. Labels, icon roles, pack costs, and switching remain checked. |
| 6 | Pack weapon archetypes | Fixture assumption | Set the intended Briga training after changing Reason. The case still checks when Armas Brancas, Acuidade, and Briga indicators appear or disappear. |
| 7 | Buying and removing buckets | Fixture assumption | The Basic pack starts with 28,500 copper. Two five-copper buckets debit 10 and removal restores the original balance. Export and quantity checks remain. |
| 8 | Compact portrait picker | Obsolete assertion | Check the current portrait size bounds, square geometry, viewport fit and accessible picker at the audited widths. |
| 9 | Compact GM participant roster | Obsolete assertion | The hero row includes a session XP control. Presence and XP remain visible, HP editing remains in the inspector, and selecting a row opens the tactical panel. |
| 10 | Pinch zoom and marker coordinates | Obsolete workflow | Open compact Map Tools before adding the marker and selecting Pan. The pinch zoom and unchanged marker coordinates remain exact assertions. |
| 11 | Touch drag and removal of a map image | Obsolete workflow | Open compact Map Tools before accessing Background Image. The drag, confirmation, removal, and reload assertions remain. |
| 12 | Touch enemy, marker, ruler and HP | Obsolete workflow | Open the mobile roster and compact Map Tools where required. Keep actual marker coordinates, distance, HP, and area assertions. |
| 13 | Wizard gains a class spell and perk spell | Obsolete assertion | The relative screen position was obsolete. Verify that the selected Teletransporte spell and perk rules are visible, and both are saved in the level advancement. |
| 14 | Legacy custom items and item notes | Obsolete workflow | Tap the item title and open its nested note disclosure. Assert the hand checkbox stays unchanged and preserve exact note content and export assertions across reload and language change. |
| 15 | Manual choices and random casting trinket | Obsolete assertion | Incomplete compact creation hides the disabled Play action. The case still checks that Play is disabled, guidance is visible, and the same result is translated. |
| 16 | Random creation and free training | Obsolete assertion | Match the current capitalization of the same official vision rule. Preserve random pack, loadout, and training checks. |
| 17 | Identity ancestry and class sources | Fixture problem | A requested level leaves base decisions pending. Verify that Dilacerar stays locked, then load a completed level-four character with a Harpy casting skill and require the level-four feature in its class source group. |
| 18 | Dice history loading, filters and expiry | Obsolete workflow | Open the Roll History tab from Session Tools. Explicit requests, filter retention, error recovery, local expiry, and unchanged map dimensions remain checked. |
| 19 | Authenticated dice and local fallback | Obsolete assertion | Verify bottom alignment without requiring equal intrinsic toolbar heights. The first Escape dismisses the active hint and the next closes the roller and restores focus. Exact roll payloads, results and fallback remain checked. |
| 20 | Martial sheet creation, Play and Edit | Obsolete workflow | Scroll each attribute into full view, check the current initials fallback, and open the keyboard-accessible attack details for the property descriptions. Verify keyboard toggling of the retained inventory disclosure and the original export equality. |
| 21 | Reason training and granted skills | Obsolete assertion | Use the shipped free and granted training colors. Preserve filled and spent star state, disabled grants, keyboard access, exact checks, and reload persistence. |
| 22 | Metal variant and alchemical item | Fixture assumption | The default Basic pack costs 1,500 copper. The resulting wealth is 13,500 copper after the same required purchases. Armor, attack damage, alchemy rules and GM approval checks remain. |
| 23 | Hazel gear purchase and export | Fixture assumption | Deduct the same 1,500-copper Basic pack from the old expected balance. The exported 17,500 copper and original purchases, attacks, armor and skills remain checked. |
| 24 | Human perks and Reason | Fixture assumption | The equipped default backpack adds two slots. Assert it is equipped and require 16 slots and the same attribute and training results. |
| 25 | Heavy armor on a mobile Hobbit | Obsolete workflow and assertion | Reopen navigation for the English switch and verify zero combat, crawl and travel movement while restrained in Play. Creation preview, armor, saving throw penalty, and the exported condition remain checked. |

The complete browser run found an additional functional regression at 1366 × 768. The pre-refinement GM masthead fit vertically by allowing 79 px of horizontal document overflow. The responsive masthead removed that overflow and pushed the tactical confirmation below the inspector's visible area. The fix keeps the existing inspector actions at its bottom edge when space runs out. The original no-scroll and map-stability assertions remain and the case also requires zero document overflow.

## Staging and existing data

- The current request handler ran against the managed Supabase PostgreSQL database and private Storage bucket attached to Vercel Preview. Database and Storage project references matched. The test did not require a change to Vercel access settings.
- Three disposable users signed up by invitation and signed in with secure session cookies. The test verified public and private routes, separate sessions, a legacy character import, an HP update, export, and rejection of a stale revision.
- Direct sharing granted the designated GM read-only access. Revocation removed access. A separate account could not view the private character. The campaign exercised owner and co-GM permissions, player membership by username, limited player summaries, legacy desk restoration and reloading, and rejection after removing the co-GM.
- The private map stored and returned identical bytes. Player and removed co-GM requests failed. Sign-out revoked the session. Cleanup removed the test invitations, accounts, heroes, campaign, and map object.
- Local regression coverage includes version 1 and 2 character backups and drafts, advancement records, sheet notes and custom items, version 1 campaign tables, mixed archives with inline maps and a library, legacy ownership and permissions, stale cloud drafts, and existing theme preferences.
- Chromium and WebKit opened a disposable version 1 draft on the live site. After an HP update and reload, each browser stored version 3 and preserved fatigue, conditions, inventory, XP and milestones. The draft stayed in browser storage.
- This used the working-copy API handler with managed staging services. The hosted Preview deployment remained protected. The browser restore rehearsal also runs locally against an isolated database and private Storage fixture.

## Production checks

- The Vercel Git integration tracks `master` for Production and builds `full-stack-preview` for Preview. Both report Ready at `b42bd12`. The project runtime is Node 24, the function is configured for Frankfurt, and `/api/v1` routes to the Vercel function. Preview redirects an anonymous request to Vercel authentication.
- Chromium and WebKit opened the live 320 px character sheet, Player Guide, Reference, and About routes. The title, manifest and icons use Vagabond Codex branding. The nine 1860 × 846 WebP spell-delivery images matched the repository bytes and decoded. Anonymous requests could not open the GM Desk or read hero and campaign APIs. Public authentication configuration returned enabled.

## Physical-device pass

| Device | Manual check |
| --- | --- |
| iOS Safari on a small iPhone | Use the real keyboard in character name, catalog search and authentication. Rotate with a dialog open, return to its trigger, and check bottom controls against the home indicator and browser chrome. |
| Android Chrome on a small phone | Open, filter, inspect and return to a selection with the keyboard open. Exercise Back, portrait and JSON pickers, download and import, and reopen saved data after backgrounding. |
| Both | Tap Play resource and condition controls, roll a large pool, pinch and pan the GM map, and exercise an interrupted connection during a staging cloud save. Check VoiceOver or TalkBack focus through the menu and dialogs. |

The browser runs use emulated input and viewports. No physical-device result is included.
