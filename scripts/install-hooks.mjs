import { execFileSync } from 'node:child_process'

execFileSync('git', ['config', '--local', 'core.hooksPath', '.githooks'], { stdio: 'inherit' })
console.log('Conventional Commit validation is enabled for this checkout.')
