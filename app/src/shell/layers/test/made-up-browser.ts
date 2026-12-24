// The history of a browser, for tests in Node. The app's page is opened from another one, which Back can reach.
import type { HistoryWindow } from "../history-entries.ts";

/** One entry of the history: its address, and what the app keeps with it. */
interface MadeUpEntry {
  readonly url: URL;
  readonly state: unknown;
}

/** The page from which the reader came to the app. */
const PAGE_BEFORE: MadeUpEntry = { url: new URL("https://before.test/"), state: null };

/** A browser whose reader is the test. `window` is the side that the app sees. */
export class MadeUpBrowser {
  readonly window: HistoryWindow;
  /** Every address that the app has asked for, also one that stood there for a moment only: a browser remembers it. */
  readonly askedAddresses: string[] = [];
  #entries: readonly MadeUpEntry[];
  /** Where the reader is. -1 is the page before the app. */
  #place = 0;
  /** The calls of `history.go` that have not acted yet. */
  readonly #waiting: number[] = [];
  readonly #listeners = new Set<(event: { readonly state: unknown }) => void>();

  /** @param address - What stands after the page when the reader opens it: `?a=1#main.a`, or nothing. */
  constructor(address = "") {
    this.#entries = [{ url: new URL(address, "https://app.test/"), state: null }];
    const here = (): MadeUpEntry => this.#here();
    this.window = {
      // One object that always tells the address of now, as in a browser.
      location: {
        get hash() {
          return here().url.hash;
        },
        get pathname() {
          return here().url.pathname;
        },
        get search() {
          return here().url.search;
        },
      },
      history: {
        get state() {
          return here().state;
        },
        go: (steps = 0) => {
          // Where it leads is counted when it acts, as the HTML standard says. Chromium counts at the call: when an address
          // is written in between, it comes out one entry lower.
          this.#waiting.push(steps);
        },
        pushState: (state, _, address) => {
          this.askedAddresses.push(String(address));
          this.#push({ state, url: this.#resolve(address) });
        },
        replaceState: (state, _, address) => {
          this.askedAddresses.push(String(address));
          this.#entries = this.#entries.with(this.#place, { state, url: this.#resolve(address) });
        },
      },
      addEventListener: (_, listener) => {
        this.#listeners.add(listener);
      },
    };
  }

  /** What stands after the page in the address: `#main.a`, or nothing. */
  get address(): string {
    return this.#here().url.hash;
  }

  /** Whether Back has led out of the app. */
  get hasLeft(): boolean {
    return this.#place === -1;
  }

  /** Whether a `history.go` of the app has been called and has not acted yet. */
  get isWaiting(): boolean {
    return this.#waiting.length > 0;
  }

  /** Moves the reader through the history; negative is Back. What the app has asked for before it comes first. */
  travel(steps: number): void {
    this.settle();
    this.#go(steps);
    this.settle();
  }

  /** Lets the `history.go` of the app act. A browser does it a moment after the call. */
  settle(): void {
    for (let steps = this.#waiting.shift(); steps !== undefined; steps = this.#waiting.shift()) {
      this.#go(steps);
    }
  }

  /** Writes another address over the one that is there, as a hand or a link does. */
  writeAddress(hash: string): void {
    this.#push({ url: this.#resolve(hash), state: null });
    this.#tellAll();
  }

  /**
   * Loads the address that is there already. In Chromium the address bar adds an entry for it, and a link takes the place
   * of the one that is there. Both tell the page that the entry has no state.
   */
  repeatAddress(by: "address bar" | "link"): void {
    const entry = { url: this.#here().url, state: null };
    if (by === "address bar") this.#push(entry);
    else this.#entries = this.#entries.with(this.#place, entry);
    this.#tellAll();
  }

  /** Loads the page again: the history stays, and whoever listened is gone. The app then starts anew. */
  reload(): void {
    this.settle();
    this.#listeners.clear();
  }

  #here(): MadeUpEntry {
    return this.#entries[this.#place] ?? PAGE_BEFORE;
  }

  /** Reads an address from where the reader is: `#main.a` alone changes only the end of it, and none changes nothing. */
  #resolve(address: string | URL | null | undefined): URL {
    const { url } = this.#here();
    return address == null ? url : new URL(address, url);
  }

  /** Puts an entry above this one. Those that Forward could reach are gone. */
  #push(entry: MadeUpEntry): void {
    this.#entries = [...this.#entries.slice(0, this.#place + 1), entry];
    this.#place += 1;
  }

  #go(steps: number): void {
    const next = this.#place + steps;
    // A browser does nothing when there is no such entry.
    if (steps === 0 || next < -1 || next >= this.#entries.length) return;
    this.#place = next;
    if (!this.hasLeft) this.#tellAll();
  }

  #tellAll(): void {
    for (const listener of this.#listeners) listener({ state: this.#here().state });
  }
}
