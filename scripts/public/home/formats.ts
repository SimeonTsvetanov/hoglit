// The files that the app opens, as the spines of two shelves that move against each other (site/styles/bands.css).
import type { AppFacts } from "../../../app.config.ts";
import { html, joinHtml, type Html } from "../html.ts";
import { renderAction } from "../action.ts";
import type { FilledTexts } from "../texts.ts";

/** Returns the section, with a link to the page that says more. */
export function renderFormats(
  { formats: { books, comics, audio } }: AppFacts,
  { formats }: FilledTexts,
  page: string,
): Html {
  return html`<section class="band formats" id="formats">
    <h2>${formats.heading}</h2>
    <p class="lead">${formats.lead}</p>
    <div class="formats-shelves">
      ${renderShelf(formats.groups.books, books)}
      ${renderShelf(`${formats.groups.comics}, ${formats.groups.audio}`, [...comics, ...audio])}
    </div>
    <p>${formats.protection}</p>
    ${renderAction({ address: page, words: formats.more, kind: "quiet" })}
  </section>`;
}

function renderShelf(name: string, formats: readonly string[]): Html {
  return html`<ul class="formats-shelf" aria-label="${name}">
    ${joinHtml(formats.map((format) => html`<li>${format}</li>`))}
  </ul>`;
}
