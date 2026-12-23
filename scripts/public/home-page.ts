// The home page: plain HTML that needs no script.
import { APP_LANGUAGES, type AppLanguage } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import type { Section, SectionId } from "../../site/pages/home/texts.ts";
import { mailAddress, siteAddress } from "./addresses.ts";
import { renderGetTheApp } from "./get-the-app.ts";
import { renderHead, type PageSources } from "./head.ts";
import { html, joinHtml, type Html } from "./html.ts";
import { LANGUAGES, renderLanguageLink } from "./languages.ts";
import { describeApp } from "./structured-data.ts";
import { fillTexts, type FilledTexts } from "./texts.ts";

/** The hedgehog's ages on the page: the picture, and the level at which it looks like this (SPEC S-052). */
const AGES = [
  { age: "young", level: 1 },
  { age: "grown", level: 45 },
  { age: "old", level: 100 },
] as const;

/** Returns the home page in one language. */
export function renderHomePage(page: PageSources): string {
  const { facts, language, changedOn } = page;
  const texts = fillTexts(language, facts);
  const { sections } = texts;
  const { markup } = html`<!doctype html>
    <html lang="${language}" data-look="glass">
      <head>
        ${renderHomeHead(page, texts)}
      </head>
      <body>
        ${renderLanguageMenu(page)}
        <main>
          ${renderOpening(facts, texts)} ${renderSection("readAndListen", sections.readAndListen)}
          ${renderSection("hedgehog", sections.hedgehog, renderAges(texts))}
          ${renderSection("device", sections.device)} ${renderSection("formats", sections.formats)}
          ${renderPlans(texts)} ${renderGetTheApp(facts, texts)} ${renderQuestions(texts)}
        </main>
        ${renderFooter(facts, texts, changedOn)}
      </body>
    </html>`;
  return `${markup}\n`;
}

function renderHomeHead(page: PageSources, texts: FilledTexts): Html {
  const { facts, language, pathIn } = page;
  return renderHead({
    ...page,
    title: texts.title,
    description: texts.description,
    sharePictureText: texts.pictures.boat,
    structuredData: describeApp({ facts, texts, page: siteAddress(facts, pathIn(language)) }),
  });
}

function renderLanguageMenu({ language, pathIn }: PageSources): Html {
  const others = APP_LANGUAGES.filter((other) => other !== language);
  const links = others.map((other) => renderLanguageLink(other, pathIn(other)));
  return html`<header class="top">${joinHtml(links)}</header>`;
}

function renderOpening(facts: AppFacts, texts: FilledTexts): Html {
  const status =
    texts.status === undefined ? "" : html`<p class="opening-status">${texts.status}</p>`;
  return html`<div class="opening">
      <div class="opening-words">
        <h1>${facts.name}</h1>
        <p class="opening-lead">${texts.description}</p>
        ${status}
        <a class="button" href="#get-the-app">${texts.howToGet}</a>
      </div>
      <img
        class="opening-boat"
        src="/hedgehog-boat.svg"
        width="434"
        height="382"
        alt="${texts.pictures.boat}"
      />
    </div>
    <div class="sea"></div>`;
}

function renderSection(id: SectionId, { heading, paragraphs }: Section, picture?: Html): Html {
  return html`<section class="section section--split" id="${id}">
    <h2>${heading}</h2>
    <div class="section-words">
      ${picture ?? ""} ${joinHtml(paragraphs.map((paragraph) => html`<p>${paragraph}</p>`))}
    </div>
  </section>`;
}

function renderAges({ pictures }: FilledTexts): Html {
  const items = AGES.map(
    ({ age, level }) =>
      html`<li>
        <img
          src="/hedgehog-${age}.svg"
          width="304"
          height="376"
          alt="${pictures.ages[age]}"
          loading="lazy"
        />
        <span>${pictures.level} ${String(level)}</span>
      </li>`,
  );
  return html`<ul class="ages">
    ${joinHtml(items)}
  </ul>`;
}

function renderPlans({ plans, proLines }: FilledTexts): Html {
  return html`<section class="section" id="plans">
    <h2>${plans.heading}</h2>
    <div class="plans">
      ${renderPlan(plans.freeHeading, plans.free)} ${renderPlan(plans.proHeading, proLines)}
    </div>
    <p>${plans.note}</p>
  </section>`;
}

function renderPlan(heading: string, lines: readonly string[]): Html {
  return html`<div class="panel">
    <h3>${heading}</h3>
    <ul>
      ${joinHtml(lines.map((line) => html`<li>${line}</li>`))}
    </ul>
  </div>`;
}

function renderQuestions({ questionsHeading, questions }: FilledTexts): Html {
  const items = questions.map(
    ({ question, answer }) =>
      html`<div>
        <h3>${question}</h3>
        <p>${answer}</p>
      </div>`,
  );
  return html`<section class="section" id="questions">
    <h2>${questionsHeading}</h2>
    <div class="questions">${joinHtml(items)}</div>
  </section>`;
}

function renderFooter(facts: AppFacts, texts: FilledTexts, changedOn: string): Html {
  const contacts = facts.mailboxes.map((mailbox) => {
    const address = mailAddress(facts, mailbox);
    return html`<li>${texts.contacts[mailbox]}: <a href="mailto:${address}">${address}</a></li>`;
  });
  return html`<footer class="section footer">
    <ul>
      ${joinHtml(contacts)}
    </ul>
    <p>
      ${texts.changedOn} <time datetime="${changedOn}">${sayDate(changedOn, texts.language)}</time>
    </p>
  </footer>`;
}

/** Writes a day as the readers of a language say it: "23 December 2026". */
function sayDate(day: string, language: AppLanguage): string {
  const { locale } = LANGUAGES[language];
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(day),
  );
}
