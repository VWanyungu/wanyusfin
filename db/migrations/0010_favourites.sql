-- Numbers the user chose to keep, under their own nickname. `number` is +254… or a till/paybill; `account` is '' unless paybill.
CREATE TABLE favourites (
  user_id    text        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode       text        NOT NULL CHECK (mode IN ('send', 'pochi', 'till', 'paybill')),
  number     text        NOT NULL,
  account    text        NOT NULL DEFAULT '',
  nickname   text        NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mode, number, account)
);
