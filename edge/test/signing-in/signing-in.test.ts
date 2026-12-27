// The whole way, as the app walks it: a proof, a session, a record, and out again.
import { beforeAll, describe, expect, it } from "vitest";
import {
  LONGEST_SESSION_DAYS,
  MOST_SESSIONS,
  SESSION_DAYS,
} from "../../src/signing-in/sessions.ts";
import { insertProfileRow } from "../profile/rows.ts";
import { openTestGoogle, SECRET, type TestGoogle } from "../support/google.ts";
import { readRefusal, type TestServer } from "../support/test-server.ts";
import { startWholeServer } from "../support/whole-server.ts";

const DAY = 24 * 60 * 60 * 1000;
const NOTE = '{"id":"n1","version":1,"text":"mine"}';

let google: TestGoogle;
beforeAll(async () => {
  google = await openTestGoogle();
});

interface Walk extends TestServer {
  readonly clock: { now: number };
  readonly post: (address: string, body: unknown, headers?: HeadersInit) => Promise<Response>;
  /** Signs a reader of Google in and returns the session. */
  readonly signIn: (sub: string) => Promise<string>;
  /** Asks for the reader's note with a session and returns the status. */
  readonly statusWith: (session: string) => Promise<number>;
}

function openWalk(environment: Readonly<Record<string, string>> = {}): Walk {
  const { server, clock } = startWholeServer(google, environment);
  const post: Walk["post"] = (address, body, headers = { "Content-Type": "application/json" }) =>
    server.ask(address, {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  return {
    ...server,
    clock,
    post,
    signIn: async (sub) => {
      const proof = await google.prove({ sub });
      const answer = await post("/v1/sign-in", { with: "google", proof, secret: SECRET });
      expect(answer.status).toBe(200);
      const { session } = (await answer.json()) as { session: string }; // because the next request tries it
      return session;
    },
    statusWith: async (session) => {
      const headers = { Authorization: `Bearer ${session}` };
      return (await server.ask("/v1/profile/records/note/n1", { headers })).status;
    },
  };
}

/** What the table of sessions holds. */
const sessionsIn = ({ database }: Walk): readonly unknown[] =>
  database.run("SELECT * FROM session");

/** The scrambled number under which the first session stands. */
function accountIn({ database }: Walk): string {
  const [row] = database.run("SELECT account FROM session") as {
    account: string;
  }[]; // because the column is NOT NULL
  return row?.account ?? "";
}

describe("a reader who signs in", () => {
  it("gets the own records and nobody else's", async () => {
    const walk = openWalk();
    const ana = await walk.signIn("42");
    insertProfileRow(walk.database, {
      account: accountIn(walk),
      kind: "note",
      id: "n1",
      record: NOTE,
    });
    const boris = await walk.signIn("43");
    expect([await walk.statusWith(ana), await walk.statusWith(boris)]).toEqual([200, 404]);
  });

  it("is the same reader on a second phone, and each phone has its own session", async () => {
    const walk = openWalk();
    const [first, second] = [await walk.signIn("42"), await walk.signIn("42")];
    expect(first).not.toBe(second);
    expect(walk.database.run("SELECT DISTINCT account FROM session")).toHaveLength(1);
  });

  it("leaves neither the number at Google nor the session in the database", async () => {
    const walk = openWalk();
    const session = await walk.signIn("110169484474386276334");
    const stored = JSON.stringify(sessionsIn(walk));
    expect(stored).not.toContain("110169484474386276334");
    expect(stored).not.toContain(session);
  });

  it("is somebody else under another key, which is why the key never changes", async () => {
    const [one, other] = [openWalk(), openWalk({ ACCOUNT_KEY: "l".repeat(43) })];
    await one.signIn("42");
    await other.signIn("42");
    expect(accountIn(one)).not.toBe(accountIn(other));
  });
});

describe("while there are few places", () => {
  const INVITE_CODE = "BODLI-7KQM-92XT";
  const knock = async (walk: Walk, sub: string, invite?: string): Promise<Response> =>
    walk.post("/v1/sign-in", {
      with: "google",
      proof: await google.prove({ sub }),
      secret: SECRET,
      invite,
    });

  it("the first reader gets in on every phone, and the next one leaves no trace", async () => {
    const walk = openWalk({ MOST_READERS: "1", INVITE_CODE });
    expect((await knock(walk, "42", INVITE_CODE)).status).toBe(200);
    await walk.signIn("42"); // who has a profile needs no invitation
    const answer = await knock(walk, "43", INVITE_CODE);
    expect(answer.status).toBe(403);
    expect(await readRefusal(answer)).toMatchObject({ code: "NOT_OPEN_YET" });
    expect(walk.database.run("SELECT * FROM reader")).toHaveLength(1);
    expect(sessionsIn(walk)).toHaveLength(2);
  });

  it("nobody gets in when there is none, or when nobody has said how many there are", async () => {
    const none = openWalk({ MOST_READERS: "0", INVITE_CODE });
    expect((await knock(none, "42", INVITE_CODE)).status).toBe(403);
    expect((await knock(openWalk({ MOST_READERS: "" }), "42")).status).toBe(500);
  });

  it.each([
    { what: "no code", invite: undefined, code: INVITE_CODE },
    { what: "a wrong one", invite: "BODLI-7KQM-92XX", code: INVITE_CODE },
    { what: "nothing, while no invitation is set", invite: "", code: "" },
    { what: "the right one, which is too short to be one", invite: "bodli", code: "bodli" },
  ])("somebody new with $what is asked for the invitation", async ({ invite, code }) => {
    const walk = openWalk({ MOST_READERS: "20", INVITE_CODE: code });
    const answer = await knock(walk, "42", invite);
    expect(answer.status).toBe(403);
    expect(await readRefusal(answer)).toMatchObject({ code: "INVITE_NEEDED" });
    expect(walk.database.run("SELECT * FROM reader")).toEqual([]);
    expect(sessionsIn(walk)).toEqual([]);
  });

  it("the invitation is good however somebody writes it down", async () => {
    const walk = openWalk({ MOST_READERS: "20", INVITE_CODE });
    expect((await knock(walk, "42", " bodli 7kqm 92xt")).status).toBe(200);
  });
});

describe("a session", () => {
  it("ends on this phone alone when the reader signs out", async () => {
    const walk = openWalk();
    const [here, there] = [await walk.signIn("42"), await walk.signIn("42")];
    const answer = await walk.post("/v1/sign-out", { session: here });
    expect([answer.status, await answer.text()]).toEqual([200, "{}"]);
    expect([await walk.statusWith(here), await walk.statusWith(there)]).toEqual([401, 404]);
  });

  it("says nothing to somebody who tries to end one that is not there", async () => {
    const answer = await openWalk().post("/v1/sign-out", { session: "guess" });
    expect([answer.status, await answer.text()]).toEqual([200, "{}"]);
  });

  it(`ends after ${String(SESSION_DAYS)} days without the reader`, async () => {
    const walk = openWalk();
    const session = await walk.signIn("42");
    walk.clock.now += (SESSION_DAYS + 1) * DAY;
    expect(await walk.statusWith(session)).toBe(401);
  });

  it("goes on for a reader who comes back within that time", async () => {
    const walk = openWalk();
    const session = await walk.signIn("42");
    for (let month = 1; month <= 12; month += 1) {
      walk.clock.now += 30 * DAY;
      expect(await walk.statusWith(session)).toBe(404);
    }
    walk.clock.now += (LONGEST_SESSION_DAYS - 12 * 30 + 1) * DAY; // and once a year the reader signs in anew
    expect(await walk.statusWith(session)).toBe(401);
  });

  it("ends on every phone at once when the reader asks for that, and on nobody else's", async () => {
    const walk = openWalk();
    const [here, lost] = [await walk.signIn("42"), await walk.signIn("42")];
    const boris = await walk.signIn("43");
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${here}` };
    expect((await walk.post("/v1/sign-out-everywhere", {}, headers)).status).toBe(200);
    expect(await Promise.all([here, lost, boris].map(walk.statusWith))).toEqual([401, 401, 404]);
  });

  it("gives way to the newest when one reader has too many", async () => {
    const walk = openWalk();
    const first = await walk.signIn("42");
    walk.clock.now += DAY;
    let last = "";
    for (let phone = 1; phone <= MOST_SESSIONS; phone += 1) last = await walk.signIn("42");
    expect(sessionsIn(walk)).toHaveLength(MOST_SESSIONS);
    expect([await walk.statusWith(first), await walk.statusWith(last)]).toEqual([401, 404]);
  });

  it("is removed from the database once it has ended", async () => {
    const walk = openWalk();
    await walk.signIn("42");
    walk.clock.now += (SESSION_DAYS + 1) * DAY;
    await walk.signIn("43");
    expect(sessionsIn(walk)).toHaveLength(1);
  });
});

describe("what is refused", () => {
  it("is a proof that is not good, without a word on what is wrong with it", async () => {
    const walk = openWalk();
    const proof = await google.prove({ aud: "2-other.apps.googleusercontent.com" });
    const answer = await walk.post("/v1/sign-in", { with: "google", proof, secret: SECRET });
    expect(answer.status).toBe(403);
    expect(await readRefusal(answer)).toMatchObject({ code: "PROOF_REFUSED" });
    expect(sessionsIn(walk)).toHaveLength(0);
  });

  it.each([
    { what: "no JSON", body: "hello" },
    { what: "nothing", body: "" },
    { what: "another way to sign in", body: { with: "apple", proof: "p", secret: SECRET } },
    { what: "no proof", body: { with: "google", secret: SECRET } },
    {
      what: "a very long proof",
      body: { with: "google", proof: "x".repeat(4097), secret: SECRET },
    },
    { what: "a short secret", body: { with: "google", proof: "p", secret: "s" } },
  ])("is $what", async ({ body }) => {
    const answer = await openWalk().post("/v1/sign-in", body);
    expect(answer.status).toBe(400);
    expect(await readRefusal(answer)).toMatchObject({ code: "BODY_INVALID" });
  });

  it.each(["text/plain", "application/x-www-form-urlencoded", "application/jsonp"])(
    "is a body sent as %s, which a page of somebody else could send unasked",
    async (type) => {
      const answer = await openWalk().post("/v1/sign-out", "{}", { "Content-Type": type });
      expect(answer.status).toBe(415);
      expect(await readRefusal(answer)).toMatchObject({ code: "BODY_NOT_JSON" });
    },
  );

  it("is any method but POST", async () => {
    const answer = await openWalk().ask("/v1/sign-in");
    expect([answer.status, answer.headers.get("Allow")]).toEqual([405, "POST"]);
  });
});
