#!/bin/sh
set -eu

# Write the runtime env file the SPA loads via <script src="/env.js">.
# BACKEND_URL empty (default) = same origin: the SPA calls /api on this host and
# nginx proxies it to the backend. Set it only when the API lives on another origin.
#
# The file goes to /tmp (writable by the unprivileged nginx user, uid 101);
# nginx.conf serves it at /env.js.
BACKEND_URL="${BACKEND_URL:-}"

# Escape backslashes and double quotes so the value is a valid JS string literal.
escaped=$(printf '%s' "$BACKEND_URL" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')
printf 'window.__BACKEND_URL = "%s";\n' "$escaped" > /tmp/env.js

# The Content-Security-Policy (nginx.conf) must allow a separate API origin. Its origin goes into nginx
# config, so only a plain http(s) origin is accepted; anything else could inject nginx directives.
backend_origin=""
if [ -n "$BACKEND_URL" ]; then
  if [ "$(printf '%s\n' "$BACKEND_URL" | wc -l)" -ne 1 ]; then
    echo "BACKEND_URL must be a single line" >&2
    exit 1
  fi
  backend_origin=$(printf '%s' "$BACKEND_URL" | sed -n -E 's#^(https?://[A-Za-z0-9.-]+(:[0-9]+)?)(/.*)?$#\1#p')
  if [ -z "$backend_origin" ]; then
    echo "BACKEND_URL must be an http(s) URL, got: $BACKEND_URL" >&2
    exit 1
  fi
fi
printf 'set $backend_origin "%s";\n' "$backend_origin" > /tmp/nginx-runtime.conf

exec "$@"
