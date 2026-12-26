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

export const raffleDb: Pool =
  globalForRaffleDb.raffleDbPool ?? createRaffleDbPool();

if (process.env.NODE_ENV !== "production") {
  globalForRaffleDb.raffleDbPool = raffleDb;
}
