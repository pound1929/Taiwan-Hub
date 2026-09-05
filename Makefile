.PHONY: dev-web dev-api test-api

dev-web:
	pnpm dev:web

dev-api:
	cd apps/api && go run ./cmd/server

test-api:
	cd apps/api && go test ./...
