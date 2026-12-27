// The addresses of the profile as the phones of two readers use them.
import { describe, expect, it } from "vitest";
import {
  COMPANION_NAME,
  COMPANION_NAME_ID,
  EARLIER_GROWTH,
  EARLIER_GROWTH_ID,
} from "@app/core/companion";
import { REWARD } from "@app/core/rewards";
import { BOOK, EDITION } from "@app/core/library";
import { BOOK_NUMBER, FACT, SESSION } from "@app/core/sessions";
import { BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID, RECORDS_IN_REQUEST } from "@app/core/sync";
import {
  type Exchanged,
  MOST_BYTES_SENT,
  type ProfilePart,
  RECORDS_IN_A_DAY,
  RECORDS_IN_ANSWER,
  type SentRecord,
} from "../../src/profile/index.ts";
import {
  readRefusal,
  signedInAs,
  startTestServer,
  type TestServer,
} from "../support/test-server.ts";

const HOUR = 60 * 60 * 1000;

/** The name of the hedgehog, as a phone sends it. */
const named = (name: string): SentRecord => ({
  kind: COMPANION_NAME.name,
  id: COMPANION_NAME_ID,
  record: { id: COMPANION_NAME_ID, version: COMPANION_NAME.version, name },
});

/** What stands for a book on the server, and the fingerprint that never goes there without consent. */
const NUMBER = "n-3b2f7c1e-0f5a-4a57-9a39-0a9c1a2f6b11";
const FINGERPRINT = "c83f5bf7dc4df6373706c781ba6c566e88cb48d14a84fb7e5e802e7a5b0ea710";

/** The answer of the reader to the question whether we may keep the list of books. */
const choice = (isKept: boolean): SentRecord => ({
  kind: BOOK_LIST_CHOICE.name,
  id: BOOK_LIST_CHOICE_ID,
  record: { id: BOOK_LIST_CHOICE_ID, version: BOOK_LIST_CHOICE.version, isKept, at: 1, text: 1 },
});

/** All that the list has about one book. */
const bookList: readonly SentRecord[] = [
  {
    kind: BOOK.name,
    id: FINGERPRINT,
    record: {
      id: FINGERPRINT,
      version: BOOK.version,
      title: "Под игото",
      authors: ["Иван Вазов"],
      addedAt: 1,
      isOnShelf: true,
      isFinished: false,
    },
  },
  {
    kind: EDITION.name,
    id: FINGERPRINT,
    record: {
      id: FINGERPRINT,
      version: EDITION.version,
      bookId: FINGERPRINT,
      medium: "text",
      format: "epub",
    },
  },
  {
    kind: BOOK_NUMBER.name,
    id: NUMBER,
    record: { id: NUMBER, version: BOOK_NUMBER.version, standsFor: FINGERPRINT },
  },
];

const reward = (id: string): SentRecord => ({
  kind: REWARD.name,
  id,
  record: { id, version: REWARD.version, isSeen: true },
});

/** An hour of reading that ended just now, except for what is changed. */
function session(changes: Readonly<Record<string, unknown>> = {}): SentRecord {
  const now = Date.now();
  const around = { before: "", after: "" };
  const place = { chapter: 0, charactersBefore: 0, countingRule: 1, around, progress: 0 };
  const record = {
    id: "s1",
    version: SESSION.version,
    editionId: NUMBER,
    mode: "read",
    startedAt: now - HOUR,
    endedAt: now,
    day: "2027-01-01",
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    activeSeconds: 3600,
    idleSeconds: 0,
    from: place,
    to: place,
    words: 9000,
    wordSeconds: 3600,
    audioSeconds: 0,
    playbackSpeed: null,
    appVersion: "0.36",
    ...changes,
  };
  return { kind: SESSION.name, id: "s1", record };
}

/** Something that happened, as a phone keeps it. */
const fact = (what: string, details: Readonly<Record<string, unknown>>): SentRecord => ({
  kind: FACT.name,
  id: "f1",
  record: {
    id: "f1",
    version: FACT.version,
    what,
    at: 1,
    day: "2027-01-01",
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    details,
  },
});

