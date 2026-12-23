// Broken on purpose: an outside library spreads beyond the places that wrap it.
import * as z from "zod/mini";

export const broken = z.string();
