// The rules for the migration files. What the tables promise is tried in the folder of the module that owns them.
import { expect, it } from "vitest";
import { migrationNames } from "./support/sqlite-database.ts";

it("numbers the migrations 0001, 0002 … without a gap, because their names decide the order", () => {
  const names = migrationNames();
  expect(names).not.toHaveLength(0);
  names.forEach((name, index) => {
    expect(name).toMatch(/^\d{4}_[a-z0-9_]+\.sql$/);
    expect(Number(name.slice(0, 4))).toBe(index + 1);
  });
});
