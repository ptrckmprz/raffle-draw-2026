import "server-only";

import mysql, { type Pool } from "mysql2/promise";

import { getRaffleDbConnection } from "@/lib/db-config";

const globalForRaffleDb = globalThis as typeof globalThis & {
  raffleDbPool?: Pool;
};

function createRaffleDbPool(): Pool {
  const pool = mysql.createPool({
    ...getRaffleDbConnection(),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: "Z",
  });

  pool.on("connection", (connection) => {
    void connection.query("SET time_zone = '+00:00'");
  });

  return pool;
}

/**
 * Created on first use, not at module import time. `next build` imports route
 * modules without runtime database credentials; connections are only needed
 * once a request actually runs.
 */
export function getRaffleDb(): Pool {
  if (!globalForRaffleDb.raffleDbPool) {
    globalForRaffleDb.raffleDbPool = createRaffleDbPool();
  }

  return globalForRaffleDb.raffleDbPool;
}
