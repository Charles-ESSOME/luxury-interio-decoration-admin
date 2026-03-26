# ────────────────────────────────────────────
# Stage 1: Build Admin Angular
# ────────────────────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app
ARG NG_BUILD_CONFIGURATION=production
COPY . .
# Offline-friendly: reuse host-installed deps instead of downloading from npm registry.
RUN test -d node_modules || (echo "Missing node_modules in build context. Run 'cd admin && npm ci' on the host first." >&2 && exit 1)
RUN ./node_modules/.bin/ng build --configuration ${NG_BUILD_CONFIGURATION}

# ────────────────────────────────────────────
# Stage 2: Serve with Nginx
# ────────────────────────────────────────────
FROM nginx:alpine
COPY --from=build /app/dist/admin/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
