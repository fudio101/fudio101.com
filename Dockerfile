# Node 26 is the current LTS ("Lithium"); Alpine keeps the build stage small.
# Base images are pinned by digest; Dependabot bumps the digest when the tag is rebuilt.
FROM node:26-alpine3.24@sha256:5ad993aa6dbdfde1ee44f2e9d3cfba127e9985815965d4269b7ade77b54a8392 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Unprivileged nginx: runs as uid 101 and listens on 8080, so no root or
# extra capabilities are needed behind Traefik.
FROM nginxinc/nginx-unprivileged:1.30-alpine3.24@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
# Upstream rebuilds this tag only every few weeks, so Alpine and nginx fixes lag
# behind. Patch at build time: drop the dynamic modules this site never loads
# (njs, xslt, geoip, image-filter), let nginx float within its stable line
# (1.30.x) instead of the exact version the base pinned, then upgrade every
# package from Alpine and from nginx.org (signing key ships with the image).
USER root
RUN apk del --no-cache nginx-module-geoip nginx-module-image-filter nginx-module-njs nginx-module-xslt \
 && sed -i 's/^nginx=\([0-9]*\.[0-9]*\)\..*/nginx~\1/' /etc/apk/world \
 && apk upgrade --no-cache \
      -X "https://nginx.org/packages/alpine/v$(cut -d. -f1,2 /etc/alpine-release)/main"
USER 101
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
# busybox wget ships with the alpine image; no curl needed.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
