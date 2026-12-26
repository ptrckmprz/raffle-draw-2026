-- Raffle Draw 2026 printers
-- Target database: the raffle draw database configured in DATABASE_URL / DB_*.
-- Apply with:
--   mysql -u <user> -p <raffle_database_name> < database/2_raffle_printers.sql
--
-- Printer names are typed in the app (header > Printer) and stored here instead
-- of in .env. The active row is the Windows printer that tickets are sent to
-- through pdf-to-printer on the Windows PC running the server.

CREATE TABLE IF NOT EXISTS raffle_printers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_raffle_printers_name (name),
  KEY idx_raffle_printers_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
