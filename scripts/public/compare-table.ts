// The tables that compare the app with others: the whole one on its page, and the rows that matter most on the home page.
import { OTHERS, ROW_IDS, type OtherId, type RowId } from "../../site/pages/compare/others.ts";
import { renderAction } from "./action.ts";
import { html, joinHtml, type Html } from "./html.ts";
import type { FilledTexts } from "./texts.ts";

const OTHER_IDS = Object.keys(OTHERS) as readonly OtherId[]; // because the object has these keys and no other
/** The rows of the home page. */
const SHORT_ROWS: readonly RowId[] = ["formats", "ownAudio", "companion", "voices", "ads"];

/** Returns the section of the home page. */
export function renderShortTable(texts: FilledTexts, page: string): Html {
  const { compare } = texts;
  return html`<section class="band compare" id="compare">
    <h2>${compare.homeHeading}</h2>
    <p class="lead">${compare.homeLead}</p>
    ${renderTable(texts, SHORT_ROWS)}
    <p class="compare-source">${compare.source}</p>
    ${renderAction({ address: page, words: compare.more, kind: "quiet" })}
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
                <td class="table-ours">${renderCell(compare.ours[row], compare)}</td>
                ${joinHtml(OTHER_IDS.map((id) => html`<td>${renderCell(compare.others[id][row], compare)}</td>`))}
              </tr>`,
          ),
        )}
      </tbody>
    </table>
  </div>`;
}

/** Returns a cell: a tick before a yes, and quiet letters where the page of the other app is silent. */
function renderCell(words: string, { yes, silent }: FilledTexts["compare"]): Html {
  if (words.startsWith(yes)) return html`<span class="table-yes">${words}</span>`;
  return words === silent ? html`<span class="table-silent">${words}</span>` : html`${words}`;
}

/** The button says "Open" and the name of the app. */
const nameOf = (button: string): string => button.slice(button.indexOf(" ") + 1);
