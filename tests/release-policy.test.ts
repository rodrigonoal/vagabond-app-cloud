import { describe, expect, it } from 'vitest'
import { isDeploymentBranch, isDocumentationOnlyChange } from '../scripts/deployment-policy.mjs'
import { changelogEntry, prependChangelogEntry, recommendRelease, releaseNameFor } from '../scripts/release-policy.mjs'

describe('release recommendation', () => {
  it('recommends major for a breaking header even when features are also present', () => {
    expect(recommendRelease([
      'feat(sheet): add editable backgrounds',
      'fix(api)!: reject unsupported backup versions',
    ])).toBe('major')
  })

  it('recognizes a breaking change footer', () => {
    expect(recommendRelease(['fix(storage): change backup contract\n\nBREAKING CHANGE: old backups require migration'])).toBe('major')
  })

  it('recommends minor for features', () => {
    expect(recommendRelease(['fix(sheet): correct focus', 'feat(gm): add encounter tools'])).toBe('minor')
  })

  it('defaults maintenance and corrections to patch', () => {
    expect(recommendRelease(['refactor(domain): simplify validation', 'fix(combat): correct targeting'])).toBe('patch')
  })

  it('keeps patch names and assigns new names to minor and major releases', () => {
    const names = { '1': 'Barbarian', '2': 'Bard', '3': 'Cleric' }
    const majorNames = { '2': 'Archmage' }
    expect(releaseNameFor('1.2.1', names, majorNames)).toBe('Bard')
    expect(releaseNameFor('1.3.0', names, majorNames)).toBe('Cleric')
    expect(releaseNameFor('2.0.0', names, majorNames)).toBe('Archmage')
    expect(releaseNameFor('2.0', names, majorNames)).toBeUndefined()
  })

  it('extracts one complete changelog section for release notes', () => {
    expect(changelogEntry('# Changelog\n\n## v1.2.0 — Cleric\n\n### Added\n- New ancestry\n\n## v1.1.1 — Bard\n\n### Fixed\n- Correction', '1.2.0', 'Cleric')).toBe('### Added\n- New ancestry')
    expect(changelogEntry('# Changelog', '1.2.0', 'Cleric')).toBeUndefined()
  })

  it('prepends release entries when the existing file uses CRLF line endings', () => {
    expect(prependChangelogEntry('# Changelog\r\n\r\n## v1.1.0 — Bard\r\n\n### Added\r\n- A feature\r\n', '## v1.1.1 — Bard\n\n### Improved\n- Release metadata'))
      .toBe('# Changelog\n\n## v1.1.1 — Bard\n\n### Improved\n- Release metadata\n\n## v1.1.0 — Bard\n\n### Added\n- A feature\n')
  })
})

describe('deployment build filtering', () => {
  it('deploys only qa and master', () => {
    expect(isDeploymentBranch('qa')).toBe(true)
    expect(isDeploymentBranch('master')).toBe(true)
    expect(isDeploymentBranch('develop')).toBe(false)
    expect(isDeploymentBranch(undefined)).toBe(false)
  })

  it('skips documentation and test changes while keeping runtime changes buildable', () => {
    expect(isDocumentationOnlyChange(['docs/RELEASING.md', 'tests/release-policy.test.ts', 'README.md'])).toBe(true)
    expect(isDocumentationOnlyChange(['apps/web/src/App.tsx', 'docs/RELEASING.md'])).toBe(false)
    expect(isDocumentationOnlyChange([])).toBe(false)
  })
})
