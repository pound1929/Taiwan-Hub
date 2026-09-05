package main

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

type healthResponse struct {
	Status string `json:"status"`
	Time   string `json:"time"`
}

type eventRow struct {
	ID           string `json:"id"`
	Title        string `json:"title"`
	StartDate    string `json:"start_date"`
	EndDate      string `json:"end_date"`
	Performer    string `json:"performer"`
	Venue        string `json:"venue"`
	TicketStatus string `json:"ticket_status"`
	SourceName   string `json:"source_name"`
	SourceURL    string `json:"source_url"`
}

type sourceResult struct {
	SourceName string `json:"source_name"`
	Status     string `json:"status"`
	Detail     string `json:"detail,omitempty"`
}

type crawlerResult struct {
	Events        []eventRow     `json:"events"`
	SourceResults []sourceResult `json:"source_results"`
}

type catalog struct {
	store *store
}

func main() {
	address := listenAddress()
	store, err := openStore(os.Getenv("DATABASE_URL"))
	if err != nil {
		slog.Error("database initialization failed", "error", err)
		os.Exit(1)
	}
	defer store.close()

	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", healthHandler)
	mux.HandleFunc("GET /readyz", healthHandler)
	catalog := &catalog{store: store}
	mux.HandleFunc("GET /api/v1/events", catalog.eventsHandler)
	mux.HandleFunc("POST /api/v1/admin/sync", catalog.syncHandler)

	server := &http.Server{
		Addr:              address,
		Handler:           requestLogger(mux),
		ReadHeaderTimeout: 5 * time.Second,
	}

	slog.Info("API listening", "address", address, "database", store.dialect)
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		slog.Error("API stopped", "error", err)
		os.Exit(1)
	}
}

func listenAddress() string {
	if address := os.Getenv("API_ADDR"); address != "" {
		return address
	}
	if port := os.Getenv("PORT"); port != "" {
		return "0.0.0.0:" + port
	}
	return "127.0.0.1:8080"
}

func healthHandler(writer http.ResponseWriter, _ *http.Request) {
	writeJSON(writer, http.StatusOK, healthResponse{Status: "ok", Time: time.Now().UTC().Format(time.RFC3339)})
}

func (catalog *catalog) eventsHandler(writer http.ResponseWriter, _ *http.Request) {
	events, sourceResults, lastSyncedAt, err := catalog.store.snapshot()
	if err != nil {
		writeJSON(writer, http.StatusInternalServerError, map[string]string{"error": "catalog read failed"})
		return
	}
	writeJSON(writer, http.StatusOK, map[string]any{
		"events":         events,
		"source_results": sourceResults,
		"last_synced_at": lastSyncedAt,
	})
}

func (catalog *catalog) syncHandler(writer http.ResponseWriter, request *http.Request) {
	if !syncAuthorized(request) {
		writeJSON(writer, http.StatusForbidden, map[string]string{"error": "admin authorization required"})
		return
	}

	result, err := runCrawler(request.Context())
	if err != nil {
		slog.Error("crawler sync failed", "error", err)
		writeJSON(writer, http.StatusBadGateway, map[string]string{"error": "crawler sync failed", "detail": err.Error()})
		return
	}

	now := time.Now().UTC()
	if err := catalog.store.replace(result.Events, result.SourceResults, now); err != nil {
		slog.Error("catalog persistence failed", "error", err)
		writeJSON(writer, http.StatusInternalServerError, map[string]string{"error": "catalog persistence failed"})
		return
	}
	writeJSON(writer, http.StatusOK, map[string]any{
		"events":         result.Events,
		"last_synced_at": now,
		"source_results": result.SourceResults,
	})
}

func syncAuthorized(request *http.Request) bool {
	expectedToken := os.Getenv("ADMIN_SYNC_TOKEN")
	if expectedToken == "" {
		return request.Header.Get("X-Local-Admin") == "true"
	}
	providedToken := strings.TrimPrefix(request.Header.Get("Authorization"), "Bearer ")
	return subtle.ConstantTimeCompare([]byte(providedToken), []byte(expectedToken)) == 1
}

func runCrawler(parent context.Context) (crawlerResult, error) {
	workingDirectory, err := os.Getwd()
	if err != nil {
		return crawlerResult{}, err
	}
	crawlerDirectory := filepath.Join(workingDirectory, "..", "crawler")
	contextWithTimeout, cancel := context.WithTimeout(parent, 45*time.Second)
	defer cancel()
	command := exec.CommandContext(contextWithTimeout, "pnpm", "--silent", "--dir", crawlerDirectory, "exec", "tsx", "src/cli.ts")
	output, err := command.Output()
	if contextWithTimeout.Err() != nil {
		return crawlerResult{}, errors.New("crawler exceeded the 45 second sync limit")
	}
	if err != nil {
		return crawlerResult{}, err
	}

	var result crawlerResult
	if err := json.Unmarshal(output, &result); err != nil {
		return crawlerResult{}, errors.New("crawler returned invalid JSON")
	}
	return result, nil
}

func writeJSON(writer http.ResponseWriter, status int, payload any) {
	writer.Header().Set("Content-Type", "application/json; charset=utf-8")
	writer.WriteHeader(status)
	_ = json.NewEncoder(writer).Encode(payload)
}

func requestLogger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		started := time.Now()
		next.ServeHTTP(writer, request)
		slog.Info("request", "method", request.Method, "path", request.URL.Path, "duration", time.Since(started))
	})
}
