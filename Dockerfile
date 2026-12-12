# ==========================================
# Stage 1 : Build de l'application React/Vite
# Compatible multi-architecture (x86_64 & linux_arm64 / Raspberry Pi)
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app

# Arguments de build passés par Coolify (Build Variables)
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY

ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

# Installation des dépendances avec cache
COPY package.json package-lock.json* .npmrc* ./
RUN npm ci

# Copie du code source et build de production
COPY . .
RUN npm run build

# ==========================================
# Stage 2 : Serveur Web Nginx ultra-léger (< 15 Mo RAM)
# ==========================================
FROM nginx:stable-alpine

# Configuration Nginx pour React Router (SPA) + Cache PWA
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copie des fichiers compilés
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
