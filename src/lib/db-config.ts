import "server-only";

import type { PoolOptions } from "mysql2/promise";

function parseMysqlUrl(raw: string, variableName: string): PoolOptions {
  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    throw new Error(`${variableName} is not a valid MySQL connection URL.`);
  }

  if (url.protocol !== "mysql:") {
    throw new Error(`${variableName} must use the mysql:// protocol.`);
  }

  const database = decodeURIComponent(url.pathname.replace(/^\/+/, ""));

  if (!url.hostname || !database) {
    throw new Error(`${variableName} must include a host and database name.`);
  }

  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
  };
}

function requireEnv(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`${name} is not configured.`);
  }

  return value;
}

/**
 * Raffle database (the only database this app writes to).
 * Supports the raffle-draw .env layout first (DATABASE_URL / DB_*), then the
 * LOCAL_DATABASE_* names used by the earlier deployment.
 */
export function getRaffleDbConnection(): PoolOptions {
  if (process.env.LOCAL_DATABASE_HOST) {
    return {
      host: process.env.LOCAL_DATABASE_HOST,
      port: Number(process.env.LOCAL_DATABASE_PORT ?? 3306),
      user: process.env.LOCAL_DATABASE_USER,
      password: process.env.LOCAL_DATABASE_PASSWORD,
      database: requireEnv(
        process.env.LOCAL_DATABASE_NAME,
        "LOCAL_DATABASE_NAME",
      ),
    };
  }

  if (process.env.DATABASE_URL) {
    return parseMysqlUrl(process.env.DATABASE_URL, "DATABASE_URL");
  }

  if (process.env.DB_HOST) {
    return {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT ?? 3306),
      user: requireEnv(process.env.DB_ROOT ?? process.env.DB_USER, "DB_ROOT"),
      password: process.env.DB_PASSWORD,
      database: requireEnv(process.env.DB_DATABASE, "DB_DATABASE"),
    };
  }

  throw new Error(
    "Raffle database is not configured. Set DATABASE_URL (or DB_HOST, DB_PORT, DB_DATABASE, DB_ROOT, DB_PASSWORD).",
  );
}

/**
 * EMS database (read-only employee lookups).
 * Supports EMS_DATABASE_URL first, then the DATABASE_* names used earlier.
 */
export function getEmsDbConnection(): PoolOptions {
  if (process.env.EMS_DATABASE_URL) {
    return parseMysqlUrl(process.env.EMS_DATABASE_URL, "EMS_DATABASE_URL");
  }

  if (process.env.DATABASE_HOST) {
    return {
      host: process.env.DATABASE_HOST,
      port: Number(process.env.DATABASE_PORT ?? 3306),
      user: process.env.DATABASE_USER,
      password: process.env.DATABASE_PASSWORD,
      database: requireEnv(process.env.DATABASE_NAME, "DATABASE_NAME"),
    };
  }

  throw new Error(
    "EMS database is not configured. Set EMS_DATABASE_URL in the environment.",
  );
}