/** The sum of a deleted history. */
const growth = (tenths: number): SentRecord => ({
  kind: EARLIER_GROWTH.name,
  id: EARLIER_GROWTH_ID,
  record: { id: EARLIER_GROWTH_ID, version: EARLIER_GROWTH.version, tenths, days: 1 },
});

interface Phone {
  readonly post: (address: string, body: unknown) => Promise<Response>;
  /** Exchanges and expects that it works. */
  readonly exchange: (since: number, records?: readonly SentRecord[]) => Promise<Exchanged>;
  readonly readAll: () => Promise<readonly SentRecord[]>;
}

/** A phone of somebody who has a profile. */
function phoneOf(account: string, { ask, database }: TestServer): Phone {
  database.run("INSERT INTO reader VALUES (?, 21000) ON CONFLICT DO NOTHING", account);
  const headers = { ...signedInAs(account), "Content-Type": "application/json" };
  const post: Phone["post"] = (address, body) =>
    ask(address, { method: "POST", headers, body: JSON.stringify(body) });
  return {
    post,
    exchange: async (since, records = []) => {
      const answer = await post("/v1/profile/exchange", { since, records });
      expect(answer.status).toBe(200);
      return (await answer.json()) as Exchanged; // because the test compares what is in it
    },
    readAll: async () => {
      const all: SentRecord[] = [];
      for (let from: number | undefined = 0; from !== undefined;) {
        const part = (await (await post("/v1/profile/read", { from })).json()) as ProfilePart; // as above
        all.push(...part.records);
        from = part.next;
      }
      return all;
    },
  };
}

describe("two phones of one reader", () => {
  it("get what the other has sent, once, and never their own back", async () => {
    const server = startTestServer();
    const [poco, tablet] = [phoneOf("ana", server), phoneOf("ana", server)];
    const anHour = session();
    const sent = await poco.exchange(0, [named("Бодли"), anHour]);
    expect(sent).toEqual({ records: [], upTo: 2, hasMore: false, refused: [] });
    const got = await tablet.exchange(0);
    expect(got.records).toEqual([named("Бодли"), anHour]);
    expect(await tablet.exchange(got.upTo)).toMatchObject({ records: [], upTo: 2 });
  });

  it("cannot undo each other unseen: the later one gets the newer record and sends anew", async () => {
    const server = startTestServer();
    const [poco, tablet] = [phoneOf("ana", server), phoneOf("ana", server)];
    await poco.exchange(0, [named("Бодли")]);
    const late = await tablet.exchange(0, [named("Quill"), reward("r1")]);
    expect(late.records).toEqual([named("Бодли")]);
    expect(await tablet.readAll()).toEqual([named("Бодли"), reward("r1")]);
    await tablet.exchange(late.upTo, [named("Quill")]);
    expect(await poco.exchange(1)).toMatchObject({ records: [reward("r1"), named("Quill")] });
  });

  it("tell each other what was deleted", async () => {
    const server = startTestServer();
    const [poco, tablet] = [phoneOf("ana", server), phoneOf("ana", server)];
    const { upTo } = await poco.exchange(0, [session()]);
    const gone = { kind: SESSION.name, id: "s1", record: null };
    await poco.exchange(upTo, [gone]);
    expect((await tablet.exchange(0)).records).toEqual([gone]);
    expect(await tablet.readAll()).toEqual([gone]); // "My data" does not hide the mark that is left
    expect(server.database.run("SELECT deleted_day FROM profile_record")).toEqual([
      { deleted_day: Math.floor(Date.now() / (24 * HOUR)) },
    ]);
    await tablet.exchange(upTo + 1, [session()]);
    expect(server.database.run("SELECT deleted_day FROM profile_record")).toEqual([
      { deleted_day: null },
    ]);
  });

  it("give the server no word of a book, even when an app sends it", async () => {
    const server = startTestServer();
    const around = { before: "It was a dark", after: "and stormy night" };
    const place = { chapter: 2, charactersBefore: 9, countingRule: 1, around, progress: 0.5 };
    await phoneOf("ana", server).exchange(0, [session({ from: place, to: place })]);
    const stored = JSON.stringify(server.database.run("SELECT record FROM profile_record"));
    expect(stored).not.toMatch(/dark|stormy/);
    expect(stored).toContain("charactersBefore");
  });

  it("get a long list in parts, in the order in which it grew", async () => {
    const server = startTestServer();
    const [poco, tablet] = [phoneOf("ana", server), phoneOf("ana", server)];
    const rewards = Array.from({ length: RECORDS_IN_ANSWER + 1 }, (_, index) =>
      reward(`r${String(index)}`),
    );
    let upTo = 0;
    for (let sent = 0; sent < rewards.length; sent += RECORDS_IN_REQUEST) {
      ({ upTo } = await poco.exchange(upTo, rewards.slice(sent, sent + RECORDS_IN_REQUEST)));
    }
    expect(upTo).toBe(rewards.length);
    const first = await tablet.exchange(0, [named("Quill")]);
    expect(first).toMatchObject({ upTo: RECORDS_IN_ANSWER, hasMore: true });
    const second = await tablet.exchange(first.upTo);
    expect(second.hasMore).toBe(false);
    expect([...first.records, ...second.records]).toEqual([...rewards, named("Quill")]);
    expect(await tablet.readAll()).toHaveLength(rewards.length + 1);
  });
});

