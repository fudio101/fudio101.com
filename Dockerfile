# Node 26 is the current LTS ("Lithium"); Alpine keeps the build stage small.
FROM node:26-alpine3.24 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Unprivileged nginx: runs as uid 101 and listens on 8080, so no root or
# extra capabilities are needed behind Traefik.
FROM nginxinc/nginx-unprivileged:1.30-alpine3.24
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
# busybox wget ships with the alpine image; no curl needed.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
