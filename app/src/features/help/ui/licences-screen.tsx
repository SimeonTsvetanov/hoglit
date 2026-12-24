// The licences of the packages in the app. The build writes them into a file (app/build/licence-texts.ts) that is kept on the
// device with the app, so they can be read without a connection.
import { type ReactNode, useEffect, useState } from "react";
import { FailureNote, Screen } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { readLicences } from "../read-licences.ts";
import { helpWords } from "../words.ts";
import "./help-screen.css";

/** Shows a row for each package. A press opens its licence as it was written: all at once would be thousands of lines. */
export function LicencesScreen(): ReactNode {
  const say = useWords(helpWords);
  const [read, setRead] = useState<Awaited<ReturnType<typeof readLicences>>>();
  useEffect(() => {
    let isOver = false;
    void readLicences().then((answer) => {
      if (!isOver) setRead(answer);
    });
    return () => {
      isOver = true;
    };
  }, []);
  return (
    <Screen title={say("licences.title")}>
      <div className="help-page">
        <p className="help-lead">{say("licences.lead")}</p>
        <p className="help-lead" role="status">
          {read === undefined && say("licences.loading")}
        </p>
        {read?.ok === false && <FailureNote failure={read.error} />}
        {read?.ok && (
          <div className="help-topics" lang="en">
            <p className="help-lead">{read.value.introduction}</p>
            {read.value.packages.map(({ title, text }) => (
              <details key={title} className="help-topic">
                <summary>{title}</summary>
                <pre className="help-verbatim">{text}</pre>
              </details>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}
