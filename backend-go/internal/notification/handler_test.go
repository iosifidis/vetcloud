package notification

import (
	"testing"

	"github.com/iosifidis/vetcloud/internal/db"
)

func TestCountUnread(t *testing.T) {
	items := []*db.Notification{
		{ID: 1, IsRead: false},
		{ID: 2, IsRead: true},
		{ID: 3, IsRead: false},
	}

	if got := CountUnread(items); got != 2 {
		t.Errorf("CountUnread() = %d, want 2", got)
	}
	if got := CountUnread(nil); got != 0 {
		t.Errorf("CountUnread(nil) = %d, want 0", got)
	}
}

func TestValidatePushSubscription(t *testing.T) {
	tests := []struct {
		name    string
		req     pushSubscribeRequest
		wantErr bool
	}{
		{"empty endpoint", pushSubscribeRequest{P256dhKey: "k", AuthKey: "a"}, true},
		{"invalid scheme", pushSubscribeRequest{Endpoint: "ftp://x", P256dhKey: "k", AuthKey: "a"}, true},
		{"missing keys", pushSubscribeRequest{Endpoint: "https://fcm.googleapis.com/123"}, true},
		{"valid subscription", pushSubscribeRequest{Endpoint: "https://fcm.googleapis.com/123", P256dhKey: "pub", AuthKey: "sec"}, false},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			msg := validatePushSubscription(&tc.req)
			if tc.wantErr && msg == "" {
				t.Error("expected validation error, got none")
			}
			if !tc.wantErr && msg != "" {
				t.Errorf("unexpected error: %q", msg)
			}
		})
	}
}
