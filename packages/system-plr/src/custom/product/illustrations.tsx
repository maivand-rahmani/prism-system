import * as React from "react";
import { cn } from "@prism-system/ui-core";

export type IllustrationName = "book" | "morning" | "evening" | "path" | "shelf" | "letter";

export interface IllustrationProps extends Omit<React.SVGProps<SVGSVGElement>, "ref" | "name"> {
  name: IllustrationName;
}

const Ground = () => <ellipse className="p-ground" cx="100" cy="132" rx="82" ry="9" />;
const OpenBook = () => (
  <>
    <path
      className="p-forest"
      d="M30 70q0-6 6-6h128q6 0 6 6v54q0 6-6 6h-56q-4 0-8 3-4-3-8-3H36q-6 0-6-6Z"
    />
    <path className="p-page" d="M38 58c22-6 46-5 62 7v60c-17-10-41-11-62-7Z" />
    <path className="p-page" d="M162 58c-22-6-46-5-62 7v60c17-10 41-11 62-7Z" />
    <path className="p-line" d="M49 74c13-2 27-1 40 4M49 87c13-2 27-1 40 4M49 100c9-1 17-1 25 1" />
  </>
);

// Drawn on render, not on import, so importing the entrypoint runs no React code.
const SCENES: Record<IllustrationName, () => React.ReactNode> = {
  book: () => (
    <>
      <Ground />
      <circle className="p-honey" cx="146" cy="32" r="15" />
      <OpenBook />
      <path className="p-clay" d="M126 55c8-1.5 13-1.5 20-.8v43l-10-8-10 7Z" />
    </>
  ),
  morning: () => (
    <>
      <Ground />
      <circle className="p-honey-soft" cx="100" cy="58" r="44" />
      <circle className="p-honey" cx="100" cy="58" r="26" />
      <path className="p-line-honey" d="M100 14V5M61 29l-7-7M139 29l7-7M45 62h-9M155 62h9" />
      <OpenBook />
    </>
  ),
  evening: () => (
    <>
      <rect className="p-night" height="112" rx="26" width="172" x="14" y="16" />
      <circle className="p-star" cx="44" cy="42" r="2" />
      <circle className="p-star" cx="74" cy="32" r="1.5" />
      <circle className="p-star" cx="58" cy="66" r="1.5" />
      <circle className="p-star" cx="158" cy="72" r="2" />
      <path className="p-honey" d="M128 34a20 20 0 1 0 18 29 17 17 0 0 1-18-29Z" />
      <path
        className="p-forest"
        d="M14 102c36-22 66-20 98-6s52 10 74-4v10a26 26 0 0 1-26 26H40a26 26 0 0 1-26-26Z"
      />
      <path
        className="p-page"
        d="M62 96c14-4 28-3 38 4v34c-11-6-25-7-38-4Zm76 0c-14-4-28-3-38 4v34c11-6 25-7 38-4Z"
      />
    </>
  ),
  path: () => (
    <>
      <path className="p-forest-soft" d="M12 128c24-54 62-70 96-44s54 4 80 44Z" />
      <path className="p-trail" d="M40 128c30-10 8-26 40-32s24-18 46-24" />
      <path
        className="p-forest"
        d="M54 100c-9-5-12-20 0-46 12 26 9 41 0 46ZM166 116c-9-5-12-20 0-46 12 26 9 41 0 46Z"
      />
      <path className="p-line-dark" d="M128 74V28" />
      <path className="p-clay" d="M128 28h32l-8 11 8 11h-32Z" />
      <circle className="p-honey" cx="42" cy="34" r="13" />
    </>
  ),
  shelf: () => (
    <>
      <rect className="p-wood" height="9" rx="4" width="168" x="16" y="122" />
      <rect className="p-forest" height="76" rx="4" width="22" x="36" y="46" />
      <rect className="p-clay" height="64" rx="4" width="18" x="61" y="58" />
      <rect className="p-sky" height="84" rx="4" width="24" x="82" y="38" />
      <rect
        className="p-honey"
        height="58"
        rx="4"
        transform="rotate(14 120 122)"
        width="18"
        x="111"
        y="64"
      />
      <rect className="p-plum" height="70" rx="4" width="20" x="146" y="52" />
      <path className="p-line-light" d="M41 58h12M41 64h12M87 52h14M151 66h10" />
    </>
  ),
  letter: () => (
    <>
      <Ground />
      <rect className="p-forest" height="74" rx="9" width="120" x="40" y="54" />
      <rect className="p-page" height="66" rx="5" width="100" x="50" y="24" />
      <path className="p-line" d="M62 40h52M62 52h66M62 64h40" />
      <path className="p-forest-front" d="M40 66l60 36 60-36v53a9 9 0 0 1-9 9H49a9 9 0 0 1-9-9Z" />
      <circle className="p-clay" cx="146" cy="36" r="15" />
      <path className="p-tick" d="m139 36 5 5 9-10" />
    </>
  ),
};

/** Small scenes for empty, first-use, and finished states. Always decorative. */
export const Illustration = React.forwardRef<SVGSVGElement, IllustrationProps>(
  function Illustration({ name, className, ...props }, ref) {
    return (
      <svg
        ref={ref}
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 200 146"
        {...props}
        className={cn("maivand-plr-ui", "maivand-plr-illustration", className)}
      >
        {SCENES[name]()}
      </svg>
    );
  },
);
