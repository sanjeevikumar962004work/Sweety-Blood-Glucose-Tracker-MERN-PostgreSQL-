import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { config } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let activeClient = null;

/**
 * Creates and initializes the database connection.
 * If DATABASE_URL is set, uses pg.Pool connecting to PostgreSQL.
 * Otherwise, uses @electric-sql/pglite for zero-config embedded PostgreSQL.
 */
export async function initDb(options = {}) {
  if (activeClient && !options.forceNew) {
    return activeClient;
  }

  const databaseUrl = options.databaseUrl !== undefined ? options.databaseUrl : config.databaseUrl;
  const pgliteDir = options.pgliteDir !== undefined ? options.pgliteDir : config.pgliteDir;

  if (databaseUrl && databaseUrl.trim() !== '') {
    const pool = new pg.Pool({
      connectionString: databaseUrl,
    });

    const testConn = await pool.connect();
    testConn.release();

    activeClient = {
      type: 'pg',
      async query(text, params = []) {
        const res = await pool.query(text, params);
        return {
          rows: res.rows,
          rowCount: res.rowCount,
        };
      },
      async exec(sql) {
        await pool.query(sql);
      },
      async withTransaction(fn) {
        const client = await pool.connect();
        const tx = {
          async query(text, params = []) {
            const res = await client.query(text, params);
            return {
              rows: res.rows,
              rowCount: res.rowCount,
            };
          },
        };
        try {
          await client.query('BEGIN');
          const result = await fn(tx);
          await client.query('COMMIT');
          return result;
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          client.release();
        }
      },
      async close() {
        await pool.end();
      },
    };
  } else {
    const dataDir = options.inMemory ? undefined : pgliteDir;
    if (dataDir && dataDir !== 'memory://' && !fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const pglite = new PGlite(dataDir);
    await pglite.waitReady;

    // Serialize PGlite transactions since embedded PGlite uses a single session
    let txQueue = Promise.resolve();

    activeClient = {
      type: 'pglite',
      instance: pglite,
      async query(text, params = []) {
        const res = await pglite.query(text, params);
        return {
          rows: res.rows,
          rowCount: res.affectedRows ?? res.rows.length,
        };
      },
      async exec(sql) {
        await pglite.exec(sql);
      },
      withTransaction(fn) {
        const run = async () =>
          pglite.transaction(async (pgTx) => {
            const tx = {
              async query(text, params = []) {
                const res = await pgTx.query(text, params);
                return {
                  rows: res.rows,
                  rowCount: res.affectedRows ?? res.rows.length,
                };
              },
            };
            return fn(tx);
          });

        const next = txQueue.then(run, run);
        txQueue = next.catch(() => {});
        return next;
      },
      async close() {
        await pglite.close();
      },
    };
  }

  await runSchemaMigrations(activeClient);
  return activeClient;
}

export function getDb() {
  if (!activeClient) {
    throw new Error('Database has not been initialized. Call initDb() first.');
  }
  return activeClient;
}

export async function runSchemaMigrations(db) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await db.exec(sql);
}

export async function closeDb() {
  if (activeClient) {
    await activeClient.close();
    activeClient = null;
  }
}
