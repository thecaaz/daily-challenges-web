#!/usr/bin/env node
/**
 * Measures the API against a prepared database: per endpoint the sequential latency (p50/p95) and the
 * throughput with CONCURRENCY parallel clients, plus the image weight of viewing the busiest game's
 * submission list (first visit, and a repeat visit that honours the cache headers).
 *
 * Usage: node scripts/perf/bench.mjs <baseUrl> <out.json> [concurrency=8] [seconds=6]
 */
import { writeFileSync } from 'node:fs'
import { Viewers, createApi } from './lib/api.mjs'

const SEQUENTIAL_SAMPLES = 40
const WARMUP_REQUESTS = 5
/**
 * .NET recompiles hot code after a while (tiered JIT): throughput right after startup is about half the
 * steady state for ~15 s. Every endpoint is loaded together for this long before anything is measured.
 */
const WARMUP_SECONDS = 20
const LIST_PAGE_SIZE = 50

const [baseUrl, outFile, concurrencyArg = '8', secondsArg = '6'] = process.argv.slice(2)
if (!baseUrl || !outFile) {
  console.error('Usage: node scripts/perf/bench.mjs <baseUrl> <out.json> [concurrency] [seconds]')
  process.exit(2)
}
const concurrency = Number(concurrencyArg)
const seconds = Number(secondsArg)

const api = createApi(baseUrl, Viewers.player)
const busiestGameId = await findBusiestGameId()
const endpoints = [
  '/api/auth/me',
  '/api/notifications/unread-count',
  '/api/games',
  `/api/games/${busiestGameId}/overview`,
  `/api/submissions/game/${busiestGameId}?page=1&pageSize=${LIST_PAGE_SIZE}`,
  `/api/submissions/game/${busiestGameId}/available-dates`,
  `/api/games/${busiestGameId}/highscore`,
  `/api/games/${busiestGameId}/personal-highscore`,
  '/api/dashboard',
  '/api/users/2/profile',
  '/api/users/2/head-to-head/1',
  `/api/leagues/1/leaderboard?gameId=${busiestGameId}`,
  '/api/leagues/1/game-summaries?days=31',
]

await warmUp(endpoints)
const results = { endpoints: [] }
for (const path of endpoints) results.endpoints.push({ path, ...await measureSequential(path), ...await measureThroughput(path) })
results.images = await measureListImageWeight()

writeFileSync(outFile, JSON.stringify(results, null, 2))
printTable(results)

async function findBusiestGameId() {
  const games = (await api.json('/api/games')).data
  const counts = await Promise.all(games.map(async ({ id }) =>
    ({ id, total: (await api.json(`/api/submissions/game/${id}?page=1&pageSize=1`)).data.totalCount })))
  return counts.sort((a, b) => b.total - a.total)[0].id
}

async function warmUp(paths) {
  const deadline = performance.now() + WARMUP_SECONDS * 1000
  const worker = async offset => {
    for (let i = offset; performance.now() < deadline; i++) await api.request(paths[i % paths.length])
  }
  await Promise.all(Array.from({ length: concurrency }, (_, offset) => worker(offset)))
}

async function measureSequential(path) {
  for (let i = 0; i < WARMUP_REQUESTS; i++) await api.request(path)
  const timings = []
  for (let i = 0; i < SEQUENTIAL_SAMPLES; i++) timings.push((await api.request(path)).milliseconds)
  return { p50: percentile(timings, 0.5), p95: percentile(timings, 0.95) }
}

async function measureThroughput(path) {
  const deadline = performance.now() + seconds * 1000
  let completed = 0
  const worker = async () => {
    while (performance.now() < deadline) {
      await api.request(path)
      completed++
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))
  return { requestsPerSecond: completed / seconds }
}

/** Every screenshot the busiest game's first list page shows, as a browser would load it twice. */
async function measureListImageWeight() {
  const page = (await api.json(`/api/submissions/game/${busiestGameId}?page=1&pageSize=${LIST_PAGE_SIZE}`)).data
  const urls = page.items.map(item => item.thumbnailUrl ?? item.screenshotUrl).filter(Boolean)
  let firstVisitBytes = 0
  let repeatVisitBytes = 0
  let repeatVisitRequests = 0
  for (const url of urls) {
    const first = await api.request(url)
    firstVisitBytes += first.body.length
    const repeat = await repeatVisit(url, first.headers, first.body.length)
    repeatVisitBytes += repeat.bytes
    repeatVisitRequests += repeat.requests
  }
  return { images: urls.length, firstVisitBytes, repeatVisitBytes, repeatVisitRequests }
}

async function repeatVisit(url, headers, size) {
  const cacheControl = headers.get('cache-control') ?? ''
  const maxAge = Number(/max-age=(\d+)/.exec(cacheControl)?.[1] ?? 0)
  if (maxAge > 0 && !cacheControl.includes('no-cache')) return { bytes: 0, requests: 0 }

  const validators = {
    ...(headers.get('etag') ? { 'If-None-Match': headers.get('etag') } : {}),
    ...(headers.get('last-modified') ? { 'If-Modified-Since': headers.get('last-modified') } : {}),
  }
  if (Object.keys(validators).length === 0) return { bytes: size, requests: 1 }
  const revalidated = await api.request(url, validators)
  return { bytes: revalidated.body.length, requests: 1 }
}

function percentile(values, fraction) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))]
}

function printTable({ endpoints: rows, images }) {
  console.log(`| Endpoint | p50 ms | p95 ms | req/s (c=${concurrency}) |`)
  console.log('|---|---:|---:|---:|')
  for (const row of rows) {
    console.log(`| \`${row.path}\` | ${row.p50.toFixed(1)} | ${row.p95.toFixed(1)} | ${row.requestsPerSecond.toFixed(0)} |`)
  }
  const megabytes = bytes => (bytes / 1024 / 1024).toFixed(2)
  console.log(`\nList page images: ${images.images}, first visit ${megabytes(images.firstVisitBytes)} MB, ` +
    `repeat visit ${megabytes(images.repeatVisitBytes)} MB in ${images.repeatVisitRequests} requests`)
}
