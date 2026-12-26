// What the text pages beside the app have in common: the head, the way back above and below, the other languages, the day of
// the last change, and how a text becomes paragraphs with links.
import { APP_LANGUAGES, type AppLanguage } from "@app/core/contracts";
import type { Section } from "../../site/pages/home/texts.ts";
import { html, joinHtml, type Html } from "./html.ts";
import { renderLanguageLink, sayDate } from "./languages.ts";

/** A mail address, or an address on the internet that ends with a slash: a full stop behind it stays outside. */
const ADDRESS = /(https:\/\/[\w./-]+\/|[\w.-]+@[\w-]+(?:\.[\w-]+)+)/;

/** The words that every such page has. */
interface FrameTexts {
  readonly title: string;
  readonly description: string;
  readonly back: string;
  readonly changedOn: string;
  readonly inShort: string;
}

/** One page: its words, and what stands under them. */
interface FramedPage {
  readonly language: AppLanguage;
  readonly texts: FrameTexts;
  /** The day the words of the page last changed: `2026-12-23`. */
  readonly changedOn: string;
  /** Returns the address of the same page in a language. */
  readonly pathIn: (language: AppLanguage) => `/${string}`;
  readonly body: Html;
}

/**
 * Returns a whole page.
 *
 * Its addresses are those of the sources: the build of the app replaces the one of the style file by that of the built
 * file, and adds the small script that shows the look chosen in the app.
 */
export function renderFramedPage({ language, texts, changedOn, pathIn, body }: FramedPage): string {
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
        <header class="ways">
          ${renderWayBack(texts)} ${renderOtherLanguages(language, pathIn)}
        </header>
        <main>
          <h1>${texts.title}</h1>
          <p class="changed">
            ${texts.changedOn} <time datetime="${changedOn}">${sayDate(changedOn, language)}</time>
          </p>
          <p class="in-short">${texts.inShort}</p>
          ${body}
        </main>
        <footer class="ways">${renderWayBack(texts)}</footer>
      </body>
    </html>`;
  return `${markup}\n`;
}

function renderWayBack({ back }: FrameTexts): Html {
  return html`<a class="back" href="/"
    ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>${back}</a
  >`;
}

function renderOtherLanguages(language: AppLanguage, pathIn: FramedPage["pathIn"]): Html {
  const others = APP_LANGUAGES.filter((other) => other !== language);
  return joinHtml(others.map((other) => renderLanguageLink(other, pathIn(other))));
}

/** Returns one part of a page under a large heading. */
export function renderSection(section: Section): Html {
  return html`<section>${renderWords("h2", section)}</section>`;
}

/** Returns a heading and its paragraphs. */
export function renderWords(level: "h2" | "h3", { heading, paragraphs }: Section): Html {
  return html`<${level}>${heading}</${level}>
    ${renderParagraphs(paragraphs)}`;
}

/** Returns a list, one point for each text. */
export function renderPoints(points: readonly string[]): Html {
  return html`<ul>
    ${joinHtml(points.map((point) => html`<li>${point}</li>`))}
  </ul>`;
}

/** Returns one paragraph for each text. */
export function renderParagraphs(paragraphs: readonly string[]): Html {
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
