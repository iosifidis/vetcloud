package db

import (
	"reflect"
	"testing"
)

func TestFilterUpMigrations(t *testing.T) {
	input := []string{
		"000002_seed_data.up.sql",
		"000001_init_schema.down.sql",
		"000003_catalog.up.sql",
		"000001_init_schema.up.sql",
		"README.md",
	}

	got := FilterUpMigrations(input)
	want := []string{
		"000001_init_schema.up.sql",
		"000002_seed_data.up.sql",
		"000003_catalog.up.sql",
	}

	if !reflect.DeepEqual(got, want) {
		t.Fatalf("FilterUpMigrations() = %v, want %v", got, want)
	}
}
