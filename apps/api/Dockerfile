# syntax=docker/dockerfile:1
# Build from the REPOSITORY ROOT (the API depends on packages/shared):
#   docker build -f apps/api/Dockerfile -t huurbaken-api .
#   docker run --rm -p 4000:4000 --env-file apps/api/.env.production huurbaken-api   # env file is yours, never committed

# ---- build: full install, compile shared + api -------------------------------------------------
FROM node:22-bookworm-slim AS build
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci --workspace @huurbaken/api --workspace @huurbaken/shared --include-workspace-root
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @huurbaken/shared && npm run build -w @huurbaken/api

# ---- deps: production dependencies only ----------------------------------------------------------
FROM node:22-bookworm-slim AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci --omit=dev --workspace @huurbaken/api --workspace @huurbaken/shared && npm cache clean --force

# ---- runtime: non-root, no dev tooling, no secrets baked in --------------------------------------
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=4000
WORKDIR /repo
COPY --from=deps --chown=node:node /repo/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/packages/shared/package.json packages/shared/package.json
COPY --from=build --chown=node:node /repo/packages/shared/dist packages/shared/dist
COPY --from=build --chown=node:node /repo/apps/api/package.json apps/api/package.json
COPY --from=build --chown=node:node /repo/apps/api/dist apps/api/dist
USER node
EXPOSE 4000
# Liveness only (/health never touches the DB); use /ready for load-balancer readiness.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# node is PID 1 and handles SIGTERM itself (graceful shutdown in server.ts).
CMD ["node", "apps/api/dist/server.js"]
