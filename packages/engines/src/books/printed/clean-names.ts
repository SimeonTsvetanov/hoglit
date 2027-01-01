// The title and the authors that a program wrote into the file of a printed page, where many a program wrote something else.

/** Takes away what a program wrote and no person: then the name of the file says more. */
export function cleanTitle(title: string): string {
  const named = title.replace(/^Microsoft (?:Word|PowerPoint) - /, "");
  const isOfProgram = /^(?:untitled|без име|document ?\d*|.*\.(?:docx?|indd|pdf|qxd|rtf|tex))$/i;
  return isOfProgram.test(named) ? "" : named;
}

/** Several authors stand behind one another. A comma can also part a family name from a first name, so it parts only what has a space. */
export function splitAuthors(authors: string): readonly string[] {
  const parts = authors.split(";");
  const names = parts.length > 1 ? parts : splitAtCommas(authors);
  return names.map((name) => name.trim()).filter((name) => name !== "");
}

function splitAtCommas(authors: string): readonly string[] {
  const names = authors.split(",");
  return names.every((name) => name.trim().includes(" ")) ? names : [authors];
}
