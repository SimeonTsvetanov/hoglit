// The frame of every page of the website: the head, the bar above with its menus, and the foot. The menus open and close without a
// script: the browser does it (the popover attribute).
import { APP_LANGUAGES, privacyPath, textPagePath } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import { homePath, mailAddress, subPath } from "./addresses.ts";
import { type PageSources, renderHead } from "./head.ts";
import { HELP_IN_MENU, listHelp } from "./help-words.ts";
import { html, joinHtml, type Html } from "./html.ts";
import { renderLanguageLink, sayDate } from "./languages.ts";
import type { FilledTexts } from "./texts.ts";

/** What a page adds to the frame. */
export interface SitePage {
  readonly title: string;
  readonly description: string;
  readonly structuredData: Readonly<Record<string, unknown>>;
  /** The name of the page for its styles: `home`, `compare`. */
  readonly kind: string;
  readonly body: Html;
  /** The script of the page, where it has one. The page can be read without it. */
  readonly script?: string;
}

/** Returns the whole page. */
export function renderSitePage(sources: PageSources, texts: FilledTexts, page: SitePage): string {
  const { language, facts, changedOn } = sources;
  const { markup } = html`<!doctype html>
    <html lang="${language}" data-look="glass">
      <head>
        ${renderHead({ ...sources, ...page, sharePictureText: texts.opening.picture })}
      </head>
      <body class="page page--${page.kind}">
        <!--email_off-->
        <a class="skip" href="#content">${texts.frame.skip}</a>
        ${renderTop(sources, texts)}
        <main id="content">${page.body}</main>
        ${renderFoot(facts, texts, changedOn)}
        <!--/email_off-->
      </body>
    </html>`;
  return `${markup}\n`;
}

/** The address of the app. The website is nothing without it, so it has one in every state. */
export function appAddress({ platforms }: AppFacts): string {
  return platforms.find(({ id }) => id === "web")?.address ?? "#get-the-app";
}

function renderTop(sources: PageSources, texts: FilledTexts): Html {
  const { facts } = sources;
  const { language, frame } = texts;
  return html`<header class="top">
      <a class="brand" href="${homePath(language)}">
        <img src="/icon.svg" width="40" height="40" alt="" />
        <span>${facts.name}</span>
      </a>
      <nav class="top-links" aria-label="${frame.menu}">
        ${renderLinks(listMainLinks(texts))}
        <button type="button" class="top-help" popovertarget="help-menu">${frame.help}</button>
      </nav>
      <div class="top-languages">${renderLanguages(sources)}</div>
      <a class="button top-open" href="${appAddress(facts)}"
        >${frame.open}<span class="top-open-name"> ${facts.name}</span></a
      >
      <button type="button" class="top-menu" popovertarget="whole-menu" aria-label="${frame.menu}">
        <span></span><span></span>
      </button>
    </header>
    <div class="menu" id="help-menu" popover>
      <ul class="menu-list">
        ${renderHelpLinks(texts)}
      </ul>
    </div>
    <div class="menu menu--whole" id="whole-menu" popover>
      <div class="menu-head">
        <strong>${frame.menu}</strong>
        <button
          type="button"
          class="menu-close"
          popovertarget="whole-menu"
          popovertargetaction="hide"
          aria-label="${frame.close}"
        >
          ×
        </button>
      </div>
      <ul class="menu-list menu-list--large">
        ${renderLinkItems(listMainLinks(texts))}
      </ul>
      <strong>${frame.help}</strong>
      <ul class="menu-list">
        ${renderHelpLinks(texts)}
      </ul>
      <div class="menu-languages">${renderLanguages(sources)}</div>
    </div>`;
}

type Link = readonly [address: string, words: string];

function listMainLinks({ language, frame: { parts, pages } }: FilledTexts): readonly Link[] {
  const home = homePath(language);
  return [
    [`${home}#cabin-home`, parts.aboard],
    [`${home}#numbers`, parts.numbers],
    [subPath("compare", language), pages.compare],
    [subPath("formats", language), pages.formats],
  ];
}

const renderLinks = (links: readonly Link[]): Html =>
  joinHtml(links.map(([address, words]) => html`<a href="${address}">${words}</a>`));

const renderLinkItems = (links: readonly Link[]): Html =>
  joinHtml(links.map(([address, words]) => html`<li><a href="${address}">${words}</a></li>`));

/** The questions that are asked most, and the way to all of them. */
function renderHelpLinks({ language, frame: { pages } }: FilledTexts): Html {
  const page = subPath("help", language);
  const first = listHelp(language).filter(({ id }) => HELP_IN_MENU.includes(id));
  return renderLinkItems([
    ...first.map(({ id, title }): Link => [`${page}#${id}`, title]),
    [page, pages.help],
    [subPath("whats-new", language), pages.news],
  ]);
}

function renderLanguages({ language, pathIn }: PageSources): Html {
  const others = APP_LANGUAGES.filter((other) => other !== language);
  return joinHtml(others.map((other) => renderLanguageLink(other, pathIn(other))));
}

function renderFoot(facts: AppFacts, texts: FilledTexts, changedOn: string): Html {
  const { language, frame } = texts;
  const app = appAddress(facts).replace(/\/$/, "");
  const pages: readonly Link[] = [
    ...listMainLinks(texts),
    [subPath("help", language), frame.pages.help],
    [subPath("whats-new", language), frame.pages.news],
  ];
  const legal: readonly Link[] = [
    [`${app}${privacyPath(language)}`, frame.legal.privacy],
    [`${app}${textPagePath("terms", language)}`, frame.legal.terms],
  ];
  const contacts = facts.mailboxes.map((mailbox): Link => {
    const address = mailAddress(facts, mailbox);
    return [`mailto:${address}`, `${frame.contacts[mailbox]}: ${address}`];
  });
  return html`<footer class="foot">
    <div class="foot-columns">
      <ul>
        ${renderLinkItems(pages)}
      </ul>
      <ul>
        ${renderLinkItems(contacts)}
      </ul>
      <ul>
        ${renderLinkItems(legal)}
      </ul>
    </div>
    <p>
      ${frame.madeBy} ${frame.changedOn}
      <time datetime="${changedOn}">${sayDate(changedOn, language)}</time>
    </p>
  </footer>`;
}
