// The files of one build, read once: what is described to Cloudflare, uploaded and compared with the live address is the
// same bytes from the first step to the last.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { runIn, succeed } from "../shared/repository-copy.ts";
import { contentTypeOf } from "./content-types.ts";

/** One file of the build. */
export interface BuiltFile {
  /** Where it lies in the build, from its root and with a slash before it. */
  readonly path: string;
  /** Where a browser asks for it. */
  readonly address: string;
  readonly content: Uint8Array;
  readonly contentType: string;
  /** See {@link hashOf}. */
  readonly hash: string;
}

/** Where Vite writes the app. */
const BUILD_FOLDER = "app/dist";
/** The signs that mean only themselves in an address. A `#`, a `%` or a space would lead to another file, or to none. */
const PLAIN_PATH = /^(?:\/[\w.-]+)+$/;

/**
 * Builds the app and returns its files. What is published is therefore always the code that lies here, and never a build
 * that somebody left behind.
 *
 * @param root - The root of the repository.
 * @throws {@link ExpectedFailure} when the build fails, or one of its files cannot be published.
 */
export function buildApp(root: string): readonly BuiltFile[] {
  succeed(runIn(root, "pnpm", ["-F", "@app/app", "build"]));
  return readBuild(join(root, BUILD_FOLDER));
}

/**
 * Reads every file of a build, in the order of the alphabet.
 *
 * @throws {@link ExpectedFailure} when there is no page, or a file has a name or a type that cannot be published.
 */
export function readBuild(folder: string): readonly BuiltFile[] {
  if (!existsSync(join(folder, "index.html"))) {
    throw new ExpectedFailure(
      `${folder} has no index.html, although the build has just ended without an error. Look whether app/vite.config.ts ` +
        "writes to another folder, and correct BUILD_FOLDER in scripts/publish/built-files.ts.",
    );
  }
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .map((file) =>
      describeFile(`/${relative(folder, file).split(sep).join("/")}`, readFileSync(file)),
    )
    .toSorted((a, b) => (a.path < b.path ? -1 : 1));
}

/**
 * Describes one file as it is published.
 *
 * @throws {@link ExpectedFailure} for a path or an ending that cannot be published.
 */
export function describeFile(path: string, content: Uint8Array): BuiltFile {
  if (!PLAIN_PATH.test(path)) {
    throw new ExpectedFailure(
      `${path} has a sign that means something else in an address: rename the file with letters, digits, ".", "_" and "-".`,
    );
  }
  const contentType = contentTypeOf(path);
  return {
    path,
    address: addressOf(path),
    content,
    contentType,
    hash: hashOf(content, contentType),
  };
}

/**
 * Returns where a file is served. Cloudflare answers for a page at its name without the ending and leads every other
 * spelling there (https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/,
 * "Automatic trailing slashes").
 */
function addressOf(path: string): string {
  return path.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
}

/**
 * Returns the name under which Cloudflare keeps a content: the first 32 hex characters of a SHA-256.
 *
 * @remarks
 * https://developers.cloudflare.com/workers/static-assets/direct-upload/, "Upload manifest": "Every `hash` must be a
 * non-empty, even-length hexadecimal string of 2 to 32 characters (for example, a 32-character hex digest)". Which hash is
 * our choice; the page's example takes SHA-256 like this, and BLAKE3 only to share files with Wrangler.
 *
 * The page hashes the content and the ending. We take the type that the ending stands for: Cloudflare does not ask again
 * for a file it has, so after a correction in the table of types the old type would stay for ever.
 */
function hashOf(content: Uint8Array, contentType: string): string {
  return createHash("sha256").update(`${contentType}\n`).update(content).digest("hex").slice(0, 32);
}
