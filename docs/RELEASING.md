# Releasing

Versions use Semantic Versioning. The package manifest is the current version source; minor release names are stored in `release-names.json`. Patches keep their minor release name. `CHANGELOG.md` records user-visible changes.

Commands:

```sh
npm run release:status
npm run release:preview -- --dry-run
npm run release:patch -- --dry-run
npm run release:minor -- --dry-run
npm run release:major -- --dry-run
```

The release command currently reports status and previews version increments only. Publishing remains disabled until CI validation, branch promotion, Vercel deployment, Git tags and GitHub Releases are configured. Never treat a dry run as publication. Rollback requires selecting and validating a known-good production revision; it is deliberately not automatic.
