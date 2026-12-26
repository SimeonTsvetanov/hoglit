// The whole way, as the app walks it: a proof, a session, a record, and out again.
import { beforeAll, describe, expect, it } from "vitest";
import { ROUTES } from "../../src/routes/list.ts";
import { createSignInAction } from "../../src/routes/sign-in.ts";
import { signOutAction } from "../../src/routes/sign-out.ts";
import { createSessionCheck } from "../../src/signing-in/session-check.ts";
import { SESSION_DAYS } from "../../src/signing-in/sessions.ts";
import { insertProfileRow } from "../profile/rows.ts";
import { CLIENT_ID, openTestGoogle, SECRET, type TestGoogle } from "../support/google.ts";
import { readRefusal, startTestServer, type TestServer } from "../support/test-server.ts";

const DAY = 24 * 60 * 60 * 1000;
const ACCOUNT_KEY = "k".repeat(43);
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
  const clock = { now: Date.UTC(2027, 0, 1) };
  const now = (): number => clock.now;
  const server = startTestServer({
    routes: ROUTES,
    actions: [
      createSignInAction({ keysOfGoogle: () => Promise.resolve(google.keys), now }),
      signOutAction,
    ],
    signIn: createSessionCheck(now),
    environment: { GOOGLE_CLIENT_ID: CLIENT_ID, ACCOUNT_KEY, MOST_READERS: "all", ...environment },
  });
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
  const knock = async (walk: Walk, sub: string): Promise<Response> =>
    walk.post("/v1/sign-in", {
      with: "google",
      proof: await google.prove({ sub }),
      secret: SECRET,
    });

  it("the first reader gets in on every phone, and the next one leaves no trace", async () => {
    const walk = openWalk({ MOST_READERS: "1" });
    await walk.signIn("42");
    await walk.signIn("42");
    const answer = await knock(walk, "43");
    expect(answer.status).toBe(403);
    expect(await readRefusal(answer)).toMatchObject({ code: "NOT_OPEN_YET" });
    expect(walk.database.run("SELECT * FROM reader")).toHaveLength(1);
    expect(sessionsIn(walk)).toHaveLength(2);
  });

  it("nobody gets in when there is none, or when nobody has said how many there are", async () => {
    expect((await knock(openWalk({ MOST_READERS: "0" }), "42")).status).toBe(403);
    expect((await knock(openWalk({ MOST_READERS: "" }), "42")).status).toBe(500);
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
    for (let month = 1; month <= 24; month += 1) {
      walk.clock.now += 30 * DAY;
      expect(await walk.statusWith(session)).toBe(404);
    }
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
