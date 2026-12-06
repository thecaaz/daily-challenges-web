# Build context: repository root (see docker-compose.yml / release workflow).
# The build stage mirrors the repo layout (/src/frontend + /src/extension)
# so imports like '../../../extension/updates.json' from src/frontend/src resolve.
FROM node:22-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS build
WORKDIR /src/frontend

# Install deps first so this layer is cached until the lockfile changes.
COPY src/frontend/package.json src/frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

# Shared with the extension (updates.json released version etc.); small, so copy the whole folder.
COPY src/extension/ /src/extension/
COPY src/frontend/ ./
RUN npm run build

# Runtime: unprivileged nginx (runs as uid 101, listens on 8080).
FROM nginxinc/nginx-unprivileged:stable-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
COPY --from=build /src/frontend/dist /usr/share/nginx/html

# SPA fallback, /api reverse proxy to the backend service, cache + security headers.
COPY src/frontend/nginx.conf /etc/nginx/conf.d/default.conf

# Writes the runtime env.js (window.__BACKEND_URL) to /tmp/env.js, which nginx serves at /env.js.
COPY --chmod=755 src/frontend/docker-entrypoint.sh /usr/local/bin/app-entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/app-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
