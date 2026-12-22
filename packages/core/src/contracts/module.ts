// The manifest of this module itself: the shortest one there is, and the first example of `defineModule`.
import { defineModule } from "./manifest.ts";

/** Describes `core.contracts`. */
export const coreContracts = defineModule({
  id: "core.contracts",
  wave: 1,
  what: "Shared types and checks: Publication, Locator, Edition, Session, events, module manifest",
  needs: [],
});
