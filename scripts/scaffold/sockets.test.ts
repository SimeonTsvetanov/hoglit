// What the command asks of its words, and what each draft finds out about the repository. That every piece passes the
// kit of its socket is shown in commands.test.ts.
import { describe, expect, it } from "vitest";
import { readPiece, SOCKETS } from "./sockets.ts";
import { serverRoute } from "./sockets/server-route.ts";
import { storageBody } from "./sockets/storage-body.ts";
import { storageStep } from "./sockets/storage-step.ts";
import { madeUpFiles } from "./test/made-up-files.ts";

describe("readPiece", () => {
  it("finds the socket and the name", () => {
    expect(readPiece(["storage-step", "add-word"])).toEqual({
      socket: storageStep,
      name: "add-word",
    });
  });

  it.each([
    [[], "No socket was named that this command knows."],
    [["book-format", "epub"], '"book-format" is not a socket that this command knows.'],
  ])("answers %j with every socket it knows", (words, problem) => {
    expect(() => readPiece(words)).toThrow(problem);
    for (const { name, example, what } of SOCKETS) {
      expect(() => readPiece(words)).toThrow(`pnpm new:piece ${name} ${example}`);
      expect(() => readPiece(words)).toThrow(what);
    }
  });

  it.each([[["storage-step"]], [["storage-step", "add", "word"]]])(
    "asks for one name after %j",
    (words) => {
      expect(() => readPiece(words)).toThrow(
        "A storage-step needs one name, like `pnpm new:piece storage-step add-word`.",
      );
    },
  );

  it("refuses a name that cannot be a file", () => {
    expect(() => readPiece(["storage-step", "../list"])).toThrow(
      '"../list" cannot be the name of a file',
    );
  });
});

describe("the draft of a storage body", () => {
  const CARD = "packages/platform/src/storage/README.md";
  const files = {
    "packages/platform/package.json": '{"exports":{}}',
    [CARD]: "# platform.storage\n\n## Its door\nThe port.\n\n## Switches\nNone.\n",
  };

  it("has a door that leads to it", () => {
    const { newFiles, changedFiles } = storageBody.draft("sqlite", madeUpFiles(files));
    expect(JSON.parse(changedFiles["packages/platform/package.json"] ?? "")).toEqual({
      exports: { "./storage/sqlite": "./src/storage/sqlite.ts" },
    });
    expect(Object.keys(newFiles)).toContain("packages/platform/src/storage/sqlite.ts");
  });

  it("is named on the card of the module, under its door", () => {
    expect(storageBody.draft("sqlite", madeUpFiles(files)).changedFiles[CARD]).toBe(
      "# platform.storage\n\n## Its door\nThe port.\n" +
        "TODO(storage-body sqlite): what `createSqliteStorage` from `./storage/sqlite` is for.\n" +
        "\n## Switches\nNone.\n",
    );
  });
});

describe("the draft of a storage step", () => {
  const FOLDER = "packages/platform/src/storage/steps";
  const draftAfter = (...steps: readonly string[]): readonly string[] => {
    const list = 'import a from "./a.ts";\nconst STORAGE_STEPS = [];\nconst SAVED_COPIES = [];';
    const files = {
      [`${FOLDER}/list.ts`]: list,
      [`${FOLDER}/list.test.ts`]: list,
      ...Object.fromEntries(steps.map((step) => [`${FOLDER}/${step}`, ""])),
    };
    return Object.keys(storageStep.draft("add-word", madeUpFiles(files)).newFiles);
  };

  it.each([
    [[], "001"],
    [["001-a.ts", "001-a.json", "002-b.ts"], "003"],
    [["009-a.ts", "010-b.ts"], "011"],
  ])("after %j has the number %s", (steps, digits) => {
    expect(draftAfter(...steps)).toContain(`${FOLDER}/${digits}-add-word.ts`);
  });

  it("refuses the name of another step, whose number would hide that the file is there", () => {
    expect(() => draftAfter("001-add-word.ts")).toThrow(
      `${FOLDER}/001-add-word.ts has that name already. Name the new step after what it does.`,
    );
  });
});

describe("the draft of a route", () => {
  const ROUTES = 'import a from "./z.ts";\nexport const ROUTES = [zRoute];';

  it("is refused while the sample of a removed route has its address", () => {
    const files = {
      "edge/src/routes/list.ts": ROUTES,
      "edge/test/support/route-bench.ts": 'const ROUTE_SAMPLES = { "/v1/shelves/:id": {} };',
    };
    expect(() => serverRoute.draft("shelves", madeUpFiles(files))).toThrow(
      'edge/test/support/route-bench.ts has "/v1/shelves/:id" in ROUTE_SAMPLES already. Remove it,',
    );
  });

  it("has its line in the list and its sample, or the kit would not run on it", () => {
    const files = {
      "edge/src/routes/list.ts": ROUTES,
      "edge/test/support/route-bench.ts": "const ROUTE_SAMPLES = {};",
    };
    const { changedFiles } = serverRoute.draft("my-shelves", madeUpFiles(files));
    const list = changedFiles["edge/src/routes/list.ts"] ?? "";
    expect(list.replace(/\s+/g, "")).toContain("ROUTES=[myShelvesRoute,zRoute]");
    expect(list).toContain('import { myShelvesRoute } from "./my-shelves.ts";');
    expect(changedFiles["edge/test/support/route-bench.ts"]).toContain('"/v1/my-shelves/:id": {');
  });
});
