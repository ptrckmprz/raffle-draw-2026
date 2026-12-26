-- Raffle Draw 2026 schema
-- Target database: the raffle draw database configured in LOCAL_DATABASE_NAME.
-- Apply with:
--   mysql -u <user> -p <raffle_database_name> < database/1.sql
--
-- EMS tables (tb_employee, tb_employeecreden, tb_employeeimg) are read-only
-- from this application and are not modified here.

CREATE TABLE IF NOT EXISTS raffle_entries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_rfid VARCHAR(64) NOT NULL,
  employee_id VARCHAR(64) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  department VARCHAR(255) NOT NULL DEFAULT '',
  position VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_raffle_entries_employee_rfid (employee_rfid),
  KEY idx_raffle_entries_created_at (created_at),
  KEY idx_raffle_entries_full_name (full_name),
  KEY idx_raffle_entries_employee_id (employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
