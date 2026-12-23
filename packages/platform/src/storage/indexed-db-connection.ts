// The connection of the IndexedDB body to its database: opened when it is first needed, and opened again after the
// browser has closed it. indexed-db-device.ts works with the transactions that come out of here.

/** The one object store of the database: full key → record. */
export const RECORDS = "records";

/**
 * The version of the database, not of what is in it. Records move to a new form one by one, when they are read
 * (`steps/`), so this number changes only when the database itself needs another store or an index. Then add one line to
 * `onupgradeneeded`, and a test that opens a database of the version before.
 */
const DATABASE_VERSION = 1;

/** How long an opening may take. The first screen waits with it, so it has to be short. */
const OPENING_LIMIT_SECONDS = 5;

/** The way to a database, for as many calls as come. */
interface Connection {
  /** Begins one transaction over all records. Rejects when the database cannot be opened. */
  readonly begin: (mode: IDBTransactionMode) => Promise<IDBTransaction>;
}

/** One try to open the database, and the two ways to wait for it. */
interface Opening {
  /** Ends when the browser says so, which can be long after the time limit, or never. */
  readonly database: Promise<IDBDatabase>;
  /** The same, but rejects at the time limit. */
  readonly inTime: Promise<IDBDatabase>;
}

/** Waits for the answer of a request. Rejects with the browser's own error. */
export function answerOf<Answer>(request: IDBRequest<Answer>): Promise<Answer> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      const noReason =
        "The browser refused a request without a reason. Reload the page and try again.";
      reject(request.error ?? new DOMException(noReason, "UnknownError"));
    };
  });
}

/** Opens the database, and makes it when it is not there. */
async function openDatabase(databaseName: string): Promise<IDBDatabase> {
  const request = indexedDB.open(databaseName, DATABASE_VERSION);
  request.onupgradeneeded = ({ oldVersion }) => {
    // A reader comes from any earlier version, or from 0, which is no database: each version adds only what is new in it.
    if (oldVersion < 1) request.result.createObjectStore(RECORDS);
  };
  // No `onblocked`: it only says that another tab has not let go yet, and it may still do so within the time limit.
  const database = await answerOf(request);
  // Another tab wants to delete the database or give it a new version, and waits until this connection is gone.
  database.onversionchange = () => {
    database.close();
  };
  return database;
}

/** Waits for the database, but not for ever: behind another tab an opening can stand without any event. */
async function withinTimeLimit(opening: Promise<IDBDatabase>): Promise<IDBDatabase> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      const message =
        `The database did not open within ${String(OPENING_LIMIT_SECONDS)} seconds. ` +
        "Another tab may hold it: close the other tabs of the app and try again.";
      reject(new DOMException(message, "TimeoutError"));
    }, OPENING_LIMIT_SECONDS * 1000);
  });
  try {
    return await Promise.race([opening, tooLate]);
  } finally {
    clearTimeout(timer);
  }
}

/** Waits for the database of an opening. When the time limit is already over, it rejects at once. */
function databaseOf({ database, inTime }: Opening): Promise<IDBDatabase> {
  // `database` stands first, because the first settled one wins: a database that came after the limit is still used.
  return Promise.race([database, inTime]);
}

/**
 * Creates the one connection that a device keeps to its database. Nothing is opened before the first call.
 *
 * A call after a failed opening tries again. An opening that ran out of time stays, and no other is started beside it: calls
 * are refused at once until the browser gives the database after all.
 */
export function createConnection(databaseName: string): Connection {
  let current: Opening | undefined;

  // Compares, because of two calls that lose the same connection only the first may drop it: the second would drop the
  // new one.
  const forget = (lost: Opening): void => {
    if (current === lost) current = undefined;
  };
  const connect = (): Opening => {
    if (current !== undefined) return current;
    const database = openDatabase(databaseName);
    const opening = { database, inTime: withinTimeLimit(database) };
    database.catch(() => {
      forget(opening);
    });
    current = opening;
    return opening;
  };

  return {
    begin: async (mode) => {
      const opening = connect();
      const database = await databaseOf(opening);
      try {
        return database.transaction(RECORDS, mode);
      } catch (cause: unknown) {
        // With this name the browser says that the connection is closed. It closes one when it wants to: the reader cleared
        // the site, another tab needed the database, or its own storage process ended.
        if (!(cause instanceof DOMException && cause.name === "InvalidStateError")) throw cause;
        forget(opening);
        // Nothing of the call has run yet, so a second try repeats nothing.
        return (await databaseOf(connect())).transaction(RECORDS, mode);
      }
    },
  };
}
