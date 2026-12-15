import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

export interface QueryResult<T> {
  rows: T[];
}

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  /** Runs several statements with no parameters (migrations, seed scripts). */
  exec(sql: string): Promise<void>;
  /** Runs fn inside BEGIN/COMMIT, rolling back on error. */
  transaction<T>(fn: (tx: Pick<Db, 'query'>) => Promise<T>): Promise<T>;
  close(): Promise<void>;
  /** Simple counters, used by perf/bookings-perf.ts and tests. */
  stats: { queries: number };
}

/**
 * DATABASE_URL set   -> real PostgreSQL through node-postgres (CI, Docker, a server).
 * DATABASE_URL empty -> PGlite: real PostgreSQL compiled to WebAssembly, running in-process.
 *                       dataDir 'memory://' keeps it in memory (tests); a folder persists it.
 */
export async function createDb(opts: { url?: string; dataDir?: string }): Promise<Db> {
  const stats = { queries: 0 };
  if (opts.url) {
    const pool = new pg.Pool({ connectionString: opts.url, max: 10 });
    return {
      stats,
      async query<T>(sql: string, params: unknown[] = []) {
        stats.queries++;
        const r = await pool.query(sql, params);
        return { rows: r.rows as T[] };
      },
      async exec(sql: string) {
        await pool.query(sql);
      },
      async transaction<T>(fn: (tx: Pick<Db, 'query'>) => Promise<T>) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await fn({
            async query<R>(sql: string, params: unknown[] = []) {
              stats.queries++;
              const r = await client.query(sql, params);
              return { rows: r.rows as R[] };
            },
          });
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
  }

  const lite = new PGlite(opts.dataDir ?? 'memory://');
  await lite.waitReady;
  return {
    stats,
    async query<T>(sql: string, params: unknown[] = []) {
      stats.queries++;
      const r = await lite.query<T>(sql, params);
      return { rows: r.rows };
    },
    async exec(sql: string) {
      await lite.exec(sql);
    },
    async transaction<T>(fn: (tx: Pick<Db, 'query'>) => Promise<T>) {
      return lite.transaction(async (tx) =>
        fn({
          async query<R>(sql: string, params: unknown[] = []) {
            stats.queries++;
            const r = await tx.query<R>(sql, params);
            return { rows: r.rows };
          },
        }),
      );
    },
    async close() {
      await lite.close();
    },
  };
}
