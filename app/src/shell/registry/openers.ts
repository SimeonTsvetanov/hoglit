// Which engine opens a file. Every engine of the build is asked whether it knows the first bytes, and only the one that does
// is loaded. What asks is one small file for all of them, which comes with the first book that is added.
import {
  FIRST_BYTES,
  type Bytes,
  type ModuleContext,
  type ModuleId,
  type OpensBooks,
  type PlainErrorCode,
  type Result,
} from "@app/core/contracts";
import type { AppModule } from "./app-module.ts";
import type { Registry } from "./registry.ts";

/** An engine that opens a book format. */
interface FormatEngine {
  readonly id: ModuleId;
  readonly opens: OpensBooks;
}

/** Returns what a module says about the files it opens, or `undefined` when it opens none. */
export function opensOf(module: AppModule): OpensBooks | undefined {
  return "opens" in module ? module.opens : undefined;
}

/** Creates the function behind `openerOf` of every context; `ModuleContext` says what it answers. */
export function createOpenerFinder({
  modules,
  offBy,
}: Pick<Registry, "modules" | "offBy">): ModuleContext["openerOf"] {
  const engines = modules.flatMap((module): readonly FormatEngine[] => {
    const opens = opensOf(module);
    return opens === undefined ? [] : [{ id: module.id, opens }];
  });

  return async (file) => {
    const firstBytes = await file.read(0, FIRST_BYTES);
    if (!firstBytes.ok) return firstBytes;
    const asked = await loadPart(() => askAll(engines, firstBytes.value));
    if (!asked.ok) return asked;
    const engine = findEngine(engines.filter((_, index) => asked.value[index]));
    if (engine === undefined) return failWith("FORMAT_UNKNOWN");
    const off = offBy(engine.id);
    if (off !== undefined) {
      return failWith(
        "FORMAT_OFF",
        `${engine.id} knows this file, and its switch "${off}" is off.`,
      );
    }
    return loadPart(engine.opens.opener);
  };
}

/** Asks every engine whether it knows a file. */
async function askAll(
  engines: readonly FormatEngine[],
  firstBytes: Bytes,
): Promise<readonly boolean[]> {
  const all = await Promise.all(engines.map(({ opens }) => opens.knows()));
  return all.map((knows) => knows(firstBytes));
}

/**
 * Takes the one engine that knows a file.
 *
 * Engines that are off are asked too: otherwise their books would be "unknown", and a second engine that wrongly knows the
 * same file would show only on the day the switch moves.
 */
function findEngine(knowing: readonly FormatEngine[]): FormatEngine | undefined {
  if (knowing.length > 1) {
    // Thrown and not decided by the order of the list: the reader would get the wrong engine, and we would not hear of it.
    throw new Error(
      `${knowing.map(({ id }) => id).join(" and ")} both know the same file, and only one engine may. ` +
        `Make "opens.knows" stricter in the manifest of the engine that is wrong, and add such a file to its tests.`,
    );
  }
  return knowing[0];
}

async function loadPart<Part>(load: () => Promise<Part>): Promise<Result<Part>> {
  try {
    return { ok: true, value: await load() };
  } catch (cause) {
    return failWith("ENGINE_NOT_LOADED", cause);
  }
}

function failWith(code: PlainErrorCode, cause?: unknown): Result<never> {
  return { ok: false, error: { code, cause } };
}
