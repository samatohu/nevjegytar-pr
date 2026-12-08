FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY package.json package-lock.json* ./
RUN npm install --production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json

# If tsx is needed in production, or compile server.ts to server.js:
RUN npx tsc server.ts --target es2022 --module nodenext --moduleResolution nodenext

EXPOSE 3000

VOLUME ["/app"]

CMD ["node", "server.js"]
