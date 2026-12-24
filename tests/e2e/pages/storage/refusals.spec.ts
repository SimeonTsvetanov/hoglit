// The IndexedDB body when the browser says no. Most tests make the browser itself refuse, close or wait. Those that replace
// a method of `IDBObjectStore` play a failure that no browser gives on demand. Each asks that the call answers in time and,
// where the failure ends, that a later call works again.
import type { CDPSession, JSHandle, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";

const save = (page: Page, chapter: number) =>
  page.evaluate((it) => window.storagePage.savePlace(it), chapter);
const read = (page: Page) => page.evaluate(() => window.storagePage.readPlace());
const remove = (page: Page) => page.evaluate(() => window.storagePage.removePlace());

/** Opens the DevTools connection of a page. Only Chromium has one, and only it can fill a disk or clear a site. */
const devToolsOf = (page: Page): Promise<CDPSession> => page.context().newCDPSession(page);

/** Deletes the database of the app, and waits until it is gone. */
const deleteDatabase = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const deletion = indexedDB.deleteDatabase("pagenest");
        deletion.onsuccess = () => {
          resolve();
        };
        deletion.onblocked = () => {
          reject(new Error("A tab keeps its connection, so the database cannot be deleted."));
        };
      }),
  );

/** Opens a second tab of the same browser. */
async function openTab(page: Page): Promise<Page> {
  const tab = await page.context().newPage();
  await tab.goto("/storage/");
  return tab;
}

/**
 * Lets a tab hold the database up: it keeps its connection although it is asked to let go, and a deletion waits behind it.
 * Every later opening waits behind the deletion, and the browser tells it nothing. Closing the connection ends this.
 */
const holdDatabase = (tab: Page): Promise<JSHandle<IDBDatabase>> =>
  tab.evaluateHandle(
    () =>
      new Promise<IDBDatabase>((resolve) => {
        const opening = indexedDB.open("pagenest", 1);
        opening.onupgradeneeded = () => opening.result.createObjectStore("records");
        opening.onsuccess = () => {
          const connection = opening.result;
          // The deletion asks every open connection to let go, and waits for this one. No waiting for its `blocked`: Firefox
          // did not send it in two runs of the CI, where another tab closed its own connection at the same moment.
          connection.onversionchange = () => {
            resolve(connection);
          };
          indexedDB.deleteDatabase("pagenest");
        };
      }),
  );

/** Closes a connection that a tab holds. */
const letGo = (connection: JSHandle<IDBDatabase>) =>
  connection.evaluate((database) => {
    database.close();
  });

/** Saves while the database is held up, and expects the page to give up after 5 seconds. Its clock stands still after that. */
async function expectSaveGivenUp(page: Page, chapter: number): Promise<void> {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1_000);
  const saving = await page.evaluateHandle((it) => {
    const state = { answer: "still waiting" };
    void window.storagePage.savePlace(it).then((answer) => {
      state.answer = answer;
    });
    return state;
  }, chapter);
  await page.clock.runFor(4_999);
  expect(await saving.evaluate(({ answer }) => answer)).toBe("still waiting");
  await page.clock.runFor(1);
  expect(await saving.evaluate(({ answer }) => answer)).toBe("STORAGE_BLOCKED");
}

/** Counts how often a page opens or closes a database from now on. Returns a look at the number so far. */
async function countCalls(page: Page, method: "open" | "close"): Promise<() => Promise<number>> {
  const counter = await page.evaluateHandle((name) => {
    const owner = name === "open" ? IDBFactory.prototype : IDBDatabase.prototype;
    const original = Reflect.get(owner, name) as (...given: unknown[]) => unknown;
    const state = { calls: 0 };
    Reflect.set(owner, name, function (this: unknown, ...given: unknown[]) {
      state.calls += 1;
      return original.apply(this, given);
    });
    return state;
  }, method);
  return () => counter.evaluate(({ calls }) => calls);
}

