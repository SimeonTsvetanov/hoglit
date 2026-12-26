// The consent of the reader to the list of books on the server.
import type { ModuleContext, Result } from "@app/core/contracts";
import { BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID } from "@app/core/sync";
import { saveChoice, storagePort } from "@app/platform/storage";

/** The number of the text beside the switch (`bookList.consent`). Another text that asks for more needs a new number, and a new answer. */
export const CONSENT_TEXT = 1;

/** Says whether the reader lets the list go along. */
export async function readsAlong({ bodyOf }: ModuleContext): Promise<Result<boolean>> {
  const kept = await bodyOf(storagePort).read(BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID);
  return kept.ok ? { ok: true, value: kept.value?.isKept === true } : kept;
}

/** Writes the answer down, with its time and the text that it was given to. */
export function keepAnswer({ bodyOf }: ModuleContext, isKept: boolean): Promise<Result<unknown>> {
  return saveChoice(bodyOf(storagePort), {
    kind: BOOK_LIST_CHOICE,
    id: BOOK_LIST_CHOICE_ID,
    fields: () => ({ isKept, at: Date.now(), text: CONSENT_TEXT }),
  });
}
