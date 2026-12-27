-- default_card: preselected on Send money. A card that no longer exists or is archived is ignored.
-- sessions_from: sessions issued before this (epoch seconds) are signed out.
ALTER TABLE users
  ADD COLUMN default_card text,
  ADD COLUMN sessions_from bigint NOT NULL DEFAULT 0;
