// What is told of a version.
import type { AppLanguage } from "@app/core/contracts";

/** One version that readers got. */
export interface Version {
  /** Such as `0.4`: the second number grows with every version, the first with the launch. */
  readonly number: string;
  /** The day it came, YYYY-MM-DD. */
  readonly day: string;
  /** What a reader notices, one thing per line and at most five of them. */
  readonly news: Readonly<Record<AppLanguage, readonly string[]>>;
}
