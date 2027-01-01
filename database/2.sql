ALTER TABLE raffle_entries
  ADD COLUMN won TINYINT(1) NOT NULL DEFAULT 0 AFTER position,
  ADD COLUMN prize VARCHAR(255) NULL DEFAULT NULL AFTER won,
  ADD KEY idx_raffle_entries_won (won);
