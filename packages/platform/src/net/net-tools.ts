// What both ways to a server share: the parts of the browser that they use, and how little goes along.

/** What this body needs of a browser. A test gives its own. */
export interface NetTools {
  readonly fetch: (address: string, request: RequestInit) => Promise<Response>;
  /** Tells whether the device knows that it has no connection. */
  readonly isOffline: () => boolean;
  readonly wait: (milliseconds: number) => Promise<void>;
}

/** No cookie goes along and no address of the page that asks, and no answer is kept by the browser. */
export const UNNAMED = {
  cache: "no-store",
  credentials: "omit",
  referrerPolicy: "no-referrer",
} as const satisfies RequestInit;
