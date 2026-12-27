-- Cards are listed in the order they were created. created_at can't do that: rows inserted
-- in one transaction (the starter cards) share the same now().
ALTER TABLE cards ADD COLUMN seq bigint GENERATED ALWAYS AS IDENTITY;