describe("the list of books", () => {
  it("is not kept before the reader has said yes", async () => {
    const ana = phoneOf("ana", startTestServer());
    await ana.exchange(0, [...bookList, named("Бодли")]);
    expect(await ana.readAll()).toEqual([named("Бодли")]);
  });

  it("comes in with the yes itself, in whatever order they are sent", async () => {
    const server = startTestServer();
    const ana = phoneOf("ana", server);
    await ana.exchange(0, [...bookList, choice(true)]);
    const kept = await phoneOf("ana", server).readAll();
    expect(kept).toHaveLength(4);
    expect(kept).toEqual(expect.arrayContaining([choice(true), ...bookList]));
  });

  it("is gone with the no, and no other phone takes its books off the shelf", async () => {
    const server = startTestServer();
    const [poco, tablet] = [phoneOf("ana", server), phoneOf("ana", server)];
    const { upTo } = await poco.exchange(0, [choice(true), ...bookList, session()]);
    const seen = await tablet.exchange(0);
    await poco.exchange(upTo, [choice(false)]);
    expect((await tablet.exchange(seen.upTo)).records).toEqual([choice(false)]);
    expect((await tablet.readAll()).map(({ kind }) => kind)).toEqual([
      BOOK_LIST_CHOICE.name,
      SESSION.name,
    ]);
    const stored = JSON.stringify(server.database.run("SELECT * FROM profile_record"));
    expect(stored).not.toMatch(/Под игото|Вазов|c83f5bf7/);
  });

  it("does not come back from a phone that has not yet heard of the no", async () => {
    const server = startTestServer();
    const [poco, tablet] = [phoneOf("ana", server), phoneOf("ana", server)];
    const { upTo } = await poco.exchange(0, [choice(true)]);
    await poco.exchange(upTo, [choice(false)]);
    await tablet.exchange(upTo, [...bookList, choice(true)]);
    expect(await tablet.readAll()).toEqual([choice(false)]);
  });
});

