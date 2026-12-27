// Two devices of one reader and the real server between them: what is done on one is there on the other.
//
// It stands here and not beside platform.profile, because only a test over everything may have the server and the app in one file.
import {
  COMPANION_NAME,
  COMPANION_NAME_ID,
  EARLIER_GROWTH,
  EARLIER_GROWTH_ID,
} from "@app/core/companion";
import type { ErrorCode, ModuleContext, Port, Result, StoredRecord } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK } from "@app/core/library";
import { isBookNumber, SESSION } from "@app/core/sessions";
import { BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID } from "@app/core/sync";
import { type NetPort, netPort } from "@app/platform/net";
import { openProfile, type Profile } from "@app/platform/profile";
import type { StorageBody } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { openTestGoogle, SECRET, type TestGoogle } from "../../edge/test/support/google.ts";
import type { TestServer } from "../../edge/test/support/test-server.ts";
import { startWholeServer, type WholeServer } from "../../edge/test/support/whole-server.ts";
import { readSavedCopies } from "./saved-copies.ts";

const SERVER = "https://edge.example";
const copies = readSavedCopies(fileURLToPath(new URL("../..", import.meta.url)));
const SAVED = new Map(copies.flatMap(({ cells }) => [...cells]));

let google: TestGoogle;
beforeAll(async () => {
  google = await openTestGoogle();
});

