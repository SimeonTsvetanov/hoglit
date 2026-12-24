// The first tests are the check itself: released storage steps never change (docs/PLAN.md §8). The others prove on made-up
// steps that it would find a change.
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DORMANT } from "../../app/src/dormant.ts";
import { MODULES } from "../../app/src/modules.ts";
import { STORAGE_STEPS } from "../../packages/platform/src/storage/steps/list.ts";
import {
  addSteps,
  canOpenBooks,
  findOverdueWaits,
  findRecordProblems,
  parseRecord,
  type ReleaseRecord,
  type StepFiles,
} from "./release-record.ts";
import { readReleaseRecord, readStepFiles } from "./step-files.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

describe("the storage steps of the app", () => {
  const record = readReleaseRecord(ROOT);

  it("are as they were released, and none is left undecided", () => {
    expect(findRecordProblems(readStepFiles(ROOT), record)).toEqual([]);
  });

  // The lock finds a step by the name of its file, and the app by its line in the list.
  it("stand in the list of the app and in a file each, with the same number", () => {
    const files = [...readStepFiles(ROOT).keys()].filter((file) => file.endsWith(".ts"));
    expect(
      files.map((file) => Number.parseInt(file, 10)),
      "Give each step in STORAGE_STEPS a file of its own, steps/NNN-<what-it-does>.ts, where NNN is its number: under " +
        "another name the lock does not see it, and it could change after its release.",
    ).toEqual(STORAGE_STEPS.map(({ number }) => number));
  });

  it("are all released once the app can open a book", () => {
    expect(findOverdueWaits(record, canOpenBooks(MODULES, DORMANT))).toEqual([]);
  });

  // The live app writes these since before there was a record, so their lines can never go.
  it("are released from the first one on", () => {
    expect(Object.keys(record.released)).toEqual(
      expect.arrayContaining([
        "001-personal-switch.ts",
        "001-personal-switch.json",
        "002-language.ts",
        "002-language.json",
        "003-first-run.ts",
        "003-first-run.json",
      ]),
    );
  });
});

const NOTHING: ReleaseRecord = { released: {}, waitForFirstBook: [] };
const STEP = 'import type { StorageStep } from "../step.ts";\nexport const wordStep = {};\n';
const FILES: StepFiles = new Map([
  ["001-word.json", '{ "word": [] }'],
  ["001-word.ts", STEP],
]);
const RECORD = addSteps(FILES, NOTHING);

const withFile = (file: string, text: string): StepFiles => new Map([...FILES, [file, text]]);
const without = (file: string): StepFiles => new Map([...FILES].filter(([name]) => name !== file));

describe("a released step", () => {
  it("is fine as long as nothing changes", () => {
    expect(findRecordProblems(FILES, RECORD)).toEqual([]);
  });

  it.each([
    ["its code has changed", withFile("001-word.ts", `${STEP} `), "001-word.ts", "has changed"],
    ["its saved copy has changed", withFile("001-word.json", "{}"), "001-word.json", "has changed"],
    ["its saved copy is gone", without("001-word.json"), "001-word.json", "is gone"],
    ["its code is gone", without("001-word.ts"), "001-word.ts", "is gone"],
  ])("is refused when %s, with what to do next", (_what, files, file, problem) => {
    const sentence = expect.stringMatching(
      new RegExp(`^${file} belongs to a released storage step and ${problem}\\. .*pnpm new:piece`),
    ) as unknown;
    expect(findRecordProblems(files, RECORD)).toEqual([sentence]);
    // Recording it anew would hide the change.
    expect(() => addSteps(files, RECORD)).toThrow(problem);
  });

  it("is the same with the line ends of Windows", () => {
    const files = withFile("001-word.ts", STEP.replaceAll("\n", "\r\n"));
    expect(findRecordProblems(files, RECORD)).toEqual([]);
  });

  it("keeps its lines when another step is added", () => {
    const files = new Map([...FILES, ["002-tea.json", "{}"], ["002-tea.ts", STEP]]);
    const { released } = addSteps(files, RECORD);
    expect(released).toMatchObject(RECORD.released);
    expect(Object.keys(released)).toEqual([
      "001-word.json",
      "001-word.ts",
      "002-tea.json",
      "002-tea.ts",
    ]);
  });
});

