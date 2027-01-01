// As what each file is sent. A browser that is told `nosniff` runs a script or a style only under its right type.
import { extname } from "node:path";
import { ExpectedFailure } from "../shared/expected-failure.ts";

/**
 * Ending → type. A text says that it is UTF-8. The web manifest and the SVG picture do not have to: JSON is always UTF-8,
 * and XML is when it does not say otherwise.
 */
const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".avif": "image/avif",
  ".bin": "application/octet-stream",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".pfb": "application/x-font-type1",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".zip": "application/zip",
};

/**
 * Returns the type a file is sent as.
 *
 * @throws {@link ExpectedFailure} for an ending without a line in the table. A guess would reach the reader.
 */
export function contentTypeOf(path: string): string {
  const type = CONTENT_TYPES[extname(path)];
  if (type !== undefined) return type;
  throw new ExpectedFailure(
    `${path} has an ending that nobody gave a type: add it to CONTENT_TYPES in scripts/publish/content-types.ts.`,
  );
}

/** Says whether the content is a page, which a browser opens and asks for in a way of its own. */
export function isPage(contentType: string): boolean {
  return withoutCharset(contentType) === "text/html";
}

/**
 * Says whether a file arrived as what it was sent as.
 *
 * A charset that got lost is no difference: the page names UTF-8 itself, a style file takes it over from the page, and
 * scripts and the web manifest are always read so. In the licence texts, the one plain text, a browser could then show a
 * wrong sign in the name of an author, which is no reason to take a version back. Another charset than ours is a difference.
 */
export function isSameType(arrived: string, expected: string): boolean {
  const plain = arrived.toLowerCase().replaceAll(" ", "");
  return plain === expected.replaceAll(" ", "") || plain === withoutCharset(expected);
}

function withoutCharset(contentType: string): string {
  return contentType.replace(/;.*$/, "");
}
