package main

import (
	"database/sql"
	"fmt"
	"os"
	pathpkg "path/filepath"
	"strings"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
	_ "modernc.org/sqlite"
)

type dialect string

const (
	sqliteDialect   dialect = "sqlite"
	postgresDialect dialect = "postgres"
)

type store struct {
	db      *sql.DB
	dialect dialect
}

func openStore(databaseURL string) (*store, error) {
	if databaseURL == "" {
		databaseURL = "sqlite://data/taiwan-lifestyle.db"
	}

	databaseDialect := sqliteDialect
	driver := "sqlite"
	dsn := databaseURL
	if strings.HasPrefix(databaseURL, "postgres://") || strings.HasPrefix(databaseURL, "postgresql://") {
		databaseDialect, driver = postgresDialect, "pgx"
	} else {
		dsn = strings.TrimPrefix(databaseURL, "sqlite://")
		if dsn != ":memory:" && !strings.HasPrefix(dsn, "file:") {
			if err := os.MkdirAll(pathpkg.Dir(dsn), 0o755); err != nil { return nil, err }
			dsn = "file:" + dsn + "?_pragma=busy_timeout(5000)"
		}
	}

	db, err := sql.Open(driver, dsn)
	if err != nil { return nil, err }
	if err := db.Ping(); err != nil { db.Close(); return nil, err }
	store := &store{db: db, dialect: databaseDialect}
	if err := store.migrate(); err != nil { db.Close(); return nil, err }
	return store, nil
}

func (store *store) close() error { return store.db.Close() }

func (store *store) migrate() error {
	runID := "INTEGER PRIMARY KEY AUTOINCREMENT"
	if store.dialect == postgresDialect { runID = "BIGSERIAL PRIMARY KEY" }
	statements := []string{
		fmt.Sprintf(`CREATE TABLE IF NOT EXISTS sync_runs (id %s, completed_at_unix BIGINT NOT NULL)`, runID),
		`CREATE TABLE IF NOT EXISTS source_sync_results (run_id BIGINT NOT NULL, source_name TEXT NOT NULL, status TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', PRIMARY KEY (run_id, source_name))`,
		`CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, title TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, performer TEXT NOT NULL, venue TEXT NOT NULL, ticket_status TEXT NOT NULL, source_name TEXT NOT NULL, source_url TEXT NOT NULL)`,
		`CREATE INDEX IF NOT EXISTS events_start_date_idx ON events(start_date)`,
	}
	for _, statement := range statements {
		if _, err := store.db.Exec(statement); err != nil { return err }
	}
	return nil
}

func (store *store) query(query string) string {
	if store.dialect != postgresDialect { return query }
	for index := 1; strings.ContainsRune(query, '?'); index++ {
		query = strings.Replace(query, "?", fmt.Sprintf("$%d", index), 1)
	}
	return query
}

func (store *store) replace(events []eventRow, sourceResults []sourceResult, syncedAt time.Time) error {
	transaction, err := store.db.Begin()
	if err != nil { return err }
	defer transaction.Rollback()
	if _, err = transaction.Exec(`DELETE FROM events`); err != nil { return err }

	insertEvent := store.query(`INSERT INTO events (id, title, start_date, end_date, performer, venue, ticket_status, source_name, source_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	for _, event := range events {
		if _, err = transaction.Exec(insertEvent, event.ID, event.Title, event.StartDate, event.EndDate, event.Performer, event.Venue, event.TicketStatus, event.SourceName, event.SourceURL); err != nil { return err }
	}

	var runID int64
	if store.dialect == postgresDialect {
		err = transaction.QueryRow(`INSERT INTO sync_runs (completed_at_unix) VALUES ($1) RETURNING id`, syncedAt.Unix()).Scan(&runID)
	} else {
		result, insertErr := transaction.Exec(`INSERT INTO sync_runs (completed_at_unix) VALUES (?)`, syncedAt.Unix())
		if insertErr != nil { return insertErr }
		runID, err = result.LastInsertId()
	}
	if err != nil { return err }

	insertSource := store.query(`INSERT INTO source_sync_results (run_id, source_name, status, detail) VALUES (?, ?, ?, ?)`)
	for _, source := range sourceResults {
		if _, err = transaction.Exec(insertSource, runID, source.SourceName, source.Status, source.Detail); err != nil { return err }
	}
	return transaction.Commit()
}

func (store *store) snapshot() ([]eventRow, []sourceResult, *time.Time, error) {
	eventRows, err := store.db.Query(`SELECT id, title, start_date, end_date, performer, venue, ticket_status, source_name, source_url FROM events ORDER BY start_date, title`)
	if err != nil { return nil, nil, nil, err }
	defer eventRows.Close()
	events := []eventRow{}
	for eventRows.Next() {
		var event eventRow
		if err := eventRows.Scan(&event.ID, &event.Title, &event.StartDate, &event.EndDate, &event.Performer, &event.Venue, &event.TicketStatus, &event.SourceName, &event.SourceURL); err != nil { return nil, nil, nil, err }
		events = append(events, event)
	}
	if err := eventRows.Err(); err != nil { return nil, nil, nil, err }

	var runID, completedAtUnix int64
	err = store.db.QueryRow(`SELECT id, completed_at_unix FROM sync_runs ORDER BY id DESC LIMIT 1`).Scan(&runID, &completedAtUnix)
	if err == sql.ErrNoRows { return events, []sourceResult{}, nil, nil }
	if err != nil { return nil, nil, nil, err }
	sourceRows, err := store.db.Query(store.query(`SELECT source_name, status, detail FROM source_sync_results WHERE run_id = ? ORDER BY source_name`), runID)
	if err != nil { return nil, nil, nil, err }
	defer sourceRows.Close()
	sources := []sourceResult{}
	for sourceRows.Next() {
		var source sourceResult
		if err := sourceRows.Scan(&source.SourceName, &source.Status, &source.Detail); err != nil { return nil, nil, nil, err }
		sources = append(sources, source)
	}
	if err := sourceRows.Err(); err != nil { return nil, nil, nil, err }
	completedAt := time.Unix(completedAtUnix, 0).UTC()
	return events, sources, &completedAt, nil
}
