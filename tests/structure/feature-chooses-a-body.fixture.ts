// Broken on purpose: notes choose where records are kept, so they would lose them on another device.
import { createMemoryStorage } from "@app/platform/storage/memory";

export const broken = createMemoryStorage;