/** Ends the next transaction of a page that uses this method, once, although every request in it went well. */
const endNextTransactionAfter = (page: Page, method: "put" | "delete") =>
  page.evaluate((name) => {
    const methods: Record<typeof name, (...given: never[]) => IDBRequest> =
      IDBObjectStore.prototype;
    const original = methods[name];
    methods[name] = function (this: IDBObjectStore, ...given) {
      methods[name] = original;
      const request = original.apply(this, given);
      // A browser can still end a transaction that was told to finish. A script cannot, so here nobody tells it that.
      this.transaction.commit = () => undefined;
      // After the answer of the last request, when only the end of the transaction can still tell.
      request.addEventListener("success", () => {
        this.transaction.abort();
      });
      return request;
    };
  }, method);

test.beforeEach(({ page }) => page.goto("/storage/"));

test("a full disk answers STORAGE_FULL, loses nothing, and takes a change that still fits", async ({
  page,
}) => {
  const devTools = await devToolsOf(page);
  const { origin } = new URL(page.url());
  // Before the first save, because Chromium remembers for a while how much space was left.
  await devTools.send("Storage.overrideQuotaForOrigin", { origin, quotaSize: 1_000_000 });
  expect(await save(page, 1)).toBe("saved");
  const tooLong = await page.evaluate(() => window.storagePage.savePlace(2, "x".repeat(5_000_000)));
  expect(tooLong).toBe("STORAGE_FULL");
  expect(await read(page)).toBe(1);
  expect(await save(page, 3)).toBe("saved");
});

test("a browser that refuses to open a database answers STORAGE_BLOCKED", async ({ page }) => {
  // A sandboxed page belongs to no web address, so the browser gives it no storage. Its script then counts as foreign.
  await page.route("**/*", async (route) => {
    const response = await route.fetch();
    const headers = {
      ...response.headers(),
      "access-control-allow-origin": "*",
      "content-security-policy": "sandbox allow-scripts",
    };
    await route.fulfill({ response, headers });
  });
  await page.reload();
  expect(await save(page, 1)).toBe("STORAGE_BLOCKED");
  expect(await read(page)).toBe("STORAGE_BLOCKED");
});

test("an opening that another tab holds up is given up after 5 seconds, and works once the tab lets go", async ({
  page,
}) => {
  const held = await holdDatabase(await openTab(page));
  const openings = await countCalls(page, "open");
  await expectSaveGivenUp(page, 1);
  // The clock stands still, so this one is answered without waiting. It starts no second opening either.
  expect(await save(page, 2)).toBe("STORAGE_BLOCKED");
  expect(await openings()).toBe(1);
  await letGo(held);
  // Nothing, because a change that was answered with a failure must not be written later.
  await expect.poll(() => read(page)).toBe("nothing");
  expect(await save(page, 3)).toBe("saved");
});

test("a lost connection that another tab keeps from opening again is given up after 5 seconds", async ({
  page,
}) => {
  expect(await save(page, 1)).toBe("saved");
  const closings = await countCalls(page, "close");
  const held = await holdDatabase(await openTab(page));
  // Both tabs are asked at the same moment, and nothing says which one hears it first.
  await expect.poll(closings).toBe(1);
  await expectSaveGivenUp(page, 2);
  await letGo(held);
  await expect.poll(() => read(page)).toBe("nothing");
});

test("a tab with a newer database is not held up, and the older tab answers STORAGE_BLOCKED until it is gone", async ({
  page,
}) => {
  expect(await save(page, 1)).toBe("saved");
  const other = await openTab(page);
  const newer = await other.evaluateHandle(
    () =>
      new Promise<IDBDatabase>((resolve, reject) => {
        const opening = indexedDB.open("pagenest", 2);
        opening.onblocked = () => {
          reject(new Error("The older tab holds its connection, so the newer one has to wait."));
        };
        opening.onsuccess = () => {
          resolve(opening.result);
        };
      }),
  );
  expect(await save(page, 2)).toBe("STORAGE_BLOCKED");
  await letGo(newer);
  await deleteDatabase(other);
  expect(await save(page, 2)).toBe("saved");
});

