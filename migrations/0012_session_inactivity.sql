-- Security rollout: invalidate legacy seven-day sessions once. Users must log in again.
-- No account, product, order or email records are affected.
DELETE FROM sessions;
DELETE FROM vendor_sessions;
