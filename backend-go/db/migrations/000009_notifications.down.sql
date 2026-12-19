-- 000009_notifications.down.sql

DROP INDEX IF EXISTS idx_push_subscriptions_user;
DROP INDEX IF EXISTS idx_notifications_user_read_created;
DROP TABLE IF EXISTS push_subscriptions;
DROP TABLE IF EXISTS notifications;
