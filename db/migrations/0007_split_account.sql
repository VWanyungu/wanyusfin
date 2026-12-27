-- Money is split across cards only when it arrives under this account name; anything else goes to Unallocated.
ALTER TABLE users ADD COLUMN split_account text NOT NULL DEFAULT 'Salary';
