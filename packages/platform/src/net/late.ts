// A way to a server that is loaded with the first question. Whoever has not signed in never asks one.
import type { NetPort } from "./port.ts";

/**
 * Creates a body that loads the one that asks.
 *
 * @param load - Gives that body. When it fails, as without a connection, the server counts as not reached.
 *
 * @example
 * createLateNet(async () => (await import("@app/platform/net/web")).createWebNet());
 */
export function createLateNet(load: () => Promise<NetPort>): NetPort {
  let body: NetPort | undefined;
  return {
    ask: async (question) => {
      try {
        body ??= await load();
      } catch (cause) {
        return { ok: false, error: { code: "SERVER_NOT_REACHED", cause } };
      }
      return body.ask(question);
    },
  };
}
