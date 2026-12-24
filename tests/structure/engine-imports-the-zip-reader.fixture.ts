// Broken on purpose: a second engine opens archives by itself. The zip reader belongs to engine.epub alone.
import { ZipReader } from "@zip.js/zip.js/lib/zip-core-custom.js";

export const broken = ZipReader;
