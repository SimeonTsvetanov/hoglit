// The door of feature.backup, the one file others import. What others may use is named here, one by one.
import type * as bothWays from "./both-ways.ts";
export { featureBackup } from "./module.ts";

/** Loads the rules and both ways, for the test over the whole app. Late, or they would come with the first screen. */
export const loadBothWays = (): Promise<typeof bothWays> => import("./both-ways.ts");
