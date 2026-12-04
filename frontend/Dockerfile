# The TEZG web client: the Vite build served by nginx, which also proxies /api/* to the backend, so the
# browser sees one origin (FRONTEND_PLAN.md §4, BE-4). Built and started by the root docker-compose.yml.
FROM node:22.12.0-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# postinstall installs the lint and codegen toolchain (tools/), which the build does not need.
RUN npm ci --ignore-scripts
COPY . .
RUN npx vite build

FROM nginx:1.27.3-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
