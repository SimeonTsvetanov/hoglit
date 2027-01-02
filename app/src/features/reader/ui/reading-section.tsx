// The section "Reading" of Settings: the way to the look of the pages, and what holds for every book: the volume keys of a phone, and
// what stands where in a wide window.
import { keysPort } from "@app/platform/keys";
import type { ReactNode } from "react";
import {
  FailureNote,
  openScreen,
  type PartProps,
  useHasTwoPages,
} from "../../../shell/layers/index.ts";
import { Row, Rows, Section } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { LETTERS } from "../drawings.ts";
import { USUAL } from "../text-steps.ts";
import { useTextSettings } from "../use-text-settings.ts";
import { readerWords } from "../words.ts";
import { ChoiceRow } from "./choice-row.tsx";
import { WideRows } from "./wide-rows.tsx";
import "./reading-section.css";

const YES_NO = [
  { value: true, name: "volume.on" },
  { value: false, name: "volume.off" },
] as const;

/** Shows only what does something in this window on this device: what is for two pages comes when a phone is opened. */
export function ReadingSection({ context }: PartProps): ReactNode {
  const say = useWords(readerWords);
  const inUse = useTextSettings(context, undefined);
  const hasVolumeKeys = context.bodyOf(keysPort).volume !== undefined;
  const isWide = useHasTwoPages();
  return (
    <Section title={say("title")}>
      <div className="reader-section">
        <Rows>
          <Row
            icon={LETTERS}
            text={say("section.pages")}
            note={say("section.pagesNote")}
            onClick={() => {
              openScreen("sheet.text-of-new-books");
            }}
          />
        </Rows>
        {hasVolumeKeys && inUse && (
          <ChoiceRow
            name="volume.turn"
            note="volume.note"
            choices={YES_NO}
            chosen={inUse.settings.turnsWithVolume ?? USUAL.turnsWithVolume}
            onChoose={(turnsWithVolume) => {
              inUse.choose({ turnsWithVolume });
            }}
          />
        )}
        {isWide && inUse && (
          <WideRows context={context} settings={inUse.settings} choose={inUse.choose} isExplained />
        )}
        {inUse?.failure && <FailureNote failure={inUse.failure} />}
      </div>
    </Section>
  );
}
