// Report a problem: a letter that the reader sees, finishes and sends with their own mail program. The app sends nothing.
import { type ReactNode, useState } from "react";
import { type PartProps, Screen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { appVersionOf } from "../../../shell/recorder/index.ts";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import { helpWords } from "../words.ts";
import { letterTo, REPORT_ADDRESS, writeReport } from "../write-report.ts";
import "./help-screen.css";

/** One button that writes to us, one that copies the letter for a device without a mail program, and what the letter says. */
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
        <div className="help-ways">
          <a className="help-write" href={letterTo(say("report.subject"), text)}>
            <Icon name="letter" />
            <span>{say("report.write")}</span>
          </a>
          <CopyLetter text={text} />
        </div>
        <details className="help-topic">
          <summary>
            <span>{say("report.shown")}</span>
            <Icon name="onward" />
          </summary>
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
        </details>
      </div>
    </Screen>
  );
}

/** What stands below the button, before the press and after it. */
const SENTENCES = {
  waiting: "report.address",
  copied: "report.copied",
  refused: "report.refused",
} as const;

/** Puts the letter where the reader can paste it, and says the address that it goes to. */
function CopyLetter({ text }: { readonly text: string }): ReactNode {
  const say = useWords(helpWords);
  const [outcome, setOutcome] = useState<"copied" | "refused">();
  const copy = async (): Promise<void> => {
    setOutcome(undefined); // so that a second press is read out again
    try {
      await navigator.clipboard.writeText(text);
      setOutcome("copied");
    } catch {
      setOutcome("refused"); // a browser may forbid it, and the letter below can still be marked by hand
    }
  };
  return (
    <>
      <button type="button" className="help-copy" onClick={() => void copy()}>
        {say("report.copy")}
      </button>
      <p role="status" className="help-lead help-outcome-line">
        {fillText(say(SENTENCES[outcome ?? "waiting"]), { address: REPORT_ADDRESS })}
      </p>
    </>
  );
}
