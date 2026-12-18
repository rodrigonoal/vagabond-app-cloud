export function recommendRelease(messages: string[]): 'major' | 'minor' | 'patch'
export function releaseNameFor(version: string, names: Record<string, string>, majorNames: Record<string, string>): string | undefined
export function changelogEntry(changelog: string, version: string, name: string): string | undefined
export function prependChangelogEntry(changelog: string, entry: string): string
