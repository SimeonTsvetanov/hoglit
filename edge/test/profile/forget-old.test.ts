// Time goes by, and what nobody needs any more goes with it.
import { describe, expect, it } from "vitest";
import {
  DELETED_MARK_DAYS,
  DELETED_READER_DAYS,
  forgetOld,
  UNUSED_PROFILE_DAYS,
} from "../../src/profile/index.ts";
import { SESSION_DAYS } from "../../src/signing-in/sessions.ts";
import { openTestDatabase, type TestDatabase } from "../support/sqlite-database.ts";

const DAY = 24 * 60 * 60 * 1000;
const TODAY = 21_000;
const TABLES = ["profile_record", "profile_sent", "session", "reader"] as const;

/** Runs it on this day. */
const forgetOn = (database: TestDatabase, day: number): Promise<void> =>
  forgetOld(database, day * DAY + 5);

function addReader(database: TestDatabase, account: string, lastUsedDay: number): void {
  database.run("INSERT INTO reader VALUES (?, ?)", account, lastUsedDay);
  database.run("INSERT INTO profile_sent (account, bytes) VALUES (?, 9)", account);
  database.run(
    "INSERT INTO session (scrambled, account, last_day) VALUES (?, ?, ?)",
    `of ${account}`,
    account,
    TODAY + 2 * UNUSED_PROFILE_DAYS,
  );
  addRecord(database, account, { id: "r1", change: 1 });
}

interface AddedRecord {
  readonly id: string;
  readonly change: number;
  /** When it was deleted. */
  readonly deletedDay?: number;
}

function addRecord(
  database: TestDatabase,
  account: string,
  { id, change, deletedDay }: AddedRecord,
): void {
  database.run(
    "INSERT INTO profile_record VALUES (?, 'reward', ?, ?, ?, ?)",
    account,
    id,
    deletedDay === undefined ? "{}" : "null",
    change,
    deletedDay ?? null,
  );
}

const accountsIn = (database: TestDatabase, table: string): readonly unknown[] =>
  database.run(`SELECT DISTINCT account FROM ${table}`);

describe("a profile", () => {
  it("goes from every table when nobody has used it for the whole time, and no other goes with it", async () => {
    const database = openTestDatabase();
    addReader(database, "ana", TODAY);
    addReader(database, "boris", TODAY + 1);
    await forgetOn(database, TODAY + UNUSED_PROFILE_DAYS);
    for (const table of TABLES) expect(accountsIn(database, table)).toHaveLength(2);
    await forgetOn(database, TODAY + UNUSED_PROFILE_DAYS + 1);
    for (const table of TABLES) {
      expect(accountsIn(database, table)).toEqual([{ account: "boris" }]);
    }
  });
});

it("takes away what belongs to nobody, should a request ever leave such a row", async () => {
  const database = openTestDatabase();
  addReader(database, "ana", TODAY);
  addReader(database, "ghost", TODAY);
  database.run("DELETE FROM reader WHERE account = 'ghost'");
  await forgetOn(database, TODAY);
  for (const table of TABLES) expect(accountsIn(database, table)).toEqual([{ account: "ana" }]);
});

describe("the mark of a deleted record", () => {
  const idsIn = (database: TestDatabase): readonly unknown[] =>
    database
      .run("SELECT id FROM profile_record ORDER BY id")
      .map((row) => ({ ...(row as object) }));

  it("goes after its time, and what is there stays", async () => {
    const database = openTestDatabase();
    database.run("INSERT INTO reader VALUES ('ana', ?)", TODAY + DELETED_MARK_DAYS);
    addRecord(database, "ana", { id: "gone", change: 1, deletedDay: TODAY });
    addRecord(database, "ana", { id: "kept", change: 2 });
    await forgetOn(database, TODAY + DELETED_MARK_DAYS);
    expect(idsIn(database)).toHaveLength(2);
    await forgetOn(database, TODAY + DELETED_MARK_DAYS + 1);
    expect(idsIn(database)).toEqual([{ id: "kept" }]);
  });

  it("stays while it is the newest change, so that no number is given twice", async () => {
    const database = openTestDatabase();
    database.run("INSERT INTO reader VALUES ('ana', ?)", TODAY + DELETED_MARK_DAYS);
    addRecord(database, "ana", { id: "gone", change: 7, deletedDay: TODAY });
    await forgetOn(database, TODAY + 2 * DELETED_MARK_DAYS);
    expect(idsIn(database)).toEqual([{ id: "gone" }]);
  });

  it("lasts longer than any phone stays signed in without being used", () => {
    expect(DELETED_MARK_DAYS).toBeGreaterThan(SESSION_DAYS);
  });
});

it("forgets who has deleted the profile, once no older database can come back", async () => {
  const database = openTestDatabase();
  database.run("INSERT INTO deleted_reader (account, day) VALUES ('ana', ?)", TODAY);
  await forgetOn(database, TODAY + DELETED_READER_DAYS);
  expect(accountsIn(database, "deleted_reader")).toHaveLength(1);
  await forgetOn(database, TODAY + DELETED_READER_DAYS + 1);
  expect(accountsIn(database, "deleted_reader")).toHaveLength(0);
});
