// The pictures of the two steps: a phone with the place to press on it. Our own drawings, in the colours of the look.
import type { ReactNode } from "react";

/** A phone, its page, and what stands out on it. */
function Phone({ children }: { readonly children: ReactNode }): ReactNode {
  return (
    <svg className="about-step-picture" viewBox="0 0 104 104" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <rect x="28" y="10" width="48" height="84" rx="10" opacity="0.45" />
        {children}
      </g>
    </svg>
  );
}

/** The button with the three dots, at the upper edge. */
export function MenuPicture(): ReactNode {
  return (
    <Phone>
      <path d="M38 42h28M38 53h28M38 64h17" opacity="0.3" />
      <circle cx="72" cy="24" r="15" fill="currentColor" stroke="none" />
      <path className="about-step-sign" d="M72 17.5v.01M72 24v.01M72 30.5v.01" strokeWidth="4" />
    </Phone>
  );
}

/** The button with the arrow that leaves its box, at the lower edge. */
export function SharePicture(): ReactNode {
  return (
    <Phone>
      <path d="M38 26h28M38 37h28M38 48h17" opacity="0.3" />
      <circle cx="52" cy="79" r="16" fill="currentColor" stroke="none" />
      <path
        className="about-step-sign"
        d="M52 81V69m-4.5 4.5L52 69l4.5 4.5M46.5 78v9h11v-9"
        strokeWidth="2.5"
      />
    </Phone>
  );
}

/** The home screen with a new icon among the others. */
export function PlusPicture(): ReactNode {
  return (
    <Phone>
      <path d="M38 27h8v8h-8zM58 27h8v8h-8zM38 47h8v8h-8z" opacity="0.3" />
      <circle cx="63" cy="53" r="15" fill="currentColor" stroke="none" />
      <path className="about-step-sign" d="M63 46.5v13M56.5 53h13" />
    </Phone>
  );
}
