// Recognises a reader by the session in the header `Authorization: Bearer …`.
import type { SignInCheck } from "../sign-in.ts";
import { readerOfSession } from "./sessions.ts";

/** Makes the check. `now` gives the time in milliseconds. */
export function createSessionCheck(now: () => number): SignInCheck {
  return {
    readerOf: async (request, { DATABASE: database }) => {
      const session = /^Bearer ([\w-]{43})$/.exec(request.headers.get("Authorization") ?? "")?.[1];
      return session === undefined ? undefined : readerOfSession(session, { database, now: now() });
    },
  };
}
