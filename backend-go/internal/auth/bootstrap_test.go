package auth

import "testing"

func TestValidateBootstrapAdmin(t *testing.T) {
	tests := []struct {
		name       string
		username   string
		password   string
		wantSeed   bool
		wantErr    bool
	}{
		{"both empty skips", "", "", false, false},
		{"username only fails", "admin", "", false, true},
		{"password only fails", "", "secret123", false, true},
		{"short password fails", "admin", "short", false, true},
		{"valid credentials", "admin", "StrongPass123!", true, false},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			seed, err := ValidateBootstrapAdmin(tc.username, tc.password)
			if tc.wantErr && err == nil {
				t.Errorf("expected error, got nil")
			}
			if !tc.wantErr && err != nil {
				t.Errorf("unexpected error: %v", err)
			}
			if seed != tc.wantSeed {
				t.Errorf("ValidateBootstrapAdmin() seed = %v, want %v", seed, tc.wantSeed)
			}
		})
	}
}
