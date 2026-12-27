-- Turns transactions into what the Activity screens need.
-- Only seed rows exist so far (nothing in the app writes transactions yet), and the seed reloads richer ones.
DELETE FROM transactions;

ALTER TABLE transactions
  ALTER COLUMN category DROP NOT NULL,           -- now the spending category ("Utilities"), shown on the detail screen
  ADD COLUMN kind     text    NOT NULL DEFAULT 'out' CHECK (kind IN ('out', 'in', 'split', 'between')),
  ADD COLUMN status   text    NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'pending')),
  ADD COLUMN method   text,                      -- "Pay Bill", "Pay Till", "Send", "Salary", "Between cards"
  ADD COLUMN card_id  text,                      -- the card used; null = Unallocated or not card-specific
  ADD COLUMN counterparty_detail text,           -- "Paybill 888880"
  ADD COLUMN account  text,                      -- "1234567"
  ADD COLUMN account_detail text,                -- "KPLC – meter 1234567"
  ADD COLUMN reference text,
  ADD COLUMN fee      integer NOT NULL DEFAULT 0 CHECK (fee >= 0),  -- already included in amount
  ADD COLUMN note     text,
  ADD COLUMN balance_after integer,              -- card balance after this transaction, when known
  ADD CONSTRAINT transactions_card_fk FOREIGN KEY (user_id, card_id) REFERENCES cards (user_id, id),
  -- Money out is negative, everything else positive. Only 'in' counts as income and only 'out' as spending.
  ADD CONSTRAINT transactions_sign CHECK ((kind = 'out') = (amount < 0));

-- Past exports listed on the Statements screen.
CREATE TABLE statement_exports (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    text        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label      text        NOT NULL,               -- "Nov 2026 · All cards"
  format     text        NOT NULL CHECK (format IN ('PDF', 'CSV')),
  tx_count   integer     NOT NULL CHECK (tx_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX statement_exports_user_recent ON statement_exports (user_id, created_at DESC);
