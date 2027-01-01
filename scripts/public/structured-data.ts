// The same facts for machines, in the words of schema.org. Only what the page also says to people stands here.
import type { AppLanguage } from "@app/core/contracts";
import type { AppFacts, WebAddress } from "../../app.config.ts";
import type { Question } from "../../site/pages/home/texts.ts";
import { homePath, sharePath, siteAddress } from "./addresses.ts";
import { isAvailable, type FilledTexts } from "./texts.ts";

type Thing = Readonly<Record<string, unknown>>;

/** What a description is made from. */
export interface AppDescription {
  readonly facts: AppFacts;
  readonly texts: FilledTexts;
  /** The full address of the page that carries the description. */
  readonly page: WebAddress;
}

/** What the description of a page below the home page is made from. */
export interface PageDescription extends AppDescription {
  readonly title: string;
  readonly description: string;
  readonly data: readonly Thing[];
}

/** Returns the website, who makes it, the app and its questions as JSON-LD. */
export function describeApp({ facts, texts, page }: AppDescription): Thing {
  return inGraph([
    describeSite(facts, texts.language),
    {
      "@type": "WebApplication",
      "@id": `${siteAddress(facts, "/")}#app`,
      name: facts.name,
      url: page,
      description: texts.opening.lead,
      image: siteAddress(facts, sharePath(texts.language)),
      screenshot: siteAddress(facts, `/screens/${texts.language}/shelf.avif`),
      // Google's list of categories has none for books; the store calls the same shelf "Books & Reference".
      applicationCategory: "ReferenceApplication",
      inLanguage: ["en", "bg"],
      featureList: Object.values(texts.cabins).map(({ heading }) => heading),
      publisher: { "@id": `${siteAddress(facts, "/")}#maker` },
      ...describeOffer(facts, texts),
    },
    describeQuestions(texts.questions),
  ]);
}

/** Returns a page below the home page, and the way to it. */
export function describePage({
  facts,
  texts,
  page,
  title,
  description,
  data,
}: PageDescription): Thing {
  const home = siteAddress(facts, homePath(texts.language));
  return inGraph([
    describeSite(facts, texts.language),
    {
      "@type": "WebPage",
      url: page,
      name: title,
      description,
      inLanguage: texts.language,
      isPartOf: { "@id": `${siteAddress(facts, "/")}#site` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: facts.name, item: home },
        { "@type": "ListItem", position: 2, name: title, item: page },
      ],
    },
    ...data,
  ]);
}

/** Returns questions and their answers. */
export function describeQuestions(questions: readonly Question[]): Thing {
  return {
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

const inGraph = (things: readonly (Thing | readonly Thing[])[]): Thing => ({
  "@context": "https://schema.org",
  "@graph": things.flat(),
});

function describeSite(facts: AppFacts, language: AppLanguage): readonly Thing[] {
  const site = siteAddress(facts, "/");
  return [
    {
      "@type": "WebSite",
      "@id": `${site}#site`,
      name: facts.name,
      url: site,
      inLanguage: ["en", "bg"],
      publisher: { "@id": `${site}#maker` },
    },
    { "@type": "Person", "@id": `${site}#maker`, name: facts.owner.name[language] },
  ];
}

/** The free app is offered only where it can be had. Before the first platform is available, nobody offers anything. */
function describeOffer({ platforms }: AppFacts, { getTheApp }: FilledTexts): Thing {
  const open = platforms.filter(isAvailable);
  if (open.length === 0) return {};
  return {
    operatingSystem: open.map(({ id }) => getTheApp.platforms[id].name).join(", "),
    browserRequirements: "HTML5, JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  };
}
