// POST /v1/sign-out — ends the session of this phone, and POST /v1/sign-out-everywhere those of all phones of a reader.
import * as z from "zod/mini";
import { defineOpenAction, defineReaderAction } from "../action.ts";
import { endAllSessions, endSession } from "../signing-in/sessions.ts";

const body = z.object({
  session: z.string("session is the text that sign-in gave").check(z.maxLength(100)),
});

/** Answers the same whether there was such a session or not: whoever asks learns nothing about sessions. */
export const signOutAction = defineOpenAction({
  path: "/v1/sign-out",
  body,
  answer: async ({ body: { session }, environment }) => {
    await endSession(session, environment.DATABASE);
    return { ok: true, json: "{}" };
  },
});

/** For a phone that was lost: whoever has it can no longer open the profile. */
export const signOutEverywhereAction = defineReaderAction({
  path: "/v1/sign-out-everywhere",
  body: z.object({}),
  answer: async ({ reader, environment }) => {
    await endAllSessions(reader, environment.DATABASE);
    return { ok: true, json: "{}" };
  },
});
