// A way to a server that is loaded with the first question. Whoever has not signed in never asks one.
import type { Result } from "@app/core/contracts";
import type { NetPort } from "./port.ts";

/**
 * Creates a body that loads the one that asks.
 *
 * @param load - Gives that body. When it fails, as without a connection, the server counts as not reached.
 * @param told - What of that body has to be known before it is there.
 *
 * @example
 * createLateNet(async () => (await import("@app/platform/net/web")).createWebNet());
 */
export function createLateNet(
  load: () => Promise<NetPort>,
  { bringsFromAnywhere }: Pick<NetPort, "bringsFromAnywhere"> = { bringsFromAnywhere: false },
): NetPort {
  let body: NetPort | undefined;
  const through = async <T>(use: (port: NetPort) => Promise<Result<T>>): Promise<Result<T>> => {
    try {
      body ??= await load();
    } catch (cause) {
      return { ok: false, error: { code: "SERVER_NOT_REACHED", cause } };
    }
    return use(body);
  };
  return {
    ask: (question) => through((port) => port.ask(question)),
    look: (address) => through((port) => port.look(address)),
    bring: (question) => through((port) => port.bring(question)),
    bringsFromAnywhere,
  };
}
