# syntax=docker/dockerfile:1

# ---------- Étape 1 : build Angular (production + SSR) ----------
# Node 24 LTS : Angular 22 exige ^22.22.3 || ^24.15.0 || >=26.
FROM node:24-alpine AS build
WORKDIR /app

# Dépendances d'abord : couche réutilisée tant que le lockfile ne change pas.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY . .
RUN npx ng build --configuration production

# ---------- Étape 2 : runtime SSR (Node seul, sans node_modules) ----------
FROM node:24-alpine AS runtime

# Correctifs de sécurité Alpine publiés après l'image de base (busybox, openssl...).
RUN apk upgrade --no-cache

# Le bundle serveur Angular embarque Express : npm/npx/corepack sont inutiles au runtime
# (surface d'attaque et vulnérabilités en moins).
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /opt/yarn* /usr/local/bin/yarn*

# NG_ALLOWED_HOSTS : hôtes acceptés par le SSR (protection SSRF d'Angular), séparés par des virgules.
# À compléter avec le domaine public (ex. quickorder.localhost) en Compose / Kubernetes.
ENV NODE_ENV=production \
    PORT=4000 \
    NG_ALLOWED_HOSTS=localhost
WORKDIR /app
COPY --from=build --chown=node:node /app/dist/frontend ./dist/frontend

# Utilisateur non-root fourni par l'image officielle (uid 1000).
USER node
EXPOSE 4000

HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/healthz > /dev/null || exit 1

# Équivalent du script npm "serve:ssr:frontend", lancé directement par Node (signaux reçus par PID 1).
CMD ["node", "dist/frontend/server/server.mjs"]
