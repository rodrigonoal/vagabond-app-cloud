import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const names = JSON.parse(readFileSync(new URL('../release-names.json', import.meta.url), 'utf8'))
const action = process.argv[2] ?? 'status'
const dryRun = process.argv.includes('--dry-run') || action === 'status'
const run = (command, args) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const version = manifest.version
const [major, minor, patch] = version.split('.').map(Number)
const name = names[String(minor)] ?? 'Unassigned'

if (action === 'status') {
  const branch = run('git', ['branch', '--show-current'])
  const commits = run('git', ['log', '-5', '--pretty=format:%h %s'])
  console.log(`Vagabond Codex v${version} — ${name}\nBranch: ${branch}\nRecent changes:\n${commits}`)
  console.log(`\nSuggested: ${run('git', ['log', '-20', '--pretty=format:%s']).split('\n').some((s) => s.startsWith('feat')) ? 'minor' : 'patch'}`)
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
const target = action === 'preview' ? 'full-stack' : action === 'rollback' ? 'previous stable (manual selection required)' : 'master'
console.log(`Current: v${version} — ${name}\nProposed: ${action === 'preview' || action === 'rollback' ? 'unchanged' : `v${next} — ${nextName}`}\nTarget: ${target}\nDry run: ${dryRun}`)
console.log('Changes:\n' + run('git', ['log', '--oneline', '-10']))
if (action === 'preview' || action === 'rollback') {
  console.error('This operation requires an explicit reviewed promotion/rollback target; no changes made.')
  process.exitCode = 2
} else if (!dryRun) {
  console.error('Publication is intentionally blocked until release validation and deployment integration are configured. Use --dry-run to inspect.')
  process.exitCode = 2
}
