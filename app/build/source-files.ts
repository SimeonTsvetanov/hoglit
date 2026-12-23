// What the finished files are made of: the licence texts and the check of the build switch both ask that. A build names its
// sources in three ways. A script lists the modules in it. Every other file remembers from which one it was copied or joined.
// And a style file that another one takes in with `@import` is named only while Vite works on the styles.
import { isAbsolute, resolve } from "node:path";
import { normalizePath, type Plugin, type Rolldown, type UserConfig } from "vite";

/** Style file → the files whose rules stand in it: itself, and what it takes in with `@import`. */
type StyleParts = Map<string, Set<string>>;

/**
 * Makes a plugin that notes every source file of the built app: scripts, workers, style files, fonts and pictures. Code
 * that was all dropped is not among them, except that of a worker which is left out as a whole (see below).
 *
 * @remarks
 * Not seen: a module of which only a constant is used, because the build writes the value in its place; a class that a
 * style file takes over with `composes … from`; and the few lines that Vite writes into an app by itself, which have no file.
 *
 * Noted although it is not in the app: a worker that Vite leaves out at the end, because the code that starts it was
 * dropped. Vite builds a worker while it reads that code, before it knows what will be dropped.
 *
 * It gives Vite a PostCSS plugin, so Vite no longer looks for a `postcss.config` file. We have none.
 *
 * @param files - Where the files are noted, as full paths with forward slashes on every system. It is complete when the
 * plugins after this one are called with `generateBundle`.
 */
export function collectSourceFiles(files: Set<string>): Plugin {
  const parts: StyleParts = new Map();
  return {
    ...noteBuiltFiles(files, parts),
    // Vite builds each worker separately, before the app. The build of the app sees only the finished worker, not the files
    // it was made from, so a second plugin notes them there.
    config: () => ({
      css: noteStyleParts(parts),
      worker: { plugins: () => [noteBuiltFiles(files, parts)] },
    }),
  };
}

/** Makes the plugin that notes the files of one build: of the app, or of a worker. */
function noteBuiltFiles(files: Set<string>, parts: StyleParts): Plugin {
  let root = "";
  return {
    name: "collect-source-files",
    configResolved: (config) => {
      root = config.root;
    },
    generateBundle: (_options, bundle) => {
      for (const file of listSourceFiles(bundle, root)) {
        for (const part of [file, ...(parts.get(file) ?? [])]) files.add(part);
      }
    },
  };
}

/** Lists what the finished files themselves name. What was copied or joined is named from the root of the build. */
function listSourceFiles(bundle: Rolldown.OutputBundle, root: string): readonly string[] {
  return Object.values(bundle)
    .flatMap((file) =>
      file.type === "chunk"
        ? file.moduleIds
        : file.originalFileNames.map((name) => resolve(root, name)),
    )
    .filter((id) => isAbsolute(id))
    .map(toSourceFile);
}

/**
 * Makes the style options that note, for each file with style rules, the files these are joined from: Vite follows each
 * `@import` before its plugins run. Vite also reads style files that it drops later, so a file noted here is in the
 * built files only if the one that imports it is.
 */
function noteStyleParts(parts: StyleParts): NonNullable<UserConfig["css"]> {
  return {
    postcss: {
      plugins: [
        {
          postcssPlugin: "collect-style-parts",
          Once: (sheet, { result }) => {
            const file = toSourceFile(result.opts.from ?? "");
            // A page can hold several sheets, and all of them carry the name of the page.
            const joined = parts.get(file) ?? new Set();
            parts.set(file, joined);
            sheet.walk(({ source }) => {
              if (source?.input.file !== undefined) joined.add(toSourceFile(source.input.file));
            });
          },
        },
      ],
    },
  };
}

/** Returns the file of an id of the build: what follows a question mark says how the file is imported. */
function toSourceFile(id: string): string {
  return normalizePath(id.replace(/\?.*$/, ""));
}
