// Report a problem: a letter that the reader sees, finishes and sends with their own mail program. The app sends nothing.
import type { ReactNode } from "react";
import { type PartProps, Screen } from "../../../shell/layers/index.ts";
import { Section, TextLink } from "../../../shell/look/index.ts";
import { appVersionOf } from "../../../shell/recorder/index.ts";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import { helpWords } from "../words.ts";
import { letterTo, REPORT_ADDRESS, writeReport } from "../write-report.ts";
import "./help-screen.css";

/** Shows the whole letter before it goes anywhere, and the address for a device without a mail program. */
export function ReportScreen({ context }: PartProps): ReactNode {
  const say = useWords(helpWords);
  const [language] = useLanguage();
  const version = appVersionOf(context.contextOf("shell.recorder"));
  const text = writeReport({
    happened: say("report.happened"),
    facts: [
      fillText(say("report.version"), { version }),
      fillText(say("report.browser"), { browser: navigator.userAgent }),
      fillText(say("report.language"), { language }),
    ],
  });
  return (
    <Screen title={say("report.title")}>
      <div className="help-page">
        <p className="help-lead">{say("report.lead")}</p>
        <TextLink href={letterTo(say("report.subject"), text)}>{say("report.write")}</TextLink>
        <Section title={say("report.shown")}>
          <div className="help-letter">
            {/* Its empty lines, where the reader writes, are the space between the first and the others. */}
            {text
              .split("\n")
              .filter((line) => line !== "")
              .map((line) => (
                <p key={line} className="help-letter-line">
                  {line}
                </p>
              ))}
          </div>
        </Section>
        <p className="help-lead">{fillText(say("report.byHand"), { address: REPORT_ADDRESS })}</p>
      </div>
    </Screen>
  );
}
