FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
ARG ADMIN_ID=""
ARG SUPPORT_AD_ID=""
ARG API_BASE_URL="https://baumito.space/api/v1"
ARG MEDIA_BASE_URL="https://media.baumito.space"
ENV ADMIN_ID=$ADMIN_ID
ENV SUPPORT_AD_ID=$SUPPORT_AD_ID
ENV API_BASE_URL=$API_BASE_URL
ENV MEDIA_BASE_URL=$MEDIA_BASE_URL
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ARG ADMIN_ID=""
ARG SUPPORT_AD_ID=""
ARG API_BASE_URL="https://baumito.space/api/v1"
ARG MEDIA_BASE_URL="https://media.baumito.space"
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
RUN printf 'admin_id: "%s"\nsupport_ad_id: "%s"\napi_base_url: "%s"\nmedia_base_url: "%s"\n' \
    "$ADMIN_ID" \
    "$SUPPORT_AD_ID" \
    "$API_BASE_URL" \
    "$MEDIA_BASE_URL" > ./config.yaml

EXPOSE 3000

CMD ["node", "server.js"]
