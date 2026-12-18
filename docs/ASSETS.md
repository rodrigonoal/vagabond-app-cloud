# Artwork and assets

## Runtime artwork

Assets required by the shipped application live with their consumers under `apps/web/src/art`, `apps/web/public`, or the runtime data packages. Keep runtime encounter data under `apps/web/src/data`; do not import application data from research folders.

## Development sources

Editable masters, prompts, provenance, sprite studies, comparison galleries and authoring instructions live on `develop` under `docs/sprite-studies/production`. The `qa` and `master` branches omit this source archive. The Vercel release build uses the runtime assets already in the application tree.

Read `docs/sprite-studies/production/workflow.md` before producing or reviewing player miniature artwork. Use the `vagabond_art_director` project agent and its `.codex` configuration. For dioramas, follow the relevant environment skill in `.agents/skills/` and use the approved illustrated source masters. Do not replace reviewed artwork with generated geometric approximations.

Artwork scripts and their independent dependencies are under `scripts/player-art/`; run `npm ci --prefix scripts/player-art` before using them on a fresh machine. Commands and review requirements are documented in the production workflow. Keep generated screenshots and reports out of commits unless they are deliberate, documented review evidence.

## Large files

Runtime PNGs and approved editable masters are currently stored directly in Git. Git LFS is not configured; review storage and bandwidth costs before introducing it. Do not add PDFs, test reports, temporary screenshots, `node_modules`, or generated bundles to the repository.