describe("a reader who asks for everything or for nothing more", () => {
  it("sees with the first part what is held beside the records", async () => {
    const server = startTestServer();
    const ana = phoneOf("ana", server);
    await ana.exchange(0, [named("Бодли")]);
    server.database.run(
      "INSERT INTO session VALUES ('s', 'ana', 21180, 21000), ('t', 'boris', 21190, 21010)",
    );
    const first = (await (await ana.post("/v1/profile/read", { from: 0 })).json()) as ProfilePart; // because the test compares it
    expect(first.about).toMatchObject({ lastUsedDay: 21_000, signedInUntil: [21_180] });
    expect(first.about?.bytesSent).toBeGreaterThan(0);
    expect(await (await ana.post("/v1/profile/read", { from: 1 })).json()).toEqual({ records: [] });
  });

  it("leaves nothing but the scrambled number, for the weeks in which an older database could come back", async () => {
    const server = startTestServer();
    const ana = phoneOf("ana", server);
    await ana.exchange(0, [named("Бодли")]);
    await ana.post("/v1/profile/delete", { confirm: "delete my profile" });
    for (const table of ["profile_record", "profile_sent", "session", "reader"]) {
      expect(server.database.run(`SELECT * FROM ${table}`)).toEqual([]);
    }
    expect(server.database.run("SELECT account FROM deleted_reader")).toEqual([{ account: "ana" }]);
  });
});

describe("another reader", () => {
  it("neither sees nor changes nor deletes a record", async () => {
    const server = startTestServer();
    const [ana, boris] = [phoneOf("ana", server), phoneOf("boris", server)];
    await ana.exchange(0, [named("Бодли")]);
    expect((await boris.exchange(0, [named("Quill")])).records).toEqual([]);
    expect(await boris.readAll()).toEqual([named("Quill")]);
    await boris.post("/v1/profile/delete", { confirm: "delete my profile" });
    expect(await ana.readAll()).toEqual([named("Бодли")]);
    expect(await boris.readAll()).toEqual([]);
  });

  it.each(["exchange", "read", "delete"])(
    "who is not signed in gets nothing from %s, whatever is sent",
    async (what) => {
      const { ask } = startTestServer();
      for (const body of ["{}", "no JSON"]) {
        const answer = await ask(`/v1/profile/${what}`, { method: "POST", body });
        expect(answer.status).toBe(401);
      }
    },
  );
});

describe("a record that the server does not keep", () => {
  const { record } = named("Бодли");

  it.each([
    { what: "a kind nobody has approved", sent: { kind: "note", id: "n1", record: {} } },
    { what: "the file of a book", sent: { kind: "file", id: "f1", record: {} } },
    { what: "a damaged one", sent: { ...named("Бодли"), record: { ...Object(record), name: 5 } } },
    { what: "one under another id", sent: { ...named("Бодли"), id: "other" } },
    { what: "no record at all", sent: { ...named("Бодли"), record: "text" } },
    {
      what: "a session with the fingerprint of the file",
      sent: session({ editionId: FINGERPRINT }),
    },
    { what: "a day in the future", sent: session({ endedAt: Date.now() + 25 * HOUR }) },
    { what: "more than a day in one session", sent: session({ activeSeconds: 86_401 }) },
    { what: "a session that ends before it begins", sent: session({ endedAt: 1 }) },
    { what: "which look was chosen", sent: fact("look.changed", { look: "dusk" }) },
    { what: "an earlier name of the hedgehog", sent: fact("companion.renamed", { name: "Ежко" }) },
    {
      what: "a fact with more than it needs",
      sent: fact("reward.earned", { code: "day-300", mood: "good" }),
    },
    { what: "a name as long as a book", sent: named("a".repeat(9_000)) },
    { what: "more growth than a hundred years can bring", sent: growth(30_000_000_000) },
  ])("is $what, and it says so", async ({ sent }) => {
    const ana = phoneOf("ana", startTestServer());
    const { refused, upTo } = await ana.exchange(0, [sent]);
    expect(refused).toEqual([{ kind: sent.kind, id: sent.id }]);
    expect(upTo).toBe(0);
    expect(await ana.readAll()).toEqual([]);
  });

  it("does not stop the others", async () => {
    const ana = phoneOf("ana", startTestServer());
    await ana.exchange(0, [{ kind: "note", id: "n1", record: {} }, named("Бодли")]);
    expect(await ana.readAll()).toEqual([named("Бодли")]);
  });
});

it("refuses a record of a newer app, because it cannot say what is in it", async () => {
  const ana = phoneOf("ana", startTestServer());
  const newer = {
    ...named("Бодли"),
    record: { id: COMPANION_NAME_ID, version: COMPANION_NAME.version + 1, names: ["a"] },
  };
  expect(await ana.exchange(0, [newer])).toMatchObject({
    refused: [{ kind: newer.kind, id: newer.id }],
  });
  expect(await ana.readAll()).toEqual([]);
});

