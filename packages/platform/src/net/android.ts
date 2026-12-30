// The body for the Android app. It asks as a browser does, but a file comes through Kotlin, which also gets it from a library that
// lets no page read it: android/app/src/main/java/com/hoglit/app/net/BringPlugin.kt.
import type { ErrorCode, Result } from "@app/core/contracts";
import { bringAgain } from "./bring-again.ts";
import { BROWSER, type NetTools } from "./net-tools.ts";
import type { FileQuestion, NetPort } from "./port.ts";

/** What Kotlin says while a file comes, and at its end. */
interface Told {
  readonly loaded?: number;
  /** Below zero when the server does not say it. */
  readonly whole?: number;
  readonly address?: string;
  readonly failure?: "notReached" | "refused" | "tooLarge" | "stopped";
}

/** How a page asks Kotlin for a file: what Capacitor puts into it, as far as it is used here. */
export interface BringBridge {
  readonly nativePromise: (
    plugin: "Bring",
    method: "stop" | "forget",
    options: object,
  ) => Promise<unknown>;
  readonly nativeCallback: (
    plugin: "Bring",
    method: "bring",
    options: object,
    hear: (told: Told | null) => void,
  ) => unknown;
}

const CODES = {
  notReached: "SERVER_NOT_REACHED",
  refused: "SERVER_BUSY",
  tooLarge: "READER_FILE_TOO_LARGE",
} as const satisfies Record<string, ErrorCode>;

/**
 * Creates the body for the Android app.
 *
 * @param bridge - `window.Capacitor`, which is there before the first script of the page.
 * @param web - The body for browsers, which asks the questions.
 * @param tools - How it waits before another try. A test gives its own.
 */
export function createAndroidNet(
  bridge: BringBridge,
  web: NetPort,
  tools: Pick<NetTools, "isOffline" | "wait"> = BROWSER,
): NetPort {
  return {
    ...web,
    bring: (question) => bringAgain(question, (again) => bringThrough(bridge, again), tools),
    bringsFromAnywhere: true,
  };
}

async function bringThrough(
  bridge: BringBridge,
  { address, maxSize, onProgress, signal }: FileQuestion,
): Promise<Result<Blob | undefined>> {
  if (signal?.aborted) return { ok: true, value: undefined };
  const stop = (): void => void bridge.nativePromise("Bring", "stop", {});
  signal?.addEventListener("abort", stop, { once: true });
  const { promise, resolve } = Promise.withResolvers<Told>();
  bridge.nativeCallback("Bring", "bring", { address, maxSize }, (told) => {
    const { loaded, whole = -1 } = told ?? {};
    if (loaded === undefined) resolve(told ?? { failure: "notReached" });
    else onProgress?.(loaded, whole < 0 ? undefined : whole);
  });
  try {
    const { address: place, failure = "refused" } = await promise;
    if (place !== undefined) return { ok: true, value: await takeOver(place) };
    if (failure === "stopped") return { ok: true, value: undefined };
    return { ok: false, error: { code: CODES[failure] } };
  } catch (cause) {
    return { ok: false, error: { code: "SERVER_NOT_REACHED", cause } };
  } finally {
    signal?.removeEventListener("abort", stop);
    await bridge.nativePromise("Bring", "forget", {});
  }
}

/** Brings what Kotlin has written into the page. The browser keeps a large one on its disk. */
const takeOver = async (place: string): Promise<Blob> => (await fetch(place)).blob();
