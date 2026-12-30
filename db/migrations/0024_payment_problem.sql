-- Why a payment failed, or why a pending one is stuck, in M-Pesa's own words.
ALTER TABLE transactions ADD COLUMN problem text;