test("a database that another tab deleted is made again, once for all calls that wait", async ({
  page,
}) => {
  expect(await save(page, 1)).toBe("saved");
  await deleteDatabase(await openTab(page));
  const openings = await countCalls(page, "open");
  const found = await page.evaluate(() => {
    const { readPlace } = window.storagePage;
    return Promise.all([readPlace(), readPlace(), readPlace()]);
  });
  expect(found).toEqual(["nothing", "nothing", "nothing"]);
  expect(await openings()).toBe(1);
  expect(await save(page, 2)).toBe("saved");
});

test("a database that the browser itself closed and cleared is opened again", async ({ page }) => {
  expect(await save(page, 1)).toBe("saved");
  const devTools = await devToolsOf(page);
  const { origin } = new URL(page.url());
  await devTools.send("Storage.clearDataForOrigin", { origin, storageTypes: "indexeddb" });
  // More than once, because a call that is already on its way when the browser closes the database may still be refused.
  await expect.poll(() => read(page)).toBe("nothing");
  expect(await save(page, 2)).toBe("saved");
});

test("a database without the store of the app answers STORAGE_BLOCKED, and is not opened at every call", async ({
  page,
}) => {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const opening = indexedDB.open("pagenest", 1);
        opening.onsuccess = () => {
          opening.result.close();
          resolve();
        };
      }),
  );
  const openings = await countCalls(page, "open");
  expect(await save(page, 1)).toBe("STORAGE_BLOCKED");
  expect(await save(page, 1)).toBe("STORAGE_BLOCKED");
  expect(await openings()).toBe(1);
});

for (const { method, call, done } of [
  { method: "put", call: (page: Page) => save(page, 2), done: "saved" },
  { method: "delete", call: remove, done: "removed" },
] as const) {
  test(`a transaction that the browser ends after its ${method} answers STORAGE_BLOCKED and keeps nothing`, async ({
    page,
  }) => {
    expect(await save(page, 1)).toBe("saved");
    await endNextTransactionAfter(page, method);
    expect(await call(page)).toBe("STORAGE_BLOCKED");
    expect(await read(page)).toBe(1);
    expect(await call(page)).toBe(done);
  });
}

test("a record that turns into a fact is still there, and the fact is not, when the browser takes the step back", async ({
  page,
}) => {
  expect(await save(page, 1)).toBe("saved");
  // The fact is written first and the record removed after it, so at that moment one half is done.
  await endNextTransactionAfter(page, "put");
  expect(await page.evaluate(() => window.storagePage.finishPlace())).toBe("STORAGE_BLOCKED");
  expect(await read(page)).toBe(1);
  expect(await page.evaluate(() => window.storagePage.countFacts())).toBe(0);
  expect(await page.evaluate(() => window.storagePage.finishPlace())).toBe("done");
  expect(await read(page)).toBe("nothing");
  expect(await page.evaluate(() => window.storagePage.countFacts())).toBe(1);
});

test("a disk that fills up in the middle of a request answers STORAGE_FULL", async ({ page }) => {
  await page.evaluate(() => {
    const put = Reflect.get(IDBObjectStore.prototype, "put");
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...given) {
      const request = put.apply(this, given);
      // The standard lets a browser do this at any moment. The request then only knows that it was interrupted, and its
      // transaction why; here the test has to say it for the browser.
      const fullDisk = new DOMException("The disk is full.", "QuotaExceededError");
      this.transaction.abort();
      Object.defineProperty(this.transaction, "error", { value: fullDisk });
      return request;
    };
  });
  expect(await save(page, 1)).toBe("STORAGE_FULL");
});
