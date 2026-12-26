FROM node:22-alpine AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NEXT_TELEMETRY_DISABLED=1
# Prefer IPv4 so npm/corepack downloads do not fail on IPv6-only container DNS.
ENV NODE_OPTIONS="--dns-result-order=ipv4first"

# Install pnpm with npm instead of Corepack: npm retries slow/failed downloads.
RUN apk add --no-cache libc6-compat \
	&& npm install -g pnpm@12.15.0 \
		--fetch-retries=5 \
		--fetch-retry-mintimeout=2000 \
		--fetch-retry-maxtimeout=60000 \
	&& pnpm --version

WORKDIR /app


FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts


FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN pnpm build

FROM base AS runner

ENV NODE_ENV=production
ENV PORT=3033

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

WORKDIR /app

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/.next/standalone ./

RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3033

CMD ["node", "server.js"]
