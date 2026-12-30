// Asks servers with the `fetch` of the browser. The web view of Android has the same one.
import type { Result } from "@app/core/contracts";
import { bringFile } from "./bring-file.ts";
import { type NetTools, UNNAMED } from "./net-tools.ts";
import type { NetAnswer, NetPort } from "./port.ts";

/** How long one try may take. The server gives up after 10 seconds by itself; the rest is for the way. */
const MAX_TRY_MS = 20_000;

/** The pauses between the tries. */
const PAUSES_MS = [1_000, 4_000] as const;

/** The longest answer that is read, in letters: 500 records of 64 KB. More would only be a mistake, and could fill the memory. */
const MAX_ANSWER_LENGTH = 32 * 1024 * 1024;

const TOO_MANY_REQUESTS = 429;
const SERVER_FAILED = 500;

const browser: NetTools = {
  fetch: (address, request) => fetch(address, request),
  isOffline: () => !navigator.onLine,
  wait: (milliseconds) =>
    new Promise((resolve) => {
      setTimeout(resolve, milliseconds);
    }),
};

/** Creates the body for a browser and for the Android app. */
export function createWebNet(tools: NetTools = browser): NetPort {
  return {
    ask: ({ address, body, session }) => {
      const headers = {
        "Content-Type": "application/json",
        ...(session !== undefined && { Authorization: `Bearer ${session}` }),
      };
      const request = { method: "POST", headers, body: JSON.stringify(body) };
      return askAgain(() => tryOnce(address, { ...request, redirect: "error" }, tools), tools);
    },
    // A library may have moved its list. Nothing goes along that the next server should not see.
    look: (address) => askAgain(() => tryOnce(address, { redirect: "follow" }, tools), tools),
    bring: (question) => bringFile(question, tools),
    bringsFromAnywhere: false,
  };
}

async function askAgain(
  tryIt: () => Promise<Tried>,
  { isOffline, wait }: NetTools,
): Promise<Result<NetAnswer>> {
  let answered = await tryIt();
  for (const pause of PAUSES_MS) {
    // A server that has too many questions gets no more of them, and without a connection none can go.
    const isWorthAsking = !answered.ok && !answered.isFinal && !isOffline();
    if (!isWorthAsking) break;
    await wait(pause);
    answered = await tryIt();
  }
  return answered.ok ? answered : { ok: false, error: answered.error };
}

/** One try. `isFinal` says that another one would not help. */
type Tried = Result<NetAnswer> & { readonly isFinal?: boolean };

async function tryOnce(
  address: string,
  request: RequestInit,
  { fetch: send, isOffline }: NetTools,
): Promise<Tried> {
  if (isOffline()) return { ok: false, error: { code: "SERVER_NOT_REACHED" }, isFinal: true };
  try {
    const response = await send(address, {
      ...request,
      ...UNNAMED,
      signal: AbortSignal.timeout(MAX_TRY_MS),
    });
    const { status } = response;
    if (status === TOO_MANY_REQUESTS || status >= SERVER_FAILED) {
      const cause = `The server answered ${String(status)}.`;
      const isFinal = status === TOO_MANY_REQUESTS;
      return { ok: false, error: { code: "SERVER_BUSY", cause }, isFinal };
    }
    return { ok: true, value: { status, body: readJson(await readText(response)) } };
  } catch (cause) {
    return { ok: false, error: { code: "SERVER_NOT_REACHED", cause } };
  }
}

/** @throws An error when the answer is longer than any that is right. */
async function readText({ body }: Response): Promise<string> {
  if (body === null) return "";
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  const parts: string[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return parts.join("");
    parts.push(value);
    length += value.length;
    if (length > MAX_ANSWER_LENGTH) {
      await reader.cancel();
      throw new Error("The answer is too long.");
    }
  }
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
