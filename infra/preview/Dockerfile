# Images for the private owner preview: the API and the website. Not for production.
# Build from the repository root:
#   docker build -f infra/preview/Dockerfile --target api -t film-preview-api .
#   docker build -f infra/preview/Dockerfile --target web -t film-preview-web .
FROM node:22-alpine AS deps
RUN corepack enable
WORKDIR /repo
COPY . .
# The phone app and the admin app are not part of the preview.
RUN pnpm install --frozen-lockfile \
    --filter "@film/api..." --filter "@film/web..." --filter "@film/db..."

FROM deps AS api
RUN pnpm --filter @film/api build
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4000
EXPOSE 4000
USER node
# Applies database migrations, then starts. The API refuses to start if its settings
# are unsafe (see packages/domain/src/env.ts).
CMD ["sh", "-c", "pnpm --filter @film/db migrate && cd apps/api && exec node dist/server.js"]

FROM deps AS web
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @film/web build && chown -R node:node apps/web/.next
ENV NODE_ENV=production
EXPOSE 3000
USER node
CMD ["pnpm", "--filter", "@film/web", "start"]
