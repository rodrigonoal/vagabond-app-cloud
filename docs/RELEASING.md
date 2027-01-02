# Releasing

Versions use Semantic Versioning. The package manifest is the current version source; minor release names are stored in `release-names.json`. Patches keep their minor release name. `CHANGELOG.md` records user-visible changes.

Commands:

```sh
npm run release:status
npm run release:minor -- --dry-run
npm run release:minor
npm run release:preview
npm run release:publish
npm run release:rollback -- --dry-run
```

Release preparation (`patch`, `minor`, or `major`) runs from a clean `develop` checkout, updates the application version and changelog, and pushes the version commit. It recommends the level from Conventional Commit subjects; the developer chooses the command explicitly. Minor releases receive a class name from `release-names.json`. Major releases use `major-release-names.json`.

`release:preview` also runs lint, type checks, the quick regression suite, a production build and the character-header browser smoke test. It merges development into `qa`, then removes development documentation, assistant configuration, authoring assets and authoring scripts from the release tree. It retains the application build scripts, CI checks, account operations CLI, deployment configuration, direct-release tracker, version-name tables and test fixtures needed for QA and the in-app release label. It also removes development-only package commands and rewrites the release-branch README to remove links into development documentation. The release tree retains the spell matrix, bestiary material inventory and Ruinous League content register as test inputs. The preview command rebuilds the filtered tree and runs all three dependent suites before pushing to `qa`. Vercel skips `develop` and deploys `qa` as a preview; `master` uses the same filtered tree for production.

`release:publish` verifies the protected QA site shows the candidate version, fast-forwards `master` to QA, then verifies that the production site shows the same version. Only after the production alias passes does it push the immutable version tag and create the GitHub Release. It requires a GitHub credential with repository Contents write access (`GITHUB_TOKEN` or `GH_TOKEN`; a stored Git Credential Manager credential also works), Node 24, and the Chromium browser installed with `npx playwright install chromium`. Create a Vercel **Protection Bypass for Automation** secret for the project and store it outside Git as `VERCEL_AUTOMATION_BYPASS_SECRET` in `.env.release.local` or the process environment. Keep preview deployment protection enabled.

Rollback points production at the previous immutable stable tag using an explicit `--force-with-lease`, then waits for the production alias to show that version. It does not delete release tags or GitHub Releases. Dry runs print the target and proposed changes without mutating refs or files.

GitHub Actions checks commit messages, lint, types and unit tests on `develop`, `qa` and `master`. It builds `develop` and pull request revisions; on pushes to `qa` and `master`, Vercel's deployment build is the build gate, so Actions does not repeat it. QA and production pushes also run the Chromium sheet smoke test. Documentation-only changes skip Actions and Vercel builds. No pull request or approval is required for direct pushes.

For an emergency direct push to `master`, include the new SemVer in the root package manifest and lockfile, a matching named entry in `CHANGELOG.md`, and push the Conventional Commit. `node scripts/release-direct.mjs --dry-run` previews the tracking action. After Vercel deploys that version, the production workflow verifies its release label, creates the immutable tag and publishes the GitHub Release. Normal releases promoted from `qa` are detected by matching commit SHA and remain handled by `release:publish`, avoiding duplicate tags.
