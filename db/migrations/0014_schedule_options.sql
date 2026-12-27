-- Custom repeats ("every N days/weeks/months"), an end date, and the day-before reminder.
ALTER TABLE schedules DROP CONSTRAINT schedules_repeat_check;
ALTER TABLE schedules
  ADD CONSTRAINT schedules_repeat_check CHECK (repeat IN ('once', 'daily', 'weekly', 'monthly')),
  ADD COLUMN every  integer NOT NULL DEFAULT 1 CHECK (every BETWEEN 1 AND 365),
  ADD COLUMN ends   date,                              -- last day it may pay, null = never
  ADD COLUMN remind boolean NOT NULL DEFAULT false;
