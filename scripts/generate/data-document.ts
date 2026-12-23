// docs/DATA.md: every kind of record and fact that a built module exports.
import * as z from "zod/mini";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { NOTHING, renderRow, renderTable } from "../shared/markdown.ts";
import type { BuiltModule, ExportedKind } from "./built-modules.ts";
import { introduce } from "./parts.ts";

/** A kind together with the module that owns it. */
interface OwnedKind extends ExportedKind {
  readonly owner: string;
}

const KEEPS = {
  latest: "a record: only the latest state is kept",
  all: "a fact: every one is kept, none is changed",
};

/**
 * Returns the whole document, the kinds in the order of their names.
 *
 * @throws {@link ExpectedFailure} when two kinds have the same name.
 */
export function renderData(built: readonly BuiltModule[]): string {
  const found = built.flatMap(({ manifest, kinds }) =>
    kinds.map((kind) => ({ ...kind, owner: manifest.id })),
  );
  refuseSharedNames(found);
  const kinds = found.sort((a, b) => (a.kind.name < b.kind.name ? -1 : 1));
  const introduction = introduce(
    "DATA — what the app stores",
    "From the kinds that the built modules export, made with `defineRecord` and `defineFact`. What later waves will " +
      "store: [`ARCHITECTURE.md`](ARCHITECTURE.md) §5.",
  );
  const explanation =
    "Every record also has its `id` and the `version` of its kind. The form of a field is JSON Schema; `{}` means that " +
    "only the code says more. A field that this version does not know is kept as it is.";
  return `${[introduction, explanation, ...kinds.map(renderKind)].join("\n\n")}\n`;
}

/** The name of a kind is part of the key of its records: two kinds of one name would write over each other. */
function refuseSharedNames(kinds: readonly OwnedKind[]): void {
  for (const second of kinds) {
    const { name } = second.kind;
    const first = kinds.find(({ kind }) => kind.name === name);
    if (first === undefined || first === second) continue;
    throw new ExpectedFailure(
      `${first.exportName} of ${first.owner} and ${second.exportName} of ${second.owner} are both named "${name}": ` +
        "rename one kind, or remove one of the two exports.",
    );
  }
}

function renderKind({ kind, exportName, owner }: OwnedKind): string {
  const {
    properties = {},
    required = [],
    $defs = {},
  } = z.toJSONSchema(z.object(kind.fields), {
    io: "input", // what is stored; the output side would say that nested objects allow no other field
    unrepresentable: "any",
  });
  const rows = Object.entries(properties).map(([field, form]) =>
    renderRow([
      `\`${field}\``,
      required.includes(field) ? "always" : "may be missing",
      `\`${JSON.stringify(form)}\``,
    ]),
  );
  // A form that contains itself, or has a name of its own, is only pointed at from the table.
  const namedForms = Object.entries($defs).map(
    ([name, form]) => `\`#/$defs/${name}\` is \`${JSON.stringify(form)}\``,
  );
  return [
    `## \`${kind.name}\``,
    `\`${exportName}\` of \`${owner}\`, version ${String(kind.version)} · ${KEEPS[kind.keeps]}`,
    renderTable(
      ["Field", "Present", "Form"],
      rows.length === 0 ? [renderRow([NOTHING, NOTHING, NOTHING])] : rows,
    ),
    ...namedForms,
  ].join("\n\n");
}
