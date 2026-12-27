-- Share of each incoming deposit that goes to the card, in percent. What is left over stays Unallocated.
-- Nothing applies it yet: the add-money flow is still UI only.
ALTER TABLE cards ADD COLUMN split_pct integer NOT NULL DEFAULT 0 CHECK (split_pct BETWEEN 0 AND 100);
