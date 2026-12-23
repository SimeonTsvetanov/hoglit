// Puts records of the profiles into a test database: the server itself cannot write yet.
import type { TestDatabase } from "../support/sqlite-database.ts";

/** One row of `profile_record`. */
export interface ProfileRow {
  readonly account: string;
  readonly kind: string;
  readonly id: string;
  readonly record: string;
}

/** Stores one row. The table refuses what it must not hold, and the error of SQLite says why. */
export function insertProfileRow(database: TestDatabase, row: ProfileRow): void {
  const { account, kind, id, record } = row;
  database.run(
    "INSERT INTO profile_record (account, kind, id, record) VALUES (?, ?, ?, ?)",
    account,
    kind,
    id,
    record,
  );
}
