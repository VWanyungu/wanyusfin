-- One row per STK push. The amount is what we asked M-Pesa to collect; it is credited once, when Safaricom reports success.
CREATE TABLE mpesa_requests (
  checkout_id text PRIMARY KEY,
  user_id     text        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount      integer     NOT NULL CHECK (amount > 0),
  account     text        NOT NULL,
  status      text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  message     text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
