FROM node:22-bookworm-slim

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/contracts/package.json packages/contracts/package.json
RUN npm ci --no-audit --no-fund && npm cache clean --force

COPY tsconfig.base.json ./
COPY apps/api apps/api
COPY packages/contracts packages/contracts
RUN NODE_OPTIONS="--max-old-space-size=2048" npm run prisma:generate --workspace=@logisaar/api \
    && NODE_OPTIONS="--max-old-space-size=2048" npm run build --workspace=@logisaar/api \
    && npm cache clean --force

ENV NODE_ENV=production
WORKDIR /app/apps/api
RUN mkdir -p /app/apps/api/uploads /app/apps/api/logs \
    && chown -R node:node /app/apps/api/uploads /app/apps/api/logs
USER node
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
