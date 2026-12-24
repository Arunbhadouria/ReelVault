# syntax=docker/dockerfile:1

FROM node:22-slim AS base
WORKDIR /app
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# 1. Install all dependencies (including TypeScript + Prisma CLI for build & migrations)
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# 2. Generate Prisma Client and compile TypeScript into dist/
FROM deps AS builder
COPY tsconfig.json prisma.config.ts ./
COPY prisma ./prisma
COPY src ./src
# Dummy URL allows prisma generate without a live DB connection at image build time
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate \
  && npm run build

# 3. Migration runner stage (runs `npx prisma migrate deploy` before API starts)
FROM deps AS migrator
COPY prisma.config.ts ./
COPY prisma ./prisma
CMD ["npx", "prisma", "migrate", "deploy"]

# 4. Minimal production runtime stage
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=5000

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist

USER node
EXPOSE 5000

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/server.js"]
