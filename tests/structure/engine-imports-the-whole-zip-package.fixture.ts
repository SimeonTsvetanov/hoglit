// Broken on purpose: the right folder, but the whole package, which brings WebAssembly that our policy forbids.
import { ZipReader } from "@zip.js/zip.js";

export const broken = ZipReader;
