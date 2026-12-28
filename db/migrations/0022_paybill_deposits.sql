-- One row per payment made straight to the paybill under a "Wanyus…" account name. The receipt key means repeat polls can't credit it twice.
-- user_id is NULL when we can't tell whose it is: set it by hand and the next poll credits it.
CREATE TABLE paybill_deposits (
  receipt     text PRIMARY KEY,
  user_id     text        REFERENCES users(id) ON DELETE SET NULL,
  amount      integer     NOT NULL CHECK (amount > 0),
  account     text        NOT NULL,
  credited_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE paybill_deposits ENABLE ROW LEVEL SECURITY; -- see 0021

-- Names were capped at the STK reference limit (12), which cut "Wanyus salary" short. A paybill account name can be 20.
ALTER TABLE split_rules DROP CONSTRAINT split_rules_name_check;
ALTER TABLE split_rules ADD CONSTRAINT split_rules_name_check CHECK (length(name) BETWEEN 1 AND 20);
