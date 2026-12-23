// Settings: the screen on which every module puts its own section.
import type { ReactNode } from "react";
import { Part, Screen } from "../../../shell/layers/index.ts";
import { useRunningModules } from "../../../shell/registry/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { listSections } from "../list-sections.ts";
import { settingsWords } from "../words.ts";
import "./settings-screen.css";

/**
 * Shows the section of every running module that has one, in the order of the module list.
 *
 * It knows no module by name: a section comes and goes with its module. One that fails is told by `Part` in its place.
 */
export function SettingsScreen(): ReactNode {
  const say = useWords(settingsWords);
  const sections = listSections(useRunningModules());
  return (
    <Screen title={say("settings.title")}>
      <div className="settings-sections">
        {sections.map(({ of, load }) => (
          <Part key={of.id} of={of} load={load} />
        ))}
        {sections.length === 0 && <p className="settings-empty">{say("settings.empty")}</p>}
      </div>
    </Screen>
  );
}
