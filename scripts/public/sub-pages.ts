// The pages below the home page: the comparison, the kinds of files, the help and what is new.
import type { AppLanguage } from "@app/core/contracts";
import { SETTLED_VERSIONS } from "@app/app/settled-versions";
import { VERSIONS } from "@app/app/versions";
import { OTHERS, PET_APPS, type OtherId, type PetAppId } from "../../site/pages/compare/others.ts";
import { renderAction } from "./action.ts";
import { siteAddress, subPath, type SitePath, type SubPage } from "./addresses.ts";
import { renderTable } from "./compare-table.ts";
import type { PageSources } from "./head.ts";
import { listHelp } from "./help-words.ts";
import { html, joinHtml, type Html } from "./html.ts";
import { sayDate } from "./languages.ts";
import { appAddress, renderSitePage } from "./site-page.ts";
import { describePage, describeQuestions } from "./structured-data.ts";
import { fillTexts, type FilledTexts } from "./texts.ts";

/** A page, before it gets its frame. */
interface Draft {
  readonly title: string;
  readonly description: string;
  readonly body: Html;
  /** More for machines than the page itself. */
  readonly data?: readonly Readonly<Record<string, unknown>>[];
}

const DRAFTS: Readonly<Record<SubPage, (page: PageSources, texts: FilledTexts) => Draft>> = {
  compare: draftCompare,
  formats: draftFormats,
  help: draftHelp,
  "whats-new": draftNews,
};

/** The pages, each with its path in every language. */
export const SUB_PAGES = (Object.keys(DRAFTS) as readonly SubPage[]).map((id) => ({
  pathIn: (language: PageSources["language"]): SitePath => subPath(id, language),
  render: (page: PageSources): string => renderSubPage(id, page),
}));

function renderSubPage(id: SubPage, page: PageSources): string {
  const { facts, language } = page;
  const texts = fillTexts(language, facts);
  const { title, description, body, data = [] } = DRAFTS[id](page, texts);
  const address = siteAddress(facts, subPath(id, language));
  return renderSitePage(page, texts, {
    kind: "sub",
    title,
    description,
    structuredData: describePage({ facts, texts, page: address, title, description, data }),
    body: html`<div class="sub">
      ${body}
      <p class="sub-end">
        ${renderAction({ address: appAddress(facts), words: texts.opening.button })}
      </p>
    </div>`,
  });
}

const renderTexts = (texts: readonly string[]): Html =>
  joinHtml(texts.map((text) => html`<p>${text}</p>`));

function draftCompare(_: PageSources, texts: FilledTexts): Draft {
  const { compare } = texts;
  const others = Object.entries(compare.better) as readonly [OtherId, string][];
  const pets = Object.entries(compare.pets) as readonly [PetAppId, string][];
  return {
    title: compare.title,
    description: compare.description,
    body: html`<h1>${compare.heading}</h1>
      <p class="lead">${compare.lead}</p>
      ${renderTable(texts)}
      <p>${compare.source}</p>
      <h2>${compare.oursHeading}</h2>
      <ul class="ticks">
        ${joinHtml(compare.oursList.map((line) => html`<li>${line}</li>`))}
      </ul>
      <h2>${compare.betterHeading}</h2>
      <p>${compare.betterLead}</p>
      <div class="cards">
        ${joinHtml(others.map(([id, text]) => renderOther(OTHERS[id], text)))}
      </div>
      <h2>${compare.petsHeading}</h2>
      <p>${compare.petsLead}</p>
      <div class="cards">
        ${joinHtml(pets.map(([id, text]) => renderOther(PET_APPS[id], text)))}
      </div>`,
  };
}

/** Another app, with the page on which its facts were read. */
const renderOther = (
  { name, address }: { readonly name: string; readonly address: string },
  text: string,
): Html =>
  html`<div class="card">
    <h3><a href="${address}" rel="noopener">${name}</a></h3>
    <p>${text}</p>
  </div>`;

function draftFormats({ facts }: PageSources, { files, formats }: FilledTexts): Draft {
  const kinds = Object.entries(facts.formats) as readonly [
    keyof typeof facts.formats,
    readonly string[],
  ][];
  return {
    title: files.title,
    description: files.description,
    body: html`<h1>${files.heading}</h1>
      <p class="lead">${files.lead}</p>
      ${joinHtml(
        kinds.map(
          ([kind, names]) =>
            html`<h2>${formats.groups[kind]}</h2>
              <dl class="cards">
                ${joinHtml(
                  names.map(
                    (name) =>
                      html`<div class="card">
                        <dt>${name}</dt>
                        <dd>${files.each[name] ?? ""}</dd>
                      </div>`,
                  ),
                )}
              </dl>`,
        ),
      )}
      <h2>${files.convertHeading}</h2>
      ${renderTexts(files.convert)}
      <h2>${files.lockedHeading}</h2>
      ${renderTexts(files.locked)}`,
  };
}

const HELP_PAGE = {
  en: {
    title: "Help",
    description: "Short answers about {name}: installing it, adding books, listening, offline use.",
  },
  bg: {
    title: "Помощ",
    description:
      "Кратки отговори за {name}: как се слага, как се добавят книги, слушане, без интернет.",
  },
} as const;

function draftHelp({ facts, language }: PageSources): Draft {
  const { title, description } = HELP_PAGE[language];
  const entries = listHelp(language);
  return {
    title: `${title} · ${facts.name}`,
    description: description.replace("{name}", facts.name),
    data: [
      describeQuestions(entries.map(({ title: question, text }) => ({ question, answer: text }))),
    ],
    body: html`<h1>${title}</h1>
      <nav class="sub-list" aria-label="${title}">
        <ul>
          ${joinHtml(entries.map((entry) => html`<li><a href="#${entry.id}">${entry.title}</a></li>`))}
        </ul>
      </nav>
      ${joinHtml(
        entries.map(
          (entry) =>
            html`<section class="card card--wide" id="${entry.id}">
              <h2>${entry.title}</h2>
              <p>${entry.text}</p>
            </section>`,
        ),
      )}`,
  };
}

const NEWS_PAGE = {
  en: {
    title: "What is new",
    description: "Every version of {name} with its date and what changed.",
  },
  bg: {
    title: "Какво е ново",
    description: "Всяка версия на {name} с датата ѝ и какво се промени.",
  },
} as const;

/** Returns what is told of a version. Old news are in English in a language that came later. */
function newsIn(
  language: AppLanguage,
  news: Partial<Record<AppLanguage, readonly string[]>>,
): readonly string[] {
  return news[language] ?? news.en ?? [];
}

function draftNews({ facts, language }: PageSources): Draft {
  const { title, description } = NEWS_PAGE[language];
  return {
    title: `${title} · ${facts.name}`,
    description: description.replace("{name}", facts.name),
    body: html`<h1>${title}</h1>
      ${joinHtml(
        [...VERSIONS, ...SETTLED_VERSIONS].map(
          ({ number, day, news }) =>
            html`<section class="card card--wide">
              <h2>${number}</h2>
              <p class="card-day"><time datetime="${day}">${sayDate(day, language)}</time></p>
              <ul>
                ${joinHtml(newsIn(language, news).map((line) => html`<li>${line}</li>`))}
              </ul>
            </section>`,
        ),
      )}`,
  };
}
