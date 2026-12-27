-- Each user gets a 10-digit account number (shown on Home and Add money). Existing users get one too.
-- shortcut: random with a UNIQUE constraint, so a 1-in-a-billion collision fails the insert. Retry or allocate from a sequence at scale.
ALTER TABLE users ADD COLUMN account_number text NOT NULL UNIQUE
  DEFAULT ('1' || lpad(floor(random() * 1e9)::bigint::text, 9, '0'));

-- Money movements shown under "Recent" on Home. Nothing writes here yet except the seed:
-- the pay and add-money flows are still UI only.
CREATE TABLE transactions (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    text        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      text        NOT NULL,
  category   text        NOT NULL,            -- label under the title: a card name, "Bills", "Sent", "Unallocated"
  amount     integer     NOT NULL CHECK (amount <> 0),  -- KES, negative = money out
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX transactions_user_recent ON transactions (user_id, created_at DESC);
