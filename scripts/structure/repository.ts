// The repository as the rules see it: every source file with its layer and where its imports lead.
// Texts in, values out: files-on-disk.ts does the reading, so a test can check a repository of two lines.
import { posix } from "node:path";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import ts from "typescript";
import { CONFIG_FILE, parseConfig, type Layer, type StructureConfig } from "./config.ts";
import { readModule, type Module } from "./modules.ts";
import { readWorkspace, type Workspace } from "./packages.ts";
import { isInside, isSourcePath, isTestPath } from "./paths.ts";
import { resolveImport, type Target } from "./resolve-import.ts";
import { listImports, type WrittenImport } from "./written-imports.ts";

/** The files of a repository: path from the root → text. */
export type FileTexts = ReadonlyMap<string, string>;

/** An import together with where it leads. */
export interface ResolvedImport extends WrittenImport {
  readonly target: Target;
  /** The source file it loads, when the repository has it. */
  readonly file: string | undefined;
}

/** One TypeScript or JavaScript file. */
export interface SourceFile {
  readonly path: string;
  /** `undefined` for a file that belongs to no layer. */
  readonly layer: Layer | undefined;
  readonly isTest: boolean;
  readonly imports: readonly ResolvedImport[];
}

/** Everything a rule may ask about. */
export interface Repository {
  readonly config: StructureConfig;
  readonly workspace: Workspace;
  readonly modules: readonly Module[];
  readonly sources: readonly SourceFile[];
  readonly texts: FileTexts;
}

/** What an import of our own code may leave out. We always write the ending; these keep a shorter form visible. */
const OMITTED_ENDINGS = [".ts", ".tsx", "/index.ts"];

/**
 * Reads the texts of a repository.
 *
 * @throws {@link ExpectedFailure} when the settings, a package.json or a manifest are missing or wrong, or when there is
 * no source file at all. An empty repository would pass every rule, so it is refused instead of being believed.
 */
export function readRepository(texts: FileTexts): Repository {
  const settings = texts.get(CONFIG_FILE);
  if (settings === undefined) {
    throw new ExpectedFailure(
      `there is no ${CONFIG_FILE} here: run the check at the root of the repository`,
    );
  }
  const config = parseConfig(settings);
  const workspace = readWorkspace(
    new Map([...texts].filter(([path]) => posix.basename(path) === "package.json")),
  );
  const sources = [...texts]
    .filter(([path]) => isSourcePath(path))
    .map(([path, text]) => readSource(path, text, { config, workspace, texts }));
  if (sources.length === 0) {
    throw new ExpectedFailure(
      "there is no TypeScript or JavaScript file to check: run the check at the root of the repository",
    );
  }
  const modules = [...texts]
    .filter(([path]) => posix.basename(path) === "module.ts" && !isTestPath(path))
    .filter(([path]) => layerOf(path, config) !== undefined)
    .map(([path, text]) => readModule(path, text));
  return { config, workspace, modules, sources, texts };
}

/** Returns the layer a path belongs to, or `undefined` when it belongs to none. */
export function layerOf(path: string, { layers }: StructureConfig): Layer | undefined {
  return layers.find((layer) => isInside(path, layer.path));
}

/** Returns the syntax tree of a source file. Each of its nodes knows what it is part of. */
export function parseSource(path: string, text: string): ts.SourceFile {
  return ts.createSourceFile(path, text, ts.ScriptTarget.Latest, /* setParentNodes */ true);
}

function readSource(
  path: string,
  text: string,
  { config, workspace, texts }: Omit<Repository, "sources" | "modules">,
): SourceFile {
  return {
    path,
    layer: layerOf(path, config),
    isTest: isTestPath(path),
    imports: listImports(parseSource(path, text)).map((written) => {
      const target = resolveImport(written, path, workspace);
      return { ...written, target, file: findFile(target, texts) };
    }),
  };
}

function findFile(target: Target, texts: FileTexts): string | undefined {
  if (target.kind !== "ours") return undefined;
  // When no file has the written name, TypeScript and Vite take "./a.js" for "./a.ts" or "./a.tsx", and "./a.mjs" for
  // "./a.mts".
  const stem = target.path.replace(/\.jsx?$/, "");
  const inTypeScript = target.path.replace(/\.([cm])js$/, ".$1ts");
  return [target.path, inTypeScript, ...OMITTED_ENDINGS.map((ending) => `${stem}${ending}`)].find(
    (path) => isSourcePath(path) && texts.has(path),
  );
}
