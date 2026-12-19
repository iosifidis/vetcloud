package mailer

import (
	"strings"
	"testing"

	"github.com/iosifidis/vetcloud/internal/crypto"
)

func TestValidateConfig(t *testing.T) {
	tests := []struct {
		name    string
		cfg     Config
		wantErr bool
	}{
		{"missing host", Config{Port: 587, From: "a@b.gr", Encryption: "starttls"}, true},
		{"invalid port", Config{Host: "smtp.example.gr", Port: 0, From: "a@b.gr"}, true},
		{"missing from", Config{Host: "smtp.example.gr", Port: 587}, true},
		{"invalid encryption", Config{Host: "smtp.example.gr", Port: 587, From: "a@b.gr", Encryption: "ssl3"}, true},
		{"valid starttls", Config{Host: "smtp.example.gr", Port: 587, From: "clinic@vetcare.gr", Encryption: "starttls"}, false},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			err := ValidateConfig(tc.cfg)
			if tc.wantErr && err == nil {
				t.Errorf("expected error, got nil")
			}
			if !tc.wantErr && err != nil {
				t.Errorf("unexpected error: %v", err)
			}
		})
	}
}

func TestFormatMessage(t *testing.T) {
	raw := string(FormatMessage("clinic@vetcare.gr", "owner@example.gr", "Υπενθύμιση Εμβολιασμού", "Καλημέρα σας!"))

	if !strings.Contains(raw, "From: clinic@vetcare.gr\r\n") {
		t.Error("missing From header")
	}
	if !strings.Contains(raw, "To: owner@example.gr\r\n") {
		t.Error("missing To header")
	}
	if !strings.Contains(raw, "Content-Type: text/plain; charset=UTF-8\r\n") {
		t.Error("missing UTF-8 Content-Type header")
	}
	if !strings.Contains(raw, "Καλημέρα σας!") {
		t.Error("missing Greek body")
	}
}

func TestSMTPPasswordEncryptionRoundtrip(t *testing.T) {
	key := make([]byte, 32)
	for i := range key {
		key[i] = byte(i + 1)
	}
	secret := "smtp-app-password-!@#"

	enc, err := crypto.Encrypt(key, secret)
	if err != nil {
		t.Fatalf("Encrypt() error: %v", err)
	}
	if enc == secret {
		t.Fatal("encrypted value should not equal plaintext")
	}

	dec, err := crypto.Decrypt(key, enc)
	if err != nil {
		t.Fatalf("Decrypt() error: %v", err)
	}
	if dec != secret {
		t.Errorf("Decrypt() = %q, want %q", dec, secret)
	}
}
