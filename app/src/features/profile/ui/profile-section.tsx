// The section in Settings: one row that leads to the profile.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Row, Rows, Section } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { profileWords } from "../words.ts";

/** Says what it is for, also to somebody who never signs in. */
export function ProfileSection(): ReactNode {
  const say = useWords(profileWords);
  return (
    <Section title={say("title")}>
      <Rows>
        <Row
          icon="hedgehog"
          text={say("section.row")}
          note={say("section.note")}
          onClick={() => {
            openScreen("main.profile");
          }}
        />
      </Rows>
    </Section>
  );
}
