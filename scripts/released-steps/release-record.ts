// The lock on released storage steps. A device can hold records of any version, so a step that has run on one of them must
// do the same for ever. The record keeps a fingerprint of each released step and its saved copy; text in, problems out.
import { createHash } from "node:crypto";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isListOfTexts, isObject, parseObject, unusable } from "../shared/json.ts";

/** Where the record is kept. */
export const RECORD_FILE = "packages/platform/src/storage/released-steps.json";

/** The files of all storage steps, tests left out: `004-books.ts` or `004-books.json` → text. */
export type StepFiles = ReadonlyMap<string, string>;

/** What the record holds. */
export interface ReleaseRecord {
  /** The fingerprint of each file of a released step, by its name. */
  readonly released: Readonly<Record<string, string>>;
  /**
   * The steps whose kinds nobody can write before the app opens its first book, such as `004-books`. Until then they
   * reach `main` and may still change. A kind that is written without a book has no place here.
   */
  readonly waitForFirstBook: readonly string[];
}

/** What {@link canOpenBooks} has to know of a module. */
interface BookModule {
  readonly id: string;
  /** Only a format engine has it. */
  readonly opens?: unknown;
}

/** `pnpm new:piece storage-step` puts this mark into its draft, beside a saved copy without a record. */
const DRAFT_MARK = "TODO(storage-step ";
const EMPTY_COPY = "{}";

