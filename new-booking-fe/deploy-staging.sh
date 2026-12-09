#!/bin/bash

set -e

# === CONFIGURATION ===
DOCKER_USERNAME="eyedesign"
DOCKER_PASSWORD=""
IMAGE_NAME="eyedesign/eds:booking-fe"

REMOTE_USER="ubuntu"
REMOTE_HOST="54.179.131.20"             
REMOTE_DIR="svc/dev"
REMOTE_PASSWORD=""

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
echo "🚀 Connecting to staging server and deploying..."

# Sử dụng ssh với key file hoặc interactive password
ssh -i ~/.ssh/mykey.pem -o StrictHostKeyChecking=no "$REMOTE_USER@$REMOTE_HOST" << EOF
  set -e
  echo "📥 Pulling latest image..."
  docker pull "$IMAGE_NAME"

  echo "📦 Deploying via docker-compose..."
  cd "$REMOTE_DIR"
  docker compose up -d

  echo "✅ Staging deployment successful."
EOF
