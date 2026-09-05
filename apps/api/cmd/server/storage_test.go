package main

import (
	pathpkg "path/filepath"
	"testing"
	"time"
)

func TestSQLiteCatalogPersistsAcrossConnections(t *testing.T) {
	databasePath := pathpkg.Join(t.TempDir(), "catalog.db")
	store, err := openStore("sqlite://" + databasePath)
	if err != nil { t.Fatal(err) }
	syncedAt := time.Date(2026, 9, 5, 0, 0, 0, 0, time.UTC)
	err = store.replace([]eventRow{{ID: "event-1", Title: "Test event", StartDate: "2026-09-06", EndDate: "2026-09-06", Venue: "Taipei"}}, []sourceResult{{SourceName: "Fixture", Status: "synced"}}, syncedAt)
	if err != nil { t.Fatal(err) }
	if err := store.close(); err != nil { t.Fatal(err) }

	reopened, err := openStore("sqlite://" + databasePath)
	if err != nil { t.Fatal(err) }
	defer reopened.close()
	events, sources, storedTime, err := reopened.snapshot()
	if err != nil { t.Fatal(err) }
	if len(events) != 1 || events[0].Title != "Test event" { t.Fatalf("unexpected events: %#v", events) }
	if len(sources) != 1 || sources[0].SourceName != "Fixture" { t.Fatalf("unexpected sources: %#v", sources) }
	if storedTime == nil || !storedTime.Equal(syncedAt) { t.Fatalf("unexpected sync time: %v", storedTime) }
}
