import { execFileSync, execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { prependChangelogEntry, recommendRelease, releaseNameFor } from './release-policy.mjs'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const names = JSON.parse(readFileSync(new URL('../release-names.json', import.meta.url), 'utf8'))
const majorNames = JSON.parse(readFileSync(new URL('../major-release-names.json', import.meta.url), 'utf8'))
const releaseConfig = JSON.parse(readFileSync(new URL('../release-config.json', import.meta.url), 'utf8'))
const action = process.argv[2] ?? 'status'
const dryRun = process.argv.includes('--dry-run') || process.env.npm_config_dry_run === 'true' || action === 'status'
const run = (command, args, options = {}) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }).trim()
const version = manifest.version
const [major, minor, patch] = version.split('.').map(Number)
const releaseName = (value) => releaseNameFor(value, names, majorNames) ?? 'Unassigned'
const name = releaseName(version)

if (action === 'status') {
  const branch = run('git', ['branch', '--show-current'])
  const commits = run('git', ['log', '-5', '--pretty=format:%h %s'])
  const branches = ['develop', 'qa', 'master']
  console.log(`Vagabond Codex v${version} — ${name}\nBranch: ${branch}\nRecent changes:\n${commits}`)
  try {
    run('git', ['fetch', 'origin', '--quiet'])
  } catch {
    console.log('\nCould not refresh origin; branch differences use cached remote-tracking refs.')
  }
  console.log('\nBranch versions and differences:')
  for (const target of branches) {
    const ref = `origin/${target}`
    try {
      const revision = run('git', ['rev-parse', '--verify', ref])
      const remoteManifest = JSON.parse(run('git', ['show', `${ref}:package.json`]))
      const [ahead, behind] = run('git', ['rev-list', '--left-right', '--count', 'HEAD...'+revision]).split(/\s+/u).map(Number)
      console.log(`  ${target}: v${remoteManifest.version}; current branch is ${ahead} ahead, ${behind} behind ${ref}`)
    } catch {
      console.log(`  ${target}: ${ref} is unavailable; run git fetch origin`)
    }
  }
  const baseline = run('git', ['rev-parse', '--verify', 'origin/master'])
  const changes = run('git', ['log', '--format=%B', `${baseline}..HEAD`]).split('\n\n')
  const suggested = recommendRelease(changes)
  const proposed = suggested === 'major' ? `${major + 1}.0.0` : suggested === 'minor' ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`
  const proposedName = releaseName(proposed)
  console.log(`\nRecommended: ${suggested}\nProposed: v${proposed} — ${proposedName}`)
  process.exit(0)
}

if (!['preview', 'publish', 'patch', 'minor', 'major', 'rollback'].includes(action)) {
  console.error('Usage: npm run release:{status|preview|publish|patch|minor|major|rollback} [-- --dry-run]')
  process.exit(2)
}

const next = action === 'patch' ? `${major}.${minor}.${patch + 1}`
  : action === 'minor' ? `${major}.${minor + 1}.0`
    : action === 'major' ? `${major + 1}.0.0` : version
const nextName = action === 'major' ? majorNames[String(major + 1)] : names[String(minor + (action === 'minor' ? 1 : 0))] ?? name
const target = action === 'preview' ? 'qa' : action === 'rollback' || action === 'publish' ? 'master' : 'develop'
console.log(`Current: v${version} — ${name}\nProposed: ${action === 'preview' || action === 'publish' || action === 'rollback' ? 'unchanged' : `v${next} — ${nextName}`}\nTarget: ${target}\nDry run: ${dryRun}`)
console.log('Changes:\n' + run('git', ['log', '--oneline', '-10']))

if (dryRun && action !== 'rollback') process.exit(0)
const verifyDeployment = (url, expectedVersion, releaseName, channel) => {
  execFileSync(process.execPath, [fileURLToPath(new URL('./verify-deployment.mjs', import.meta.url)), url, expectedVersion, releaseName, channel], { stdio: 'inherit' })
}
const ensureCleanDevelop = () => {
  if (run('git', ['branch', '--show-current']) !== 'develop') throw new Error('Run this command from develop.')
  if (run('git', ['status', '--porcelain'])) throw new Error('Commit or discard working-tree changes first.')
}
const githubToken = () => {
  if (process.env.GITHUB_TOKEN || process.env.GH_TOKEN) return process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  const credentials = execFileSync('git', ['credential', 'fill'], { encoding: 'utf8', input: 'protocol=https\nhost=github.com\n\n', stdio: ['pipe', 'pipe', 'ignore'] })
  return credentials.split(/\r?\n/u).find((line) => line.startsWith('password='))?.slice('password='.length)
}

if (action === 'patch' || action === 'minor' || action === 'major') {
  ensureCleanDevelop()
  const proposed = action === 'patch' ? `${major}.${minor}.${patch + 1}` : action === 'minor' ? `${major}.${minor + 1}.0` : `${major + 1}.0.0`
  const proposedName = action === 'major' ? majorNames[String(major + 1)] : names[String(minor + (action === 'minor' ? 1 : 0))] ?? name
  if (!proposedName) throw new Error(`No release name is configured for v${proposed}.`)
  execFileSync('git', ['fetch', 'origin', 'qa'], { stdio: 'inherit' })
  const lastPromotionParents = run('git', ['log', '-1', '--merges', '--format=%P', 'origin/qa']).split(' ')
  const promotedDevelop = lastPromotionParents[1]
  if (!promotedDevelop) throw new Error('QA has no recorded promotion merge. Promote develop to QA before preparing another version.')
  execFileSync('git', ['merge-base', '--is-ancestor', promotedDevelop, 'develop'], { stdio: 'ignore' })
  const packageData = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const lockData = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))
  packageData.version = proposed
  lockData.version = proposed
  lockData.packages[''].version = proposed
  const subjects = run('git', ['log', 'origin/master..develop', '--pretty=format:%s']).split('\n')
  const groups = new Map([['Added', []], ['Improved', []], ['Fixed', []], ['Artwork', []], ['Performance', []], ['Breaking changes', []], ['Maintenance', []]])
  for (const subject of subjects) {
    const match = /^(feat|fix|art|perf|refactor|style|BREAKING CHANGE|chore)(?:\([^)]*\))?!?: (.+)$/u.exec(subject)
    if (!match) continue
    const section = match[1] === 'feat' ? 'Added' : match[1] === 'fix' ? 'Fixed' : match[1] === 'art' ? 'Artwork' : match[1] === 'perf' ? 'Performance' : match[1] === 'chore' ? 'Maintenance' : match[1] === 'BREAKING CHANGE' || /!:/u.test(subject) ? 'Breaking changes' : 'Improved'
    groups.get(section).push(match[2])
  }
  const entry = [`## v${proposed} — ${proposedName}`, ...[...groups].filter(([, items]) => items.length).flatMap(([heading, items]) => [`### ${heading}`, ...items.map((item) => `- ${item}`)]), ''].join('\n')
  const changelog = prependChangelogEntry(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'), entry)
  console.log(`Preparing v${proposed} — ${proposedName} on develop. Changes:\n${entry}`)
  if (dryRun) process.exit(0)
  writeFileSync(new URL('../package.json', import.meta.url), `${JSON.stringify(packageData, null, 2)}\n`)
  writeFileSync(new URL('../package-lock.json', import.meta.url), `${JSON.stringify(lockData, null, 2)}\n`)
  writeFileSync(new URL('../CHANGELOG.md', import.meta.url), changelog)
  execFileSync('git', ['add', 'package.json', 'package-lock.json', 'CHANGELOG.md'], { stdio: 'inherit' })
  execFileSync('git', ['commit', '-m', `build(release): prepare v${proposed} ${proposedName}`], { stdio: 'inherit' })
  execFileSync('git', ['push', 'origin', 'develop'], { stdio: 'inherit' })
  console.log('Version prepared. Run release:preview, verify QA, then release:publish.')
  process.exit(0)
}

if (action === 'publish') {
  ensureCleanDevelop()
  const token = githubToken()
  if (!token) throw new Error('Set GITHUB_TOKEN with repository Contents: write permission before publishing.')
  execFileSync('git', ['fetch', 'origin', '--tags'], { stdio: 'inherit' })
  const candidate = JSON.parse(run('git', ['show', 'origin/qa:package.json']))
  const candidateName = releaseName(candidate.version)
  const current = JSON.parse(run('git', ['show', 'origin/master:package.json']))
  const qaRef = run('git', ['rev-parse', 'origin/qa'])
  if (candidate.version !== version) throw new Error(`QA is v${candidate.version}; develop is v${version}. Promote the current develop revision first.`)
  if (candidate.version === current.version) throw new Error(`QA and master are already v${current.version}.`)
  if (!run('git', ['merge-base', '--is-ancestor', 'origin/master', 'origin/qa']).length && run('git', ['rev-parse', 'origin/master']) === qaRef) throw new Error('QA is already the production revision.')
  console.log(`Verifying QA v${candidate.version} — ${candidateName} before production promotion.`)
  verifyDeployment(releaseConfig.previewUrl, candidate.version, candidateName, 'Preview')
  execFileSync('git', ['push', 'origin', 'origin/qa:refs/heads/master'], { stdio: 'inherit' })
  verifyDeployment(releaseConfig.productionUrl, candidate.version, candidateName, 'Production')
  const tag = `v${candidate.version}`
  if (run('git', ['tag', '--list', tag])) throw new Error(`${tag} already exists; published tags are immutable.`)
  execFileSync('git', ['tag', '-a', tag, qaRef, '-m', `Vagabond Codex ${tag} — ${candidateName}`], { stdio: 'inherit' })
  execFileSync('git', ['push', 'origin', tag], { stdio: 'inherit' })
  const notes = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split(`## ${tag} — ${candidateName}`)[1]?.split('\n## ')[0]?.trim() ?? `Vagabond Codex ${tag} — ${candidateName}`
  const response = await fetch(`https://api.github.com/repos/${releaseConfig.githubRepository}/releases`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
    body: JSON.stringify({ tag_name: tag, target_commitish: 'master', name: `Vagabond Codex ${tag} — ${candidateName}`, body: notes, draft: false, prerelease: false }),
  })
  if (!response.ok) throw new Error(`GitHub Release creation failed (${response.status}): ${await response.text()}`)
  console.log(`Published ${tag} — ${candidateName}: ${(await response.json()).html_url}`)
  process.exit(0)
}

