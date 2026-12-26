// POST /v1/sign-out — ends the session of this phone.
import * as z from "zod/mini";
import { defineOpenAction } from "../action.ts";
import { endSession } from "../signing-in/sessions.ts";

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
