// What the page and its service worker have to agree on, for a file that another app shares.

/** Where the service worker and the page meet over a shared file. */
export interface SharedPlace {
  /** The address to which the browser sends it, and what the addresses in the store begin with. */
  readonly address: string;
  /** The field of the form that holds it. */
  readonly field: string;
  /** The name of the store in which it waits. */
  readonly store: string;
  /** What the address of the app ends with when the worker could not keep it. */
  readonly failed: string;
}
