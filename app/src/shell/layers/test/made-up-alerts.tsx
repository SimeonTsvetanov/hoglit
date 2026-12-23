// Made-up alerts for the browser tests: a question, one that comes back, a message, and one with more words than a small
// window can show.
import type { ReactNode } from "react";
import { openScreen } from "../address.ts";
import { Alert } from "../ui/alert.tsx";

/** Asks something. Its answer opens a screen, so that a test can see it. */
export function AskAlert(): ReactNode {
  return (
    <Alert
      title="alert.ask"
      action={{
        label: "Remove",
        onClick: () => {
          openScreen("main.a");
        },
      }}
    >
      <p>What was read stays.</p>
    </Alert>
  );
}

/** Opens itself again with its answer, which is only possible after it has closed. */
export function AgainAlert(): ReactNode {
  return (
    <Alert
      title="alert.again"
      action={{
        label: "Once more",
        onClick: () => {
          openScreen("alert.again");
        },
      }}
    >
      <p>It asks as often as you like.</p>
    </Alert>
  );
}

/** Only tells something. */
export function TellAlert(): ReactNode {
  return (
    <Alert title="alert.tell">
      <p>Nothing was sent.</p>
    </Alert>
  );
}

/** Has more to say than fits, and a long word on its button. */
export function LongAlert(): ReactNode {
  return (
    <Alert
      title="alert.long"
      action={{ label: "Непротивоконституционно", onClick: () => undefined }}
    >
      {Array.from({ length: 12 }, (_, line) => (
        <p
          key={line}
        >{`A sentence that nobody would write into an alert, number ${String(line)}.`}</p>
      ))}
    </Alert>
  );
}
