// The way through the ship: the cabins stand side by side, and the scroll leads through them from left to right
// (site/styles/cabins.css). Where a browser cannot do that, they are a row that is swiped.
import type { AppLanguage } from "@app/core/contracts";
import { CABIN_IDS, type CabinId, type CabinTexts } from "../../../site/pages/home/texts.ts";
import { html, joinHtml, type Html } from "../html.ts";
import type { FilledTexts } from "../texts.ts";
import { renderPhone } from "./phone.ts";

/** The screen of the app that is shown in each cabin. */
const SCREENS: Readonly<Record<CabinId, string>> = {
  home: "text",
  library: "shelf",
  music: "player",
  galley: "converter",
  guest: "voices",
  chart: "stats",
  garden: "growth",
  lookout: "free",
};

/** Returns all of them and the line below, on which a small boat shows how far the visitor is. */
export function renderCabins({ language, cabins, cabinsHeading }: FilledTexts): Html {
  return html`<section class="cabins" aria-labelledby="aboard-title">
    <h2 id="aboard-title" class="cabins-title">${cabinsHeading}</h2>
    <div class="cabins-row">
      ${joinHtml(CABIN_IDS.map((id) => renderCabin(id, cabins[id], language)))}
    </div>
    <nav class="cabins-way" aria-labelledby="aboard-title">
      <ul>
        ${joinHtml(
          CABIN_IDS.map(
            (id) =>
              html`<li>
                <a href="#cabin-${id}"><span>${cabins[id].room}</span></a>
              </li>`,
          ),
        )}
      </ul>
      <div class="cabins-line" aria-hidden="true">
        <span class="cabins-boat"
          ><img src="/hedgehog-boat.svg" width="434" height="382" alt=""
        /></span>
      </div>
    </nav>
  </section>`;
}

/** Returns the places in the scroll that the links below the cabins lead to, in the order of the cabins. */
export function renderCabinPlaces(): Html {
  return joinHtml(
    CABIN_IDS.map((id) => html`<span class="cabin-place stop" id="cabin-${id}"></span>`),
  );
}

function renderCabin(
  id: CabinId,
  { room, heading, text, points, screen }: CabinTexts,
  language: AppLanguage,
): Html {
  return html`<article class="cabin cabin--${id}">
    <picture class="cabin-picture">
      <source media="(width < 720px)" srcset="/cabins/${id}-tall.avif" width="780" height="1688" />
      <img src="/cabins/${id}.avif" width="1680" height="1050" alt="" fetchpriority="low" />
    </picture>
    <div class="cabin-words">
      <p class="cabin-room">${room}</p>
      <h3>${heading}</h3>
      <p>${text}</p>
      <ul>
        ${joinHtml(points.map((point) => html`<li>${point}</li>`))}
      </ul>
    </div>
    ${renderPhone({ language, screen: SCREENS[id], alt: screen })}
  </article>`;
}