/** An import or a re-export that brings code and not only types. Its names can stand on several lines. */
const IMPORTED_CODE = /^import (?!type )|^export (?:\*|\{[^}]*\}).* from |\bimport\(/m;

/**
 * Reads the text of the record.
 *
 * @throws {@link ExpectedFailure} when it has another form.
 */
export function parseRecord(text: string): ReleaseRecord {
  const source = {
    name: RECORD_FILE,
    nextStep: "bring back its last committed version (`git checkout`)",
  };
  const { released, waitForFirstBook } = parseObject(text, source);
  if (!isObject(released) || !isListOfTexts(waitForFirstBook)) {
    throw unusable(source, 'needs an object "released" and a list "waitForFirstBook"');
  }
  const fingerprints = Object.entries(released).map(
    ([file, value]) => [file, String(value)] as const,
  );
  return { released: Object.fromEntries(fingerprints), waitForFirstBook };
}

/** Says whether a format engine in the list of modules is awake, so that readers can have books. */
export function canOpenBooks(
  modules: readonly BookModule[],
  dormant: ReadonlySet<string>,
): boolean {
  return modules.some(({ id, opens }) => opens !== undefined && !dormant.has(id));
}

/** Returns a sentence for each released file that is not as it was, and for each step that is not decided about. */
export function findRecordProblems(files: StepFiles, record: ReleaseRecord): readonly string[] {
  return [
    ...findChanges(files, record),
    ...listUnrecorded(files, record).map(
      (step) =>
        `Storage step ${step} is not recorded. When it is finished, run \`pnpm steps:record\` and commit ${RECORD_FILE}: ` +
        "once it is on `main`, devices may hold what it made. Only when nobody can write its kinds before the app opens " +
        'its first book, add its name to "waitForFirstBook" there instead.',
    ),
    ...findWrongWaits(files, record),
    ...findImportedCode(files),
  ];
}

/**
 * Returns the steps that still wait although the app can open books: from that release on readers have such records.
 *
 * @param hasBooks - Whether the app can open books, the answer of {@link canOpenBooks}.
 */
export function findOverdueWaits(
  { waitForFirstBook }: ReleaseRecord,
  hasBooks: boolean,
): readonly string[] {
  if (!hasBooks || waitForFirstBook.length === 0) return [];
  return [
    `The app can open books now, so devices will hold what these steps make: ${waitForFirstBook.join(", ")}. Empty ` +
      `"waitForFirstBook" in ${RECORD_FILE} and run \`pnpm steps:record\`.`,
  ];
}

/**
 * Returns the record with every finished step that it lacks. A line that is there never changes.
 *
 * @throws {@link ExpectedFailure} when a released file is not as it was, because recording it anew would hide that; and
 * when a new step is not finished, because it could not be finished afterwards.
 */
export function addSteps(files: StepFiles, record: ReleaseRecord): ReleaseRecord {
  const steps = listUnrecorded(files, record);
  const problems = [
    ...findChanges(files, record),
    ...steps.flatMap((step) => findUnfinished(files, step)),
  ];
  if (problems.length > 0) throw new ExpectedFailure(problems.join("\n"));
  const added = steps.flatMap((step) =>
    filesOf(step).map((file) => [file, takeFingerprint(files.get(file) ?? "")] as const),
  );
  const lines = [...Object.entries(record.released), ...added];
  return { ...record, released: Object.fromEntries(lines.sort(([a], [b]) => (a < b ? -1 : 1))) };
}

function findChanges(files: StepFiles, { released }: ReleaseRecord): readonly string[] {
  return Object.entries(released).flatMap(([file, fingerprint]) => {
    const text = files.get(file);
    if (text !== undefined && takeFingerprint(text) === fingerprint) return [];
    return [
      `${file} belongs to a released storage step and ${text === undefined ? "is gone" : "has changed"}. Devices hold what ` +
        "it made, so put the file back as it is on `main` and make the correction a new step: `pnpm new:piece " +
        "storage-step <what-it-does>`. Only a step that was never on `main` may change: remove its lines from " +
        `${RECORD_FILE} and run \`pnpm steps:record\`.`,
    ];
  });
}

function findUnfinished(files: StepFiles, step: string): readonly string[] {
  if (!files.has(`${step}.json`)) {
    return [
      `Storage step ${step} has no saved copy. Write ${step}.json with a record of every kind that the step touches, then ` +
        "run `pnpm steps:record` again.",
    ];
  }
  if (!hasDraftMark(files, step)) return [];
  return [
    `Storage step ${step} still has a comment "${DRAFT_MARK}…", which could never be taken out again. Do what it says and ` +
      "remove it, then run `pnpm steps:record` again.",
  ];
}

function findImportedCode(files: StepFiles): readonly string[] {
  return [...files]
    .filter(([file, text]) => file.endsWith(".ts") && IMPORTED_CODE.test(text))
    .map(
      ([file]) =>
        `Storage step ${file} imports code, and a change of that code would change the step unseen. Write what it needs ` +
        "into the step itself; import only types.",
    );
}

function findWrongWaits(
  files: StepFiles,
  { released, waitForFirstBook }: ReleaseRecord,
): readonly string[] {
  const refuse = (step: string, why: string): string =>
    `"waitForFirstBook" in ${RECORD_FILE} names ${step}, but ${why}: remove the name.`;
  return waitForFirstBook.flatMap((step) => {
    if (!files.has(`${step}.ts`)) return [refuse(step, "there is no such step")];
    const isReleased = filesOf(step).some((file) => file in released);
    return isReleased ? [refuse(step, "the step is released already")] : [];
  });
}

/** Returns the steps about which the record says nothing yet, without the drafts. */
function listUnrecorded(
  files: StepFiles,
  { released, waitForFirstBook }: ReleaseRecord,
): readonly string[] {
  return [...files.keys()]
    .filter((file) => file.endsWith(".ts"))
    .map((file) => file.slice(0, -".ts".length))
    .filter((step) => !isDraft(files, step))
    .filter((step) => !waitForFirstBook.includes(step))
    .filter((step) => filesOf(step).some((file) => !(file in released)));
}

/**
 * A draft does nothing yet, and its saved copy shows that: `list.test.ts` of the steps wants a record there of every kind
 * that a step touches. The mark alone would let a forgotten comment hide a finished step.
 */
function isDraft(files: StepFiles, step: string): boolean {
  return hasDraftMark(files, step) && files.get(`${step}.json`)?.trim() === EMPTY_COPY;
}

function hasDraftMark(files: StepFiles, step: string): boolean {
  return files.get(`${step}.ts`)?.includes(DRAFT_MARK) === true;
}

/** A step is its code and its saved copy: the copy is what proves that old records still open. */
function filesOf(step: string): readonly string[] {
  return [`${step}.json`, `${step}.ts`];
}

function takeFingerprint(text: string): string {
  // Git on Windows may write other line ends, and they change nothing.
  return createHash("sha256").update(text.replaceAll("\r\n", "\n")).digest("hex");
}
