// The home page, from the boat on the sea to the lamp at night. Each part has a file in home/.
import type { AppFacts } from "../../app.config.ts";
import { SITE_SCRIPT } from "./bundle-script.ts";
import { renderAction } from "./action.ts";
import { homePath, siteAddress, subPath } from "./addresses.ts";
import { renderShortTable } from "./compare-table.ts";
import { renderGetTheApp } from "./get-the-app.ts";
import type { PageSources } from "./head.ts";
import { renderCabinPlaces, renderCabins } from "./home/cabins.ts";
import { renderFormats } from "./home/formats.ts";
import { renderNumbers, renderZeros } from "./home/numbers.ts";
import { renderOpening } from "./home/opening.ts";
import { html, joinHtml, type Html } from "./html.ts";
import { appAddress, renderSitePage } from "./site-page.ts";
import { describeApp } from "./structured-data.ts";
import { fillTexts, type FilledTexts } from "./texts.ts";

/** Where the first pictures of the voyage stand whole: the boat, and the three ships with their words (site/styles/stops.css). */
const VOYAGE_STOPS = html`<div>
  ${joinHtml(Array.from({ length: 4 }, () => html`<span class="voyage-stop stop"></span>`))}
</div>`;

/** Returns the home page in one language. */
export function renderHomePage(page: PageSources): string {
  const { facts, language } = page;
  const texts = fillTexts(language, facts);
  return renderSitePage(page, texts, {
    kind: "home",
    title: texts.title,
    description: texts.description,
    structuredData: describeApp({ facts, texts, page: siteAddress(facts, homePath(language)) }),
    body: joinHtml([
      html`<div class="voyage">
        ${renderCabinPlaces()} ${VOYAGE_STOPS}
        <div class="voyage-stage">
          ${renderOpening(texts, appAddress(facts))} ${renderCabins(texts)}
        </div>
      </div>`,
      html`<div class="after stop">
        ${joinHtml([
          renderZeros(texts),
          renderFormats(facts, texts, subPath("formats", language)),
          renderNumbers(texts),
          renderShortTable(texts, subPath("compare", language)),
          renderGetTheApp(facts, texts),
          renderQuestions(texts),
          renderEnding(facts, texts),
        ])}
      </div>`,
    ]),
    script: SITE_SCRIPT.path,
  });
}

function renderQuestions({ questionsHeading, questions }: FilledTexts): Html {
  return html`<section class="band questions" id="questions">
    <h2>${questionsHeading}</h2>
    <div class="questions-list">
      ${joinHtml(
        questions.map(
          ({ question, answer }) =>
            html`<details class="question" name="questions">
              <summary><h3>${question}</h3></summary>
              <p>${answer}</p>
            </details>`,
        ),
      )}
    </div>
  </section>`;
}

/** The night, in which the ship sails on. */
function renderEnding(facts: AppFacts, { ending, opening }: FilledTexts): Html {
  return html`<section class="ending">
    <div class="ending-sky" aria-hidden="true">
      <span class="ending-stars"></span><span class="ending-moon"></span>
    </div>
    <div class="ending-words">
      <h2>${ending.heading}</h2>
      <p class="lead">${ending.text}</p>
      ${renderAction({ address: appAddress(facts), words: opening.button, kind: "light" })}
    </div>
    <div class="ending-sea">
      <div class="ending-ship">
        <img src="/ship-5.svg" width="660" height="770" alt="${ending.picture}" loading="lazy" />
      </div>
      <div class="waves waves--night" aria-hidden="true"></div>
    </div>
  </section>`;
}
