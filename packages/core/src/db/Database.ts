import BetterSqlite3 from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type SqliteDatabase = InstanceType<typeof BetterSqlite3>;

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Thin wrapper around better-sqlite3 that applies the schema on first open and
 * exposes a single handle. Consumers should go through the repository classes
 * rather than holding the raw handle directly.
 */
export class Database {
  private readonly db: SqliteDatabase;

  constructor(dbPath: string) {
    this.db = new BetterSqlite3(dbPath);
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('journal_mode = WAL');
    this.applySchema();
  }

  /** Execute the schema.sql file. Idempotent — all CREATEs use IF NOT EXISTS. */
  private applySchema(): void {
    const schemaPath = resolve(__dirname, 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf-8');
    this.db.exec(schema);
  }

  /** Raw handle for repository classes. Do not expose to UI layer. */
  get handle(): SqliteDatabase {
    return this.db;
  }

  /** Run a callback inside a transaction. */
  transaction<T>(fn: () => T): T {
    return this.db.transaction(fn)();
  }

  close(): void {
    this.db.close();
  }
}