describe("a new step", () => {
  it("is refused until it is recorded", () => {
    expect(findRecordProblems(FILES, NOTHING)).toEqual([
      expect.stringMatching(/^Storage step 001-word is not recorded\. .*`pnpm steps:record`/),
    ]);
  });

  it("is not recorded yet when one of its two files is missing in the record", () => {
    const lines = Object.entries(RECORD.released).filter(([file]) => file.endsWith(".ts"));
    const record = { ...RECORD, released: Object.fromEntries(lines) };
    expect(findRecordProblems(FILES, record)).toEqual([expect.stringContaining("is not recorded")]);
  });

  const MARKED = `// TODO(storage-step word): name each kind\n${STEP}`;

  it("may stay a draft, which nobody records", () => {
    const draft = new Map([
      ["001-word.json", "{}\n"],
      ["001-word.ts", MARKED],
    ]);
    expect(findRecordProblems(draft, NOTHING)).toEqual([]);
    expect(addSteps(draft, NOTHING)).toEqual(NOTHING);
  });

  it.each([
    ["a TODO of its draft", withFile("001-word.ts", MARKED), /still has a comment .* remove it/],
    ["no saved copy", without("001-word.json"), /has no saved copy\. Write 001-word\.json/],
  ])("with %s is asked for, but cannot be recorded", (_what, files, problem) => {
    expect(findRecordProblems(files, NOTHING)).toEqual([
      expect.stringContaining("is not recorded"),
    ]);
    expect(() => addSteps(files, NOTHING)).toThrow(problem);
  });

  it.each([
    'import { double } from "../helper.ts";',
    'import "../helper.ts";',
    'export { double } from "../helper.ts";',
    'export {\n  double,\n  half,\n} from "../helper.ts";',
    'export * from "../helper.ts";',
    'const load = () => import("../helper.ts");',
  ])("may not bring code of another file: %s", (line) => {
    const files = withFile("001-word.ts", `${STEP}${line}\n`);
    expect(findRecordProblems(files, addSteps(files, NOTHING))).toEqual([
      expect.stringContaining("001-word.ts imports code"),
    ]);
  });
});

it("a step may bring types, also on several lines", () => {
  const files = withFile("001-word.ts", `import type {\n  A,\n  B,\n} from "../step.ts";\n${STEP}`);
  expect(findRecordProblems(files, addSteps(files, NOTHING))).toEqual([]);
});

describe("a step that waits for the first book", () => {
  const WAITING: ReleaseRecord = { released: {}, waitForFirstBook: ["001-word"] };

  it("may still change, and is not recorded", () => {
    expect(findRecordProblems(FILES, WAITING)).toEqual([]);
    expect(addSteps(FILES, WAITING)).toEqual(WAITING);
  });

  it("is overdue as soon as the app can open books", () => {
    expect(findOverdueWaits(WAITING, false)).toEqual([]);
    expect(findOverdueWaits(RECORD, true)).toEqual([]);
    expect(findOverdueWaits(WAITING, true)).toEqual([
      expect.stringMatching(/make: 001-word\. Empty "waitForFirstBook" .* `pnpm steps:record`/),
    ]);
  });

  it.each([
    ["is not there", { released: {}, waitForFirstBook: ["001-word", "009-gone"] }, "no such step"],
    ["is released", { ...RECORD, waitForFirstBook: ["001-word"] }, "released already"],
  ])("is refused when it %s", (_what, record, problem) => {
    expect(findRecordProblems(FILES, record)).toEqual([expect.stringContaining(problem)]);
  });
});

describe("canOpenBooks", () => {
  const SHELF = { id: "feature.library" };
  const EPUB = { id: "engine.epub", opens: { knows: () => true } };

  it("needs a format engine that is awake", () => {
    expect(canOpenBooks([SHELF], new Set())).toBe(false);
    expect(canOpenBooks([SHELF, EPUB], new Set([EPUB.id]))).toBe(false);
    expect(canOpenBooks([SHELF, EPUB], new Set())).toBe(true);
  });
});

describe("parseRecord", () => {
  it("reads what addSteps has made", () => {
    expect(parseRecord(JSON.stringify(RECORD))).toEqual(RECORD);
  });

  it.each(["", "[]", "{}", '{ "released": {} }', '{ "released": [], "waitForFirstBook": [] }'])(
    "refuses %j and says what to do",
    (text) => {
      expect(() => parseRecord(text)).toThrow("bring back its last committed version");
    },
  );
});
