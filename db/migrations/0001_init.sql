-- Mirrors the shapes in lib/store.ts. Timestamps are epoch milliseconds (Date.now()), like the app uses today.

CREATE TABLE users (
  id           text PRIMARY KEY,
  phone        text NOT NULL UNIQUE,
  name         text,
  pin_hash     text,                          -- "salt:hash" from hashSecret(); null until the PIN is created
  failed       integer NOT NULL DEFAULT 0,
  locked_until bigint  NOT NULL DEFAULT 0,
  unallocated  integer NOT NULL DEFAULT 0 CHECK (unallocated >= 0),
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- One pending code per phone.
CREATE TABLE otps (
  phone    text PRIMARY KEY,
  hash     text   NOT NULL,
  expires  bigint NOT NULL,
  sent_at  bigint NOT NULL,
  attempts integer NOT NULL DEFAULT 0
);

-- Card ids are short slugs ("rent") that repeat across users, so the key is (user_id, id).
CREATE TABLE cards (
  user_id  text    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id       text    NOT NULL,
  name     text    NOT NULL CHECK (char_length(name) BETWEEN 1 AND 20),
  purpose  text    NOT NULL DEFAULT '' CHECK (char_length(purpose) <= 60),
  icon     integer NOT NULL CHECK (icon  BETWEEN 0 AND 5),
  color    integer NOT NULL CHECK (color BETWEEN 0 AND 5),
  balance  integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  last4    text    NOT NULL CHECK (last4 ~ '^[0-9]{4}$'),
  min      integer CHECK (min >= 0),          -- minimum balance, null = none
  lock_on  boolean NOT NULL DEFAULT false,
  mode     integer NOT NULL DEFAULT 0 CHECK (mode IN (0, 1)),
  payees   text[]  NOT NULL DEFAULT '{}',
  status   text    NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

-- The app rejects duplicate names among a user's active cards (case-insensitive).
CREATE UNIQUE INDEX cards_active_name ON cards (user_id, lower(name)) WHERE status = 'active';
