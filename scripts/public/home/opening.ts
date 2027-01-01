// The opening of the home page: a small boat on the sea that becomes a great ship while the visitor scrolls. All of it moves with
// the scroll in site/styles/voyage.css; where a browser cannot do that, it is a picture with the same words.
import { SHIP_STAGES } from "../app-pictures.ts";
import { html, joinHtml, type Html } from "../html.ts";
import { renderAction } from "../action.ts";
import type { FilledTexts } from "../texts.ts";

/** The ages the hedgehog has on the ship, each in a picture of its own. */
const AGES = ["young", "grown", "old"] as const;

/** A picture that only decorates: whoever cannot see it misses nothing. */
const decoration = (name: string, width: number, height: number): Html =>
  html`<img
    class="${name}"
    src="/${name}.svg"
    width="${String(width)}"
    height="${String(height)}"
    alt=""
  />`;

/** Returns the heading, the button, the ship on its sea and the words that pass by. */
export function renderOpening({ opening, steps, frame }: FilledTexts, appAddress: string): Html {
  const [first, second] = opening.lines;
  return html`<section class="opening" aria-labelledby="title">
    <div class="sky" aria-hidden="true"><div class="sky-noon"></div></div>
    <div class="far" aria-hidden="true">
      <div class="clouds clouds--far"></div>
      <div class="clouds"></div>
      <div class="islands">${decoration("island", 156, 88)} ${decoration("island", 156, 88)}</div>
    </div>
    <ul class="steps">
      ${joinHtml(
        steps.map(
          ({ big, text }) =>
            html`<li class="step">
              <strong>${big}</strong>
              <span>${text}</span>
            </li>`,
        ),
      )}
    </ul>
    <div class="ship-course">
      <div class="ship-size">
        <div class="ship-afloat">
          <div class="ship" role="img" aria-label="${opening.picture}">${renderShip()}</div>
        </div>
      </div>
    </div>
    <div class="near" aria-hidden="true">
      <div class="waves waves--far"></div>
      <div class="swimmers">${decoration("whale", 160, 90)} ${decoration("fish", 64, 40)}</div>
      <div class="waves"></div>
    </div>
    <div class="opening-words">
      <h1 id="title">
        <span><span>${first}</span></span> <span><span>${second}</span></span>
      </h1>
      <p class="lead">${opening.lead}</p>
      <div class="actions">
        ${renderAction({ address: appAddress, words: opening.button })}
        <a class="button button--quiet" href="#cabin-home">${opening.enter}</a>
      </div>
      <p class="opening-note">${opening.note}</p>
    </div>
    <label class="still">
      <input type="checkbox" id="still" aria-label="${frame.still}" />
      <span aria-hidden="true"></span>
    </label>
    <label class="still still--offer">
      <input type="checkbox" id="move" autocomplete="off" aria-label="${frame.move}" />
      <span aria-hidden="true"></span>
      <b aria-hidden="true">${frame.move}</b>
    </label>
    <p class="opening-hint" aria-hidden="true"><span>${opening.hint}</span></p>
  </section>`;
}

/** The ship in all its sizes, one over the other, and the hedgehog in its cabin in all its ages. */
function renderShip(): Html {
  const ships = SHIP_STAGES.map(
    (stage) =>
      html`<img
        class="ship-stage"
        src="/ship-${String(stage)}.svg"
        width="660"
        height="770"
        alt=""
      />`,
  );
  const hedgehogs = AGES.map(
    (age) =>
      html`<img
        class="ship-hedgehog"
        src="/hedgehog-${age}.svg"
        width="304"
        height="376"
        alt=""
      />`,
  );
  return joinHtml([...ships, ...hedgehogs]);
}
