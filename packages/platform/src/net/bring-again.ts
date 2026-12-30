// Asks for a file once more when its server did not answer. The libraries of free books are run by few people, and at busy times
// every third connection to them ends without a word.
import type { Result } from "@app/core/contracts";
import type { NetTools } from "./net-tools.ts";
import type { FileQuestion } from "./port.ts";

/** The pauses between the tries. */
const PAUSES_MS = [1_000, 4_000] as const;

type Brought = Result<Blob | undefined>;

/**
 * Brings a file, with up to three tries. Once a part of it is there, no other try begins: the reader would see it start anew, and
 * a recording is large.
 *
 * @param bring - One try.
 */
export async function bringAgain(
  question: FileQuestion,
  bring: (question: FileQuestion) => Promise<Brought>,
  { isOffline, wait }: Pick<NetTools, "isOffline" | "wait">,
): Promise<Brought> {
  let hasBegun = false;
  const heard: FileQuestion = {
    ...question,
    onProgress: (loaded, whole) => {
      hasBegun = true;
      question.onProgress?.(loaded, whole);
    },
  };
  let brought = await bring(heard);
  for (const pause of PAUSES_MS) {
    const isUnanswered = !brought.ok && brought.error.code === "SERVER_NOT_REACHED" && !hasBegun;
    if (!isUnanswered || isOffline()) break;
    await wait(pause);
    brought = question.signal?.aborted ? { ok: true, value: undefined } : await bring(heard);
  }
  return brought;
}
