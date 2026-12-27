-- {"<card id>": signed KES} for movements that touch several cards (transfers, splits, archive). NULL = card_id and amount say it all.
ALTER TABLE transactions ADD COLUMN card_moves jsonb;

-- Backfill transfers made before this column (title is "From → To"). Past splits didn't store per-card amounts.
UPDATE transactions t SET card_moves = jsonb_build_object(t.card_id, CASE WHEN t.title LIKE '% → Unallocated' THEN -t.amount ELSE t.amount END)
  || COALESCE((SELECT jsonb_build_object(c.id, -t.amount) FROM cards c
       WHERE c.user_id = t.user_id AND c.status = 'active' AND c.id <> t.card_id AND t.title LIKE c.name || ' → %' LIMIT 1), '{}')
  WHERE t.method = 'Between cards' AND t.card_id IS NOT NULL AND t.title LIKE '% → %';
