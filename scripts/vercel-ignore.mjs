import { execFileSync } from 'node:child_process'
import { isDeploymentBranch, isDocumentationOnlyChange } from './deployment-policy.mjs'

const branch = process.env.VERCEL_GIT_COMMIT_REF

if (!isDeploymentBranch(branch)) {
  console.log(`Skipping Vercel deployment for ${branch ?? 'unknown branch'}.`)
  process.exit(0)
}

const previous = process.env.VERCEL_GIT_PREVIOUS_SHA
const current = process.env.VERCEL_GIT_COMMIT_SHA
if (previous && current) {
  try {
    const changed = execFileSync('git', ['diff', '--name-only', previous, current], { encoding: 'utf8' }).trim().split(/\r?\n/u).filter(Boolean)
    if (isDocumentationOnlyChange(changed)) {
      console.log(`Skipping ${branch} build; only documentation, development material, or tests changed.`)
      process.exit(0)
    }
  } catch (error) {
    console.log(`Could not compare deployment commits; building safely. ${error.message}`)
  }
}

console.log(`Building ${branch} deployment.`)
process.exit(1)
