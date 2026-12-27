// One question to our server, with its answer checked and its refusals in codes that have words for the reader.
import type { ErrorCode, ModuleContext, Result } from "@app/core/contracts";
import * as z from "zod/mini";
import { netPort } from "../net/index.ts";

/** What our server is asked. */
export interface ServerQuestion<Answer> {
  /** Such as `/v1/sign-in`. */
  readonly path: string;
  readonly body: object;
  readonly session?: string | undefined;
  /** What a yes has to look like. */
  readonly answer: z.ZodMiniType<Answer>;
}

/** Asks our server. It is already told where that is. */
export type AskServer = <Answer>(question: ServerQuestion<Answer>) => Promise<Result<Answer>>;

/** The refusals that a reader can meet, by the codes of `edge/src/server-errors.ts`. Any other one is a mistake of ours. */
const REFUSALS = {
  SIGN_IN_REQUIRED: "SIGN_IN_ENDED",
  PROOF_REFUSED: "SIGN_IN_FAILED",
  NOT_OPEN_YET: "SIGN_IN_NOT_OPEN",
  INVITE_NEEDED: "SIGN_IN_INVITED_ONLY",
  PROFILE_FULL: "PROFILE_FULL",
} as const satisfies Readonly<Record<string, ErrorCode>>;

const isKnown = (name: string): name is keyof typeof REFUSALS => Object.hasOwn(REFUSALS, name);

const refusal = z.object({ error: z.object({ code: z.string() }) });
const YES = 200;

/** Makes the way to a server. @param server - Its address, such as `https://api.example.com`. */
export function createAskServer(context: ModuleContext, server: string): AskServer {
  return async ({ path, body, session, answer }) => {
    const answered = await context.bodyOf(netPort).ask({ address: server + path, body, session });
    if (!answered.ok) return answered;
    const { status, body: given } = answered.value;
    if (status === YES) {
      const checked = answer.safeParse(given);
      if (checked.success) return { ok: true, value: checked.data };
      return { ok: false, error: { code: "SERVER_BUSY", cause: checked.error } };
    }
    const refused = refusal.safeParse(given);
    const name = refused.success ? refused.data.error.code : "";
    const cause = `${path} was refused: ${String(status)} ${name}`;
    const code = isKnown(name) ? REFUSALS[name] : "SERVER_BUSY";
    return { ok: false, error: { code, cause } };
  };
}
