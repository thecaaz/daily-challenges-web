/**
 * A small fetch-based HTTP client with the part of the axios interface this app uses:
 * get/delete(url, config) and post/put/patch(url, data, config) resolving to
 * `{ data, status, statusText, headers, config }`, request and response interceptors,
 * `defaults` (baseURL, withCredentials) and a swappable `defaults.adapter` for tests.
 * Non-2xx responses and network failures reject with an HttpError.
 */

/** A failed request. `response` is null when no response arrived (network error, CORS). */
export class HttpError extends Error {
  constructor(message, { config, response = null, cause } = {}) {
    super(message, cause ? { cause } : undefined)
    this.name = 'HttpError'
    this.config = config
    this.response = response
  }
}

const METHODS_WITHOUT_BODY = ['get', 'delete']
const METHODS_WITH_BODY = ['post', 'put', 'patch']
const DEFAULT_ACCEPT = 'application/json, text/plain, */*'
const ABSOLUTE_URL = /^[a-z][a-z\d+.-]*:\/\//i

export function createHttpClient(defaults = {}) {
  const client = {
    defaults: { adapter: fetchAdapter, ...defaults },
    interceptors: { request: createInterceptorList(), response: createInterceptorList() },
    request: config => sendThroughInterceptors(client, config),
  }
  METHODS_WITHOUT_BODY.forEach(method => {
    client[method] = (url, config = {}) => client.request({ ...config, method, url })
  })
  METHODS_WITH_BODY.forEach(method => {
    client[method] = (url, data, config = {}) => client.request({ ...config, method, url, data })
  })
  return client
}

function createInterceptorList() {
  const handlers = []
  return {
    handlers,
    use(onFulfilled, onRejected) {
      handlers.push({ onFulfilled, onRejected })
      return handlers.length - 1
    },
  }
}

async function sendThroughInterceptors(client, config) {
  const { adapter, ...configDefaults } = client.defaults
  let prepared = { ...configDefaults, ...config, headers: { ...config.headers } }
  for (const { onFulfilled } of client.interceptors.request.handlers) {
    if (onFulfilled) prepared = await onFulfilled(prepared)
  }
  return client.interceptors.response.handlers.reduce(
    (response, { onFulfilled, onRejected }) => response.then(onFulfilled, onRejected),
    adapter(prepared)
  )
}

/** Sends the request with fetch; the default adapter. */
export async function fetchAdapter(config) {
  let response
  try {
    response = await fetch(buildUrl(config), {
      method: config.method.toUpperCase(),
      headers: requestHeaders(config),
      body: requestBody(config.data),
      credentials: config.withCredentials ? 'include' : 'same-origin',
    })
  } catch (networkError) {
    throw new HttpError('Network Error', { config, cause: networkError })
  }
  const result = {
    data: await readBody(response, config.responseType),
    status: response.status,
    statusText: response.statusText,
    headers: lowerCaseHeaders(response.headers),
    config,
  }
  if (!response.ok) throw new HttpError(`Request failed with status code ${response.status}`, { config, response: result })
  return result
}

/** Header names lower-cased, as browsers return them (test environments may keep the original case). */
const lowerCaseHeaders = headers =>
  Object.fromEntries([...headers.entries()].map(([name, value]) => [name.toLowerCase(), value]))

/** baseURL + url (unless url is absolute) + params; null and undefined params are left out. */
export function buildUrl({ baseURL = '', url = '', params }) {
  const path = !baseURL || ABSOLUTE_URL.test(url) ? url : `${baseURL.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`
  const query = toQueryString(params)
  if (!query) return path
  return `${path}${path.includes('?') ? '&' : '?'}${query}`
}

function toQueryString(params) {
  if (!params) return ''
  const search = new URLSearchParams()
  Object.entries(params)
    .filter(([, value]) => value != null)
    .forEach(([key, value]) => search.append(key, String(value)))
  return search.toString()
}

/** FormData, Blob and URLSearchParams go out as they are; fetch sets their Content-Type. */
const isRawBody = data => data instanceof FormData || data instanceof Blob || data instanceof URLSearchParams

const isJsonBody = data => data != null && !isRawBody(data)

function requestHeaders(config) {
  const headers = { Accept: DEFAULT_ACCEPT, ...config.headers }
  if (isJsonBody(config.data) && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
  return headers
}

function requestBody(data) {
  if (data == null) return undefined
  return isRawBody(data) ? data : JSON.stringify(data)
}

/** JSON when the body parses as JSON, otherwise the text ('' for an empty body); a Blob for responseType 'blob'. */
async function readBody(response, responseType) {
  if (responseType === 'blob') return response.blob()
  return parseJsonOrText(await response.text())
}

function parseJsonOrText(text) {
  if (!text) return text
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
