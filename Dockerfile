# Build the Go API separately, then keep Node + pnpm in the runtime image for
# the existing TypeScript crawler invoked by the protected sync endpoint.
FROM golang:1.25-alpine AS api-build
WORKDIR /build/apps/api
COPY apps/api/go.mod apps/api/go.sum ./
RUN go mod download
COPY apps/api ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/taiwan-hub-api ./cmd/server

FROM node:24-alpine
RUN apk add --no-cache ca-certificates && corepack enable
WORKDIR /srv
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/package.json
COPY apps/crawler/package.json ./apps/crawler/package.json
RUN pnpm install --frozen-lockfile --filter @taiwan-hub/crawler
COPY apps/crawler ./apps/crawler
COPY --from=api-build /out/taiwan-hub-api ./apps/api/server
WORKDIR /srv/apps/api
CMD ["./server"]
