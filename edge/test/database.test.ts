// SQL reaches the database only as written-out text.
import { expect, it } from "vitest";
import type { Database } from "../src/database.ts";
import { openTestDatabase } from "./support/sqlite-database.ts";

it("takes a choice between two written-out texts", async () => {
  const pick = (isFirst: boolean): Promise<unknown> =>
    openTestDatabase()
      .prepare(isFirst ? "SELECT 1 AS answer" : "SELECT 2 AS answer")
      .first();
  expect([await pick(true), await pick(false)]).toEqual([{ answer: 1 }, { answer: 2 }]);
});

/** Never called: the type-check is the test, and it fails when one of these statements begins to compile. */
export function refusedStatements(database: Database, kind: string | undefined): void {
  // @ts-expect-error -- the value is glued into the SQL
  database.prepare(`SELECT json FROM shelf WHERE kind = '${kind ?? ""}'`);
  // @ts-expect-error -- the SQL comes from somewhere else
  database.prepare(kind ?? "");
  database.prepare(
    // @ts-expect-error -- one side of the choice is written out, the other has the value glued in
    kind === undefined ? "SELECT 1" : `SELECT json FROM shelf WHERE kind = '${kind}'`,
  );
}
