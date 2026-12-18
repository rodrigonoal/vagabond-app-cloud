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

`release:preview` must run from a clean `develop` checkout. It runs lint, type checks, the quick regression suite, a production build and the character-header browser smoke test. It then fast-forwards and merges development into `qa`, removes agent instructions and source galleries from the release tree, rebuilds, and pushes the preview branch. Vercel skips `develop` and deploys `qa` as a preview.

Version commands show the proposed version and changes in dry-run mode. Production version bumping and rollback still require an explicit release operation; verify the QA deployment before promoting a release to `master`. Vercel automatically deploys the production branch. Publish a GitHub Release only after the production deployment is ready.
