-- Daraja's OriginatorConversationID, to ask how a pending payout went, and when we last asked.
ALTER TABLE transactions ADD COLUMN mpesa_id text, ADD COLUMN checked_at timestamptz;
