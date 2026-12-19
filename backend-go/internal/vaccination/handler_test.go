package vaccination

import (
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

func TestComputeStatus(t *testing.T) {
	now := time.Date(2026, 12, 19, 10, 0, 0, 0, time.UTC)

	tests := []struct {
		name    string
		nextDue pgtype.Date
		want    string
	}{
		{
			name:    "null next due is ACTIVE",
			nextDue: pgtype.Date{Valid: false},
			want:    StatusActive,
		},
		{
			name:    "past date is OVERDUE",
			nextDue: pgtype.Date{Time: time.Date(2026, 12, 18, 0, 0, 0, 0, time.UTC), Valid: true},
			want:    StatusOverdue,
		},
		{
			name:    "today is DUE_SOON",
			nextDue: pgtype.Date{Time: time.Date(2026, 12, 19, 0, 0, 0, 0, time.UTC), Valid: true},
			want:    StatusDueSoon,
		},
		{
			name:    "within 30 days is DUE_SOON",
			nextDue: pgtype.Date{Time: time.Date(2027, 1, 15, 0, 0, 0, 0, time.UTC), Valid: true},
			want:    StatusDueSoon,
		},
		{
			name:    "beyond 30 days is ACTIVE",
			nextDue: pgtype.Date{Time: time.Date(2027, 3, 1, 0, 0, 0, 0, time.UTC), Valid: true},
			want:    StatusActive,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := ComputeStatus(tc.nextDue, now)
			if got != tc.want {
				t.Errorf("ComputeStatus() = %q, want %q", got, tc.want)
			}
		})
	}
}

func TestValidateVaccinationRequest(t *testing.T) {
	tests := []struct {
		name    string
		req     vaccinationRequest
		wantErr bool
	}{
		{
			name:    "missing patientId",
			req:     vaccinationRequest{ProductName: "Rabies", AdministeredAt: "2026-12-19"},
			wantErr: true,
		},
		{
			name:    "missing productName",
			req:     vaccinationRequest{PatientID: 1, AdministeredAt: "2026-12-19"},
			wantErr: true,
		},
		{
			name:    "invalid category",
			req:     vaccinationRequest{PatientID: 1, ProductName: "Rabies", Category: "INVALID", AdministeredAt: "2026-12-19"},
			wantErr: true,
		},
		{
			name:    "invalid administeredAt",
			req:     vaccinationRequest{PatientID: 1, ProductName: "Rabies", AdministeredAt: "19-12-2026"},
			wantErr: true,
		},
		{
			name:    "valid default category",
			req:     vaccinationRequest{PatientID: 1, ProductName: "Nobivac Rabies", AdministeredAt: "2026-12-19", NextDueAt: "2027-12-19"},
			wantErr: false,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			msg := validateVaccinationRequest(&tc.req)
			if tc.wantErr && msg == "" {
				t.Errorf("expected error, got none")
			}
			if !tc.wantErr && msg != "" {
				t.Errorf("unexpected error: %q", msg)
			}
		})
	}
}
