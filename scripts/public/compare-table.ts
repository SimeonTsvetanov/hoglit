// The tables that compare the app with others: the whole one on its page, and the rows that matter most on the home page.
import { OTHERS, ROW_IDS, type OtherId, type RowId } from "../../site/pages/compare/others.ts";
import { html, joinHtml, type Html } from "./html.ts";
import type { FilledTexts } from "./texts.ts";

const OTHER_IDS = Object.keys(OTHERS) as readonly OtherId[]; // because the object has these keys and no other
/** The rows of the home page. */
const SHORT_ROWS: readonly RowId[] = ["ownBooks", "ownAudio", "companion", "ads", "where"];

/** Returns the section of the home page. */
export function renderShortTable(texts: FilledTexts, page: string): Html {
  const { compare } = texts;
  return html`<section class="band compare" id="compare">
    <h2>${compare.homeHeading}</h2>
    <p class="lead">${compare.homeLead}</p>
    ${renderTable(texts, SHORT_ROWS)}
    <p class="compare-source">${compare.source}</p>
    <a class="button button--quiet" href="${page}">${compare.more}</a>
  </section>`;
}

/** Returns a table with these rows. It is wider than a phone, so it moves in a box of its own, which the keyboard reaches too. */
export function renderTable(
  { compare, opening }: FilledTexts,
  rows: readonly RowId[] = ROW_IDS,
): Html {
  return html`<div class="table-box" role="region" aria-label="${compare.heading}" tabindex="0">
    <table>
      <thead>
        <tr>
          <th scope="col">${compare.feature}</th>
          <th scope="col" class="table-ours">${nameOf(opening.button)}</th>
          ${joinHtml(OTHER_IDS.map((id) => html`<th scope="col">${OTHERS[id].name}</th>`))}
        </tr>
      </thead>
      <tbody>
        ${joinHtml(
          rows.map(
            (row) =>
              html`<tr>
                <th scope="row">${compare.rows[row]}</th>
                <td class="table-ours">${compare.ours[row]}</td>
                ${joinHtml(OTHER_IDS.map((id) => html`<td>${compare.others[id][row]}</td>`))}
              </tr>`,
          ),
        )}
      </tbody>
    </table>
  </div>`;
}

/** The button says "Open" and the name of the app. */
const nameOf = (button: string): string => button.slice(button.indexOf(" ") + 1);
