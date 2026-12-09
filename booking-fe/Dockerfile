# syntax=docker/dockerfile:1

# Base Stage: Cài dependencies và build
FROM node:18-alpine AS builder
WORKDIR /app

# Cài pnpm global
RUN npm install -g pnpm

# Copy package.json và pnpm-lock.yaml trước để tận dụng layer cache
COPY package.json pnpm-lock.yaml ./

# Cài dependencies
RUN pnpm install --frozen-lockfile

# Copy toàn bộ source code và build
COPY . .

# Check code
RUN pnpm run prettier:fix

RUN pnpm run check:all

#Build code
RUN pnpm run build

# Production Stage: Serve build bằng serve
FROM node:18-alpine AS prod
WORKDIR /app

# Cài serve
RUN npm install -g serve

# Copy dist từ stage builder
COPY --from=builder /app/dist ./dist

# Optional: Copy file .env nếu cần thiết
# COPY .env .env

EXPOSE 3000
CMD ["serve", "-s", "dist", "-l", "3000"]