if (action === 'rollback') {
  ensureCleanDevelop()
  execFileSync('git', ['fetch', 'origin', '--tags'], { stdio: 'inherit' })
  const tags = run('git', ['tag', '--list', 'v[0-9]*', '--sort=-version:refname']).split('\n').filter(Boolean)
  const previous = tags[1]
  if (!previous) throw new Error('There is no earlier stable tag to roll back to.')
  const targetSha = run('git', ['rev-parse', previous])
  console.log(`Rollback target: ${previous} (${targetSha}). Production will be verified after deployment.`)
  if (dryRun) process.exit(0)
  const currentSha = run('git', ['ls-remote', 'origin', 'refs/heads/master']).split('\t')[0]
  execFileSync('git', ['push', `--force-with-lease=refs/heads/master:${currentSha}`, 'origin', `${targetSha}:refs/heads/master`], { stdio: 'inherit' })
  const previousManifest = JSON.parse(run('git', ['show', `${previous}:package.json`]))
  const previousName = releaseName(previousManifest.version)
  verifyDeployment(releaseConfig.productionUrl, previousManifest.version, previousName, 'Production')
  console.log(`Production restored to ${previous}. Release tags remain immutable.`)
  process.exit(0)
}

if (run('git', ['branch', '--show-current']) !== 'develop') {
  console.error('Run release:preview from develop.')
  process.exit(2)
}
if (run('git', ['status', '--porcelain'])) {
  console.error('Commit or discard working-tree changes before preview promotion.')
  process.exit(2)
}

