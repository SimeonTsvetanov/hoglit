// The door of edge.profile: what the server keeps for a signed-in reader.
export { exchange, MOST_BYTES_SENT, RECORDS_IN_ANSWER } from "./exchange.ts";
export type { Exchange, Exchanged } from "./exchange.ts";
export type { SentRecord } from "./kept-kinds.ts";
export { edgeProfile } from "./module.ts";
export { findRecord } from "./records.ts";
export type { RecordKey } from "./records.ts";
export { deleteProfile, readPart } from "./whole-profile.ts";
export type { ProfilePart } from "./whole-profile.ts";
