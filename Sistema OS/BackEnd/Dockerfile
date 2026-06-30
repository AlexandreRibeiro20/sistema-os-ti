FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./

# ─── DEVELOPMENT ─────────────────────────────────────────────
FROM base AS development
RUN npm ci
COPY . .
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "run", "start:dev"]

# ─── BUILD ───────────────────────────────────────────────────
FROM base AS build
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

# ─── PRODUCTION ──────────────────────────────────────────────
FROM node:20-alpine AS production
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs

COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/prisma ./prisma

RUN mkdir -p uploads && chown nestjs:nodejs uploads

USER nestjs

EXPOSE 3000
ENV NODE_ENV=production

CMD ["node", "dist/main"]
