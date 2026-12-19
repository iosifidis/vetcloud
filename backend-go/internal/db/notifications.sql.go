// Code generated manually to mirror db/queries/notifications.sql.

package db

import (
	"context"

	"github.com/jackc/pgx/v5/pgtype"
)

type Notification struct {
	ID        int64              `json:"id"`
	UserID    pgtype.Int8        `json:"user_id"`
	Type      string             `json:"type"`
	Title     string             `json:"title"`
	Body      string             `json:"body"`
	LinkUrl   pgtype.Text        `json:"link_url"`
	IsRead    bool               `json:"is_read"`
	CreatedAt pgtype.Timestamptz `json:"created_at"`
}

type PushSubscription struct {
	ID        int64              `json:"id"`
	UserID    int64              `json:"user_id"`
	Endpoint  string             `json:"endpoint"`
	P256dhKey string             `json:"p256dh_key"`
	AuthKey   string             `json:"auth_key"`
	CreatedAt pgtype.Timestamptz `json:"created_at"`
}

const listNotificationsForUser = `-- name: ListNotificationsForUser :many
SELECT id, user_id, type, title, body, link_url, is_read, created_at
FROM notifications
WHERE user_id = $1 OR user_id IS NULL
ORDER BY created_at DESC, id DESC
LIMIT 30
`

func (q *Queries) ListNotificationsForUser(ctx context.Context, userID pgtype.Int8) ([]*Notification, error) {
	rows, err := q.db.Query(ctx, listNotificationsForUser, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*Notification{}
	for rows.Next() {
		var i Notification
		if err := rows.Scan(
			&i.ID, &i.UserID, &i.Type, &i.Title, &i.Body, &i.LinkUrl, &i.IsRead, &i.CreatedAt,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const markNotificationRead = `-- name: MarkNotificationRead :exec
UPDATE notifications
SET is_read = TRUE
WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)
`

func (q *Queries) MarkNotificationRead(ctx context.Context, id int64, userID pgtype.Int8) error {
	_, err := q.db.Exec(ctx, markNotificationRead, id, userID)
	return err
}

const markAllNotificationsRead = `-- name: MarkAllNotificationsRead :exec
UPDATE notifications
SET is_read = TRUE
WHERE (user_id = $1 OR user_id IS NULL) AND is_read = FALSE
`

func (q *Queries) MarkAllNotificationsRead(ctx context.Context, userID pgtype.Int8) error {
	_, err := q.db.Exec(ctx, markAllNotificationsRead, userID)
	return err
}

type UpsertPushSubscriptionParams struct {
	UserID    int64  `json:"user_id"`
	Endpoint  string `json:"endpoint"`
	P256dhKey string `json:"p256dh_key"`
	AuthKey   string `json:"auth_key"`
}

const upsertPushSubscription = `-- name: UpsertPushSubscription :one
INSERT INTO push_subscriptions (user_id, endpoint, p256dh_key, auth_key)
VALUES ($1, $2, $3, $4)
ON CONFLICT (endpoint) DO UPDATE SET
    user_id = EXCLUDED.user_id,
    p256dh_key = EXCLUDED.p256dh_key,
    auth_key = EXCLUDED.auth_key
RETURNING id, user_id, endpoint, p256dh_key, auth_key, created_at
`

func (q *Queries) UpsertPushSubscription(ctx context.Context, arg UpsertPushSubscriptionParams) (*PushSubscription, error) {
	row := q.db.QueryRow(ctx, upsertPushSubscription, arg.UserID, arg.Endpoint, arg.P256dhKey, arg.AuthKey)
	var i PushSubscription
	err := row.Scan(&i.ID, &i.UserID, &i.Endpoint, &i.P256dhKey, &i.AuthKey, &i.CreatedAt)
	return &i, err
}

const deletePushSubscription = `-- name: DeletePushSubscription :exec
DELETE FROM push_subscriptions
WHERE user_id = $1 AND endpoint = $2
`

func (q *Queries) DeletePushSubscription(ctx context.Context, userID int64, endpoint string) error {
	_, err := q.db.Exec(ctx, deletePushSubscription, userID, endpoint)
	return err
}
