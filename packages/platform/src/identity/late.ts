// A sign-in that is loaded when somebody signs in.
import type { IdentityPort } from "./port.ts";

/**
 * Creates a body that loads the one that asks. When it cannot be loaded, the sign-in has failed, and the next one tries again.
 *
 * @example
 * createLateIdentity(async () => (await import("@app/platform/identity/web")).createWebIdentity(GOOGLE_APP));
 */
export function createLateIdentity(load: () => Promise<IdentityPort>): IdentityPort {
  let body: IdentityPort | undefined;
  const follow = async <Answer>(use: (body: IdentityPort) => Promise<Answer>) => {
    try {
      body ??= await load();
    } catch (cause) {
      return { ok: false, error: { code: "SIGN_IN_FAILED", cause } } as const;
    }
    return use(body);
  };
  return {
    ask: () => follow((loaded) => loaded.ask()),
    takeAnswer: () => follow((loaded) => loaded.takeAnswer()),
  };
}
