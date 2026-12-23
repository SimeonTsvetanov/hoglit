// The removal test from the first module to the last. One that cannot be tried does not keep the next from its turn.
import type { ModuleId } from "@app/core/contracts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { findNeededBy, type ListedModule } from "./choose-modules.ts";
import { describeAttempt, describeNeeded, describeRefusal, type Verdict } from "./report.ts";
import { type Attempt, tryWithout } from "./try-without.ts";

type TryOne = (id: ModuleId) => Attempt;

/** What the test works with. */
interface Means {
  /** Tries the repository without one module. A test hands over a made-up one. */
  readonly tryOne?: TryOne;
  /** Takes the report on each module as soon as it is known: the whole test can last many minutes. */
  readonly write: (text: string) => void;
}

/**
 * Takes out one chosen module after the other and writes what each one comes to.
 *
 * @param modules - The whole list, to find who needs a chosen module.
 * @throws {@link ExpectedFailure} after the last one, with the ids of all that have something to repair.
 */
export function tryEach(
  chosen: readonly ListedModule[],
  modules: readonly ListedModule[],
  { tryOne = tryWithout, write }: Means,
): void {
  const red: ModuleId[] = [];
  for (const { id } of chosen) {
    const { text, isRed } = judge(id, modules, tryOne);
    write(text);
    if (isRed) red.push(id);
  }
  if (red.length > 0) {
    throw new ExpectedFailure(`removal: FAIL for ${red.join(", ")}. What to do stands above.`);
  }
}

function judge(id: ModuleId, modules: readonly ListedModule[], tryOne: TryOne): Verdict {
  const neededBy = findNeededBy(id, modules);
  if (neededBy !== undefined) return describeNeeded(id, neededBy);
  try {
    return describeAttempt(id, tryOne(id));
  } catch (error) {
    if (!(error instanceof ExpectedFailure)) throw error;
    return describeRefusal(id, error);
  }
}
