# syntax=docker/dockerfile:1

# Base Stage: Cài dependencies và build
FROM node:22-alpine AS builder
WORKDIR /app

# Copy package files trước để tận dụng layer cache
COPY package.json package-lock.json ./

# Cài dependencies bằng npm
# Nếu không có package-lock.json, dùng 'npm install'
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copy toàn bộ source code và build
COPY . .

# Check code
RUN npm run prettier:fix

RUN npm run check:all

#Build code
RUN npm run build

# Production Stage: Serve build bằng serve
FROM node:22-alpine AS prod
WORKDIR /app

# Cài serve
RUN npm install -g serve

# Copy dist từ stage builder
COPY --from=builder /app/dist ./dist

# Optional: Copy file .env nếu cần thiết
COPY .env .env

EXPOSE 3000
CMD ["serve", "-s", "dist", "-l", "3000"]
