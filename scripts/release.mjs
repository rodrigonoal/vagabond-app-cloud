import { execFileSync, execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const names = JSON.parse(readFileSync(new URL('../release-names.json', import.meta.url), 'utf8'))
const action = process.argv[2] ?? 'status'
const dryRun = process.argv.includes('--dry-run') || process.env.npm_config_dry_run === 'true' || action === 'status'
const run = (command, args, options = {}) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }).trim()
const version = manifest.version
const [major, minor, patch] = version.split('.').map(Number)
const name = names[String(minor)] ?? 'Unassigned'

if (action === 'status') {
  const branch = run('git', ['branch', '--show-current'])
  const commits = run('git', ['log', '-5', '--pretty=format:%h %s'])
  console.log(`Vagabond Codex v${version} — ${name}\nBranch: ${branch}\nRecent changes:\n${commits}`)
  const recent = run('git', ['log', '-20', '--pretty=format:%s']).split('\n')
  const suggested = recent.some((s) => s.startsWith('feat')) ? 'minor' : recent.some((s) => s.includes('BREAKING CHANGE') || /!:/u.test(s)) ? 'major' : 'patch'
  console.log(`\nSuggested: ${suggested}`)
  process.exit(0)
}

if (!['preview', 'patch', 'minor', 'major', 'rollback'].includes(action)) {
  console.error('Usage: npm run release:{status|preview|patch|minor|major|rollback} [-- --dry-run]')
  process.exit(2)
}

const next = action === 'patch' ? `${major}.${minor}.${patch + 1}`
  : action === 'minor' ? `${major}.${minor + 1}.0`
    : action === 'major' ? `${major + 1}.0.0` : version
const nextName = names[String(action === 'minor' ? minor + 1 : minor)] ?? name
const target = action === 'preview' ? 'qa' : action === 'rollback' ? 'previous stable (manual selection required)' : 'master'
console.log(`Current: v${version} — ${name}\nProposed: ${action === 'preview' || action === 'rollback' ? 'unchanged' : `v${next} — ${nextName}`}\nTarget: ${target}\nDry run: ${dryRun}`)
console.log('Changes:\n' + run('git', ['log', '--oneline', '-10']))

if (dryRun) process.exit(0)
if (action !== 'preview') {
  console.error('Version publication and rollback are not automated yet. No repository changes were made.')
  process.exit(2)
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
  execFileSync('git', ['merge', '--no-ff', 'develop', '-m', `merge(release): promote v${version} ${name} to qa`], { stdio: 'inherit' })
  execFileSync('git', ['rm', '-r', '--ignore-unmatch', '--', '.agents', '.codex', 'docs/sprite-studies', 'AGENTS.md'], { stdio: 'inherit' })
  if (run('git', ['status', '--porcelain'])) {
    execFileSync('git', ['commit', '-m', 'chore(repo): exclude development resources from qa'], { stdio: 'inherit' })
  }
  validate('build')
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
