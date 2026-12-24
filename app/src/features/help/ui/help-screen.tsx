// The screen Help: short answers, each behind its question, and the ways to the privacy page, the licences and to us.
import { privacyPath } from "@app/core/contracts";
import type { ReactNode } from "react";
import { openScreen, Screen } from "../../../shell/layers/index.ts";
import { Button, Icon, Section, TextLink } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { helpWords } from "../words.ts";
import "./help-screen.css";

/** The questions, the first ones first. An answer says only what the app does today: it changes with the app. */
const TOPICS = [
  { question: "help.add.title", answer: "help.add.text" },
  { question: "help.share.title", answer: "help.share.text" },
  { question: "help.turn.title", answer: "help.turn.text" },
  { question: "help.bars.title", answer: "help.bars.text" },
  { question: "help.contents.title", answer: "help.contents.text" },
  { question: "help.letters.title", answer: "help.letters.text" },
  { question: "help.font.title", answer: "help.font.text" },
  { question: "help.colours.title", answer: "help.colours.text" },
  { question: "help.hedgehog.title", answer: "help.hedgehog.text" },
  { question: "help.offline.title", answer: "help.offline.text" },
  { question: "help.install.title", answer: "help.install.text" },
  { question: "help.keep.title", answer: "help.keep.text" },
] as const;

/** Shows the questions. A press on one opens its answer below it, and more than one can be open. */
export function HelpScreen(): ReactNode {
  const say = useWords(helpWords);
  const [language] = useLanguage();
  return (
    <Screen title={say("help.title")}>
      <div className="help-page">
        <div className="help-topics">
          {TOPICS.map(({ question, answer }) => (
            <details key={question} className="help-topic">
              <summary>
                <span>{say(question)}</span>
                <Icon name="onward" />
              </summary>
              <p>{say(answer)}</p>
            </details>
          ))}
        </div>
        <Section title={say("help.more")}>
          <Button
            onClick={() => {
              openScreen("main.report");
            }}
          >
            {say("report.title")}
          </Button>
          <Button
            onClick={() => {
              openScreen("main.licences");
            }}
          >
            {say("licences.title")}
          </Button>
          <TextLink href={privacyPath(language)}>{say("privacy.link")}</TextLink>
        </Section>
      </div>
    </Screen>
  );
}
