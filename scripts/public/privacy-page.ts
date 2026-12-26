// The privacy page of the app: plain HTML that can be read without a script. It is no page of the website: the build of the app puts it
// beside the app (app/build/privacy-pages.ts), so that both have one address, one server and one policy.
import { type AppLanguage, privacyPath } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import { PRIVACY_BG } from "../../site/pages/privacy/bg.ts";
import { PRIVACY_EN } from "../../site/pages/privacy/en.ts";
import type { PrivacySectionId, PrivacyTexts } from "../../site/pages/privacy/texts.ts";
import { fillWith } from "./fill.ts";
import { html, joinHtml, type Html } from "./html.ts";
import {
  renderFramedPage,
  renderParagraphs,
  renderPoints,
  renderSection,
  renderWords,
} from "./page-frame.ts";
import { fillDeep } from "./texts.ts";

/** The texts of the page, by language. A new language gets its line here. */
export const PRIVACY_TEXTS: Readonly<Record<AppLanguage, PrivacyTexts>> = {
  en: PRIVACY_EN,
  bg: PRIVACY_BG,
};

/** What stands under `profile`, behind the list of what the server keeps, in the order of the page. */
const OF_THE_PROFILE = [
  "bookList",
  "google",
  "deletingProfile",
] as const satisfies readonly PrivacySectionId[];

/** The sections that follow the profile, in the order of the page. A new section gets its line here. */
const AFTER_THE_PROFILE = [
  "reason",
  "others",
  "rights",
  "age",
  "owner",
  "changes",
] as const satisfies readonly PrivacySectionId[];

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
 * @throws ExpectedFailure when a text is empty or does not fit the facts.
 */
export function renderPrivacyPage({ facts, language, changedOn }: PrivacyPageSources): string {
  const place = `site/pages/privacy/${language}.ts`;
  const texts = fillDeep(PRIVACY_TEXTS[language], fillWith(facts, language), place);
  const { sections } = texts;
  const body = html`${renderKept(texts)} ${renderSection(sections.deleting)}
    <section>
      ${renderWords("h2", sections.reachesUs)} ${renderWords("h3", sections.loading)}
      ${renderWords("h3", sections.writing)}
    </section>
    ${renderProfile(texts)} ${joinHtml(AFTER_THE_PROFILE.map((id) => renderSection(sections[id])))}`;
  return renderFramedPage({ language, texts, changedOn, pathIn: privacyPath, body });
}

/** What is on the device, one line for each thing. */
function renderKept({ keptRecords, keptBookFiles, keptFiles, sections }: PrivacyTexts): Html {
  const { heading, paragraphs } = sections.kept;
  return html`<section>
    <h2>${heading}</h2>
    ${renderPoints([...Object.values(keptRecords), keptBookFiles, keptFiles])}
    ${renderParagraphs(paragraphs)}
  </section>`;
}

/** What is different for somebody who signs in: what the server has, one line for each thing, and how it goes away. */
function renderProfile({ serverKeeps, sections }: PrivacyTexts): Html {
  const { heading, paragraphs } = sections.serverKeeps;
  return html`<section>
    ${renderWords("h2", sections.profile)}
    <h3>${heading}</h3>
    ${renderPoints(serverKeeps)} ${renderParagraphs(paragraphs)}
    ${joinHtml(OF_THE_PROFILE.map((id) => renderWords("h3", sections[id])))}
  </section>`;
}
