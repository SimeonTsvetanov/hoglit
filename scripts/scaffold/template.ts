// Fills the texts in scripts/templates.
//
// They are plain texts and not source files: a template imports what lies beside the finished file, which is nowhere
// near scripts/templates, so neither lint nor the compiler could follow it. Both read the finished files instead, in
// commands.test.ts.
import { readFileSync } from "node:fs";

const TEMPLATES = new URL("../templates/", import.meta.url);

/**
 * Returns a template with its values in place of `{{their names}}`.
 *
 * @param name - The path below `scripts/templates`, without the `.txt` at its end.
 * @param values - The text for every name.
 * @throws An error when a name has no value: that is a mistake in this repository, not of whoever runs the command.
 */
export function fillTemplate(name: string, values: Readonly<Record<string, string>>): string {
  const template = readFileSync(new URL(`${name}.txt`, TEMPLATES), "utf8");
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = values[key];
    if (value === undefined) {
      throw new Error(`scripts/templates/${name}.txt asks for "${key}": hand it to fillTemplate.`);
    }
    return value;
  });
}
