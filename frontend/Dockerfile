# Static build of the Nuxt frontend served by nginx.
# Build from the repository root (the pnpm lockfile lives there):
#
#   docker build -f frontend/Dockerfile -t tuxify .

ARG NODE_VERSION=24.22.2
ARG PNPM_VERSION=12.17.0

FROM node:${NODE_VERSION}-alpine AS build
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN pnpm fetch --frozen-lockfile
COPY . .
RUN pnpm install --frozen-lockfile --offline --filter "{./frontend}..."
# The site is static: the API URLs are written into it at build time.
# Defaults: nuxt.config.ts (https://tuxify.tux-inc.com/api and /api/auth).
ARG API_BASE_URL
ARG API_AUTH_BASE_URL
# App Links / Universal Links files (/.well-known), generated when set
ARG APP_ID
ARG APPLE_TEAM_ID
ARG ANDROID_CERT_SHA256
RUN API_BASE_URL="$API_BASE_URL" API_AUTH_BASE_URL="$API_AUTH_BASE_URL" \
    APP_ID="$APP_ID" APPLE_TEAM_ID="$APPLE_TEAM_ID" \
    ANDROID_CERT_SHA256="$ANDROID_CERT_SHA256" \
    pnpm --filter ./frontend generate

# Unprivileged nginx (uid 101, port 8080): the pod runs as non-root.
FROM nginxinc/nginx-unprivileged:stable-alpine AS production
COPY --from=build /repo/frontend/.output/public /app/
COPY frontend/nginx.conf /etc/nginx/nginx.conf
EXPOSE 8080
