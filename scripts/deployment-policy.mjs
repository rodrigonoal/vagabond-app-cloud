const deploymentBranches = new Set(['master', 'qa'])

export const isDeploymentBranch = (branch) => deploymentBranches.has(branch)

export function isDocumentationOnlyChange(paths) {
  if (!paths.length) return false
  return paths.every((path) => path.startsWith('docs/')
    || path.startsWith('.agents/')
    || path.startsWith('.codex/')
    || path.startsWith('.github/')
    || path.startsWith('.githooks/')
    || path.startsWith('tests/')
    || ['AGENTS.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'README.md', 'release-config.json'].includes(path))
}