/** Takes questions straight to the server, and none while the device is off. */
function connect({ ask }: TestServer, isOnline: () => boolean): NetPort {
  return {
    ask: async ({ address, body, session }) => {
      if (!isOnline()) return { ok: false, error: { code: "SERVER_NOT_REACHED" } };
      const response = await ask(address.slice(SERVER.length), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session ?? ""}` },
        body: JSON.stringify(body),
      });
      return { ok: true, value: { status: response.status, body: await response.json() } };
    },
  };
}

/** The code of a failure, or nothing. */
const codeOf = (outcome: Result<unknown>): ErrorCode | undefined =>
  outcome.ok ? undefined : outcome.error.code;

interface Device extends Profile {
  readonly storage: StorageBody;
  readonly line: { isOnline: boolean };
  readonly signInAs: (sub: string) => Promise<void>;
  /** Adds a session of reading in a book. */
  readonly readIn: (book: string, id: string) => Promise<void>;
  readonly sessions: () => Promise<readonly string[]>;
}

/** Turns on a device with nothing on it, or with these cells. */
function turnOn({ server }: WholeServer, cells = new Map<string, string>()): Device {
  const storage = createMemoryStorage({ cells });
  const line = { isOnline: true };
  const net = connect(server, () => line.isOnline);
  const bodyOf = <Body>(port: Port<Body>): Body =>
    // because the profile asks for these two bodies alone
    (port === (netPort as unknown) ? net : storage) as Body;
  const context: Pick<ModuleContext, "bodyOf"> = { bodyOf };
  const profile = openProfile(context as ModuleContext, SERVER); // because it uses nothing else of it
  return {
    ...profile,
    storage,
    line,
    signInAs: async (sub) => {
      const proof = await google.prove({ sub });
      valueOf(await profile.signIn({ with: "google", proof, secret: SECRET }));
      valueOf(await profile.catchUp());
    },
    readIn: async (book, id) => {
      const saved = await createMemoryStorage({ cells: new Map(SAVED) }).list(SESSION);
      const [session] = valueOf(saved).records;
      if (session === undefined) throw new Error("No saved copy has a session.");
      valueOf(await storage.add(SESSION, id, { ...session, editionId: book }));
    },
    sessions: async () =>
      valueOf(await storage.list(SESSION))
        .records.map(({ id }) => id)
        .toSorted(),
  };
}

const nameOn = async ({ storage }: Device): Promise<string | undefined> =>
  valueOf(await storage.read(COMPANION_NAME, COMPANION_NAME_ID))?.name;

const rename = async ({ storage }: Device, name: string): Promise<void> => {
  valueOf(await storage.change(COMPANION_NAME, COMPANION_NAME_ID, () => ({ name })));
};

const allowList = async ({ storage }: Device, isKept: boolean): Promise<void> => {
  valueOf(
    await storage.change(BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID, () => ({ isKept, at: 1, text: 1 })),
  );
};

const putOnShelf = async ({ storage }: Device, id: string): Promise<void> => {
  valueOf(
    await storage.change(BOOK, id, () => ({
      title: "The river",
      authors: [],
      isOnShelf: true,
      isFinished: false,
      addedAt: 1,
    })),
  );
};

const shelfOf = async ({ storage }: Device): Promise<readonly string[]> =>
  valueOf(await storage.list(BOOK)).records.map(({ id }) => id);

/** Everything that the server holds of whoever is signed in on this device. */
const heldFor = async (device: Device): Promise<readonly StoredRecord[]> =>
  valueOf(await device.readEverything()).flatMap(
    // because the server gives back the records that it took
    ({ records }) => records as readonly StoredRecord[],
  );

describe("two devices of one reader", () => {
  it("have the same hedgehog and the same reading", async () => {
    const server = startWholeServer(google);
    const [phone, tablet] = [turnOn(server), turnOn(server)];
    await rename(phone, "Бодли");
    await phone.readIn("a-book", "s1");
    await phone.signInAs("1");
    await tablet.readIn("another", "s2");
    await tablet.signInAs("1");
    valueOf(await phone.catchUp());
    expect(await nameOn(tablet)).toBe("Бодли");
    expect(await tablet.sessions()).toEqual(["s1", "s2"]);
    expect(await phone.sessions()).toEqual(["s1", "s2"]);
  });

  it("follow a change on either of them", async () => {
    const server = startWholeServer(google);
    const [phone, tablet] = [turnOn(server), turnOn(server)];
    await phone.signInAs("1");
    await tablet.signInAs("1");
    await rename(phone, "One");
    valueOf(await phone.catchUp());
    expect(valueOf(await tablet.catchUp())).toEqual({ arrived: 1 });
    await rename(tablet, "Two");
    valueOf(await tablet.catchUp());
    valueOf(await phone.catchUp());
    expect(await nameOn(phone)).toBe("Two");
    expect(valueOf(await phone.catchUp())).toEqual({ arrived: 0 });
  });

  it("agree again after both have changed the same without a connection", async () => {
    const server = startWholeServer(google);
    const [phone, tablet] = [turnOn(server), turnOn(server)];
    await phone.signInAs("1");
    await tablet.signInAs("1");
    await rename(phone, "One");
    await rename(tablet, "Two");
    await phone.readIn("a-book", "s1");
    for (const device of [phone, tablet, phone, tablet]) valueOf(await device.catchUp());
    expect(await nameOn(phone)).toBe(await nameOn(tablet));
    expect(await tablet.sessions()).toEqual(["s1"]);
  });

  it("both forget a deleted history and keep what it was worth", async () => {
    const server = startWholeServer(google);
    const [phone, tablet] = [turnOn(server), turnOn(server)];
    await phone.readIn("a-book", "s1");
    await phone.readIn("a-book", "s2");
    await phone.signInAs("1");
    await tablet.signInAs("1");
    const sum = { tenths: 7, days: 1, counted: ["s1", "s2"] };
    valueOf(
      await phone.storage.erase(() => ({
        gone: [{ kind: SESSION, ids: ["s1", "s2"] }],
        stays: { kind: EARLIER_GROWTH, id: EARLIER_GROWTH_ID, fields: sum },
      })),
    );
    for (const device of [phone, tablet, phone]) valueOf(await device.catchUp());
    expect(await tablet.sessions()).toEqual([]);
    for (const { storage } of [phone, tablet]) {
      expect(valueOf(await storage.read(EARLIER_GROWTH, EARLIER_GROWTH_ID))).toMatchObject(sum);
    }
    expect(JSON.stringify(await heldFor(phone))).not.toContain("a-book");
  });

  it("send a year of reading in pieces, and have all of it", async () => {
    const server = startWholeServer(google);
    const [phone, tablet] = [turnOn(server), turnOn(server)];
    const ids = Array.from({ length: 1200 }, (_, index) => `s${String(index)}`);
    for (const id of ids) await phone.readIn("a-book", id);
    await phone.signInAs("1");
    await tablet.signInAs("1");
    expect(await tablet.sessions()).toEqual(ids.toSorted());
  }, 30_000);
});

describe("the list of books", () => {
  it("stays on the device until the reader says yes, and the reading goes under a random number", async () => {
    const server = startWholeServer(google);
    const phone = turnOn(server);
    await putOnShelf(phone, "print-of-a-file");
    await phone.readIn("print-of-a-file", "s1");
    await phone.signInAs("1");
    const held = JSON.stringify(await heldFor(phone));
    expect(held).toContain('"s1"');
    expect(held).not.toContain("print-of-a-file");
    expect(held).not.toContain("The river");
    const number = /"editionId":"([^"]+)"/.exec(held)?.[1] ?? "";
    expect(isBookNumber(number)).toBe(true);
  });

  it("goes to the other device after a yes, and leaves the server after a no", async () => {
    const server = startWholeServer(google);
    const [phone, tablet] = [turnOn(server), turnOn(server)];
    await putOnShelf(phone, "one");
    await phone.signInAs("1");
    await tablet.signInAs("1");
    await allowList(phone, true);
    valueOf(await phone.catchUp());
    valueOf(await tablet.catchUp());
    expect(await shelfOf(tablet)).toEqual(["one"]);
    await allowList(tablet, false);
    valueOf(await tablet.catchUp());
    expect(JSON.stringify(await heldFor(tablet))).not.toContain("The river");
    valueOf(await phone.catchUp());
    expect(JSON.stringify(await heldFor(tablet))).not.toContain("The river");
    expect(await shelfOf(phone)).toEqual(["one"]);
    expect(await shelfOf(tablet)).toEqual(["one"]);
  });

  it("is whole again after a no and a yes, also from a device that has learned only of the yes", async () => {
    const server = startWholeServer(google);
    const [phone, tablet, third] = [turnOn(server), turnOn(server), turnOn(server)];
    await allowList(phone, true);
    await phone.signInAs("1");
    await tablet.signInAs("1");
    await putOnShelf(tablet, "of-the-tablet");
    valueOf(await tablet.catchUp());
    await allowList(phone, false);
    valueOf(await phone.catchUp());
    await allowList(phone, true);
    valueOf(await phone.catchUp());
    valueOf(await tablet.catchUp());
    await third.signInAs("1");
    expect(await shelfOf(third)).toEqual(["of-the-tablet"]);
  });
});

describe("a profile", () => {
  it("is of one reader alone", async () => {
    const server = startWholeServer(google);
    const [phone, other] = [turnOn(server), turnOn(server)];
    await rename(phone, "Бодли");
    await phone.signInAs("1");
    await other.signInAs("2");
    expect(await nameOn(other)).toBeUndefined();
  });

  it("takes everything that an app of any version has stored, and gives it back", async () => {
    const server = startWholeServer(google);
    const phone = turnOn(server, new Map(SAVED));
    await allowList(phone, true);
    await phone.signInAs("1");
    const tablet = turnOn(server);
    await tablet.signInAs("1");
    expect(await tablet.sessions()).toEqual(await phone.sessions());
    expect((await shelfOf(tablet)).toSorted()).toEqual((await shelfOf(phone)).toSorted());
    // Whatever has been joined is common now: nothing goes back and forth.
    const before = await heldFor(phone);
    for (const device of [phone, tablet, phone]) valueOf(await device.catchUp());
    expect(await heldFor(phone)).toEqual(before);
  });

  it("loses nothing without a connection", async () => {
    const server = startWholeServer(google);
    const phone = turnOn(server);
    await phone.signInAs("1");
    phone.line.isOnline = false;
    await rename(phone, "Offline");
    expect(codeOf(await phone.catchUp())).toBe("SERVER_NOT_REACHED");
    phone.line.isOnline = true;
    valueOf(await phone.catchUp());
    const tablet = turnOn(server);
    await tablet.signInAs("1");
    expect(await nameOn(tablet)).toBe("Offline");
  });

  it("is gone from the server and stays on the device when the reader deletes it", async () => {
    const server = startWholeServer(google);
    const [phone, tablet] = [turnOn(server), turnOn(server)];
    await rename(phone, "Бодли");
    await phone.signInAs("1");
    await tablet.signInAs("1");
    valueOf(await phone.deleteProfile());
    expect(valueOf(await phone.isSignedIn())).toBe(false);
    expect(codeOf(await tablet.catchUp())).toBe("SIGN_IN_ENDED");
    expect(valueOf(await tablet.isSignedIn())).toBe(false);
    expect(await nameOn(tablet)).toBe("Бодли");
    expect(server.server.database.run("SELECT * FROM profile_record")).toEqual([]);
  });

  it("is left by signing out, also without a connection", async () => {
    const server = startWholeServer(google);
    const phone = turnOn(server);
    await phone.signInAs("1");
    phone.line.isOnline = false;
    valueOf(await phone.signOut());
    expect(valueOf(await phone.isSignedIn())).toBe(false);
    phone.line.isOnline = true;
    expect(valueOf(await phone.catchUp())).toEqual({ arrived: 0 });
  });

  it("opens to no more readers than there are places", async () => {
    const INVITE_CODE = "BODLI-7KQM-92XT";
    const server = startWholeServer(google, { MOST_READERS: "1", INVITE_CODE });
    const knock = async (sub: string, invitation?: string) => {
      const proof = await google.prove({ sub });
      return turnOn(server).signIn({ with: "google", proof, secret: SECRET }, invitation);
    };
    expect(codeOf(await knock("1"))).toBe("SIGN_IN_INVITED_ONLY");
    valueOf(await knock("1", INVITE_CODE));
    valueOf(await knock("1")); // on the next phone nobody is asked again
    expect(codeOf(await knock("2", INVITE_CODE))).toBe("SIGN_IN_NOT_OPEN");
  });

  it("is left by every device at once, also by one that was lost", async () => {
    const server = startWholeServer(google);
    const [phone, lost] = [turnOn(server), turnOn(server)];
    await phone.signInAs("1");
    await lost.signInAs("1");
    valueOf(await phone.signOutEverywhere());
    expect(valueOf(await phone.isSignedIn())).toBe(false);
    expect(codeOf(await lost.catchUp())).toBe("SIGN_IN_ENDED");
  });
});
