// Where the files lie that pdf.js loads by itself: its worker, its decoders for old scans, and letters for files that bring none.
// app/build/pdf-helpers.ts puts them beside the scripts of the app, in a folder that has the version of pdf.js in its name.
import { version } from "pdfjs-dist/legacy/build/pdf.mjs";

/** The address of the folder, with the slash at its end. */
export const HELPERS: string = import.meta.url.replace(/[^/]*$/, `format-pdf-helpers-${version}/`);
