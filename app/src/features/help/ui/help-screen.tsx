// The screen Help: short answers, each behind its question, and the ways to the privacy page and to us.
import { privacyPath } from "@app/core/contracts";
import type { ReactNode } from "react";
import { openScreen, Screen, useInstallWay } from "../../../shell/layers/index.ts";
import { Icon, Row, Rows, Section } from "../../../shell/look/index.ts";
import { useLanguage, useLaterWords, useWords } from "../../../shell/words/index.ts";
import { answerWords, helpWords } from "../words.ts";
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
  { question: "help.words.title", answer: "help.words.text" },
  { question: "help.lookup.title", answer: "help.lookup.text" },
  { question: "help.aloud.title", answer: "help.aloud.text" },
  { question: "help.hedgehog.title", answer: "help.hedgehog.text" },
  { question: "help.offline.title", answer: "help.offline.text" },
  { question: "help.move.title", answer: "help.move.text" },
] as const;

/** What only a page in a browser has to explain: how it comes to the home screen, and what the browser may delete. */
const IN_A_BROWSER = [
  { question: "help.install.title", answer: "help.install.text" },
  { question: "help.keep.title", answer: "help.keep.text" },
] as const;

/** The same for the app out of a store. */
const IN_AN_APP = [{ question: "help.keep.title", answer: "help.keep.inApp" }] as const;

/**
 * Shows the questions once their texts are there. A press on one opens its answer below it, and more than one can be open.
 *
 * @throws When the texts do not load. The shell then says that this screen cannot be shown, as it does for one without its code.
 */
export function HelpScreen(): ReactNode {
  const texts = useLaterWords(answerWords);
  if (texts === "missing") throw new Error("The answers of feature.help did not load.");
  return texts === "there" && <Answers />;
}

function Answers(): ReactNode {
  const say = useWords(helpWords);
  const sayAnswer = useWords(answerWords);
  const [language] = useLanguage();
  const topics = [...TOPICS, ...(useInstallWay() === "none" ? IN_AN_APP : IN_A_BROWSER)];
  return (
    <Screen title={say("help.title")}>
      <div className="help-page">
        <div className="help-topics">
          {topics.map(({ question, answer }) => (
            <details key={question} className="help-topic">
              <summary>
                <span>{sayAnswer(question)}</span>
                <Icon name="onward" />
              </summary>
              <p>{sayAnswer(answer)}</p>
            </details>
          ))}
        </div>
        <Section title={say("help.more")}>
          <Rows>
            <Row
              icon="letter"
              text={say("report.title")}
              onClick={() => {
                openScreen("main.report");
              }}
            />
            <Row icon="shield" text={say("privacy.link")} href={privacyPath(language)} />
          </Rows>
        </Section>
      </div>
    </Screen>
  );
}
