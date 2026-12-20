const { Pool, types } = require('pg');
require('dotenv').config();

// COUNT(*) comes back as a string in Postgres; make it a number like MySQL did
types.setTypeParser(20, (v) => parseInt(v, 10));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 3, // keep small for serverless
});

// Converts MySQL-style "?" placeholders to Postgres "$1, $2, ..."
function toPg(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

// Behaves like mysql2: [rows] for SELECT, [{ insertId, affectedRows }] otherwise
async function runOn(client, sql, params = []) {
  let text = toPg(sql).trim().replace(/;\s*$/, '');
  const isInsert = /^INSERT\b/i.test(text);
  if (isInsert && !/\bRETURNING\b/i.test(text)) text += ' RETURNING *';

  const result = await client.query(text, params);

  if (isInsert) {
    const first = result.rows[0];
    return [{ insertId: first ? Object.values(first)[0] : 0, affectedRows: result.rowCount }];
  }
  if (result.command === 'SELECT') return [result.rows];
  return [{ affectedRows: result.rowCount }];
}

const run = (sql, params) => runOn(pool, sql, params);

// Same shape as mysql2's pool.getConnection(), used for transactions
async function getConnection() {
  const client = await pool.connect();
  return {
    query: (sql, params) => runOn(client, sql, params),
    execute: (sql, params) => runOn(client, sql, params),
    beginTransaction: () => client.query('BEGIN'),
    commit: () => client.query('COMMIT'),
    rollback: () => client.query('ROLLBACK'),
    release: () => client.release(),
  };
}

module.exports = { query: run, execute: run, getConnection, pool };