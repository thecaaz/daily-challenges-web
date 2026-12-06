const DOT_SEGMENT = /^\.{1,2}$/

/**
 * Tagged template for API paths: apiPath`/leagues/join/${token}`. Every interpolated value is URL-encoded as
 * exactly one path segment, so a value taken from the address bar (a route param) cannot add segments, a query
 * or a fragment, and a crafted link cannot turn a request into a call to another endpoint
 * (`/leagues/join/..%2F..%2Fadmin%2F...`). "." and ".." are refused: URL parsing resolves them even encoded.
 */
export default function apiPath(strings, ...values) {
  return strings.reduce((path, literal, index) => path + literal + (index < values.length ? toSegment(values[index]) : ''), '')
}

function toSegment(value) {
  const text = String(value)
  if (DOT_SEGMENT.test(text)) throw new TypeError(`Invalid API path segment: ${text}`)
  return encodeURIComponent(text)
}
