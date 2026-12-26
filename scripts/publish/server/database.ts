// The database of the server at Cloudflare: it is created once, in the European Union, and gets each migration once.
//
// Which ones it has stands in the database itself, in the table that Cloudflare's own tool uses for it (`d1_migrations`), so
// that both agree (https://developers.cloudflare.com/d1/reference/migrations/, read on 2026-12-26).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { ExpectedFailure } from "../../shared/expected-failure.ts";
import type { AskCloudflare } from "../ask-cloudflare.ts";

/** One file of `edge/migrations/`. */
export interface Migration {
  readonly name: string;
  readonly sql: string;
}

/** Reads the migrations, in the order in which they are applied. */
export function readMigrations(folder: string): readonly Migration[] {
  return readdirSync(folder)
    .filter((name) => name.endsWith(".sql"))
    .toSorted()
    .map((name) => ({ name, sql: readFileSync(join(folder, name), "utf8") }));
}

/** Which database is meant, as `wrangler.jsonc` says it. */
interface WantedDatabase {
  readonly database_name: string;
  readonly jurisdiction: "eu";
}

const DATABASE = z.object({
  uuid: z.string(),
  name: z.string(),
  jurisdiction: z.string().nullish(),
});

/**
 * Returns the id of the database, and creates it when there is none.
 *
 * @throws {@link ExpectedFailure} when there is one that is not bound to the European Union: that cannot be added later.
 */
export async function findOrCreateDatabase(
  ask: AskCloudflare,
  { database_name: name, jurisdiction }: WantedDatabase,
): Promise<string> {
  const found = await ask(
    {
      purpose: "say which databases there are",
      method: "GET",
      product: "d1",
      path: `/database?name=${encodeURIComponent(name)}`,
    },
    z.array(DATABASE),
  );
  const database =
    found.find((one) => one.name === name) ??
    (await ask(
      {
        purpose: "create the database",
        method: "POST",
        product: "d1",
        path: "/database",
        body: { name, jurisdiction },
      },
      DATABASE,
    ));
  if (database.jurisdiction === jurisdiction) return database.uuid;
  throw new ExpectedFailure(
    `The database ${name} is not bound to the European Union, and that cannot be added later. Nothing was changed. Look ` +
      "whether somebody needs it; if not, delete it in Cloudflare's dashboard and run the command again.",
  );
}

/**
 * Applies the migrations that the database does not have yet.
 *
 * Each goes in one request together with the line that remembers it, and Cloudflare carries out a request as a whole or not at
 * all. So none can be there without its line.
 *
 * @returns The names of those that were applied now.
 */
export async function applyMigrations(
  ask: AskCloudflare,
  databaseId: string,
  migrations: readonly Migration[],
): Promise<readonly string[]> {
  const query = (purpose: string, sql: string) =>
    ask(
      {
        purpose,
        method: "POST",
        product: "d1",
        path: `/database/${databaseId}/query`,
        body: { sql },
      },
      z.array(z.object({ results: z.array(z.looseObject({})).nullish() })),
    );
  await query(
    "keep the list of migrations",
    "CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, " +
      "applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL);",
  );
  const [list] = await query("say which migrations it has", "SELECT name FROM d1_migrations;");
  const applied = new Set(list?.results?.map((row) => row["name"]));
  const missing = migrations.filter(({ name }) => !applied.has(name));
  for (const { name, sql } of missing) {
    await query(`apply ${name}`, `${sql}\nINSERT INTO d1_migrations (name) VALUES ('${name}');`);
  }
  return missing.map(({ name }) => name);
}
