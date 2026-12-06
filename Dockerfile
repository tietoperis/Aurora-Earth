# syntax=docker/dockerfile:1
#
# Aurora Earth — multi-stage image.
#   deps    : install exact dependency tree from package-lock.json
#   dev     : Vite dev server for local development (source is bind-mounted by compose)
#   build   : type-check, unit tests, production build
#   runtime : minimal non-root nginx serving the static build on :8080
#
# No secrets are needed or accepted at build time.

# Base images are pinned by digest (multi-arch index); Dependabot proposes updates.

# ---------- deps ----------
FROM node:26-alpine@sha256:454d0b047f8c94058fee4e5c4c05c6ff84eb61989321c334cbb6f343f295a9eb AS deps
WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false
COPY package.json package-lock.json ./
RUN npm ci --no-audit

# ---------- dev ----------
FROM node:26-alpine@sha256:454d0b047f8c94058fee4e5c4c05c6ff84eb61989321c334cbb6f343f295a9eb AS dev
ENV NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false
WORKDIR /app
# node_modules is a named volume in compose; pre-create it so the volume is owned by `node`.
RUN mkdir -p /app/node_modules && chown -R node:node /app
COPY --chmod=755 docker/dev-entrypoint.sh /usr/local/bin/dev-entrypoint
USER node
EXPOSE 5173
ENTRYPOINT ["dev-entrypoint"]
CMD ["npm", "run", "dev"]

# ---------- build ----------
FROM deps AS build
COPY . .
RUN npm run check && npm run build

# ---------- runtime ----------
FROM nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e AS runtime
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
# Image default user is the unprivileged `nginx` (uid 101); stated explicitly for clarity.
USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
