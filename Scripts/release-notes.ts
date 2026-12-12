import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

interface PackageManifest {
  version?: string
}

interface LockManifest {
  version?: string
  packages?: Record<string, { version?: string }>
}

export function releaseVersion(tag: string): string {
  if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag)) {
    throw new Error('A stable release tag such as v1.0.0 is required.')
  }
  return tag.slice(1)
}

export function verifyReleaseVersions(tag: string, pkg: PackageManifest, lock: LockManifest): void {
  const version = releaseVersion(tag)
  if ([pkg.version, lock.version, lock.packages?.['']?.version].some(value => value !== version)) {
    throw new Error(`Release ${tag} must match package.json and both lockfile project versions.`)
  }
}

export function extractReleaseNotes(changelog: string, tag: string): string {
  const version = releaseVersion(tag).replaceAll('.', '\\.')
  const heading = new RegExp(`^##\\s+(?:\\[v?${version}\\]|v?${version})(?:\\s+-\\s+.+)?\\s*$`)
  const lines = changelog.split(/\r?\n/)
  const matches = lines.flatMap((line, index) => heading.test(line) ? [index] : [])
  if (matches.length !== 1) throw new Error(`CHANGELOG.md must contain exactly one entry for ${tag}.`)
  const matchIndex = matches[0]
  if (matchIndex === undefined) throw new Error(`CHANGELOG.md must contain exactly one entry for ${tag}.`)
  const start = matchIndex + 1
  const next = lines.findIndex((line, index) => index >= start && /^##\s+/.test(line))
  const notes = lines.slice(start, next < 0 ? undefined : next).join('\n').trim()
  if (!notes) throw new Error(`The changelog entry for ${tag} is empty.`)
  return `${notes}\n`
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [input, output] = process.argv.slice(2)
    const [pkg, lock, changelog] = await Promise.all([
      readFile(new URL('../package.json', import.meta.url), 'utf8').then((text) => JSON.parse(text) as PackageManifest),
      readFile(new URL('../package-lock.json', import.meta.url), 'utf8').then((text) => JSON.parse(text) as LockManifest),
      readFile(new URL('../CHANGELOG.md', import.meta.url), 'utf8'),
    ])
    const tag = input === '--check' ? `v${pkg.version}` : input
    if (!tag || (!output && input !== '--check')) throw new Error('Usage: node Scripts/release-notes.ts --check | <vX.Y.Z> <output.md>')
    verifyReleaseVersions(tag, pkg, lock)
    const notes = extractReleaseNotes(changelog, tag)
    if (output) await writeFile(resolve(output), notes)
    console.log(`Release notes for ${tag} read from CHANGELOG.md.`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
