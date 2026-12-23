// The same facts for machines, in the words of schema.org. Only what the page also says to people stands here.
import type { AppFacts, WebAddress } from "../../app.config.ts";
import { SHARE_PICTURE_PATH, siteAddress } from "./addresses.ts";
import { isAvailable, type FilledTexts } from "./texts.ts";

/** What the description is made from. */
export interface AppDescription {
  readonly facts: AppFacts;
  readonly texts: FilledTexts;
  /** The full address of the page that carries the description. */
  readonly page: WebAddress;
}

/** Returns the website, the app and its questions as JSON-LD. */
export function describeApp({
  facts,
  texts,
  page,
}: AppDescription): Readonly<Record<string, unknown>> {
  const site = siteAddress(facts, "/");
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: facts.name, url: site, inLanguage: texts.language },
      {
        "@type": "SoftwareApplication",
        name: facts.name,
        url: page,
        description: texts.description,
        image: siteAddress(facts, SHARE_PICTURE_PATH),
        // Google's list of categories has none for books; the store calls the same shelf "Books & Reference".
        applicationCategory: "ReferenceApplication",
        inLanguage: texts.language,
        featureList: texts.plans.free,
        ...describeOffer(facts, texts),
      },
      {
        "@type": "FAQPage",
        mainEntity: texts.questions.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };
}

/** The free app is offered only where it can be had. Before the first platform is available, nobody offers anything. */
function describeOffer(
  { platforms }: AppFacts,
  { getTheApp }: FilledTexts,
): Readonly<Record<string, unknown>> {
  const open = platforms.filter(isAvailable);
  if (open.length === 0) return {};
  return {
    operatingSystem: open.map(({ id }) => getTheApp.platforms[id].name).join(", "),
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  };
}
