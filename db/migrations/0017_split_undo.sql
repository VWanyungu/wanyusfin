-- When a split was undone (its money went back to Unallocated). Null = it stands.
ALTER TABLE transactions ADD COLUMN undone_at timestamptz;
