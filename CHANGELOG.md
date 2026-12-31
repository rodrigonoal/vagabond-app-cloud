# Changelog

## v1.6.0 — Paladin
### Added
- let players replace retired spells and perks when importing a character
- apply Alpha 6 rules to the sheet, GM Desk and Ruinous League

## v1.5.1 — Monk
### Added
- announce public turns without exposing GM selection
### Fixed
- contain campaign panel failures and retry interrupted loads
- recover live boards in 2D and report actual player draws
- draw the Rage ring on the floor beneath the character

## v1.5.0 — Monk
### Added
- distinguish armored contact from damage with a single recoil
- synchronize frost and fire fronts with confirmed contact
- clarify public spell areas and animate deliberate reveals
### Fixed
- show spell guides in the standard player window
- recognize explicit visibility changes in marker edits
### Performance
- prepare spell shaders and remove frost wave stalls

## v1.4.8 — Fighter
### Fixed
- show distinct check, damage and healing sums in the 3D tray
- keep the exposed arm at rest when grappling or wielding a creature

## v1.4.7 — Fighter
### Fixed
- track moving recipients and cover the full silhouette during form changes
- preserve contact across missed frames and clarify short steps
- time recoil to confirmed loss and animate resolved breath cones and form swaps
- reconcile Rage, active Hex and prepared breath on rendered actors
- flush the complete actor batch and restore independent idle frames
### Performance
- reuse idle shadows and batch layout reads during selection and movement

## v1.4.6 — Fighter
### Fixed
- enlarge combat controls and keep phone confirmation visible
- localize disconnected player and startup messages
- clarify selected controls, numeric errors and English portrait labels
- preserve tab language, offline guides and keyboard focus
- keep map targeting, roll correction and dice controls reachable
- preselect the only legal attack target and simplify resolution
- follow the shared language in player controls
- cancel interrupted box selection before a late drop

## v1.4.5 — Fighter
### Performance
- batch cards and shadows with shelf atlas and instanced relief/halos
### Maintenance
- remove video exports and use stills for visual checks

## v1.4.4 — Fighter
### Fixed
- block walks through solid obstacles even when turn tracking is off
- move a clicked character with the arrow keys in both map views
### Artwork
- scale ordinary animals and their shadows relative to people on the map

## v1.4.3 — Fighter
### Fixed
- move a clicked character with the arrow keys in both map views

## v1.4.2 — Fighter
### Fixed
- occlude flames, light sprite silhouettes and carry water beneath bridges
- extend weather and scenery fade across both viewports

## v1.4.1 — Fighter
### Fixed
- extend weather and scenery fade across both viewports

## v1.4.0 — Fighter
### Added
- point at targets for attacks and Hex, share spell areas and report Hit, Miss or Crit
### Fixed
- blend scenery, align firelight and stairs, and show bubbles for drowned enemies

## v1.3.0 — Druid
### Added
- Roll silent 3D dice from the player sheet, with light and dark themes, reduced motion and a skip option. Quick rolls remain the default.
- Reopen a failed GM map with fewer effects or recover the previous local session when a save is unreadable.
### Improved
- Render the tactical map, illustrated sprites, light and weather in Three.js. The GM can manage environment and atmosphere together.
- Keep the player presentation in sync through scene changes and interrupted connections.
### Fixed
- Cancel interrupted drags without moving a token or spending movement. Keep two-handed grips anchored when requested.
- Keep delayed roll results with the correct hero and reuse the original request when checking an uncertain roll.

## v1.2.0 — Cleric
### Added
- integrate Marionette and GM rendering work
### Fixed
- attach two-handed melee grips to wrists
- anchor two-handed grips across ancestries

## v1.1.4 — Bard
### Fixed
- close identity pool after database outage

## v1.1.3 — Bard
### Fixed
- support shallow checkout tracking

## v1.1.2 — Bard

### Improved

- Release checks now report branch and version differences and prioritize breaking changes correctly.
- Direct production releases receive immutable version tags after the deployed version is verified.
- Documentation-only and test-only updates skip unnecessary application builds.

## v1.1.1 — Bard

### Improved

- Release branches now keep development artwork and authoring tools out of production while preserving their build and test requirements.
- Automated validation no longer depends on development research documents for test fixtures.

## v1.0.0 — Barbarian

Initial stable baseline for the Vagabond Codex application.

### Included

- Character creation, advancement, play sheet, inventory, spells and combat calculations.
- Bestiary, GM Desk, tactical maps, dioramas, player presentation and offline play.
- Cloud accounts, persistence, import/export and Ruinous League content.

## v1.1.0 — Bard

### Added

- Added the version, release name and deployment channel to the existing About section.
