import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const isPostgres = /^postgres(ql)?:\/\//i.test(config.databaseUrl);

function toPgSql(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

let sqliteDb = null;
let pgPool = null;

async function ensureConnection() {
  if (isPostgres) {
    if (!pgPool) {
      const { default: pg } = await import('pg');
      const needsSsl =
        /sslmode=require|\.render\.com|\.neon\.tech|\.supabase\.co|amazonaws\.com/i.test(config.databaseUrl) ||
        process.env.PGSSLMODE === 'require';
      pgPool = new pg.Pool({
        connectionString: config.databaseUrl,
        ssl: needsSsl ? { rejectUnauthorized: false } : false,
      });
    }
    return;
  }

  if (!sqliteDb) {
    const { DatabaseSync } = await import('node:sqlite');
    if (config.sqlitePath !== ':memory:') {
      fs.mkdirSync(path.dirname(config.sqlitePath), { recursive: true });
    }
    sqliteDb = new DatabaseSync(config.sqlitePath);
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
  }
}

function normalizeSqliteParams(params = []) {
  return params.map((v) => {
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v === undefined) return null;
    if (v instanceof Date) return v.toISOString();
    return v;
  });
}

function createSqliteClient(conn) {
  return {
    dialect: 'sqlite',
    async exec(sql) {
      conn.exec(sql);
    },
    async all(sql, params = []) {
      return conn.prepare(sql).all(...normalizeSqliteParams(params));
    },
    async get(sql, params = []) {
      const row = conn.prepare(sql).get(...normalizeSqliteParams(params));
      return row ?? null;
    },
    async run(sql, params = []) {
      const res = conn.prepare(sql).run(...normalizeSqliteParams(params));
      return {
        changes: Number(res.changes ?? 0),
        lastInsertRowid: res.lastInsertRowid != null ? Number(res.lastInsertRowid) : null,
      };
    },
    async insert(sql, params = []) {
      const res = conn.prepare(sql).run(...normalizeSqliteParams(params));
      return Number(res.lastInsertRowid);
    },
  };
}

function createPgClient(client) {
  return {
    dialect: 'postgres',
    async exec(sql) {
      await client.query(sql);
    },
    async all(sql, params = []) {
      const res = await client.query(toPgSql(sql), params);
      return res.rows;
    },
    async get(sql, params = []) {
      const res = await client.query(toPgSql(sql), params);
      return res.rows[0] ?? null;
    },
    async run(sql, params = []) {
      const res = await client.query(toPgSql(sql), params);
      return { changes: res.rowCount ?? 0, lastInsertRowid: null };
    },
    async insert(sql, params = []) {
      const pgSql = /\bRETURNING\b/i.test(sql) ? toPgSql(sql) : `${toPgSql(sql)} RETURNING id`;
      const res = await client.query(pgSql, params);
      return Number(res.rows[0]?.id);
    },
  };
}

export const db = {
  dialect: isPostgres ? 'postgres' : 'sqlite',

  async init() {
    await ensureConnection();
  },

  async exec(sql) {
    await ensureConnection();
    return isPostgres ? createPgClient(pgPool).exec(sql) : createSqliteClient(sqliteDb).exec(sql);
  },

  async all(sql, params = []) {
    await ensureConnection();
    return isPostgres ? createPgClient(pgPool).all(sql, params) : createSqliteClient(sqliteDb).all(sql, params);
  },

  async get(sql, params = []) {
    await ensureConnection();
    return isPostgres ? createPgClient(pgPool).get(sql, params) : createSqliteClient(sqliteDb).get(sql, params);
  },

  async run(sql, params = []) {
    await ensureConnection();
    return isPostgres ? createPgClient(pgPool).run(sql, params) : createSqliteClient(sqliteDb).run(sql, params);
  },

  async insert(sql, params = []) {
    await ensureConnection();
    return isPostgres ? createPgClient(pgPool).insert(sql, params) : createSqliteClient(sqliteDb).insert(sql, params);
  },

  async transaction(fn) {
    await ensureConnection();
    if (isPostgres) {
      const client = await pgPool.connect();
      try {
        await client.query('BEGIN');
        const tx = createPgClient(client);
        const result = await fn(tx);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      sqliteDb.exec('BEGIN IMMEDIATE');
      try {
        const tx = createSqliteClient(sqliteDb);
        const result = await fn(tx);
        sqliteDb.exec('COMMIT');
        return result;
      } catch (err) {
        sqliteDb.exec('ROLLBACK');
        throw err;
      }
    }
  },

  async close() {
    if (pgPool) {
      await pgPool.end();
      pgPool = null;
    }
    if (sqliteDb) {
      sqliteDb.close();
      sqliteDb = null;
    }
  },
};
