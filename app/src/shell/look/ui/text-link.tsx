// A quiet link: words that lead somewhere, beside the buttons that do something. Its styles are in text-link.css.
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "./icon.tsx";

interface TextLinkProps extends Omit<ComponentProps<"a">, "className" | "style" | "href"> {
  /** Where it leads. A screen of the app has no address of this kind: `openScreen` opens it. */
  readonly href: string;
  /** A drawing before the words. */
  readonly icon?: IconName;
}

/**
 * A link that stands by itself, as tall as a finger needs, in the accent colour, with an arrow after its words. Not for a word
 * in the middle of a sentence.
 *
 * @example
 * <TextLink href={privacyPath(language)}>{say("privacy.link")}</TextLink>
 */
export function TextLink({ icon, children, ...own }: TextLinkProps): ReactNode {
  return (
    <a {...own} className="text-link">
      {icon && <Icon name={icon} />}
      <span>{children}</span>
      <Icon name="onward" />
    </a>
  );
}
