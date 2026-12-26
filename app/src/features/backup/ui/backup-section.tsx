// The section in Settings: the two ways of a backup.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Row, Rows, Section } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { RESTORE, SAVE } from "../drawings.ts";
import { backupWords } from "../words.ts";

/** Leads to the two sheets. */
export function BackupSection(): ReactNode {
  const say = useWords(backupWords);
  return (
    <Section title={say("section")}>
      <p>{say("section.text")}</p>
      <Rows>
        <Row
          icon={SAVE}
          text={say("save")}
          note={say("save.note")}
          onClick={() => {
            openScreen("sheet.backup");
          }}
        />
        <Row
          icon={RESTORE}
          text={say("restore")}
          note={say("restore.note")}
          onClick={() => {
            openScreen("sheet.restore");
          }}
        />
      </Rows>
    </Section>
  );
}
