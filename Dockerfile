# The web app (static files) served by Caddy, which also fronts the API and published sites.
# Build from this folder: docker build --build-arg VITE_API_URL=https://api.example.com/api/v1 -t pebblo-web .
# In production it is built by pebblo-backend/deploy/compose.yml, which passes the settings below.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . ./
ARG VITE_API_URL
ARG VITE_APP_URL
ARG VITE_SITE_URL
ARG VITE_APPS_DOMAIN
ARG VITE_CONTACT_EMAIL
ARG VITE_GST_PERCENT
ARG VITE_CURRENCIES
ARG VITE_SENTRY_DSN
ARG VITE_RELEASE
ENV VITE_USE_MOCKS=false
RUN test -n "$VITE_API_URL" || (echo "Set --build-arg VITE_API_URL" && exit 1)
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv/app
COPY Caddyfile /etc/caddy/Caddyfile
