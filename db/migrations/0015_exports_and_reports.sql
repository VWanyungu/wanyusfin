-- What an export covered, so it can be downloaded again. Null for rows made before this.
ALTER TABLE statement_exports ADD COLUMN params jsonb;

-- "Report a problem" on a transaction.
CREATE TABLE problem_reports (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id        text        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  transaction_id bigint      NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  message        text        NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
