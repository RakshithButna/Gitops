# ---- Build frontend ----
FROM node:18-alpine AS frontend-build
WORKDIR /app/frontend
COPY app/package.json ./
RUN npm install
COPY app/ ./
RUN npm run build

# ---- Backend ----
FROM node:18-alpine
WORKDIR /app
COPY app/package-backend.json ./package.json
RUN npm install --production
COPY app/server.js ./
COPY --from=frontend-build /app/frontend/dist ./public

EXPOSE 3001
ENV NODE_ENV=production

CMD ["node", "server.js"]
