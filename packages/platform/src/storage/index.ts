// The door of platform.storage, imported as "@app/platform/storage": the port for records, the one that deletes facts, the
// port for files beside them, and the form of a storage step.
// A body has an entry of its own, "@app/platform/storage/memory", and so has the kit, "@app/platform/storage/kit":
// a composition root or a test takes them, and nobody else loads them.
export { carrierPort, incoming } from "./carrier-port.ts";
export type { BroughtIn, CarrierPort, IncomingRecords } from "./carrier-port.ts";
export { eraserPort } from "./eraser-port.ts";
export type {
  ErasedRecords,
  EraserPort,
  Erasure,
  StorageView,
  StorageBody,
} from "./eraser-port.ts";
export { fileOfBlob } from "./files/file-of-blob.ts";
export { storedFilesPort } from "./files/port.ts";
export type { StoredFile, StoredFilesPort, BlobFile, OpenedFile } from "./files/port.ts";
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
