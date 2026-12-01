#!/usr/bin/env node
/**
 * Records every GET response the app serves for a prepared database, as a regression baseline:
 * JSON bodies (normalized) and, for images, status, content type, size and a SHA-256 of the bytes.
 * Two snapshots of the same data must be identical; compare them with compare-snapshots.mjs.
 *
 * Usage: node scripts/perf/snapshot.mjs <baseUrl> <out.json>
 */
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { Viewers, createApi } from './lib/api.mjs'

const SIGNED_URL_QUERY = /\?exp=\d+&sig=[0-9a-f]+/g
const SAMPLE_USER_IDS = [1, 2, 5]
const HEAD_TO_HEAD = '/api/users/2/head-to-head/1'
const LEAGUE_ID = 1
const SUBMISSION_PAGE_SIZE = 50

const [baseUrl, outFile] = process.argv.slice(2)
if (!baseUrl || !outFile) {
  console.error('Usage: node scripts/perf/snapshot.mjs <baseUrl> <out.json>')
  process.exit(2)
}

const snapshot = {}
for (const [viewerName, viewer] of Object.entries(Viewers)) {
  const api = createApi(baseUrl, viewer)
  const paths = await pathsFor(api, viewer)
  for (const path of paths) snapshot[`${viewerName} GET ${path}`] = await recordJson(api, path)
  for (const path of await imagePathsFor(api)) snapshot[`${viewerName} IMAGE ${maskSignature(path)}`] = await recordImage(api, path)
}

writeFileSync(outFile, JSON.stringify(snapshot, null, 2))
console.log(`Wrote ${Object.keys(snapshot).length} responses to ${outFile}`)

async function pathsFor(api, viewer) {
  const games = (await api.json('/api/games')).data
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
  const paths = ['/api/games', '/api/achievements', HEAD_TO_HEAD]
  for (const userId of SAMPLE_USER_IDS) paths.push(`/api/users/${userId}/profile`, `/api/users/${userId}/achievements`)
  for (const { id } of games) paths.push(...gamePaths(id, today, yesterday))
  paths.push(...await submissionDetailPaths(api, games))
  if (viewer) paths.push(...signedInPaths(games))
  if (viewer?.isAdmin) paths.push(...adminPaths(games))
  return paths
}

function gamePaths(gameId, today, yesterday) {
  const submissions = `/api/submissions/game/${gameId}`
  return [
    `/api/games/${gameId}`,
    `/api/games/${gameId}/overview`,
    `/api/games/${gameId}/highscore`,
    `${submissions}?page=1&pageSize=${SUBMISSION_PAGE_SIZE}`,
    `${submissions}?page=2&pageSize=${SUBMISSION_PAGE_SIZE}`,
    `${submissions}?scoringDay=${today}&page=1&pageSize=${SUBMISSION_PAGE_SIZE}`,
    `${submissions}?scoringDay=${yesterday}&page=1&pageSize=${SUBMISSION_PAGE_SIZE}`,
    `${submissions}/available-dates`,
    `${submissions}/has-submitted`,
    `${submissions}/today-submitters`,
    `${submissions}/winner`,
    `${submissions}/winner?scoringDay=${today}`,
  ]
}

async function submissionDetailPaths(api, games) {
  const ids = new Set()
  for (const { id } of games) {
    const page = (await api.json(`/api/submissions/game/${id}?page=1&pageSize=${SUBMISSION_PAGE_SIZE}`)).data
    for (const item of page?.items ?? []) ids.add(item.id)
  }
  return [...ids].map(id => `/api/submissions/${id}`)
}

function signedInPaths(games) {
  const league = `/api/leagues/${LEAGUE_ID}`
  return [
    '/api/auth/me',
    '/api/dashboard',
    '/api/users/me/profile',
    '/api/users/me/achievements',
    '/api/notifications',
    '/api/notifications/unread-count',
    '/api/friends',
    '/api/friends/requests/incoming',
    '/api/friends/requests/sent',
    '/api/leagues',
    '/api/leagues/invitations/pending',
    league,
    `${league}/game-summaries?days=7`,
    `${league}/game-summaries?days=31`,
    ...games.flatMap(({ id }) => [`/api/games/${id}/personal-highscore`, `${league}/leaderboard?gameId=${id}`]),
  ]
}

function adminPaths(games) {
  return [
    '/api/admin/users',
    ...SAMPLE_USER_IDS.map(id => `/api/admin/users/${id}/xp-events`),
    ...games.map(({ id }) => `/api/submissions/game/${id}/unfiltered`),
  ]
}

/** Game images plus every screenshot URL the first submission page and the highscores hand out. */
async function imagePathsFor(api) {
  const games = (await api.json('/api/games')).data
  const paths = new Set(games.map(({ id }) => `/api/games/${id}/image`))
  for (const { id } of games) {
    const page = (await api.json(`/api/submissions/game/${id}?page=1&pageSize=${SUBMISSION_PAGE_SIZE}`)).data
    const top = (await api.json(`/api/games/${id}/highscore`)).data
    for (const item of [...(page?.items ?? []), ...(top?.top ?? [])]) {
      if (item.screenshotUrl) paths.add(item.screenshotUrl)
    }
  }
  return [...paths]
}

/** Signed URLs change every 15 minutes; only whether a URL is signed is stable. */
function maskSignature(text) {
  return text.replace(SIGNED_URL_QUERY, '?exp=<exp>&sig=<sig>')
}

async function recordJson(api, path) {
  const response = await api.request(path)
  const text = maskSignature(response.body.toString('utf8'))
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

async function recordImage(api, path) {
  const response = await api.request(path)
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    bytes: response.body.length,
    sha256: createHash('sha256').update(response.body).digest('hex'),
  }
}
