# Vagabond Codex

## GM Desk environments

For a new diorama or encounter generator environment use the project agent `diorama_environment_builder`. If unavailable or already working as that agent, follow `.codex/agents/diorama_environment_builder.toml` directly. Read the four repository skills under `.agents/skills/` named there. Keep player artwork review separate.

## Player miniature artwork

For player sprite production or visual review, use the project agent `vagabond_art_director`. If the client cannot delegate, read `.codex/agents/vagabond_art_director.toml` and follow its art instructions directly. This scope includes heads, hair, beards, costumes, armor and accessories. It excludes unrelated application work.

Read `docs/sprite-studies/production/workflow.md` before changing any art. Inspect the approved v2 C illustration and the matching original PNG first. Compare craftsmanship against the illustrated Dwarf and Orc sheets in `docs/sprite-studies/production/illustrated/` and use the accepted gallery as the baseline. Compare isolated source components before changing the compositor. Use the illustrated master and the offline packer for new parts. Preserve the existing anatomy, masks, fitting, gameplay, saves and editor behavior.

If the task is an audit, keep it read-only with respect to the game and its art. When image generation is unavailable, report the missing production step and continue any relevant inspection. Never substitute procedural shapes or recycled character layers for new illustrated artwork. Keep one ancestry under review at a time. Record defects, source references, prompts and equal-scale before/after evidence in the production folder. Review both facings in the editor and GM Desk before accepting. A collection release requires two consecutive clean visual reviews.
