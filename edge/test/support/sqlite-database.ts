// The database for tests: the SQLite inside Node behind the interface of D1, with the real migrations run on it.
// It runs the same SQL as Cloudflare. It does not prove Cloudflare's own limits, its network or its bindings.
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import type { BoundValue, Database, Query } from "../../src/database.ts";
import { WRANGLER_CONFIG } from "./wrangler-config.ts";

/** The folder that ships, as wrangler.jsonc names it. */
const MIGRATIONS = new URL(
  `../../${WRANGLER_CONFIG.d1_databases[0].migrations_dir}/`,
  import.meta.url,
);

/** A database in memory, with the means to fill it and to look into it. */
export interface TestDatabase extends Database {
  /** Runs any SQL and returns its rows. Only a test may do this: the server has `prepare` and nothing else. */
  readonly run: (sql: string, ...values: BoundValue[]) => readonly unknown[];
}

/** The migration files in the order in which they run. */
export function migrationNames(): readonly string[] {
  return readdirSync(MIGRATIONS).toSorted();
}

/** Opens an empty database and brings it to the newest migration. */
export function openTestDatabase(): TestDatabase {
  const sqlite = new DatabaseSync(":memory:");
  for (const name of migrationNames()) sqlite.exec(readFileSync(new URL(name, MIGRATIONS), "utf8"));
  return {
    prepare: (sql) => describeQuery(sqlite, sql, []),
    batch: (queries) => {
      sqlite.exec("BEGIN");
      try {
        const answers = queries.map((query) => ({ results: rowsOf(query) }));
        sqlite.exec("COMMIT");
        return Promise.resolve(answers);
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    run: (sql, ...values) => sqlite.prepare(sql).all(...values),
  };
}

/** A query that can also give all its rows, which only `batch` asks for. */
interface TestQuery extends Query {
  readonly all: () => readonly unknown[];
}

function rowsOf(query: Query): readonly unknown[] {
  return (query as TestQuery).all(); // because `prepare` above makes every query that gets here
}

function describeQuery(
  sqlite: DatabaseSync,
  sql: string,
  values: readonly BoundValue[],
): TestQuery {
  return {
    all: () => sqlite.prepare(sql).all(...values),
    bind: (...given) => describeQuery(sqlite, sql, given),
    first: () => Promise.resolve(sqlite.prepare(sql).get(...values) ?? null),
    run: () => Promise.resolve(sqlite.prepare(sql).run(...values)),
  };
}
