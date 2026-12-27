// The door of edge.profile: what the server keeps for a signed-in reader.
export { exchange, MOST_BYTES_SENT, RECORDS_IN_A_DAY, RECORDS_IN_ANSWER } from "./exchange.ts";
export type { Exchange, Exchanged, TooMuch } from "./exchange.ts";
export type { SentRecord } from "./kept-kinds.ts";
export { edgeProfile } from "./module.ts";
export {
  DELETED_MARK_DAYS,
  DELETED_READER_DAYS,
  forgetOld,
  UNUSED_PROFILE_DAYS,
} from "./forget-old.ts";
export { findRecord } from "./records.ts";
export type { RecordKey } from "./records.ts";
export { deleteProfile, readPart } from "./whole-profile.ts";
export type { AboutProfile, ProfilePart } from "./whole-profile.ts";
