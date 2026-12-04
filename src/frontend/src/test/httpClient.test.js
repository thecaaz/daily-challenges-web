import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createHttpClient, buildUrl, HttpError } from '../api/httpClient'
import getApiErrorMessage from '../utils/apiError'

const BASE = 'http://backend.test/api'

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('buildUrl', () => {
  it('joins baseURL and path and adds params, leaving out null and undefined', () => {
    expect(buildUrl({ baseURL: `${BASE}/`, url: '/admin/users', params: { page: 2, search: 'a b', skip: null, other: undefined } }))
      .toBe(`${BASE}/admin/users?page=2&search=a+b`)
  })

  it('keeps absolute URLs and appends params to an existing query', () => {
    expect(buildUrl({ baseURL: BASE, url: 'https://other.test/x?y=1', params: { z: 2 } })).toBe('https://other.test/x?y=1&z=2')
  })

  it('uses the path as it is without a baseURL', () => {
    expect(buildUrl({ url: '/api/games' })).toBe('/api/games')
  })
})

describe('createHttpClient with the fetch adapter', () => {
  let fetchMock
  let client

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    client = createHttpClient({ baseURL: BASE, withCredentials: true })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const lastRequest = () => {
    const [url, init] = fetchMock.mock.calls.at(-1)
    return { url, ...init }
  }

  it('sends JSON bodies with a JSON content type and the cookies', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 1 }, 201))

    const response = await client.post('/things', { name: 'x' })

    expect(lastRequest()).toMatchObject({
      url: `${BASE}/things`,
      method: 'POST',
      body: '{"name":"x"}',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(response).toMatchObject({ data: { id: 1 }, status: 201 })
    expect(response.headers['content-type']).toBe('application/json')
  })

  it('sends FormData as it is and lets fetch set the multipart content type', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}))
    const form = new FormData()
    form.append('score', '42')

    await client.post('/submissions', form)

    expect(lastRequest().body).toBe(form)
    expect(lastRequest().headers['Content-Type']).toBeUndefined()
  })

  it('sends GETs without a body and with params in the query', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]))

    await client.get('/games', { params: { day: '2026-12-02' } })

    expect(lastRequest()).toMatchObject({ url: `${BASE}/games?day=2026-12-02`, method: 'GET', body: undefined })
  })

  it('returns text that is not JSON as it is, and an empty body as an empty string', async () => {
    fetchMock.mockResolvedValueOnce(new Response('plain text', { status: 200 }))
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

    expect((await client.get('/text')).data).toBe('plain text')
    expect((await client.delete('/things/1')).data).toBe('')
  })

  it('returns a Blob for responseType blob', async () => {
    fetchMock.mockResolvedValue(new Response('a,b\n1,2', { status: 200, headers: { 'Content-Type': 'text/csv' } }))

    const { data } = await client.get('/export', { responseType: 'blob' })

    expect(data).toBeInstanceOf(Blob)
    expect(await data.text()).toBe('a,b\n1,2')
  })

  it('rejects a non-2xx response with an HttpError that carries the parsed body', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Name taken' }, 409))

    const error = await client.post('/leagues', { name: 'x' }).catch(e => e)

    expect(error).toBeInstanceOf(HttpError)
    expect(error.response).toMatchObject({ status: 409, data: { message: 'Name taken' } })
    expect(error.config).toMatchObject({ method: 'post', url: '/leagues' })
    expect(getApiErrorMessage(error)).toBe('Name taken')
  })

  it('rejects a network failure with an HttpError without a response', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const error = await client.get('/games').catch(e => e)

    expect(error).toBeInstanceOf(HttpError)
    expect(error.response).toBeNull()
    expect(error.cause).toBeInstanceOf(TypeError)
    expect(getApiErrorMessage(error, 'Could not load games')).toBe('Could not load games')
  })

  it('runs request interceptors before sending and response interceptors on failures', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 500))
    client.interceptors.request.use(config => ({ ...config, headers: { ...config.headers, Authorization: 'Bearer t' } }))
    const onRejected = vi.fn(error => Promise.reject(error))
    client.interceptors.response.use(response => response, onRejected)

    await client.get('/secure').catch(() => {})

    expect(lastRequest().headers.Authorization).toBe('Bearer t')
    expect(onRejected).toHaveBeenCalledWith(expect.any(HttpError))
  })
})
