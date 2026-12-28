# ── Stage 1: build both static sites ───────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

RUN apk add --no-cache libc6-compat && npm install -g pnpm@8.15.9

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# Build-time values (NEXT_PUBLIC_* is written into the JavaScript, so changing one means rebuilding).
# Indexing is ON to match the live heylane.in. Set INDEXING=off to build a closed (noindex) copy.
ARG NEXT_PUBLIC_INDEXING=on
ARG NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT=
ARG NEXT_PUBLIC_DEMO_ENDPOINT=
ENV NEXT_PUBLIC_INDEXING=$NEXT_PUBLIC_INDEXING \
    NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT=$NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT \
    NEXT_PUBLIC_DEMO_ENDPOINT=$NEXT_PUBLIC_DEMO_ENDPOINT \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

# Builds out/customer and out/business. The maps are pre-rendered and committed, so no browser is needed here.
RUN pnpm build:sites

# ── Stage 2: nginx ─────────────────────────────────────────────
FROM nginx:alpine AS runner
RUN rm -rf /etc/nginx/conf.d/* /usr/share/nginx/html/*

COPY --from=builder /app/out/customer /usr/share/nginx/html/customer
COPY --from=builder /app/out/business /usr/share/nginx/html/business

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/redirects-customer.conf deploy/redirects-business.conf deploy/security-headers.conf deploy/site.conf.inc /etc/nginx/deploy/

# 80: host-header routing. 3000: customer. 3001: business.
EXPOSE 80 3000 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:3000/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
