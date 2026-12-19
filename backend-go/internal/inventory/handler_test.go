package inventory

import (
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

func TestComputeStatus(t *testing.T) {
	now := time.Date(2026, 12, 19, 10, 0, 0, 0, time.UTC)

	tests := []struct {
		name      string
		qty       int32
		threshold int32
		expiry    pgtype.Date
		want      string
	}{
		{
			name:      "expired takes priority",
			qty:       20,
			threshold: 5,
			expiry:    pgtype.Date{Time: time.Date(2026, 12, 10, 0, 0, 0, 0, time.UTC), Valid: true},
			want:      StatusExpired,
		},
		{
			name:      "low stock when qty <= threshold",
			qty:       4,
			threshold: 5,
			expiry:    pgtype.Date{Time: time.Date(2027, 6, 1, 0, 0, 0, 0, time.UTC), Valid: true},
			want:      StatusLowStock,
		},
		{
			name:      "expiring soon within 30 days",
			qty:       15,
			threshold: 5,
			expiry:    pgtype.Date{Time: time.Date(2027, 1, 10, 0, 0, 0, 0, time.UTC), Valid: true},
			want:      StatusExpiringSoon,
		},
		{
			name:      "ok when sufficient stock and far expiry",
			qty:       22,
			threshold: 5,
			expiry:    pgtype.Date{Time: time.Date(2027, 10, 18, 0, 0, 0, 0, time.UTC), Valid: true},
			want:      StatusOK,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := ComputeStatus(tc.qty, tc.threshold, tc.expiry, now)
			if got != tc.want {
				t.Errorf("ComputeStatus() = %q, want %q", got, tc.want)
			}
		})
	}
}

func TestApplyStockMovement(t *testing.T) {
	newQty, delta, err := ApplyStockMovement(10, "IN", 5)
	if err != nil || newQty != 15 || delta != 5 {
		t.Fatalf("IN movement unexpected: qty=%d delta=%d err=%v", newQty, delta, err)
	}

	newQty, delta, err = ApplyStockMovement(10, "OUT", 4)
	if err != nil || newQty != 6 || delta != -4 {
		t.Fatalf("OUT movement unexpected: qty=%d delta=%d err=%v", newQty, delta, err)
	}

	if _, _, err := ApplyStockMovement(3, "OUT", 5); err == nil {
		t.Error("expected error for insufficient stock on OUT movement")
	}

	newQty, delta, err = ApplyStockMovement(10, "ADJUST", -2)
	if err != nil || newQty != 8 || delta != -2 {
		t.Fatalf("ADJUST movement unexpected: qty=%d delta=%d err=%v", newQty, delta, err)
	}

	if _, _, err := ApplyStockMovement(10, "INVALID", 1); err == nil {
		t.Error("expected error for invalid movementType")
	}
}
