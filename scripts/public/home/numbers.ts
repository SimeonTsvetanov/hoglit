// The four zeros that roll in from both sides, and the numbers that count up (site/styles/numbers.css).
import type { Statement } from "../../../site/pages/home/texts.ts";
import type { ThingName } from "../app-pictures.ts";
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

/** What stands beside each number, in the order of the texts. */
const THINGS: readonly ThingName[] = [
  "typewriter",
  "telescope",
  "ship-wheel",
  "doubloon",
  "mushroom-lamp",
  "scallop",
  "violin",
  "white-rabbit",
];

/** Returns the app in numbers. */
export function renderNumbers({ numbers }: FilledTexts): Html {
  return html`<section class="band numbers" id="numbers">
    <h2>${numbers.heading}</h2>
    <ul>
      ${joinHtml(numbers.list.map((number, index) => renderNumber(number, THINGS[index])))}
    </ul>
  </section>`;
}

function renderNumber({ big, text }: Statement, thing: ThingName = "scallop"): Html {
  return html`<li class="number">
    <img src="/thing-${thing}.svg" width="48" height="48" alt="" loading="lazy" />
    <strong><span class="number-text">${big}</span>${renderWheels(big)}</strong>
    <span>${text}</span>
  </li>`;
}

/** The same number once more as wheels, one for each digit, that turn to their place. Whoever reads or listens has the text. */
function renderWheels(number: string): Html {
  const wheels = Array.from(number, (sign) =>
    /\d/.test(sign) ? html`<span class="wheel wheel--${sign}"></span>` : html`<span>${sign}</span>`,
  );
  const { markup } = joinHtml(wheels);
  return html`<span class="wheels" aria-hidden="true"
    >${{ markup: markup.replaceAll("\n", "") }}</span
  >`;
}
