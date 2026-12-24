// Reads the file with the licences from beside the app, and takes it apart.
import type { Result } from "@app/core/contracts";

/** One package, or whatever else stands under a title in the file. */
export interface Licence {
  /** Its name, its version and the short name of its licence. */
  readonly title: string;
  readonly text: string;
}

/** What the file holds. */
export interface Licences {
  readonly introduction: string;
  readonly packages: readonly Licence[];
}

const FILE = "/third-party-licenses.txt";

/** Reads the licences. A server that has no such file may answer with the page of the app, which is no text. */
export async function readLicences(): Promise<Result<Licences>> {
  try {
    const answer = await fetch(FILE);
    const isText = answer.headers.get("content-type")?.startsWith("text/plain") === true;
    if (answer.ok && isText) return { ok: true, value: takeApart(await answer.text()) };
    const cause = new Error(`${FILE} was answered with ${String(answer.status)} and no plain text`);
    return { ok: false, error: { code: "LICENCES_NOT_LOADED", cause } };
  } catch (cause) {
    return { ok: false, error: { code: "LICENCES_NOT_LOADED", cause } };
  }
}

/** Finds the titles, each between two long lines (app/build/licence-texts.ts). What stands before the first introduces them. */
export function takeApart(file: string): Licences {
  const [introduction = "", ...parts] = file.split(/^={72}\n(.+)\n={72}$/m);
  const packages = parts.flatMap((title, at) =>
    at % 2 === 0 ? [{ title, text: (parts[at + 1] ?? "").trim() }] : [],
  );
  return { introduction: introduction.trim(), packages };
}
