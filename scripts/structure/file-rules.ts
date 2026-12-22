// The rules about one file: where it lies, what it is called, how long it is and what it reaches for.
import { isInside, isTestPath } from "./paths.ts";
import { layerOf } from "./repository.ts";
import { judgeEveryImport, type Rule } from "./rule.ts";

/** Every file is in a layer or declared to belong to none, so that no file escapes the layers by lying between them. */
export const layerForEveryFile: Rule = {
  name: "a layer for every file",
  level: "FAIL",
  find: ({ sources, config }) => {
    const folders = config.layers.map((layer) => layer.path).join(", ");
    return sources
      .filter(({ layer }) => layer === undefined)
      .filter(({ path }) => !config.noLayer.some((place) => isInside(path, place)))
      .map(
        ({ path }) =>
          `${path} belongs to no layer. Move it into one of ${folders}, or, when it only builds, ` +
          'checks or starts the app, add it to "noLayer" in structure.config.json.',
      );
  },
};

/** The app never loads a test or the made-up data of one. */
export const testCode: Rule = {
  name: "test code",
  level: "FAIL",
  find: judgeEveryImport(({ target, file }, { isTest }) => {
    if (isTest || target.kind !== "ours") return undefined;
    // Without a source file it is data, such as a list of made-up books: the folder still tells.
    const reached = file ?? target.path;
    if (!isTestPath(reached)) return undefined;
    return `${reached} is test code, which never ships. Move the shared part into a file of its own.`;
  }),
};

/**
 * A long way up inside one layer means the file lies in the wrong place.
 *
 * @remarks
 * From one layer to another in the same package the length says nothing: a component in
 * `app/src/features/notes/ui/` has to climb three folders to reach the shell.
 */
export const deepPaths: Rule = {
  name: "deep paths",
  level: "WARN",
  find: judgeEveryImport(({ specifier, target }, { layer }, { config }) => {
    if (layer === undefined || target.kind !== "ours") return undefined;
    const isDeep = specifier.startsWith("../../../") && layerOf(target.path, config) === layer;
    if (!isDeep) return undefined;
    return "three folders up is too far. Move the shared file closer to those who use it.";
  }),
};

/** Names of files and folders look the same everywhere, and on computers that do not tell `A` from `a`. */
export const fileNames: Rule = {
  name: "file names",
  level: "WARN",
  find: ({ sources }) =>
    sources
      .filter(({ path }) => !isPlainName(path))
      .map(
        ({ path }) =>
          `${path} is not in small letters. Write words with a hyphen between them, like share-target.ts; ` +
          "only the file of a component may be called NoteCard.tsx.",
      ),
};

/** The documents everybody reads first stay short, or nobody reads them. */
export const documentLength: Rule = {
  name: "document length",
  level: "FAIL",
  find: ({ config, texts }) =>
    [...config.documents].flatMap(([path, limit]) => {
      const text = texts.get(path);
      if (text === undefined) {
        return [`${path} is missing. Every session starts with it: write it.`];
      }
      const count = text.trimEnd().split("\n").length;
      if (count <= limit) return [];
      return [
        `${path} has ${String(count)} lines, at most ${String(limit)} are allowed. ` +
          "Move the details into docs/ and link to them.",
      ];
    }),
};

function isPlainName(path: string): boolean {
  const names = path.split("/");
  const checked = /\.[jt]sx$/.test(path) ? names.slice(0, -1) : names;
  return checked.every((name) => /^[a-z0-9.-]+$/.test(name));
}
