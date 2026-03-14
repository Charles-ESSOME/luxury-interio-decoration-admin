# ────────────────────────────────────────────
# Stage 1: Build Admin Angular
# ────────────────────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app
ARG NG_BUILD_CONFIGURATION=production
COPY package*.json ./
RUN npm ci --prefer-offline
COPY . .
RUN npx ng build --configuration ${NG_BUILD_CONFIGURATION}

# ────────────────────────────────────────────
# Stage 2: Serve with Nginx
# ────────────────────────────────────────────
FROM nginx:alpine
COPY --from=build /app/dist/admin/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
