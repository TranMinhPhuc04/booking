#!/bin/bash

set -e

# === CONFIGURATION ===
DOCKER_USERNAME="komoroot"
DOCKER_PASSWORD=""
IMAGE_NAME="komoroot/komobook:booking-fe"

# === 1. Docker Login ===
echo "🔐 Logging in to Docker Hub..."
echo "$DOCKER_PASSWORD" | docker login -u "$DOCKER_USERNAME" --password-stdin

# === 2. Build Image ===
echo "🛠️ Building Docker image: $IMAGE_NAME"
docker build --platform linux/amd64 -t "$IMAGE_NAME" .

# === 3. Push Image ===
echo "📤 Pushing Docker image to Docker Hub..."
docker push "$IMAGE_NAME"

# === 4. SSH into Remote and Deploy ===
echo "🚀 Push docker image to docker hub successfully"