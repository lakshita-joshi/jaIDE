/**
 * @file   server/src/db/pool.js
 * @layer  db
 * @owner  Backend (Praneet)
 * @desc   Creates and exports the MySQL connection pool using mysql2 promise API.
 */

import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

// ── Connection Pool ──────────────────────────────────────────────────────────

// NOTE: Connection pool maintains reusable connections and prevents connection exhaustion
export const pool = mysql.createPool({
  host: env.MYSQL_HOST,
  user: env.MYSQL_USER,
  password: env.MYSQL_PASSWORD,
  database: env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});
