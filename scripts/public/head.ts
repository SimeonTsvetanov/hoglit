// The head of a page: what a search engine, a browser and a chat that shows a preview read about it.
import { APP_LANGUAGES, type AppLanguage } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import { DEFAULT_LANGUAGE, sharePath, siteAddress, type SitePath } from "./addresses.ts";
import { LANGUAGES } from "./languages.ts";
import { html, htmlJson, joinHtml, type Html } from "./html.ts";

/** What every page in one language is made from. Its texts are its own, so each page fetches them itself. */
export interface PageSources {
  readonly facts: AppFacts;
  readonly language: AppLanguage;
  /** Where the page stands in each language. */
  readonly pathIn: (language: AppLanguage) => SitePath;
  /** Whether search engines may list the page. Only true in a build for the public. */
  readonly isPublic: boolean;
  /** The day the words of the page last changed: `2026-12-23`. */
  readonly changedOn: string;
}

/** What a page says about itself. No part has a default, so that no page can pass for another one. */
export interface PageHead extends Omit<PageSources, "changedOn"> {
  readonly title: string;
  readonly description: string;
  /** What the picture of a shared link shows, for a person who cannot see it. */
  readonly sharePictureText: string;
  /** The page for machines, as JSON-LD. It says nothing that people cannot read on the page. */
  readonly structuredData: Readonly<Record<string, unknown>>;
  /** The script of the page, where it has one. */
  readonly script?: string;
}

/** The picture of a shared link. It shows the name and two lines of the home page, so each language has its own. */
const SHARE_PICTURE = {
  type: "image/png",
  width: "1200",
  height: "630",
} as const;

/** The font files a language needs at once. Bulgarian pages write digits and names in Latin letters too. */
const FONT_FILES: Readonly<Record<AppLanguage, readonly string[]>> = {
  en: ["latin"],
  bg: ["cyrillic", "latin"],
};

/** A page loads nothing from anyone else, so the browser may refuse all of it. Only a page with a script of ours may run one. */
const SECURITY_POLICY =
  "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'";

/** Returns the lines that every page has, the one without a language too. */
export function renderBasics(title: string, isPublic: boolean, script?: string): Html {
  const policy = script === undefined ? SECURITY_POLICY : `${SECURITY_POLICY}; script-src 'self'`;
  return joinHtml([
    html`<meta charset="utf-8" />`,
    html`<meta http-equiv="Content-Security-Policy" content="${policy}" />`,
    html`<meta
      name="viewport"
      content="width=device-width, initial-scale=1, viewport-fit=cover"
    />`,
    ...(isPublic ? [] : [html`<meta name="robots" content="noindex" />`]),
    html`<title>${title}</title>`,
    ...(script === undefined ? [] : [html`<script type="module" src="/${script}"></script>`]),
  ]);
}

/** Returns everything between `<head>` and `</head>` of a page in one language. */
export function renderHead(head: PageHead): Html {
  const { facts, language, pathIn, isPublic, title, description, structuredData } = head;
  return joinHtml([
    renderBasics(title, isPublic, head.script),
    html`<meta name="description" content="${description}" />`,
    html`<link rel="canonical" href="${siteAddress(facts, pathIn(language))}" />`,
    ...renderLanguageLinks(head),
    html`<link rel="describedby" href="${siteAddress(facts, "/llms.txt")}" />`,
    html`<link rel="icon" href="/icon.svg" type="image/svg+xml" />`,
    html`<meta name="theme-color" content="#fcbbb7" />`,
    ...FONT_FILES[language].map(
      (letters) =>
        html`<link
          rel="preload"
          href="/fonts/${letters}.woff2"
          as="font"
          type="font/woff2"
          crossorigin
        />`,
    ),
    html`<link rel="stylesheet" href="/site.css" />`,
    ...renderPreview(head),
    html`<script type="application/ld+json">
      ${htmlJson(structuredData)}
    </script>`,
  ]);
}

/** Tells search engines that the pages are one page in several languages. Each names all, itself too, as they ask. */
function renderLanguageLinks({ facts, pathIn }: PageHead): readonly Html[] {
  const link = (name: string, language: AppLanguage): Html =>
    html`<link
      rel="alternate"
      hreflang="${name}"
      href="${siteAddress(facts, pathIn(language))}"
    />`;
  return [
    ...APP_LANGUAGES.map((language) => link(language, language)),
    link("x-default", DEFAULT_LANGUAGE),
  ];
}

/** The card that chats and social networks draw for a shared link (Open Graph, and the names X reads). */
function renderPreview(head: PageHead): readonly Html[] {
  const { facts, language, pathIn, title, description, sharePictureText } = head;
  const { type, width, height } = SHARE_PICTURE;
  const properties = {
    "og:type": "website",
    "og:site_name": facts.name,
    "og:title": title,
    "og:description": description,
    "og:url": siteAddress(facts, pathIn(language)),
    // Open Graph joins the two parts with a low line.
    "og:locale": LANGUAGES[language].locale.replace("-", "_"),
    "og:image": siteAddress(facts, sharePath(language)),
    "og:image:type": type,
    "og:image:width": width,
    "og:image:height": height,
    "og:image:alt": sharePictureText,
  };
  return [
    ...Object.entries(properties).map(
      ([name, content]) => html`<meta property="${name}" content="${content}" />`,
    ),
    html`<meta name="twitter:card" content="summary_large_image" />`,
    html`<meta name="twitter:image:alt" content="${sharePictureText}" />`,
  ];
}
