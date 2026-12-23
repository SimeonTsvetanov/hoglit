// Finds the modules. A module is the folder that holds `module.ts`, its manifest; of the manifest only the id, the
// needs and the names of the events are read here.
import { posix } from "node:path";
import ts from "typescript";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isInside } from "./paths.ts";

/** One module of the app. */
export interface Module {
  /** `packages/platform/src/storage` */
  readonly folder: string;
  /** `platform.storage` */
  readonly id: string;
  /** The ids of the modules it says it uses. */
  readonly needs: readonly string[];
  /** The events it hears and sends. Only names that stand there as plain texts are seen. */
  readonly events: readonly string[];
}

/**
 * Reads a manifest without running it: a script starts before anything is built, and running the app's code to check
 * it would let the code decide what is seen.
 *
 * @param path - The path of a `module.ts`, from the root.
 * @throws {@link ExpectedFailure} when the id or a need does not stand there as a plain text.
 */
export function readModule(path: string, text: string): Module {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  const manifest = findManifest(source);
  const id = readText(readField(manifest, "id"));
  const needs = readField(manifest, "needs");
  const ids =
    needs && ts.isArrayLiteralExpression(needs) ? needs.elements.map(readText) : [undefined];
  if (id === undefined || !ids.every((need) => need !== undefined)) {
    throw new ExpectedFailure(
      `${path} does not show who the module is and what it needs. Write defineModule({ id: "feature.notes", ` +
        'needs: ["engine.marks"], … }) there, with plain texts for "id" and "needs"',
    );
  }
  return { folder: posix.dirname(path), id, needs: ids, events: readEvents(manifest) };
}

/**
 * Returns the module a path belongs to, or `undefined` for a file that several modules share.
 *
 * @remarks
 * At most one fits: "a manifest for every module" refuses a module inside another.
 */
export function moduleOf(path: string, modules: readonly Module[]): Module | undefined {
  return modules.find(({ folder }) => isInside(path, folder));
}

/** Returns the object given to the first `defineModule(…)`. */
function findManifest(node: ts.Node): ts.Expression | undefined {
  const isManifest =
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "defineModule";
  if (!isManifest) return ts.forEachChild(node, findManifest);
  const manifest = node.arguments[0];
  // because a feature writes `defineModule({ … } satisfies Feature)`
  return manifest && ts.isSatisfiesExpression(manifest) ? manifest.expression : manifest;
}

/** Reads `hears`, an object with one listener for each event, and `emits`, a list. */
function readEvents(manifest: ts.Expression | undefined): readonly string[] {
  const hears = readField(manifest, "hears");
  const emits = readField(manifest, "emits");
  const heard = hears && ts.isObjectLiteralExpression(hears) ? hears.properties : [];
  const names = [
    ...heard.map(({ name }) => (name && ts.isStringLiteralLike(name) ? name.text : undefined)),
    ...(emits && ts.isArrayLiteralExpression(emits) ? emits.elements.map(readText) : []),
  ];
  return names.filter((name) => name !== undefined);
}

function readField(manifest: ts.Expression | undefined, key: string): ts.Expression | undefined {
  if (manifest === undefined || !ts.isObjectLiteralExpression(manifest)) return undefined;
  return manifest.properties
    .filter(ts.isPropertyAssignment)
    .find(({ name }) => ts.isIdentifier(name) && name.text === key)?.initializer;
}

function readText(value: ts.Expression | undefined): string | undefined {
  return value !== undefined && ts.isStringLiteralLike(value) ? value.text : undefined;
}
