// Says where an import leads: to a file of ours, to an outside package, or to nobody knows where.
import { isBuiltin } from "node:module";
import { posix } from "node:path";
import type { Workspace } from "./packages.ts";
import type { WrittenImport } from "./written-imports.ts";

/** Where an import leads. */
export type Target =
  | OurTarget
  /** An outside package, `zod` for "zod/mini", or a module of Node, Cloudflare or Vite, such as `node:fs`. */
  | { readonly kind: "outside"; readonly library: string }
  /** Nothing we know: a short name somebody set up, a package nobody declared, a web address. */
  | { readonly kind: "unknown" }
  /** The whole path does not stand in the file. */
  | { readonly kind: "computed" };

/** A place in this repository. */
export interface OurTarget {
  readonly kind: "ours";
  /** The place the import means, from the root. It need not exist: the layer is known from the folder. */
  readonly path: string;
  /**
   * How the import gets there: by a relative path, through a door of a package, or by naming the package and
   * then a file inside it, past the doors.
   */
  readonly way: "path" | "door" | "inside";
}

/** The modules of Node, Cloudflare and Vite plugins: `node:fs`, `cloudflare:workers`, `virtual:pwa-register`. */
const SCHEME = /^(node|cloudflare|virtual):/;

/**
 * Returns where an import leads.
 *
 * @param written - The import as it stands in the file.
 * @param from - The file it stands in, seen from the root.
 * @param workspace - Our packages and the outside ones we asked for.
 */
export function resolveImport(written: WrittenImport, from: string, workspace: Workspace): Target {
  if (written.form === "computed") return { kind: "computed" };
  // Vite reads "./worker.ts?worker" as "./worker.ts" with a wish. A "?" in a folder is part of a pattern: "../loo?/a.ts".
  const address = written.specifier.replace(/\?[^/]*$/, "");
  if (/^\.{1,2}(\/|$)/.test(address)) {
    const path = posix.join(posix.dirname(from), address).replace(/\/$/, "");
    // pnpm links our packages into node_modules, so such a path would pass the doors without leaving the folder.
    if (path.split("/").includes("node_modules")) return { kind: "unknown" };
    return { kind: "ours", path, way: "path" };
  }
  const own = workspace.packages.find(
    ({ name }) => address === name || address.startsWith(`${name}/`),
  );
  if (own !== undefined) {
    const door = own.doors.get(address);
    if (door !== undefined) return { kind: "ours", path: door, way: "door" };
    const path = posix.join(own.folder, address.slice(own.name.length));
    return { kind: "ours", path, way: "inside" };
  }
  const library = packageNameIn(address);
  const isKnown =
    SCHEME.test(address) || isBuiltin(address) || workspace.outsidePackages.has(library);
  return isKnown ? { kind: "outside", library } : { kind: "unknown" };
}

/** `vitest/config` is in the package `vitest`, `@eslint/js/x` in `@eslint/js`. */
function packageNameIn(address: string): string {
  const parts = address.split("/");
  return parts.slice(0, address.startsWith("@") ? 2 : 1).join("/");
}
