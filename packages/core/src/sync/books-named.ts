// Which books a record names. The server asks it about everything that it is sent.
import type { Stored } from "../contracts/index.ts";
import type { JoinRule } from "./join-rule.ts";

/** Lists the books that a record names, by whatever ids it has for them. */
export function booksNamedIn<Fields>(
  { renameBooks }: Pick<JoinRule<Fields>, "renameBooks">,
  record: Stored<Fields>,
): readonly string[] {
  const names: string[] = [];
  renameBooks?.(record, (id) => {
    names.push(id);
    return id;
  });
  return names;
}
