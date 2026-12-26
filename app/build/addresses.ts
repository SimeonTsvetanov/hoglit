// The addresses of built files that more than one file of this folder has to know.
import { pathToFileURL } from "node:url";

/** The page of the app, as Vite names it in the build and while developing. The pages beside it have only the small one of the look. */
export const APP_PAGE = "/index.html";

/** Where the note lies that stands in for a page which is not on the device yet (not-kept-note.ts). Nothing leads there. */
export const NOT_KEPT_NOTE = "/not-kept/";

/** The file that the server sends for an address we do not have (not-found-page.ts). Cloudflare looks for this very name. */
export const NOT_FOUND_PAGE = "/404.html";

/** Where Google sends the reader back to (signed-in-page.ts). Cloudflare leaves the ending out, so Google knows it as `/signed-in`. */
export const SIGNED_IN_PAGE = "/signed-in.html";

/** The script of that page. */
export const SIGNED_IN_SCRIPT = "/signed-in.js";

/**
 * Returns the address at which a browser asks for a file: for a page that of its folder, and every name as a browser writes
 * it. A space is `%20` there, and a `#` or `?` that stayed as it is would cut the name off.
 *
 * @param path - The path in the output folder, such as `assets/my font.woff2`, without a slash at the beginning.
 */
export function addressOf(path: string): string {
  // On Windows the address of the root is not "/" but "/C:/".
  const root = pathToFileURL("/").pathname;
  const address = pathToFileURL(`/${path}`).pathname.slice(root.length);
  return `/${address}`.replace(/\/index\.html$/, "/");
}
