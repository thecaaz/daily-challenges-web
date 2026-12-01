import { devAccessToken } from './devToken.mjs'

/** The viewers every measurement uses: a regular player, an admin and an anonymous visitor. */
export const Viewers = Object.freeze({
  player: { userId: 2, username: 'EliRocks' },
  admin: { userId: 1, username: 'caaz', isAdmin: true },
  anonymous: null,
})

/** A small HTTP client for one viewer against one backend base URL (e.g. http://127.0.0.1:5099). */
export function createApi(baseUrl, viewer) {
  const authorization = viewer ? { Authorization: `Bearer ${devAccessToken(viewer)}` } : {}

  async function request(path, headers = {}) {
    const started = performance.now()
    const response = await fetch(`${baseUrl}${path}`, { headers: { ...authorization, ...headers } })
    const body = Buffer.from(await response.arrayBuffer())
    return { status: response.status, headers: response.headers, body, milliseconds: performance.now() - started }
  }

  async function json(path) {
    const response = await request(path)
    const text = response.body.toString('utf8')
    return { ...response, data: text ? JSON.parse(text) : null }
  }

  return { request, json }
}

export async function waitUntilUp(baseUrl, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/api/games`)
      if (response.ok) return
    } catch {
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
  throw new Error(`Backend at ${baseUrl} did not come up within ${timeoutMs} ms`)
}