const validate = (script) => {
  console.log(`\n> npm run ${script}`)
  execSync(`npm run ${script}`, { stdio: 'inherit' })
}
for (const script of ['lint', 'typecheck', 'test:quick', 'build', 'test:e2e']) {
  if (script !== 'test:e2e') validate(script)
  else {
    console.log('\n> Chromium character-sheet smoke test')
    execSync('npx playwright test tests/e2e/character-header.spec.ts', { stdio: 'inherit' })
  }
}

let switched = false
try {
  execFileSync('git', ['push', 'origin', 'develop'], { stdio: 'inherit' })
  execFileSync('git', ['fetch', 'origin', 'qa'], { stdio: 'inherit' })
  execFileSync('git', ['switch', 'qa'], { stdio: 'inherit' })
  switched = true
  execFileSync('git', ['merge', '--ff-only', 'origin/qa'], { stdio: 'inherit' })
  try {
    execFileSync('git', ['merge', '--no-ff', 'develop', '-m', `ci(release): promote v${version} ${name} to qa`], { stdio: 'inherit' })
  } catch (error) {
    const conflicts = run('git', ['diff', '--name-only', '--diff-filter=U']).split('\n').filter(Boolean)
    const disposable = (path) => path.startsWith('docs/') || path.startsWith('scripts/') || path.startsWith('.agents/') || path.startsWith('.codex/') || path.startsWith('.githooks/') || ['AGENTS.md', 'CONTRIBUTING.md'].includes(path)
    const refreshed = (path) => ['README.md', 'package.json', 'package-lock.json', 'release-config.json'].includes(path)
    if (!conflicts.length || conflicts.some((path) => !disposable(path) && !refreshed(path))) throw error
    const remove = conflicts.filter(disposable)
    const update = conflicts.filter(refreshed)
    if (remove.length) execFileSync('git', ['rm', '-r', '--ignore-unmatch', '--', ...remove], { stdio: 'inherit' })
    if (update.length) {
      execFileSync('git', ['checkout', '--theirs', '--', ...update], { stdio: 'inherit' })
      execFileSync('git', ['add', '--', ...update], { stdio: 'inherit' })
    }
    execFileSync('git', ['commit', '--no-edit'], { stdio: 'inherit' })
  }
  execFileSync('git', ['rm', '-r', '--ignore-unmatch', '--', '.agents', '.codex', '.githooks', 'AGENTS.md', 'CONTRIBUTING.md', 'docs', 'scripts'], { stdio: 'inherit' })
  execFileSync('git', ['checkout', 'develop', '--', 'release-config.json', 'scripts/build-api.mjs', 'scripts/check-boundaries.mjs', 'scripts/check-commit-message.mjs', 'scripts/deployment-policy.mjs', 'scripts/manage-accounts.ts', 'scripts/release-direct.mjs', 'scripts/release-policy.mjs', 'scripts/vercel-ignore.mjs', 'scripts/verify-deployment.mjs'], { stdio: 'inherit' })
  // Keep the inputs read by the test suites below in the filtered release tree.
  execFileSync('git', ['checkout', 'develop', '--',
    'scripts/battlefield/spell-matrix.ts',
    'docs/ruinous-league/content.md',
    'docs/sprite-studies/production/combat/vfx/integration/inventory.md',
  ], { stdio: 'inherit' })
  const packagePath = new URL('../package.json', import.meta.url)
  const packageData = JSON.parse(readFileSync(packagePath, 'utf8'))
  for (const command of Object.keys(packageData.scripts)) {
    if (/^(measure(?::|$)|review:surfaces$|release:|hooks:install$)/u.test(command)) delete packageData.scripts[command]
  }
  writeFileSync(packagePath, `${JSON.stringify(packageData, null, 2)}\n`)
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const publicReadme = readme.split(/\r?\n## Desenvolvimento\r?\n/u)[0]
    .replace(/ Consulte os \[padrões de navegação e medições\]\(docs\/navigation-ux\/README\.md\)\./u, '')
    .replace(/\r?\n\[Escopo e decisões atuais\][^\r\n]*/u, '')
    .trimEnd()
  writeFileSync(new URL('../README.md', import.meta.url), `${publicReadme}\n\n[Exemplo de ficha JSON](tests/fixtures/example-hazel.json) · [Licenças incluídas](apps/web/public/licenses/)\n`)
  execFileSync('git', ['add', '--', 'README.md', 'package.json'], { stdio: 'inherit' })
  if (run('git', ['status', '--porcelain'])) {
    execFileSync('git', ['commit', '-m', 'chore(repo): keep release branches free of authoring tools'], { stdio: 'inherit' })
  }
  validate('build')
  execSync('npm test -- --maxWorkers=1 tests/spell-visuals.test.ts tests/battlefield-materials.test.ts tests/ruinous-league-content.test.ts', { stdio: 'inherit' })
  execFileSync('git', ['push', 'origin', 'qa'], { stdio: 'inherit' })
  console.log('\nQA promotion pushed. Vercel deploys the qa branch to the preview alias.')
} catch (error) {
  console.error(`\nPreview promotion failed: ${error.message}`)
  try { execFileSync('git', ['merge', '--abort'], { stdio: 'ignore' }) } catch {}
  try { execFileSync('git', ['reset', '--hard', 'origin/qa'], { stdio: 'ignore' }) } catch {}
  process.exitCode = 1
} finally {
  if (switched) {
    try { execFileSync('git', ['switch', 'develop'], { stdio: 'inherit' }) } catch {}
  }
}
