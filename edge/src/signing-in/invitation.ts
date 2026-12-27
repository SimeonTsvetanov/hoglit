// The word that lets a new reader in while the sign-in is open to few. Whoever has a profile needs none.
import { scrambled } from "./bytes.ts";

/** Somebody who tries out codes needs a good proof of Google for each try, so this many letters are never guessed. */
export const SHORTEST_INVITATION = 12;

/** Small or capital letters, spaces and dashes make no difference: people read a code to each other and type it on a phone. */
const plain = (code: string): string => code.replaceAll(/[\s-]/g, "").toUpperCase();

/**
 * Says whether a code is the invitation.
 *
 * @param invitation - The secret `INVITE_CODE`. While it is missing or too short nobody new comes in, and everybody else does.
 * @param code - What the reader has typed.
 */
export async function isInvitation(invitation: string, code: string): Promise<boolean> {
  const wanted = plain(invitation);
  if (wanted.length < SHORTEST_INVITATION) return false;
  // Scrambled first, so that the time of the comparison tells nothing about how many letters were right.
  return (await scrambled(plain(code))) === (await scrambled(wanted));
}
