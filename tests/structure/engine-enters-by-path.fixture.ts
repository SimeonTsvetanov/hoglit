// Broken on purpose: the layer is allowed, but the path walks out of one package into another.
import { INTERNAL_ID } from "../../core/src/contracts/internal-id.ts";

export const broken = INTERNAL_ID;
