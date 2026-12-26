// The pages beside the app that are only text: the terms of the profile, and how to delete it. The privacy page has parts of its
// own (privacy-page.ts).
import { type AppLanguage, type TextPage, textPagePath } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import { DELETE_PROFILE_BG } from "../../site/pages/delete-profile/bg.ts";
import { DELETE_PROFILE_EN } from "../../site/pages/delete-profile/en.ts";
import { TERMS_BG } from "../../site/pages/terms/bg.ts";
import { TERMS_EN } from "../../site/pages/terms/en.ts";
import type { TextPageTexts } from "../../site/pages/text-page.ts";
import { fillWith } from "./fill.ts";
import { html, joinHtml, type Html } from "./html.ts";
import { renderFramedPage, renderSection } from "./page-frame.ts";
import { fillDeep } from "./texts.ts";

/** Every page with its texts, by language. A new page or language gets its line here. */
export const TEXT_PAGES: Readonly<Record<TextPage, Readonly<Record<AppLanguage, TextPageTexts>>>> =
  {
    terms: { en: TERMS_EN, bg: TERMS_BG },
    "delete-profile": { en: DELETE_PROFILE_EN, bg: DELETE_PROFILE_BG },
  };

/** The pages, in the order in which they are built. */
export const TEXT_PAGE_IDS = Object.keys(TEXT_PAGES) as readonly TextPage[]; // because the record above has no other keys

/** What such a page is made from. */
export interface TextPageSources {
  readonly page: TextPage;
  readonly facts: AppFacts;
  readonly language: AppLanguage;
  /** The day the words of the page last changed: `2026-12-23`. */
  readonly changedOn: string;
}

/**
 * Returns such a page in one language.
 *
 * @throws ExpectedFailure when a text is empty or does not fit the facts.
 */
export function renderTextPage({ page, facts, language, changedOn }: TextPageSources): string {
  const place = `site/pages/${page}/${language}.ts`;
  const texts = fillDeep(TEXT_PAGES[page][language], fillWith(facts, language), place);
  return renderFramedPage({
    language,
    texts,
    changedOn,
    pathIn: (other) => textPagePath(page, other),
    body: joinHtml([...renderAction(texts), ...texts.sections.map(renderSection)]),
  });
}

function renderAction({ action }: TextPageTexts): readonly Html[] {
  return action === undefined
    ? []
    : [html`<p><a class="action" href="${action.href}">${action.text}</a></p>`];
}
