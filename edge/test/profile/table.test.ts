// Tries the promises that the table `profile_record` makes, on real SQLite with the real migrations.
import { describe, expect, it } from "vitest";
import { openTestDatabase } from "../support/sqlite-database.ts";
import { insertProfileRow } from "./rows.ts";

describe("the table profile_record", () => {
  const row = { account: "ana", kind: "note", id: "n1", record: "{}" };

  it("keeps one record for each reader, kind and id", () => {
    const database = openTestDatabase();
    insertProfileRow(database, row);
    insertProfileRow(database, { ...row, account: "boris" });
    expect(() => {
      insertProfileRow(database, row);
    }).toThrow("UNIQUE constraint failed");
  });

  it("refuses a record that is not JSON, because the server sends it on without reading it", () => {
    expect(() => {
      insertProfileRow(openTestDatabase(), { ...row, record: "{" });
    }).toThrow("CHECK constraint failed");
  });

  it.each([
    { what: "a record without an account", values: "NULL, 'note', 'n1', '{}'", error: "NOT NULL" },
    { what: "bytes in the place of text", values: "x'61', 'note', 'n1', '{}'", error: "BLOB" },
  ])("refuses $what", ({ values, error }) => {
    expect(() =>
      openTestDatabase().run(
        `INSERT INTO profile_record (account, kind, id, record) VALUES (${values})`,
      ),
    ).toThrow(error);
  });
});
