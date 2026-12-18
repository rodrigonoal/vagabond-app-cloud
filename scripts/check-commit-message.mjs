import { readFileSync } from 'node:fs'

const file = process.argv[2]
if (!file) {
  console.error('Commit message file is required.')
  process.exit(2)
}
const subject = readFileSync(file, 'utf8').split(/\r?\n/u)[0].trim()
const conventional = /^(feat|fix|art|perf|refactor|style|docs|test|build|ci|chore|revert)(\([a-z0-9._/-]+\))?!?: .+/iu
if (/^Merge\b/u.test(subject) || conventional.test(subject)) process.exit(0)
console.error('Use Conventional Commits: type(scope): concise description')
console.error('Supported types: feat, fix, art, perf, refactor, style, docs, test, build, ci, chore, revert.')
process.exit(1)
