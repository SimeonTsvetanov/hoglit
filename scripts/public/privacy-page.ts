// The privacy page of the app: plain HTML that can be read without a script. It is no page of the website: the build of the app puts it
// beside the app (app/build/privacy-pages.ts), so that both have one address, one server and one policy.
import { APP_LANGUAGES, type AppLanguage, privacyPath } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import type { Section } from "../../site/pages/home/texts.ts";
import { PRIVACY_BG } from "../../site/pages/privacy/bg.ts";
import { PRIVACY_EN } from "../../site/pages/privacy/en.ts";
import type { PrivacySectionId, PrivacyTexts } from "../../site/pages/privacy/texts.ts";
import { fillWith } from "./fill.ts";
import { html, joinHtml, type Html } from "./html.ts";
import { renderLanguageLink, sayDate } from "./languages.ts";
import { fillDeep } from "./texts.ts";

/** The texts of the page, by language. A new language gets its line here. */
export const PRIVACY_TEXTS: Readonly<Record<AppLanguage, PrivacyTexts>> = {
  en: PRIVACY_EN,
  bg: PRIVACY_BG,
};

/** The sections that follow `reachesUs`, in the order of the page. A new section gets its line here. */
const AFTER_WHAT_REACHES_US = [
  "reason",
  "others",
  "rights",
  "age",
  "owner",
  "changes",
] as const satisfies readonly PrivacySectionId[];

/** A mail address, or an address on the internet that ends with a slash: a full stop behind it stays outside. */
const ADDRESS = /(https:\/\/[\w./-]+\/|[\w.-]+@[\w-]+(?:\.[\w-]+)+)/;

/** What the page is made from. */
export interface PrivacyPageSources {
  readonly facts: AppFacts;
  readonly language: AppLanguage;
  /** The day the words of the page last changed: `2026-12-23`. */
  readonly changedOn: string;
}

/**
 * Returns the privacy page in one language.
 *
 * Its addresses are those of the sources: the build of the app replaces the one of the style file by that of the built
 * file, and adds the small script that shows the look chosen in the app.
 *
 * @throws ExpectedFailure when a text is empty or does not fit the facts.
 */
export function renderPrivacyPage({ facts, language, changedOn }: PrivacyPageSources): string {
  const place = `site/pages/privacy/${language}.ts`;
  const texts = fillDeep(PRIVACY_TEXTS[language], fillWith(facts, language), place);
  const { sections } = texts;
  const { markup } = html`<!doctype html>
    <html lang="${language}" data-look="glass">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#fcbbb7" />
        <title>${texts.title}</title>
        <meta name="description" content="${texts.description}" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="stylesheet" href="/build/privacy-page.css" />
      </head>
      <body>
        <header class="ways">${renderWayBack(texts)} ${renderOtherLanguages(language)}</header>
        <main>
          <h1>${texts.title}</h1>
          <p class="changed">
            ${texts.changedOn} <time datetime="${changedOn}">${sayDate(changedOn, language)}</time>
          </p>
          <p class="in-short">${texts.inShort}</p>
          ${renderKept(texts)} ${renderSection(sections.deleting)}
          <section>
            ${renderWords("h2", sections.reachesUs)} ${renderWords("h3", sections.loading)}
            ${renderWords("h3", sections.writing)}
          </section>
          ${joinHtml(AFTER_WHAT_REACHES_US.map((id) => renderSection(sections[id])))}
        </main>
        <footer class="ways">${renderWayBack(texts)}</footer>
      </body>
    </html>`;
  return `${markup}\n`;
}

function renderWayBack({ back }: PrivacyTexts): Html {
  return html`<a class="back" href="/"
    ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>${back}</a
  >`;
}

function renderOtherLanguages(language: AppLanguage): Html {
  const others = APP_LANGUAGES.filter((other) => other !== language);
  return joinHtml(others.map((other) => renderLanguageLink(other, privacyPath(other))));
}

/** The one section with a list: what is on the device, one line for each thing. */
function renderKept({ keptRecords, keptBookFiles, keptFiles, sections }: PrivacyTexts): Html {
  const kept = [...Object.values(keptRecords), keptBookFiles, keptFiles];
  const items = kept.map((item) => html`<li>${item}</li>`);
  const { heading, paragraphs } = sections.kept;
  return html`<section>
    <h2>${heading}</h2>
    <ul>
      ${joinHtml(items)}
    </ul>
    ${renderParagraphs(paragraphs)}
  </section>`;
}

function renderSection(section: Section): Html {
  return html`<section>${renderWords("h2", section)}</section>`;
}

function renderWords(level: "h2" | "h3", { heading, paragraphs }: Section): Html {
  return html`<${level}>${heading}</${level}>
    ${renderParagraphs(paragraphs)}`;
}

function renderParagraphs(paragraphs: readonly string[]): Html {
  return joinHtml(paragraphs.map((paragraph) => html`<p>${linkAddresses(paragraph)}</p>`));
}

/** Makes a link of each address in a text. `split` keeps what the pattern caught, at every second place. */
function linkAddresses(text: string): Html {
  const pieces = text.split(ADDRESS).map((piece, index) => {
    if (index % 2 === 0) return html`${piece}`;
    const target = piece.startsWith("https://") ? piece : `mailto:${piece}`;
    return html`<a href="${target}">${piece}</a>`;
  });
  // Not joinHtml: its line breaks would put a space before the full stop behind a link.
  return pieces.reduce((before, piece) => html`${before}${piece}`);
}
