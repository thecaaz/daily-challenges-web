#!/usr/bin/env node
/**
 * Compares two snapshots from snapshot.mjs and exits non-zero when any response differs.
 * Keys present in only one snapshot are reported too (a new endpoint or a vanished one).
 *
 * Usage: node scripts/perf/compare-snapshots.mjs <before.json> <after.json>
 */
import { isDeepStrictEqual } from 'node:util'
import { readFileSync } from 'node:fs'

const MAX_REPORTED = 40

const [beforeFile, afterFile] = process.argv.slice(2)
if (!beforeFile || !afterFile) {
  console.error('Usage: node scripts/perf/compare-snapshots.mjs <before.json> <after.json>')
  process.exit(2)
}

const before = readSnapshot(beforeFile)
const after = readSnapshot(afterFile)
const differences = [...new Set([...Object.keys(before), ...Object.keys(after)])]
  .filter(key => !isDeepStrictEqual(before[key], after[key]))

for (const key of differences.slice(0, MAX_REPORTED)) {
  console.log(`DIFF ${key}`)
  console.log(`  before: ${JSON.stringify(before[key])?.slice(0, 400)}`)
  console.log(`  after:  ${JSON.stringify(after[key])?.slice(0, 400)}`)
}

const total = Object.keys(before).length
console.log(differences.length === 0
  ? `Identical: ${total} responses`
  : `${differences.length} of ${total} responses differ`)
process.exit(differences.length === 0 ? 0 : 1)

/** Keys of signed screenshot URLs are masked, as snapshot.mjs does for bodies, so snapshots from different 15-minute buckets compare. */
function readSnapshot(file) {
  const entries = Object.entries(JSON.parse(readFileSync(file, 'utf8')))
  return Object.fromEntries(entries.map(([key, value]) => [key.replace(/\?exp=\d+&sig=[0-9a-f]+/, '?exp=<exp>&sig=<sig>'), value]))
}
