// The files of our own voices, as the server has them and as the device keeps them.
import type { Result } from "@app/core/contracts";
import type { VoicesOnTheirWay } from "./port.ts";

/** One file, as it lies on the server. */
export interface VoiceFile<Name extends string = string> {
  readonly name: Name;
  readonly bytes: number;
  /** Its SHA-256, in small hexadecimal characters. */
  readonly fingerprint: string;
}

/** What has them: a store of the browser (`keepFiles`), or the app itself (`readAppFiles`). */
export interface KeptFiles<Name extends string> {
  readonly bytes: number;
  readonly areHere: () => Promise<boolean>;
  /** Fetches those that are missing. Returns false when it was stopped. */
  readonly bring: (way: VoicesOnTheirWay) => Promise<Result<boolean>>;
  /** Returns all of them, or nothing when one is missing. */
  readonly open: () => Promise<Readonly<Record<Name, Blob>> | undefined>;
}

/** So much of a fingerprint tells two versions of a file apart in an address. */
const SHOWN_LETTERS = 8;

/** Returns how a file is called on the server: another content is another file. */
export const addressOfFile = ({ name, fingerprint }: VoiceFile): string =>
  `${name}-${fingerprint.slice(0, SHOWN_LETTERS)}.bin`;
