FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# next build avalia módulo de servidor (geração estática/metadata) durante o próprio build, então
# toda env var lida no topo de um módulo (requireEnv em core.ts/tickets.ts) precisa existir aqui —
# não só em runtime. NEXT_PUBLIC_* também precisa, por outro motivo: é inlinada no bundle do browser.
ARG CORE_API_URL
ARG NEXT_PUBLIC_CORE_API_URL
ARG TICKETS_API_URL
ARG SITE_URL
ENV CORE_API_URL=$CORE_API_URL
ENV NEXT_PUBLIC_CORE_API_URL=$NEXT_PUBLIC_CORE_API_URL
ENV TICKETS_API_URL=$TICKETS_API_URL
ENV SITE_URL=$SITE_URL
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/public ./public
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static

EXPOSE 3000
ENTRYPOINT ["node", "server.js"]
