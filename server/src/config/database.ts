import fs from 'node:fs';
import path from 'node:path';
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { newDb } from 'pg-mem';
import { environment } from './environment.js';

export interface DbAdapter {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>>;
  getClient(): Promise<PoolClient>;
  mode: 'postgres' | 'pg-mem';
}

let activeAdapter: DbAdapter | null = null;
let initPromise: Promise<DbAdapter> | null = null;

async function bootstrapSchemaAndSeeds(adapter: DbAdapter): Promise<void> {
  const rootDir = process.cwd();
  const schemaPath = path.resolve(rootDir, 'database', 'schema.sql');
  const seedPath = path.resolve(rootDir, 'database', 'seeds', '001_initial_data.sql');

  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  await adapter.query(schemaSql);

  const rolesCheck = await adapter.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM roles');
  if (Number(rolesCheck.rows[0]?.count ?? 0) === 0 && fs.existsSync(seedPath)) {
    const seedSql = fs.readFileSync(seedPath, 'utf-8');
    await adapter.query(seedSql);
  }
}

function createPgMemAdapter(): DbAdapter {
  const mem = newDb({ autoCreateForeignKeyIndices: true });
  const pgMem = mem.adapters.createPg();
  const memPool = new pgMem.Pool();
  return {
    mode: 'pg-mem',
    query: <T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) =>
      memPool.query(text, params) as Promise<QueryResult<T>>,
    getClient: () => memPool.connect() as Promise<PoolClient>,
  };
}

export async function initDatabase(): Promise<DbAdapter> {
  if (activeAdapter) return activeAdapter;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const forceMemory = process.env.PG_MEM_FALLBACK === 'true' || process.env.VITEST === 'true';

    if (!forceMemory) {
      const pool = new Pool({
        host: environment.pg.host,
        port: environment.pg.port,
        database: environment.pg.database,
        user: environment.pg.user,
        password: environment.pg.password,
        ssl: environment.pg.sslMode === 'require' ? { rejectUnauthorized: false } : false,
        connectionTimeoutMillis: 2500,
      });

      try {
        await pool.query('SELECT 1');
        const pgAdapter: DbAdapter = {
          mode: 'postgres',
          query: <T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) =>
            pool.query<T>(text, params),
          getClient: () => pool.connect(),
        };
        await bootstrapSchemaAndSeeds(pgAdapter);
        activeAdapter = pgAdapter;
        console.info(
          `[DB] Conectado a PostgreSQL en ${environment.pg.host}:${environment.pg.port}/${environment.pg.database}`,
        );
        return activeAdapter;
      } catch (err) {
        await pool.end().catch(() => undefined);
        console.warn(
          `[DB] PostgreSQL local no disponible (${(err as Error).message}). Activando motor PostgreSQL en memoria para vista previa/pruebas.`,
        );
      }
    }

    const memAdapter = createPgMemAdapter();
    await bootstrapSchemaAndSeeds(memAdapter);
    activeAdapter = memAdapter;
    return activeAdapter;
  })();

  return initPromise;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  const db = await initDatabase();
  return db.query<T>(text, params);
}

export async function getClient(): Promise<PoolClient> {
  const db = await initDatabase();
  return db.getClient();
}

export async function getDbMode(): Promise<'postgres' | 'pg-mem'> {
  const db = await initDatabase();
  return db.mode;
}

export function resetDbForTests(): void {
  activeAdapter = null;
  initPromise = null;
}
