import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isDocumentationOnlyChange } from './deployment-policy.mjs'
import { changelogEntry, releaseNameFor } from './release-policy.mjs'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const names = JSON.parse(readFileSync(new URL('../release-names.json', import.meta.url), 'utf8'))
const majorNames = JSON.parse(readFileSync(new URL('../major-release-names.json', import.meta.url), 'utf8'))
const config = JSON.parse(readFileSync(new URL('../release-config.json', import.meta.url), 'utf8'))
const version = manifest.version
const name = releaseNameFor(version, names, majorNames)
const tag = `v${version}`
const dryRun = process.argv.includes('--dry-run')
const run = (command, args, options = {}) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }).trim()

if (process.env.GITHUB_REF !== 'refs/heads/master') throw new Error('Direct-release tracking runs only for pushes to master.')
if (!name) throw new Error(`Invalid or unnamed application version: ${version}.`)

run('git', ['fetch', 'origin', 'qa', '--quiet'])
const qa = run('git', ['rev-parse', 'FETCH_HEAD'])
run('git', ['fetch', 'origin', '--tags', '--quiet'])
const head = run('git', ['rev-parse', 'HEAD'])
if (head === qa) {
  console.log(`Master matches the promoted QA revision; release:publish owns ${tag}.`)
  process.exit(0)
}
if (process.env.GITHUB_EVENT_PATH) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
  const changedPaths = (event.commits ?? []).flatMap((commit) => [...(commit.added ?? []), ...(commit.modified ?? []), ...(commit.removed ?? [])])
  if (isDocumentationOnlyChange(changedPaths)) {
    console.log('The production push changed only documentation, development materials, or tests; no application release is needed.')
    process.exit(0)
  }
}
const changelog = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8')
const notes = changelogEntry(changelog, version, name)
if (!notes) throw new Error(`Add a non-empty ${tag} — ${name} entry to CHANGELOG.md before pushing a direct production release.`)

const existingSha = (() => {
  try { return run('git', ['rev-parse', `${tag}^{commit}`]) } catch { return undefined }
})()
if (existingSha && existingSha !== head) {
  throw new Error(`${tag} already points to ${existingSha}; direct production pushes must bump package.json and add a new changelog entry.`)
}

if (dryRun) {
  console.log(`Dry run: after Vercel confirms ${version} · ${name} · Production, tag ${tag} and create its GitHub Release.`)
  process.exit(0)
}
const token = process.env.GITHUB_TOKEN
if (!token) throw new Error('GITHUB_TOKEN is required to create direct-production release metadata.')

console.log(`Verifying direct production release ${tag} — ${name}.`)
execFileSync(process.execPath, [fileURLToPath(new URL('./verify-deployment.mjs', import.meta.url)), config.productionUrl, version, name, 'Production'], { stdio: 'inherit' })

if (!existingSha) {
  execFileSync('git', ['tag', '-a', tag, '-m', `Vagabond Codex ${tag} — ${name}`], { stdio: 'inherit' })
  execFileSync('git', ['push', 'origin', tag], { stdio: 'inherit' })
}

const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }
const releaseUrl = `https://api.github.com/repos/${config.githubRepository}/releases/tags/${tag}`
const existingRelease = await fetch(releaseUrl, { headers })
if (existingRelease.ok) {
  console.log(`${tag} already has a GitHub Release.`)
  process.exit(0)
}
if (existingRelease.status !== 404) throw new Error(`GitHub Release lookup failed (${existingRelease.status}): ${await existingRelease.text()}`)

const response = await fetch(`https://api.github.com/repos/${config.githubRepository}/releases`, {
  method: 'POST',
  headers,
  body: JSON.stringify({ tag_name: tag, target_commitish: 'master', name: `Vagabond Codex ${tag} — ${name}`, body: notes, draft: false, prerelease: false }),
})
if (!response.ok) throw new Error(`GitHub Release creation failed (${response.status}): ${await response.text()}`)
console.log(`Published ${tag} — ${name}: ${(await response.json()).html_url}`)
