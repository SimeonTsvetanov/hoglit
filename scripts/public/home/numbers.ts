// The four zeros that roll in from both sides, and the numbers that count up (site/styles/numbers.css).
import type { Statement } from "../../../site/pages/home/texts.ts";
import { html, joinHtml, type Html } from "../html.ts";
import type { FilledTexts } from "../texts.ts";

/** Returns what the app does without. */
export function renderZeros({ zeros }: FilledTexts): Html {
  return html`<section class="band zeros" id="zeros">
    <h2>${zeros.heading}</h2>
    <ul>
      ${joinHtml(
        zeros.list.map(
          ({ big, text }) =>
            html`<li class="zero">
              <strong><span class="zero-sign">0</span> ${big}</strong>
              <span>${text}</span>
            </li>`,
        ),
      )}
    </ul>
  </section>`;
}

/** Returns the app in numbers. */
export function renderNumbers({ numbers }: FilledTexts): Html {
  return html`<section class="band numbers" id="numbers">
    <h2>${numbers.heading}</h2>
    <ul>
      ${joinHtml(numbers.list.map(renderNumber))}
    </ul>
  </section>`;
}

function renderNumber({ big, text }: Statement): Html {
  return html`<li class="number">
    <strong>${big}</strong>
    <span>${text}</span>
  </li>`;
}
