// The profile as the rest of the app knows it.
import type { ModuleContext, Result } from "@app/core/contracts";
import * as z from "zod/mini";
import type { IdentityProof } from "../identity/index.ts";
import { carrierPort, eraserPort, type StorageBody, storagePort } from "../storage/index.ts";
import { type AskServer, createAskServer } from "./ask-server.ts";
import { catchUp, type CaughtUp } from "./catch-up.ts";
import { type KeptSession, openKeptSession } from "./kept-session.ts";
import { SIGNED_IN, SIGNED_IN_ID } from "./records.ts";

/** One part of everything that the server holds about a reader, as it comes from there. */
export interface HeldPart {
  /** What it holds beside the records, such as the day of the last use. Only the first part has it. */
  readonly about?: unknown;
  readonly records: readonly unknown[];
}

/** The profile of whoever is signed in on this device. Nothing here rejects. */
export interface Profile {
  readonly isSignedIn: () => Promise<Result<boolean>>;
  /** Signs in with a proof of who the reader is. Nothing has gone anywhere yet afterwards: `catchUp` does that. */
  readonly signIn: (proof: IdentityProof) => Promise<Result<void>>;
  /**
   * Brings in what is new on the server and sends what is new here. Without a sign-in it does nothing.
   *
   * @returns `"elsewhere"` when another window is at it. `SIGN_IN_ENDED` when the server no longer knows this device, which is signed
   * out by then.
   */
  readonly catchUp: () => Promise<Result<CaughtUp | "elsewhere">>;
  /** Signs this device out. Everything stays here, and in the profile. */
  readonly signOut: () => Promise<Result<void>>;
  /** Deletes the profile on the server, and signs every device out. Everything stays on this device. */
  readonly deleteProfile: () => Promise<Result<void>>;
  /** Returns all that the server holds about the reader. */
  readonly readEverything: () => Promise<Result<readonly HeldPart[]>>;
}

const anything = z.unknown();
const signedIn = z.object({ session: z.string().check(z.minLength(1)) });
const heldPart = z.object({
  about: z.optional(z.unknown()),
  records: z.array(z.unknown()),
  next: z.optional(z.number()),
});

/**
 * Opens the profile.
 *
 * @param context - The context of `platform.profile`.
 * @param server - The address of our server, without a slash at its end.
 */
export function openProfile(context: ModuleContext, server: string): Profile {
  const storage: StorageBody = {
    ...context.bodyOf(storagePort),
    ...context.bodyOf(eraserPort),
    ...context.bodyOf(carrierPort),
  };
  const tools = { storage, ask: createAskServer(context, server), refused: new Set<string>() };
  const session = openKeptSession(storage);
  return {
    isSignedIn: async () => {
      const kept = await session.read();
      if (!kept.ok && kept.error.code !== "SIGN_IN_ENDED") return kept;
      return { ok: true, value: kept.ok };
    },
    signIn: async (proof) => {
      const answered = await tools.ask({ path: "/v1/sign-in", body: proof, answer: signedIn });
      return answered.ok ? session.keep(answered.value.session) : answered;
    },
    catchUp: async () => {
      const claimed = await storage.claim(SIGNED_IN, SIGNED_IN_ID);
      if (!claimed.ok) return claimed;
      if (claimed.value === undefined) return { ok: true, value: "elsewhere" };
      try {
        return await session.afterwards(await catchUp(tools));
      } finally {
        await claimed.value.release();
      }
    },
    signOut: () => signOut(tools.ask, session),
    deleteProfile: () => deleteProfile(tools.ask, session),
    readEverything: () => readEverything(tools.ask, session),
  };
}

async function signOut(ask: AskServer, session: KeptSession): Promise<Result<void>> {
  const kept = await session.read();
  const forgotten = await session.forget();
  // Without a connection the server learns nothing. Its side of the sign-in ends by itself, and nobody has the key any more.
  if (forgotten.ok && kept.ok) {
    await ask({ path: "/v1/sign-out", body: { session: kept.value }, answer: anything });
  }
  return forgotten;
}

async function deleteProfile(ask: AskServer, session: KeptSession): Promise<Result<void>> {
  const kept = await session.read();
  if (!kept.ok) return kept;
  const deleted = await ask({
    path: "/v1/profile/delete",
    body: { confirm: "delete my profile" },
    session: kept.value,
    answer: anything,
  });
  // The profile is gone, whatever becomes of the key here: it opens nothing any more.
  if (deleted.ok) await session.forget();
  return deleted.ok ? { ok: true, value: undefined } : session.afterwards(deleted);
}

async function readEverything(
  ask: AskServer,
  session: KeptSession,
): Promise<Result<readonly HeldPart[]>> {
  const kept = await session.read();
  if (!kept.ok) return kept;
  const parts: HeldPart[] = [];
  let from: number | undefined = 0;
  while (from !== undefined) {
    const part = await readPart(ask, kept.value, from);
    if (!part.ok) return session.afterwards(part);
    const { next, ...held } = part.value;
    parts.push(held);
    from = next;
  }
  return { ok: true, value: parts };
}

const readPart = (
  ask: AskServer,
  session: string,
  from: number,
): Promise<Result<z.output<typeof heldPart>>> =>
  ask({ path: "/v1/profile/read", body: { from }, session, answer: heldPart });
