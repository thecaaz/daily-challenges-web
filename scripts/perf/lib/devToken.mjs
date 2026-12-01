import { createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * Access tokens signed with the dev-only JWT key from src/backend/appsettings.Development.json.
 * They are only accepted by a backend started in the Development environment, so these
 * scripts cannot be pointed at a production deployment.
 */
const DEV_SETTINGS = fileURLToPath(new URL('../../../src/backend/appsettings.Development.json', import.meta.url))
const ISSUER = 'DailyChallenges'
const AUDIENCE = 'DailyChallengesClient'
const LIFETIME_SECONDS = 2 * 60 * 60

const base64Url = value => Buffer.from(value).toString('base64url')

export function devAccessToken({ userId, username, isAdmin = false }) {
  const key = JSON.parse(readFileSync(DEV_SETTINGS, 'utf8')).Jwt.Key
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = base64Url(JSON.stringify({
    nameid: String(userId),
    unique_name: username,
    token_use: 'access',
    tv: 0,
    ...(isAdmin ? { role: 'Admin' } : {}),
    iss: ISSUER,
    aud: AUDIENCE,
    exp: Math.floor(Date.now() / 1000) + LIFETIME_SECONDS,
  }))
  const signature = createHmac('sha256', key).update(`${header}.${payload}`).digest('base64url')
  return `${header}.${payload}.${signature}`
}
