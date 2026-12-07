FROM node:22-bookworm-slim

# Hugging Face Spaces runs containers as UID 1000 (built-in `node` user)
WORKDIR /app

# Install dependencies first for better Docker layer caching
COPY --chown=node:node package.json ./

USER node

RUN npm install --no-audit --no-fund

# Copy project files (non-runtime directories excluded via .dockerignore)
COPY --chown=node:node . .

# Ensure local fallback data directory is writable by UID 1000
RUN mkdir -p /app/data

# Build Vite production bundle into /app/dist
RUN npm run build

# Hugging Face Spaces listens on port 7860 by default
ENV NODE_ENV=production
ENV PORT=7860

EXPOSE 7860

CMD ["./node_modules/.bin/tsx", "server.ts"]
