package user

import "testing"

func TestValidatePasswordChange(t *testing.T) {
	tests := []struct {
		name    string
		current string
		next    string
		wantErr bool
	}{
		{"empty current", "", "newpass123", true},
		{"empty new", "oldpass123", "", true},
		{"too short", "oldpass123", "short", true},
		{"same password", "samepass123", "samepass123", true},
		{"valid change", "oldpass123", "newpass123", false},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			msg := validatePasswordChange(tc.current, tc.next)
			if tc.wantErr && msg == "" {
				t.Errorf("expected validation error, got empty string")
			}
			if !tc.wantErr && msg != "" {
				t.Errorf("expected no error, got %q", msg)
			}
		})
	}
}
