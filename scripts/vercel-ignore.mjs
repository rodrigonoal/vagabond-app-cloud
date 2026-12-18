const branch = process.env.VERCEL_GIT_COMMIT_REF
const deployBranches = new Set(['master', 'full-stack'])

if (deployBranches.has(branch)) {
  console.log(`Building ${branch} deployment.`)
  process.exit(1)
}

console.log(`Skipping Vercel deployment for ${branch ?? 'unknown branch'}.`)
process.exit(0)
