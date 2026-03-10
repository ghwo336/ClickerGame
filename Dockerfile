FROM node:20-alpine AS client-build

WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:20-alpine AS server-deps

WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

FROM node:20-alpine AS runtime

ENV NODE_ENV=production
WORKDIR /app

COPY --from=server-deps /app/server/node_modules ./server/node_modules
COPY server/index.js ./server/index.js
COPY server/package.json ./server/package.json
COPY server/lib ./server/lib
COPY server/db ./server/db
COPY --from=client-build /app/client/dist ./client/dist

EXPOSE 3001

CMD ["node", "server/index.js"]
