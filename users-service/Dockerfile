# Stage 1: Build
FROM node:18-alpine AS builder

WORKDIR /app
RUN corepack enable && corepack prepare pnpm@8.6.0 --activate
COPY package*.json ./
COPY pnpm-lock.yaml ./
RUN pnpm install 

COPY . .
RUN pnpm run build

# Stage 2: Runtime
FROM node:18-alpine

WORKDIR /app
RUN corepack enable && corepack prepare pnpm@8.6.0 --activate
COPY package*.json ./
COPY pnpm-lock.yaml ./
RUN pnpm install 

COPY --from=builder /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/main"]
