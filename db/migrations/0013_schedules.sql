-- Automatic payments. Dates are Nairobi calendar days.
CREATE TABLE schedules (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    text        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode       text        NOT NULL CHECK (mode IN ('send', 'pochi', 'till', 'paybill')),
  number     text        NOT NULL,
  account    text        NOT NULL DEFAULT '',
  name       text        NOT NULL DEFAULT '',
  amount     integer     NOT NULL CHECK (amount BETWEEN 1 AND 250000),
  card_id    text,                                -- null = Unallocated
  repeat     text        NOT NULL CHECK (repeat IN ('once', 'weekly', 'monthly')),
  day        integer     NOT NULL,                -- day of month the user chose, so a 31st survives February
  next_date  date,                                -- null = a one-off that has already run
  fallback   boolean     NOT NULL DEFAULT false,  -- card short: pay from Unallocated instead of skipping
  paused     boolean     NOT NULL DEFAULT false,
  note       text,                                -- how the last run went
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX schedules_due ON schedules (next_date) WHERE NOT paused;
CREATE INDEX schedules_user ON schedules (user_id);
