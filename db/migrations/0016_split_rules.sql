-- One rule per M-Pesa account name: percent of the deposit per card ({"cardId": 40}). No rule, or a paused one, leaves it Unallocated.
CREATE TABLE split_rules (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    text        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       text        NOT NULL CHECK (length(name) BETWEEN 1 AND 12),
  shares     jsonb       NOT NULL,
  paused     boolean     NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX split_rules_name ON split_rules (user_id, lower(name));

-- Carry over the split each user already saved. users.split_account and cards.split_pct are no longer read.
INSERT INTO split_rules (user_id, name, shares)
SELECT u.id, left(trim(u.split_account), 12), jsonb_object_agg(c.id, c.split_pct)
FROM users u JOIN cards c ON c.user_id = u.id
WHERE c.status = 'active' AND c.split_pct > 0 AND trim(u.split_account) <> ''
GROUP BY u.id;
