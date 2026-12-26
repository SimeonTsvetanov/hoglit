// The part of Cloudflare's D1 database the server uses. The interface is ours, so that a test can put real SQLite behind
// it, and so that SQL glued together from values does not compile.

/**
 * Lets one written-out text through and turns the wider types away: a plain `string`, or a template with a hole in it.
 *
 * How it tells them apart: `Record<"SELECT 1", unknown>` is an object that must have that one key, so making the key
 * optional with `Partial` gives a different type. `Record<string, unknown>` has no key it must have, so `Partial`
 * changes nothing and the comparison below is true. A template with a hole behaves like `string`.
 *
 * `Sql extends unknown` is always true. It makes TypeScript look at each side of a choice such as `a ? "…" : "…"` alone;
 * looked at together, one written-out text would hide a template beside it.
 */
type WrittenOut<Sql extends string> = Sql extends unknown
  ? Partial<Record<Sql, unknown>> extends Record<Sql, unknown>
    ? "Write the SQL out as one text and give the values to bind()"
    : Sql
  : never;

/** A value that takes the place of `?1`, `?2` … */
export type BoundValue = string | number | null;

/** One statement, ready to run. */
export interface Query {
  /** Returns the same statement with its values. They never become part of the SQL. */
  readonly bind: (...values: BoundValue[]) => Query;
  /** Runs the statement and returns its first row, or `null`. The row comes from outside: check it with a schema. */
  readonly first: () => Promise<unknown>;
  /** Runs a statement that changes something. What it returns is Cloudflare's report, which nothing here reads. */
  readonly run: () => Promise<unknown>;
}

/**
 * The database.
 *
 * @example
 * await database.prepare("SELECT record FROM profile_record WHERE account = ?1").bind(account).first();
 */
export interface Database {
  readonly prepare: <Sql extends string>(sql: WrittenOut<Sql>) => Query;
  /**
   * Runs statements one after the other as one step: all of them or none, and nothing of another request between them.
   *
   * @returns the rows of each, in the same order. They come from outside: check them with a schema.
   */
  readonly batch: (
    queries: readonly Query[],
  ) => Promise<readonly { readonly results: readonly unknown[] }[]>;
}
