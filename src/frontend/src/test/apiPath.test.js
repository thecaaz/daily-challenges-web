import { describe, it, expect } from 'vitest'
import apiPath from '../api/apiPath'

describe('apiPath', () => {
  it('keeps the literal parts and plain values as they are', () => {
    expect(apiPath`/leagues/${7}/members/${'42'}`).toBe('/leagues/7/members/42')
  })

  it('encodes each value as exactly one path segment', () => {
    expect(apiPath`/leagues/join/${'../../admin/users/1?x=1#y'}`).toBe('/leagues/join/..%2F..%2Fadmin%2Fusers%2F1%3Fx%3D1%23y')
  })

  it('refuses dot segments, which URL parsing would resolve', () => {
    expect(() => apiPath`/leagues/join/${'..'}`).toThrow(TypeError)
    expect(() => apiPath`/leagues/join/${'.'}`).toThrow(TypeError)
  })

  it('accepts values that merely contain dots', () => {
    expect(apiPath`/users/${'a..b'}`).toBe('/users/a..b')
  })
})
