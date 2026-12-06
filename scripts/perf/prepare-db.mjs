#!/usr/bin/env node
/**
 * Copies a SQLite database for measurements and moves its dates forward so the newest scoring day
 * is today (UTC): "today" then has live submissions, hidden scores, ranks and friend activity.
 * The source database (and its -wal file) is only read, never opened by SQLite.
 *
 * Usage: node scripts/perf/prepare-db.mjs <source.db> <target.db>
 */
import { copyFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const MS_PER_DAY = 24 * 60 * 60 * 1000
/** Shifting in two hops keeps the unique (user, game, day) index from colliding mid-update. */
const DETOUR_DAYS = 10_000

const [source, target] = process.argv.slice(2)
if (!source || !target) {
  console.error('Usage: node scripts/perf/prepare-db.mjs <source.db> <target.db>')
  process.exit(2)
}

const staging = copySourceToStaging(source)
removeDatabaseFiles(target)
new DatabaseSync(staging).exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`)
rmSync(join(staging, '..'), { recursive: true, force: true })

const db = new DatabaseSync(target)
const shiftDays = daysUntilToday(db)
shiftAllDates(db, shiftDays + DETOUR_DAYS)
shiftAllDates(db, -DETOUR_DAYS)
resetTokenVersions(db)
db.exec('PRAGMA journal_mode = WAL')
db.close()
console.log(`Prepared ${target}: dates moved forward by ${shiftDays} day(s)`)

function copySourceToStaging(sourcePath) {
  const folder = mkdtempSync(join(tmpdir(), 'perf-db-'))
  const staged = join(folder, 'source.db')
  copyFileSync(sourcePath, staged)
  if (existsSync(`${sourcePath}-wal`)) copyFileSync(`${sourcePath}-wal`, `${staged}-wal`)
  return staged
}

function removeDatabaseFiles(path) {
  for (const suffix of ['', '-wal', '-shm']) rmSync(`${path}${suffix}`, { force: true })
}

function daysUntilToday(database) {
  const { newest } = database.prepare('SELECT max(ScoringDay) AS newest FROM Submissions').get()
  const newestDay = Date.parse(`${newest.slice(0, 10)}T00:00:00Z`)
  const today = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`)
  return Math.round((today - newestDay) / MS_PER_DAY)
}

/** The dev tokens of lib/devToken.mjs carry tv 0, and the backend honours an access token only while it matches. */
function resetTokenVersions(database) {
  database.exec('UPDATE Users SET TokenVersion = 0')
}

function shiftAllDates(database, days) {
  const offset = `'${days >= 0 ? '+' : ''}${days} days'`
  const timestamp = column => `${column} = strftime('%Y-%m-%d %H:%M:%f', ${column}, ${offset})`
  const day = column => `${column} = datetime(${column}, ${offset})`
  database.exec(`
    BEGIN;
    UPDATE Submissions SET ${timestamp('CreatedAt')}, ${day('ScoringDay')};
    UPDATE ScoringDayResults SET ${day('ScoringDay')}, ${timestamp('ProcessedAt')};
    UPDATE XpEvents SET ${timestamp('CreatedAt')}, ${day('ScoringDay')};
    UPDATE Notifications SET ${timestamp('CreatedAt')};
    UPDATE Users SET ${timestamp('LastSubmissionAt')} WHERE LastSubmissionAt IS NOT NULL;
    COMMIT;`)
}
