-- ID details from the "Tell us who you are" screen. Full name goes in users.name. Self-declared: nothing checks them against a registry.
ALTER TABLE users
  ADD COLUMN id_number text,
  ADD COLUMN dob       date,
  ADD COLUMN kra_pin   text;
