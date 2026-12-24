// What the two records of an import may hold. app/test/stored-records-page.test.ts compares them with the page that
// describes them, and app/test/stored-kinds.test.ts opens the saved copy of their storage step.
import { assertRefused, listWrongValues, putInto } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";
import { ARRIVAL, type Arrival, PERSISTENCE_REQUEST, type PersistenceRequest } from "./records.ts";

const WAITING = { id: "a", version: 8, name: "", bytes: 0, number: 1, isRefused: false };
const ON_ITS_WAY = { ...WAITING, name: "alice.epub", bytes: 100, editionId: "f" };
const ASKED = { id: "app", version: 8, askedIn: "tab" };

// `satisfies` makes the tables complete: a new field without a wrong value does not compile.
const WRONG_ARRIVALS = listWrongValues({
  name: [undefined, null, 7],
  bytes: [undefined, -1, 0.5, "100"],
  number: [undefined, 0, 1.5, "1"],
  isRefused: [undefined, null, "no"],
  editionId: ["", null],
} satisfies Record<keyof Arrival, readonly unknown[]>);
const WRONG_REQUESTS = listWrongValues({
  askedIn: [undefined, "", "browser", true],
} satisfies Record<keyof PersistenceRequest, readonly unknown[]>);

describe("the records of an import", () => {
  it.each(WRONG_ARRIVALS)("refuse an arrival whose %s is %j", (path, value) => {
    assertRefused(ARRIVAL, putInto(ON_ITS_WAY, path, value), path);
  });

  it.each(WRONG_REQUESTS)("refuse a request whose %s is %j", (path, value) => {
    assertRefused(PERSISTENCE_REQUEST, putInto(ASKED, path, value), path);
  });

  it("let a file on its way have no name, and no fingerprint yet", () => {
    expect(ARRIVAL.check(WAITING).ok).toBe(true);
  });

  it.each(["tab", "installedApp"])("know a question that was asked in the %s", (askedIn) => {
    expect(PERSISTENCE_REQUEST.check({ ...ASKED, askedIn }).ok).toBe(true);
  });
});
