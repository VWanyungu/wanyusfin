-- A payout M-Pesa could not complete is kept, marked failed, and its money returned.
ALTER TABLE transactions DROP CONSTRAINT transactions_status_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_status_check CHECK (status IN ('completed', 'pending', 'failed'));
