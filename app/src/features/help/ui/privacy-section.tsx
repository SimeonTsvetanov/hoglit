// The section of this module in Settings: the way to the privacy page.
import { privacyPath } from "@app/core/contracts";
import { type ReactNode, useId } from "react";
import { TextLink } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { helpWords } from "../words.ts";
import "./privacy-section.css";

/** Leads to the privacy page in the reader's language. The page stands beside the app: app/build/privacy-pages.ts. */
export function PrivacySection(): ReactNode {
  const say = useWords(helpWords);
  const [language] = useLanguage();
  const titleId = useId();
  return (
    <section className="help-section" aria-labelledby={titleId}>
      <h2 className="help-title" id={titleId}>
        {say("privacy.title")}
      </h2>
      <TextLink href={privacyPath(language)}>{say("privacy.link")}</TextLink>
    </section>
  );
}
