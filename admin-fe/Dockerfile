# syntax=docker/dockerfile:1

# Base Stage: Cài đặt dependencies và build
FROM node:18-alpine AS base
WORKDIR /app

# Cài pnpm global
RUN npm install -g pnpm

# Copy package files và cài đặt dependencies
COPY package.json pnpm-lock.yaml .
RUN pnpm install
RUN pnpm install @rsbuild/core
RUN pnpm install @rsbuild/plugin-react

# Copy source code (chỉ copy các thư mục cần thiết để build)
COPY .env ./.env
COPY src ./src
COPY public ./public
COPY rsbuild.config.mjs ./
COPY .prettierrc ./
COPY .prettierignore ./
COPY biome.json ./

# Build ứng dụng
RUN pnpm run build

# Production Stage: Chạy ứng dụng
FROM node:18-alpine AS prod
WORKDIR /app

# Cài serve
RUN npm install -g serve

# Copy files đã build và node_modules từ base stage
COPY --from=base /app/dist ./dist
COPY --from=base /app/node_modules ./node_modules

# Expose port và chạy server
EXPOSE 10005
CMD ["serve", "-s", "dist", "-l", "10005"]

