-- One row: payments made before "since" are never credited by polling. Until STK pushes were renamed "Wanyus App" they carried
-- the typed account name, so polling would take them for direct deposits and credit them twice.
-- The first poll adds the row. The 5 minutes let old servers stop and prompts they already sent get paid.
CREATE TABLE paybill_polling (
  id    boolean     PRIMARY KEY DEFAULT true CHECK (id),
  since timestamptz NOT NULL DEFAULT now() + interval '5 minutes'
);
ALTER TABLE paybill_polling ENABLE ROW LEVEL SECURITY; -- see 0021
