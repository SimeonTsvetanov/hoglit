// A small build for tests, with every kind of file that the rules treat in a way of its own.
import { type BuiltFile, describeFile } from "../built-files.ts";

/**
 * Returns a build whose page, script and style differ from one version to the next, and whose picture stays. The page names
 * the style and the service worker the script, so each of the two lists is needed to find every file.
 */
export function makeBuild(version: string): readonly BuiltFile[] {
  return Object.entries({
    [`/assets/index-${version}.js`]: `start("${version}");`,
    [`/assets/index-${version}.css`]: `.app { order: ${version}; }`,
    "/icon.svg": "<svg/>",
    "/index.html": `<title>${version}</title><link rel="stylesheet" href="/assets/index-${version}.css">`,
    "/manifest.webmanifest": "{}",
    "/service-worker.js": `keep("/assets/index-${version}.js");`,
  }).map(([path, text]) => describeFile(path, Buffer.from(text)));
}
