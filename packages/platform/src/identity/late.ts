// A sign-in that is loaded when somebody signs in.
import { ANSWER_KEY } from "./answer-key.ts";
import type { IdentityPort } from "./port.ts";

/**
 * Creates a body that loads the one that asks. When it cannot be loaded, the sign-in has failed, and the next one tries again.
 *
 * Every first screen looks for an answer. When none waits, nothing is loaded for it: a first run without a connection would only
 * hear of a sign-in that failed, though nobody has tried one.
 *
 * @param hasAnswer - Whether this page has come back with an answer.
 * @example
 * createLateIdentity(async () => (await import("@app/platform/identity/web")).createWebIdentity(GOOGLE_APP));
 */
export function createLateIdentity(
  load: () => Promise<IdentityPort>,
  hasAnswer = (): boolean => sessionStorage.getItem(ANSWER_KEY) !== null,
): IdentityPort {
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
    takeAnswer: async () => (hasAnswer() ? follow((loaded) => loaded.takeAnswer()) : undefined),
  };
}
