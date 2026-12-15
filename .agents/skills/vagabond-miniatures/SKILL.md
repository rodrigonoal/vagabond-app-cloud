---
name: vagabond-miniatures
description: Guide illustration, fitting and visual QA for Vagabond Codex player miniatures. Use when reviewing, creating or changing player heads, beards, hair, markings, outfits, armor, recoloring masks, accessories or their appearance in the portrait editor and on tactical or Diorama maps.
---

# Vagabond player miniatures

Use the project art director. Read `AGENTS.md`, `docs/sprite-studies/production/workflow.md` and its provenance report. An investigation stays read-only. Work on one ancestry through acceptance before starting another.

## Start with the map

Open the approved C study, original ancestry PNG, its archived prompt, the appropriate illustrated masters, Dwarf and Orc sheets and accepted gallery. Capture the saved choice in both directions. Compare the raw component, native indexed plate, composed portrait and map canvas. Name the first stage showing the defect and preserve the stages that work.

Use the existing proportions, pose, anatomy, limited colors and silhouette. Judge at reset zoom before magnifying. Preserve intentional hidden eyes. Prefer fewer, larger color shapes. Keep hair highlights in clusters, fur and scales in patches, feathers overlapping, stone in planes and cloth in broad folds. Keep leather muted and warm. Restrict sharp metal reflections to existing lit edges. Leave motion alone unless explicitly requested.

## Fit the drawing

Use the imagegen skill and integrated generator for new illustrated parts. Save transparent masters, reference paths and exact prompts beside the recipes. Extract with the offline packer, never a drawing script. Preserve slots and save IDs. Use measured landmarks from the chosen face, including alternate horns and hairstyles.

- Check every jaw against every supported beard and collar. Follow the shorter far cheek and the slope of the near cheek. Keep the smile and any fang entirely exposed on short cuts and covered together on integrated moustaches. Check clearance from each iris. Preserve integral Dwarf heads.
- Choose markings that identify the ancestry. Prefer an existing ear, muzzle, scale or feather plane when it reads better than a small cheek detail. Check exposed skin, the actual shape after masking and hidden hairlines. Keep earrings on visible ears or a deliberate lock and check equipment occlusion. Verify the patch on every visible iris. Compare the actual selected head with the editor thumbnail.
- Trace a fabric panel, sash, collar, scarf or broad hem on the isolated garment. Keep buckles, pins, fasteners, anatomy and unrelated edges fixed. Test Original and contrasting swatches with both hands resting and raised. Follow each material into hidden underlays. Preserve undyed saves.

## Verify and record

Follow the commands and release checklist in the workflow. Review all source indices and mask boundaries. Run `node scripts/player-art/masks.mjs <ancestry>` and inspect each detached color against the original. Correct material keys only where justified. Check the full palette cross product, all compatible heads, beards, gear and seeded stress cases. Inspect equal-size before and after pairs with light and dark skin, clothing and hair.

Use real portrait controls, save and reopen the portrait, then compare the same character on the tactical map and in Diorama where available. Include a tavern, snow and a dark cave. Report any unavailable checks explicitly. Record the source, evidence, tests and decision in production. Review the full catalog twice, west then east, after the last correction. Restart both passes after a defect. Update hashes only for accepted results.
