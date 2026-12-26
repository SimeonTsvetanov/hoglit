// The question before the profile is deleted.
import type { ReactNode } from "react";
import { Alert, type PartProps } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { deleteProfile } from "../profile-store.ts";
import { profileWords } from "../words.ts";

/** Says what goes and what stays. The screen below tells how it went. */
export function DeleteProfileAlert({ context }: PartProps): ReactNode {
  const say = useWords(profileWords);
  return (
    <Alert
      title={say("delete.question")}
      action={{
        label: say("delete.yes"),
        kind: "danger",
        onClick: () => void deleteProfile(context),
      }}
    >
      <p>{say("delete.goes")}</p>
    </Alert>
  );
}