it("takes nothing more from a reader who has sent more than anybody can read", async () => {
  const server = startTestServer();
  const ana = phoneOf("ana", server);
  await ana.exchange(0, [named("Бодли")]);
  server.database.run("UPDATE profile_sent SET bytes = ?", MOST_BYTES_SENT + 1);
  const answer = await ana.post("/v1/profile/exchange", { since: 1, records: [named("Quill")] });
  expect(answer.status).toBe(413);
  expect(await readRefusal(answer)).toMatchObject({ code: "PROFILE_FULL" });
  expect(await ana.readAll()).toEqual([named("Бодли")]);
});

describe("one account that sends without end", () => {
  const gone = (id: string): SentRecord => ({ kind: REWARD.name, id, record: null });

  it("leaves no mark of a record that never was here", async () => {
    const server = startTestServer();
    await phoneOf("ana", server).exchange(0, [gone("r1"), gone("r2")]);
    expect(server.database.run("SELECT * FROM profile_record")).toEqual([]);
  });

  it("may send so many records in one day, and the rest on the next", async () => {
    const server = startTestServer();
    const ana = phoneOf("ana", server);
    const { upTo } = await ana.exchange(0, [reward("r1")]);
    server.database.run("UPDATE profile_sent SET day_records = ?", RECORDS_IN_A_DAY);
    const answer = await ana.post("/v1/profile/exchange", { since: upTo, records: [reward("r2")] });
    expect([answer.status, answer.headers.get("Retry-After")]).toEqual([429, "3600"]);
    expect(await readRefusal(answer)).toMatchObject({ code: "ENOUGH_FOR_TODAY" });
    await ana.exchange(upTo); // to ask what is new is never too much
    server.database.run("UPDATE profile_sent SET day = day - 1");
    await ana.exchange(upTo, [reward("r2")]);
    expect(server.database.run("SELECT day_records FROM profile_sent")).toEqual([
      { day_records: 1 },
    ]);
  });
});

describe("a profile that is deleted while a phone still sends", () => {
  it("does not come back with what that phone has sent", async () => {
    const server = startTestServer();
    const ana = phoneOf("ana", server);
    await ana.post("/v1/profile/delete", { confirm: "delete my profile" });
    await ana.exchange(0, [named("Бодли")]); // it was recognised before the deletion, and stored after it
    for (const table of ["profile_record", "profile_sent"]) {
      expect(server.database.run(`SELECT * FROM ${table}`)).toEqual([]);
    }
  });
});

it.each([
  {
    address: "exchange",
    body: { since: 0, records: Array(RECORDS_IN_REQUEST + 1).fill(named("Бодли")) },
  },
  { address: "exchange", body: {} },
  { address: "exchange", body: { since: -1, records: [] } },
  { address: "exchange", body: { since: 1.5, records: [] } },
  { address: "exchange", body: { since: 0, records: [{ kind: "reward", id: "" }] } },
  { address: "read", body: { from: "0" } },
  { address: "delete", body: {} },
  { address: "delete", body: { confirm: true } },
])("refuses a body of the wrong form at $address", async ({ address, body }) => {
  const answer = await phoneOf("ana", startTestServer()).post(`/v1/profile/${address}`, body);
  expect(answer.status).toBe(400);
  expect(await readRefusal(answer)).toMatchObject({ code: "BODY_INVALID" });
});

it("finds the changes of a reader by their number and reads nobody else's on the way", () => {
  const { database } = startTestServer();
  const plan = database.run(
    "EXPLAIN QUERY PLAN SELECT kind FROM profile_record WHERE account = 'ana' AND change > 5 ORDER BY change",
  );
  expect(JSON.stringify(plan)).toMatch(/profile_record_by_change \(account=\? AND change>\?\)/);
  expect(plan).toHaveLength(1);
});
