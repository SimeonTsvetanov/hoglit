// The screen About: what Hoglit is, which version runs, what is new in it, and the ways to us and to the small print.
import { type AppLanguage, privacyPath } from "@app/core/contracts";
import { type ReactNode, useRef } from "react";
import { openScreen, Screen, useHasScreen } from "../../../shell/layers/index.ts";
import { Row, Rows, Section } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import type { Version } from "../version.ts";
import { VERSIONS } from "../versions.ts";
import { aboutWords } from "../words.ts";
import "./about.css";

/** So many taps on the sign of the app open the tour of the finished ship. Nobody is told of it: it would take the joy out of the way there. */
const TAPS_TO_TOUR = 7;

/** Shows what somebody wants to know of the app itself. */
export function AboutScreen(): ReactNode {
  const say = useWords(aboutWords);
  const [language] = useLanguage();
  const hasReport = useHasScreen("main.report");
  const hasLicences = useHasScreen("main.licences");
  const hasTour = useHasScreen("main.tour");
  const taps = useRef(0);
  return (
    <Screen title={say("about.title")}>
      <div className="about-page">
        <div
          className="about-head"
          onClick={({ target }) => {
            taps.current = target instanceof HTMLImageElement ? taps.current + 1 : 0;
            if (hasTour && taps.current >= TAPS_TO_TOUR) {
              taps.current = 0;
              openScreen("main.tour");
            }
          }}
        >
          <img className="about-mark" src="/icon.svg" alt="" />
          <p className="about-sentence">{say("about.sentence")}</p>
        </div>
        <Section title={say("about.new")}>
          {VERSIONS.map((version) => (
            <VersionNews key={version.number} version={version} language={language} />
          ))}
        </Section>
        <Rows>
          {hasReport && (
            <Row
              icon="letter"
              text={say("about.write")}
              note={say("about.write.note")}
              onClick={() => {
                openScreen("main.report");
              }}
            />
          )}
          <Row
            icon="shield"
            text={say("about.privacy")}
            note={say("about.privacy.note")}
            href={privacyPath(language)}
          />
          {hasLicences && (
            <Row
              icon="notes"
              text={say("about.licences")}
              onClick={() => {
                openScreen("main.licences");
              }}
            />
          )}
        </Rows>
      </div>
    </Screen>
  );
}

interface VersionNewsProps {
  readonly version: Version;
  readonly language: AppLanguage;
}

function VersionNews({ version, language }: VersionNewsProps): ReactNode {
  const say = useWords(aboutWords);
  // At noon, so that no time zone turns it into the day before.
  const day = new Date(`${version.day}T12:00:00`);
  return (
    <article className="about-version">
      <h3>
        {fillText(say("about.version"), { number: version.number })}{" "}
        <time className="about-version-day" dateTime={version.day}>
          {new Intl.DateTimeFormat(language, { dateStyle: "long" }).format(day)}
        </time>
      </h3>
      <ul>
        {version.news[language].map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </article>
  );
}
