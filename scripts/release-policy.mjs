const conventionalHeader = /^(?<type>[a-z]+)(?:\([^\r\n)]*\))?(?<breaking>!)?: /u

export function recommendRelease(messages) {
  const lines = messages.flatMap((message) => message.split(/\r?\n/u))
  if (lines.some((line) => /^BREAKING CHANGE(?::|\s)/u.test(line) || conventionalHeader.exec(line)?.groups?.breaking)) return 'major'
  if (lines.some((line) => conventionalHeader.exec(line)?.groups?.type === 'feat')) return 'minor'
  return 'patch'
}

export function releaseNameFor(version, names, majorNames) {
  if (!/^\d+\.\d+\.\d+$/u.test(version)) return undefined
  const [major, minor] = version.split('.').map(Number)
  return major > 1 ? majorNames[String(major)] : names[String(minor)]
}

export function changelogEntry(changelog, version, name) {
  const heading = `## v${version} — ${name}`
  const start = changelog.indexOf(heading)
  if (start < 0) return undefined
  const end = changelog.indexOf('\n## ', start + heading.length)
  const entry = changelog.slice(start + heading.length, end < 0 ? undefined : end).trim()
  return entry || undefined
}
