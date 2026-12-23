// The door of platform.storage, imported as "@app/platform/storage": the port and the form of a storage step.
// A body has an entry of its own, "@app/platform/storage/memory", and so has the kit, "@app/platform/storage/kit":
// a composition root or a test takes them, and nobody else loads them.
export { platformStorage } from "./module.ts";
export { storagePort } from "./port.ts";
export type {
  Claim,
  NewRecord,
  RecordList,
  StoragePort,
  Successors,
  UnreadRecord,
} from "./port.ts";
export { type Choice, saveChoice } from "./save-choice.ts";
export type { RawRecord, SavedCopy, StorageStep } from "./step.ts";
