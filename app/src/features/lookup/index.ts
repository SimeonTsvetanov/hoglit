// The door of feature.lookup, the one file others import. What others may use is named here, one by one.
import type * as english from "./english.ts";
export { featureLookup } from "./module.ts";

/** Loads the dictionary that comes with the app, for the test of its file. Late, or it would come with the first screen. */
export const loadEnglish = (): Promise<typeof english> => import("./english.ts");
