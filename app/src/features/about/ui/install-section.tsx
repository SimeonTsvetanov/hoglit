// The app on the home screen, in Settings and in the menu: a row that installs it, or that says it is done.
import type { ReactNode } from "react";
import { useInstallWay } from "../../../shell/layers/index.ts";
import { Row, Rows, Section } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { INSTALL } from "../drawings.ts";
import { install } from "../install.ts";
import { aboutWords } from "../words.ts";

/** Nothing where the app came out of a store. */
export function InstallSection(): ReactNode {
  const say = useWords(aboutWords);
  const way = useInstallWay();
  if (way === "none") return null;
  return (
    <Section title={say("install.section")}>
      <Rows>
        {way === "installed" ? (
          <Row icon={INSTALL} text={say("install.done")} />
        ) : (
          <Row
            icon={INSTALL}
            text={say("install.title")}
            note={say("install.why")}
            onClick={() => {
              install(way);
            }}
          />
        )}
      </Rows>
    </Section>
  );
}
