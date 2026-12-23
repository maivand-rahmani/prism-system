# One Next.js app of this workspace (Showcase or Reference App) as a small
# server image. Build context: the repository root, filtered by
# Dockerfile.dockerignore. Built and run by ops/prism; nothing here is secret.
#
# APP is the folder name under apps/. Only that app and the workspace packages
# it depends on are installed and built, so browser tests, native packages and
# tools never reach this image. The final stage holds the traced server output,
# not the workspace.
ARG NODE_IMAGE=node:22.24.0-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400

FROM ${NODE_IMAGE} AS build
ARG APP=showcase
ENV NEXT_TELEMETRY_DISABLED=1 \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    CI=1
RUN corepack enable pnpm
WORKDIR /repo
COPY . .
# The store is a build cache on the server: later updates download only what changed.
RUN --mount=type=cache,id=prism-pnpm-store,target=/pnpm-store \
    pnpm install --frozen-lockfile --store-dir /pnpm-store \
      --filter "{.}" --filter "@prism-system/${APP}..."
RUN PRISM_STANDALONE=1 pnpm --filter "@prism-system/${APP}..." run build \
 && mkdir -p "apps/${APP}/public" \
 && test -f "apps/${APP}/.next/standalone/apps/${APP}/server.js"

FROM ${NODE_IMAGE} AS run
ARG APP=showcase
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /srv/prism
COPY --from=build /repo/apps/${APP}/.next/standalone ./
COPY --from=build /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=build /repo/apps/${APP}/public ./apps/${APP}/public
COPY ops/docker/check-site.mjs ./check-site.mjs
WORKDIR /srv/prism/apps/${APP}
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=8s --start-period=30s --retries=3 \
  CMD ["node", "/srv/prism/check-site.mjs"]
CMD ["node", "server.js"]
