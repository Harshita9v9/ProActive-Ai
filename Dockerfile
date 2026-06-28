# Base image
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application (compiles Vite frontend to dist/ and server to dist/server.cjs)
RUN npm run build

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

# Copy only the compiled dist folder and production dependencies from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev

# Expose port 3000
EXPOSE 3000

# Set Node environment to production
ENV NODE_ENV=production

# Start the server
CMD ["npm", "start"]
