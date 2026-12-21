# Stage 1: Build the Vite production bundle
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies using deterministic lockfile first for fast layer caching
COPY package.json package-lock.json ./
RUN npm ci

# Copy application source and build static dist/
COPY . .
RUN npm run build

# Stage 2: Minimal, non-root, fast production runtime
FROM node:20-alpine AS runner

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

WORKDIR /app

# Copy only production bundle and zero-dependency hardened HTTP server
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --chown=node:node server.mjs ./server.mjs

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/healthz >/dev/null 2>&1 || exit 1

CMD ["node", "server.mjs"]
