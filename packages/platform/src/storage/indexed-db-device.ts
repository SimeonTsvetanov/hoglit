// The part of the IndexedDB body that keeps the records, as objects under their full key.
import { assertPrefix, type StorageDevice } from "./device.ts";
import { answerOf, createConnection, RECORDS } from "./indexed-db-connection.ts";
import { claimInBrowser } from "./window-claim.ts";

/** A device that also knows whether anything is kept on it. */
export interface CountingDevice extends StorageDevice {
  readonly isEmpty: () => Promise<boolean>;
}

/** What one call does with the records. It may wait only for requests of its own transaction. */
type Work<Value> = (records: IDBObjectStore) => Promise<Value>;

/**
 * Returns the range of all keys that begin with a prefix. It ends before the prefix with its last character raised by one:
 * `a:` to `a;`. An empty prefix, or one that ends in U+FFFF, has no such end, so only one that ends with a colon passes.
 *
 * The usual end, `prefix + "\uffff"`, would miss an id that begins with U+FFFF and goes on.
 */
function rangeOf(keyPrefix: string): IDBKeyRange {
  assertPrefix(keyPrefix);
  const last = keyPrefix.length - 1;
  const end = keyPrefix.slice(0, last) + String.fromCharCode(keyPrefix.charCodeAt(last) + 1);
  return IDBKeyRange.bound(keyPrefix, end, false, true);
}

/** Reads all records of a range, or of everything, by full key. */
async function readRange(
  records: IDBObjectStore,
  range?: IDBKeyRange,
): Promise<ReadonlyMap<string, unknown>> {
  // Both lists are sorted by key and come from one transaction, so they fit together.
  const [keys, values] = await Promise.all([
    answerOf(records.getAllKeys(range)),
    answerOf<unknown[]>(records.getAll(range)),
  ]);
  // because keys.ts makes every key, and it makes texts
  return new Map(keys.map((key, index) => [key as string, values[index]]));
}

/** Reads what is kept under each of the keys. */
async function readKeys(
  records: IDBObjectStore,
  keys: readonly string[],
): Promise<ReadonlyMap<string, unknown>> {
  const kept = keys.map(async (key) => [key, await answerOf<unknown>(records.get(key))] as const);
  return new Map(await Promise.all(kept));
}

/**
 * Waits for the end of a transaction. Returns why the browser kept nothing of it, or `undefined` when it kept everything.
 *
 * It does not reject, because nobody waits for it while the work still runs, and a rejection would then count as unhandled.
 */
function refusalOf(transaction: IDBTransaction): Promise<DOMException | undefined> {
  return new Promise((resolve) => {
    transaction.oncomplete = () => {
      resolve(undefined);
    };
    transaction.onabort = () => {
      const noReason =
        "The browser ended a transaction and kept nothing of it. Try the call again.";
      resolve(transaction.error ?? new DOMException(noReason, "AbortError"));
    };
  });
}

/** Takes back every write of a transaction. The browser does so itself when a request fails, but not when one throws at once. */
function takeBack(transaction: IDBTransaction): void {
  try {
    transaction.abort();
  } catch {
    // because it throws only for a transaction that has ended already
  }
}

/**
 * Does the work in one transaction and waits until the browser has kept it: a full disk can show only at the very end.
 *
 * The work may use `await` between two requests. The browser runs what follows an answer while the transaction is still
 * open, and would end it only when no request is left.
 */
async function finish<Value>(transaction: IDBTransaction, work: Work<Value>): Promise<Value> {
  const end = refusalOf(transaction);
  let value: Value;
  try {
    value = await work(transaction.objectStore(RECORDS));
  } catch (cause: unknown) {
    // An interrupted request only says that it was interrupted. Its transaction knows the reason, such as a full disk.
    const refusal: unknown = transaction.error ?? cause;
    takeBack(transaction);
    throw refusal;
  }
  const refusal = await end;
  if (refusal !== undefined) throw refusal;
  return value;
}

/**
 * Makes a device out of a database of the browser.
 *
 * No transaction has a time limit: the browser ends each one, and to give up on a write that is kept a moment later would
 * tell the reader something wrong.
 *
 * @param databaseName - Seen by everything on the same web address, so it is the internal id.
 */
export function createIndexedDbDevice(databaseName: string): CountingDevice {
  const connection = createConnection(databaseName);
  const inTransaction = async <Value>(
    mode: IDBTransactionMode,
    work: Work<Value>,
  ): Promise<Value> => finish(await connection.begin(mode), work);

  return {
    get: (key) => inTransaction("readonly", (records) => answerOf<unknown>(records.get(key))),
    getAll: (keyPrefix) =>
      inTransaction("readonly", (records) => readRange(records, rangeOf(keyPrefix))),
    // A transaction that writes keeps every other one out, also those of other tabs, until it ends.
    // When one of its writes is refused, the ones before are taken back.
    replace: (keys, next) =>
      inTransaction("readwrite", async (records) => {
        const kept = await (keys === "all" ? readRange(records) : readKeys(records, keys));
        for (const [key, record] of next(kept)) {
          if (record === undefined) await answerOf(records.delete(key));
          else await answerOf(records.put(record, key));
        }
      }),
    remove: (key) =>
      inTransaction("readwrite", (records) => {
        const removed = answerOf(records.delete(key));
        // Said at once: a page that is being left does not live until the browser sees by itself that nothing follows, and
        // the record would still be there.
        records.transaction.commit();
        return removed;
      }),
    claim: claimInBrowser,
    isEmpty: async () =>
      (await inTransaction("readonly", (records) => answerOf(records.count()))) === 0,
  };
}
