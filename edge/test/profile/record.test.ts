// What GET /v1/profile/records/:kind/:id does beyond the promises of the route kit.
import { describe, expect, it, vi } from "vitest";
import type { Query } from "../../src/database.ts";
import { findRecord } from "../../src/profile/index.ts";
import { openTestDatabase } from "../support/sqlite-database.ts";
import { readRefusal, signedInAs, startTestServer } from "../support/test-server.ts";
import { insertProfileRow } from "./rows.ts";

const headers = signedInAs("ana");

describe("GET /v1/profile/records/:kind/:id", () => {
  it("gives each reader the own record when both have one with the same kind and id", async () => {
    const { ask, database } = startTestServer();
    const place = { kind: "place", id: "book" };
    insertProfileRow(database, { ...place, account: "ana", record: '{"chapter":3}' });
    insertProfileRow(database, { ...place, account: "boris", record: '{"chapter":9}' });
    const address = "/v1/profile/records/place/book";
    expect(await (await ask(address, { headers })).json()).toEqual({ chapter: 3 });
    const hisAnswer = await ask(address, { headers: signedInAs("boris") });
    expect(await hisAnswer.json()).toEqual({ chapter: 9 });
  });

  it("tells two records of one reader apart by their kind", async () => {
    const { ask, database } = startTestServer();
    for (const kind of ["note", "place"]) {
      insertProfileRow(database, { account: "ana", kind, id: "x", record: `{"is":"${kind}"}` });
    }
    for (const kind of ["note", "place"]) {
      const answer = await ask(`/v1/profile/records/${kind}/x`, { headers });
      expect(await answer.json()).toEqual({ is: kind });
    }
  });

  it.each([
    { what: "an account in other letters", stored: { account: "ANA" } },
    { what: "a kind in other letters", stored: { kind: "myNote" }, asked: { kind: "mynote" } },
    { what: "an id in other letters", stored: { id: "AbC" }, asked: { id: "abc" } },
    { what: "an id with %, which LIKE takes for anything", asked: { id: "%" } },
    { what: "an account named %", asked: { account: "%" } },
  ])("finds nothing for $what", async ({ stored, asked }) => {
    const { ask, database } = startTestServer();
    const note = { account: "ana", kind: "note", id: "n1" };
    insertProfileRow(database, { ...note, ...stored, record: "{}" });
    const { account, kind, id } = { ...note, ...asked };
    const answer = await ask(`/v1/profile/records/${kind}/${encodeURIComponent(id)}`, {
      headers: signedInAs(account),
    });
    expect(answer.status).toBe(404);
  });

  it("gives the record back byte for byte, with fields and numbers the server does not know", async () => {
    const record = '{ "id":"п1", "version":7, "fromNewerApp":{"exact":12345678901234567890} }';
    const { ask, database } = startTestServer();
    insertProfileRow(database, { account: "ana", kind: "note", id: "п 1/2", record });
    const answer = await ask(`/v1/profile/records/note/${encodeURIComponent("п 1/2")}`, {
      headers,
    });
    expect(await answer.text()).toBe(record);
    expect(answer.headers.get("Content-Type")).toBe("application/json");
  });

  it.each([
    { what: "a kind with a capital letter", kind: "Note", id: "n1", part: "kind" },
    { what: "a kind over 64 characters", kind: "k".repeat(65), id: "n1", part: "kind" },
    { what: "a kind with _", kind: "my_kind", id: "n1", part: "kind" },
    { what: "a kind with -", kind: "my-kind", id: "n1", part: "kind" },
    { what: "SQL in the kind", kind: "note' OR '1'='1", id: "n1", part: "kind" },
    { what: "an id over 200 characters", kind: "note", id: "n".repeat(201), part: "id" },
  ])("refuses $what and says which part is wrong", async ({ kind, id, part }) => {
    const { ask } = startTestServer();
    const answer = await ask(
      `/v1/profile/records/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`,
      { headers },
    );
    expect(answer.status).toBe(400);
    const { code, message } = await readRefusal(answer);
    expect(code).toBe("PARAMETERS_INVALID");
    expect(message).toContain(`(${part} `);
  });

  it("accepts the longest kind and the longest id: no such record", async () => {
    const { ask } = startTestServer();
    const address = `/v1/profile/records/${"k".repeat(64)}/${"n".repeat(200)}`;
    expect((await ask(address, { headers })).status).toBe(404);
  });

  it.each(["' OR account = 'boris' --", "%", "../../note/n1", "\u0000", "🦔", "%E0%A4%A"])(
    "takes the id %j as a plain value: no such record",
    async (id) => {
      const { ask, database } = startTestServer();
      insertProfileRow(database, { account: "boris", kind: "note", id: "n1", record: "{}" });
      const answer = await ask(`/v1/profile/records/note/${encodeURIComponent(id)}`, { headers });
      expect(answer.status).toBe(404);
      expect(await readRefusal(answer)).toMatchObject({ code: "RECORD_NOT_FOUND" });
    },
  );
});

describe("findRecord", () => {
  const reader = { account: "ana" };
  const key = { kind: "note", id: "n1" };

  it("goes to the record by its key and does not read the records of others on the way", async () => {
    const database = openTestDatabase();
    const prepare = vi.spyOn(database, "prepare");
    await findRecord(database, reader, key);
    const sent = String(prepare.mock.calls[0]?.[0]);
    const plan = database.run(`EXPLAIN QUERY PLAN ${sent}`, "ana", "note", "n1");
    expect(plan).toEqual([
      expect.objectContaining({
        detail: expect.stringMatching(/^SEARCH .*account=\? AND kind=\? AND id=\?/) as unknown,
      }),
    ]);
  });

  it("fails on a row of the wrong form instead of sending it on", async () => {
    const strange: Query = {
      bind: () => strange,
      first: () => Promise.resolve({ record: 5 }),
      run: () => Promise.resolve(),
    };
    await expect(
      findRecord({ ...openTestDatabase(), prepare: () => strange }, reader, key),
    ).rejects.toThrow("record");
  });
});
