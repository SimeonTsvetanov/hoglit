// Writes HTML in which no text can become markup: whatever a template is given is escaped, unless it is HTML itself.

/** A piece of finished HTML. Only the functions of this file make one, and none lets a text in it become markup. */
export interface Html {
  readonly markup: string;
}

/**
 * Returns the HTML of a template. A text put into it is escaped, so it is safe between tags and inside a quoted
 * attribute; HTML put into it stays as it is.
 *
 * @example
 * html`<h1>${title}</h1>`;
 */
export function html(parts: TemplateStringsArray, ...values: readonly (string | Html)[]): Html {
  const markup = parts.reduce((text, part, index) => {
    const value = values[index - 1] ?? "";
    return `${text}${typeof value === "string" ? escapeText(value) : value.markup}${part}`;
  });
  return { markup };
}

/** Returns several pieces as one, each on its own line. */
export function joinHtml(pieces: readonly Html[]): Html {
  return { markup: pieces.map(({ markup }) => markup).join("\n") };
}

/** Returns data for `<script type="application/ld+json">`. A `<` could end the script early, whatever quotes it is in. */
export function htmlJson(value: unknown): Html {
  return { markup: JSON.stringify(value).replaceAll("<", "\\u003c") };
}

/** Returns a text in which `&`, `<`, `>` and quotes mean themselves, in HTML and in XML. */
export function escapeText(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
